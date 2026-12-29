// Visits a string of levels in debug mode, showing all of each, then opens the tower:
//   const t = await import('/test/browser-tower.js'); await t.climb(['2', '4', 'oracle', 'minetn', 'soko4'])
// The preview pane may draw only a few frames a second, so give it a moment before looking.
import * as d from './browser-debug.js';
import { find } from '../src/game/atlas.js';
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), g = () => window.clayhack;
async function settle() { for (let i = 0; i < 200 && !g().session?.ask; i++) await nap(15); return g().session.ask; }
async function answer(a) { await settle(); g().session.answer(a); g().dialogs.close(); await nap(15); return settle(); }
async function calm() { for (let i = 0; i < 12 && (await settle()).kind !== 'command'; i++) await answer({ key: '\x1b', text: null, picks: null }); }
export async function climb(stops = [], { open = true, seen = true } = {}) {
  if (!g().session) await d.start({ role: 'Valkyrie', race: 'human', align: 'neutral' }); await calm(); const missed = [];
  for (const stop of [null, ...stops]) {
    if (stop) {
      await answer({ key: '\x16' }); let ask = await settle(); if (ask.kind === 'line') ask = await answer({ text: '?' });
      const it = ask.items?.find((i) => i.pick && i.text.replace(/^[\s*]+/, '').startsWith(stop)); if (it) await answer({ picks: [{ index: it.index, count: -1 }] }); else { missed.push(stop); await answer({ picks: null }); if ((await settle()).kind === 'command' && /^\d+$/.test(stop)) { await answer({ key: '\x16' }); await answer({ text: stop }); missed.pop(); } }
      await calm();
    }
    if (seen) { await answer({ key: '\x06' }); await calm(); }
  }
  if (open) { g().openMap(); for (let i = 0; i < 200 && !g().map.box; i++) await nap(20); await nap(1800); }
  const v = g().map.view; return { missed, levels: g().atlas.levels.size, floors: g().map.plan?.floors.length, tris: v.renderer.info.render.triangles, calls: v.renderer.info.render.calls };
}
// Walks to the stairs down with the tower's own buttons, and takes them, until the way to another part of the dungeon is known.
export async function branch(tries = 12) {
  const m = g().map, log = [], quiet = async () => { let q = 0; for (let i = 0; i < 100 && q < 3; i++) { await nap(60); m.skip(); q = g().session.ask?.kind === 'command' && !m.box ? q + 1 : 0; } return q >= 3; };
  const look = async () => { if (!m.box) { if (!(await quiet())) return false; g().openMap(); for (let i = 0; i < 100 && !m.box; i++) await nap(40); } return !!m.box; }; let n = 0;
  for (let k = 0; k < tries; k++) {
    if (!(await look())) return { log, stuck: g().session.ask }; if (m.plan.joins.length) break; const all = m.stairs().filter((x) => x.way === 'down'), s = all[n % all.length]; if (!s) break;
    [...m.card.querySelectorAll('button')].find((b) => b.textContent === s.text).click(); if (!(await quiet())) return { log, stuck: g().session.ask }; const c = g().state.cursor; log.push(`${s.text}: ${c.x === s.x && c.y === s.y ? 'there' : 'stopped'}`); if (c.x !== s.x || c.y !== s.y) continue;
    g().press('>'); await quiet(); await look(); if (m.plan.joins.length) break; m.cancel(); await quiet(); g().press('<'); await quiet(); n++;
  }
  return { log, joins: m.plan.joins };
}
// Shows the way from one level to another, both of which this game has been to, and holds it still: then shot(t) draws it as it is after t seconds, and
// sheet([times]) lays some of them side by side over the page. first: as if it were the first time. free() puts an end to it.
export async function trip(from, to, first = false) {
  await calm(); g().dialogs.close(); const c = g(), m = c.map; m.warm(); let ask = await answer({ key: 'm' }); if (!ask.tower) { c.session.answer({ key: '\x0f' }); ask = await settle(); } const all = find(c.atlas.get(from), 'down', 'up', 'branch down'), s = all[0] || { x: 40, y: 10, kind: 'floor' };
  for (const n of ['hand-hold', 'hand-pinch']) await c.shelf.want({ kind: 'prop', name: n }); const { items } = ask; ask = { items: items.map((i) => ({ ...i })) }; await answer({ picks: null }); await calm(); if (m.box) m.close(); if (ask.items) for (const i of ask.items) i.text = i.text.replace(/ <- You are here\./, ''); const it = ask.items.find((i) => i.level === to); it.text += ' <- You are here.'; m.travel(ask, { from, to, was: { level: from, ...s }, first }, document.getElementById('game'), () => {}, c.stage.back); const v = m.view; v.on = false; v.wake = () => {}; for (let i = 0; i < 40 && v.stock(v.journey.fine); i++) await nap(10); return { end: v.journey.end, floors: v.plan.floors.length };
}
export function shot(t) { const v = g().map.view, j = v.journey; v.on = false; j.pose = -1; v.time = t; j.frame(t); v.look(v.tilt, v.yaw); v.renderer.render(v.scene, v.camera); return { t, calls: v.renderer.info.render.calls, tris: v.renderer.info.render.triangles }; }
export function sheet(times = [], wide = 640, cols = 3) {
  document.getElementById('sheet')?.remove(); if (!times.length) return; const from = g().map.view.canvas, c = document.createElement('canvas'), x = c.getContext('2d'), high = Math.round((wide * from.height) / from.width); c.width = wide * cols; c.height = high * Math.ceil(times.length / cols); x.font = '22px sans-serif'; x.fillStyle = '#fff';
  times.forEach((t, i) => { shot(t); const at = [(i % cols) * wide, Math.floor(i / cols) * high]; x.drawImage(from, ...at, wide, high); x.fillText(t.toFixed(2), at[0] + 8, at[1] + 24); }); c.id = 'sheet'; c.style = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99;background:#000'; document.body.append(c);
}
export function free() { sheet(); delete g().map.view.wake; g().map.clear(); }
