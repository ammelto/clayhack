// Clay on the bench and in the menus as it is worked, pose by pose, for looking at in the real page: const w = await import('/test/browser-work.js'); w.poses(...) lays small pictures side by side over the page.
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
// The bag, as it is opened (on) or shut: what sets it going, for poses().
export const bag = (on) => async () => { const g = window.clayhack, b = g.bag, done = () => (on ? b.view.steps.to > 0 && b.view.steps.k < b.view.steps.to : b.view.steps.to === 0); if (on) g.press('i'); else if (b.box) b.cancel(); else b.away(); for (let i = 0; i < 100 && !done(); i++) await nap(20); };
export const clear = () => document.getElementById('film')?.remove();
// Leaves the whole page as it is so many poses on, for a picture of all of it. hold(view, null) lets it go on.
export function hold(view, n) { if (n === null) { delete view.start; view.start(); return; } view.start = () => {}; view.on = false; for (let i = 0; i < n; i++) { view.time += 1 / 12; view.dirty = true; view.tick(); } return view.steps.k; }
// Whether the bag is exactly as it was made, with nothing left of the work on it. from: what exact() said before it was worked, if that is to be compared.
export function exact(from = null) {
  const v = window.clayhack.bag.view, mine = []; v.cloth.traverse((o) => { if (o.isMesh) mine.push(o.geometry); }); const all = [...v.items.values(), ...v.fixed], is = (g) => g.scale.x === 1 && g.scale.y === 1 && !g.position.y;
  return { mine, same: !from || (mine.length === from.mine.length && mine.every((g, i) => g === from.mine[i])), ok: !v.held && is(v.stuff) && is(v.lining) && !v.canvas.style.transform && all.every((i) => !i.grip && !i.arms && i.g.visible) && v.lining.children.every((o) => o.visible && Math.abs(o.position.z - 0.05) < 1e-6), k: v.steps.k, to: v.steps.to, drawing: !!v.on };
}
