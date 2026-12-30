// Visits a string of levels in debug mode, showing all of each, then opens the tower:
//   const t = await import('/test/browser-tower.js'); await t.climb(['2', '4', 'oracle', 'minetn', 'soko4'])
// The preview pane may draw only a few frames a second, so give it a moment before looking.
import * as d from './browser-debug.js';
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
// Goes to some stairs of this level by magic, which debug mode has, and takes them, and holds what is shown then still (view/passage.js): shot(t) draws it as
// it is after t seconds, and sheet([times]) lays some of them side by side over the page, between the game just before and just after. free() lets it end.
let before = null, live = null; const copy = () => g().stage.still();
export async function trip(way = '>') {
  await calm(); const c = g(), s = c.stage, p = c.map.passage; for (let i = 0; i < 8; i++) { const { x, y } = c.state.cursor, sym = c.state.cell(x, y)?.terrain.sym || ''; if ((way === '>' ? /dn(stair|ladder)/ : /up(stair|ladder)/).test(sym)) break; await answer({ key: '\x14' }); for (const k of [way, '.', ',']) if ((await settle()).kind === 'position') await answer({ key: k }); await calm(); }
  await nap(900); live ||= s.hidden; const from = c.state.here.level; for (let i = 0; i < 40; i++) s.tick(0.1); before = copy(); c.press(way); for (let i = 0; i < 400 && !p.on; i++) await nap(5); s.hidden = () => true; if (!p.on) { free(); return { from, now: c.state.here.level, sorry: 'nothing to show' }; } for (let i = 0; i < 60; i++) { p.view.stock(p.journey.fine); await nap(5); } return { from, to: c.state.here.level, first: p.trip.first, end: p.journey.end };
}
export function shot(t) { const { stage: s, map } = g(), p = map.passage, j = p.journey, r = s.renderer.info; j.pose = -1; j.t = t; j.frame(t); p.move(); s.stale = true; r.autoReset = false; r.reset(); const at = performance.now(); s.tick(0); s.renderer.getContext().finish(); const out = { t, ms: +(performance.now() - at).toFixed(1), calls: r.render.calls, tris: r.render.triangles }; r.autoReset = true; return out; }
export function sheet(times = [], wide = 640, cols = 3) {
  document.getElementById('sheet')?.remove(); if (!times.length) return null; const from = g().stage.renderer.domElement, c = document.createElement('canvas'), x = c.getContext('2d'), high = Math.round((wide * from.height) / from.width), n = times.length + 1, stats = []; c.width = wide * cols; c.height = high * Math.ceil(n / cols); x.font = '22px sans-serif'; x.fillStyle = '#fff';
  [before, ...times].forEach((t, i) => { const at = [(i % cols) * wide, Math.floor(i / cols) * high]; if (typeof t === 'number') { stats.push(shot(t)); t = copy(); } x.drawImage(t, ...at, wide, high); x.fillText(i ? times[i - 1].toFixed(2) : 'the game', at[0] + 8, at[1] + 24); }); c.id = 'sheet'; c.style = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99;background:#000'; document.body.append(c); return stats;
}
// Goes through all of a trip that is held, with the camera of the game, and tells when the shoulder of somebody at the table was in the picture (view/person.js): there should be none.
export function shoulders() {
  const { stage: s, map } = g(), p = map.passage, j = p.journey, out = []; for (let t = 0; t < j.end; t += 1 / 12) { shot(t); for (const [who, q] of [['the sculptor', j.sculptor], ['on the left', j.mates[0]], ['on the right', j.mates[1]]]) if (q.g.visible) for (const a of q.arms) { const v = p.view.tower.localToWorld(a.shoulder.clone()).project(s.camera); if (Math.abs(v.z) < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) out.push([who, a.s, +t.toFixed(2), +v.x.toFixed(2), +v.y.toFixed(2)]); } } return out;
}
export function free() { sheet(); if (live) g().stage.hidden = live; live = null; g().map.clear(); }
