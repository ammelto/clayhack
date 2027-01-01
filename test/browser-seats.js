// Whether the camera ever shows where the two students at the map's table would have to sit (view/students.js, view/cross.js). Goes through all the map can do, moment by moment, in the browser pane, with a real perspective:
//   const s = await import('/test/browser-seats.js'); await s.watch()
// Each of { shown: moments in which a seat was in the picture, with the table there and next to nothing left of the game, frames, jump: the furthest the middle of the picture went in one moment, in pictures, zoom: the most it got larger or smaller in one }.
import { SEATS } from '../src/view/cross.js';
const nap = (ms) => new Promise((r) => setTimeout(r, ms)), SLACK = 0.02;
// How much of the seats is in the window: points all over them, by the camera itself. What is behind something that covers the window does not count.
function seen(v) {
  if (!v.table.visible) return 0; const { x, y, z } = v.work, p = v.at.clone(), low = 1 - (2 * (v.h - v.covered)) / v.h; let n = 0;
  for (const [X, Y, Z] of SEATS) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 3; j++) for (let k = 0; k <= 6; k++) { p.set(x + X[0] + ((X[1] - X[0]) * i) / 6, y + Y[0] + ((Y[1] - Y[0]) * j) / 3, z + Z[0] + ((Z[1] - Z[0]) * k) / 6).project(v.camera); if (Math.abs(p.x) < 1 - SLACK && p.y < 1 - SLACK && p.y > low + SLACK) n++; }
  return n;
}
export async function watch() {
  const c = window.clayhack, m = c.map, g = c.stage; if (!m.box) c.openMap(); for (let i = 0; i < 300 && !m.box; i++) await nap(20); const v = m.view, lead = g.lead; g.lead = () => true; let last = 0, was = null; const out = {}, draw = v.renderer.render; v.renderer.render = () => {};
  const run = (name, secs, each = () => {}) => {
    let shown = 0, frames = 0, jump = 0, zoom = 1; const n = Math.round(secs * 30); for (let i = 0; i < n; i++) { each(i / n, i); v.time += 1 / 30; v.dirty = true; v.tick(1 / 30); frames++; if (v.there > 0.95 && seen(v)) shown++; const { at, one } = v.seen(); if (was) jump = Math.max(jump, was.distanceTo(at) / (one * Math.min(v.w, v.h))); was = at.clone(); if (last) zoom = Math.max(zoom, one / last, last / one); last = one; }
    out[name] = { shown, frames, jump: +jump.toFixed(2), zoom: +zoom.toFixed(2) };
  };
  try {
    v.share(g); g.dial.set(2.3); g.dial.to(v.most); run('open', 2); run('turn', 5, (k, i) => i % 2 || v.spin(0.09)); last = 0; v.study(true, true); run('look low', 2, () => v.spin(0.01, -0.03)); last = 0; v.study(true, true); run('rest', 1);
    m.tower(); run('to the rack', 2); m.study(); run('back', 2); m.tower(); run('half way', 0.6); m.study(); run('and back', 1.5); m.tower(); run('there again', 2); m.choose(0); m.zoom(m.usual()); run('nearer', 1); run('turn it', 1, () => v.spin(0.05)); m.study(); run('back from there', 2);
    v.free(); for (const [x, y] of [[-1, 0], [1, 0], [0, 1], [0, -1]]) run(`in and across ${x} ${y}`, 1.5, (k, i) => { if (i < 12) v.turned(0.94, performance.now()); v.pan(x * 60, y * 60); }); run('out again', 1.5, () => v.zoom(Infinity));
  } finally { v.renderer.render = draw; g.lead = lead; v.dirty = true; }
  return out;
}
