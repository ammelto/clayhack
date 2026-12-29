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
// Goes down the first stairs to the Gnomish Mines, and holds what is seen on the way still: then shot(t) draws it as it is after t seconds.
export async function widen() {
  await climb(['2', '3', '4'], { open: false }); const m = g().map, ways = []; m.warm(); const v = m.view, travel = v.travel;
  for (const [level, l] of g().atlas.levels) { const all = find(l, 'down', 'branch down'); if (level < 5 && all.length > 1) for (const s of all) ways.push([level, s]); }
  v.travel = (...a) => { const ok = travel.apply(v, a); if (v.journey?.wide) v.on = false; return ok; };
  try {
    for (const [level, s] of ways) {
      await climb([`${level}`], { open: false, seen: false });
      for (let n = 0; n < 4 && (g().state.cursor.x !== s.x || g().state.cursor.y !== s.y); n++) { let k = await answer({ key: '\x14' }); for (let i = 0; i < 6 && k.kind !== 'command'; i++) k = await answer(k.kind === 'position' ? { x: s.x, y: s.y } : k.kind === 'menu' ? { picks: null } : { key: 'y' }); }
      await answer({ key: '>' }); for (let i = 0; i < 60 && !v.journey; i++) await nap(25); if (v.journey?.wide) return { from: level, wide: v.journey.wide, flow: v.land.flow }; m.skip(); await nap(300);
    }
  } finally { delete v.travel; }
  return { ways };
}
export function shot(t) { const v = g().map.view, j = v.journey; v.on = false; j.pose = -1; v.time = t; j.frame(t); v.sit(); v.pull(() => 9); v.look(v.tilt, v.yaw); v.renderer.render(v.scene, v.camera); v.onDraw?.(); return { t, pose: j.pose }; }
