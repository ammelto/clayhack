// The icons on the bench as they are worked, pose by pose, for looking at in the real page: const w = await import('/test/browser-work.js'); w.poses(...) lays small pictures side by side over the page.
import { nap } from './browser-ways.js';
// view: what draws (the bench, the bag). act(): what sets it going. n: how many poses of a twelfth of a second. cut: { x, y, w, h } of its canvas, as shares of it. Its clock is turned by hand, so it is right however slowly the page is drawn.
export async function poses(view, act, n, { cut = { x: 0, y: 0, w: 1, h: 1 }, wide = 300, rows = 4, keep = false, paper = '#4a4058', mid = null, at = -1 } = {}) {
  const c = view.canvas, all = [], shot = () => { view.dirty = true; view.tick(); const o = document.createElement('canvas'), W = cut.w * c.width, H = cut.h * c.height; o.width = wide; o.height = Math.round((wide * H) / W); const x = o.getContext('2d'); x.fillStyle = paper; x.fillRect(0, 0, o.width, o.height); const [, sx = 0, sy = 0] = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(c.style.transform)?.map(Number) || [], k = wide / (cut.w * c.clientWidth); x.drawImage(c, cut.x * c.width, cut.y * c.height, W, H, sx * k, sy * k, o.width, o.height); return o; };
  view.start = () => {}; view.on = false; view.showing = false; await act(); const times = [];
  for (let i = 0; i < n; i++) { if (i === at) mid(); view.on = false; view.time += 1 / 12; const t = performance.now(); view.dirty = true; view.tick(); times.push(+(performance.now() - t).toFixed(1)); all.push(shot()); await nap(0); }
  delete view.start; if (c.isConnected) view.start();
  const old = document.getElementById('film'); if (!keep) old?.remove(); const box = (keep && old) || document.body.appendChild(document.createElement('div')); box.id = 'film'; box.style.cssText = `position:fixed;inset:0;z-index:99999;background:#111;display:grid;grid-template-columns:repeat(${rows},1fr);align-content:start;gap:3px;overflow:hidden`; for (const o of all) { o.style.width = '100%'; box.append(o); }
  return times;
}
export const clear = () => document.getElementById('film')?.remove();
// One icon as it is in many states, side by side, once it lies still: w.icons('kick', [[{ by: 'low' }]]), w.icons('bag', [[{ stage: 3 }, true]]), w.icons('fire', [[{ by: 'dart', count: 4 }]]). Each is what the bench is told, and whether what it opens is open.
export async function icons(id, states, { wide = 110, keep = false } = {}) {
  const v = window.clayBench.view, e = v.items.get(id), c = v.canvas, k = c.width / c.clientWidth, u = v.unit * k, W = 2 * e.s * u, H = 3.5 * e.s * u, old = document.getElementById('film'); if (!keep) old?.remove(); const box = (keep && old) || document.body.appendChild(document.createElement('div')); box.id = 'film'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;flex-wrap:wrap;align-content:start;align-items:start;gap:3px';
  const tell = id === 'fire' ? 'holds' : 'shows', own = v[tell]; for (const n of ['holds', 'shows', 'opens']) v[n] = () => {}; v.start = () => {};      // the game goes on telling the bench how things are
  try { for (const [load, open = false] of states) {
    own.call(v, id, load); for (let i = 0; i < 100 && e.sign !== `${v.loads[id]?.by || ''}:${v.loads[id]?.stage || 0}`; i++) await nap(50); Object.getPrototypeOf(v).opens.call(v, id, open); v.on = false; for (let i = 0; i < 24; i++) { v.time += 1 / 12; v.dirty = true; v.tick(); }
    const o = document.createElement('canvas'), x = o.getContext('2d'); o.width = W; o.height = H; Object.assign(o.style, { width: `${wide}px`, height: `${(wide * H) / W}px` }); x.fillStyle = '#4a4058'; x.fillRect(0, 0, W, H); x.drawImage(c, (e.x + v.p.left + 0.4 - e.s) * u, (v.p.top + 0.4 - e.y - 0.6 * e.s) * u, W, H, 0, 0, W, H); box.append(o);
  } } finally { for (const n of ['holds', 'shows', 'opens', 'start']) delete v[n]; v.start(); } return states.length;
}
