// Whether two ways to draw the same moment give the same picture: const s = await import('/test/browser-same.js'); await s.lens(). Nothing moves meanwhile.
import { clayLens as kits } from 'claymation/post';
import { seen as seenAs } from '../src/models/form/lighter.js';
import { build } from '../src/models/registry.js';
import { patch } from '../src/view/slab.js';

const stage = () => window.clayhack.stage;
function copy(draw) { const from = stage().renderer.domElement, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = from.width; c.height = from.height; draw(); x.drawImage(from, 0, 0); return x.getImageData(0, 0, c.width, c.height); }
// How far two pictures are apart: the most any colour of any dot differs, of 255, the mean, and how many dots in a million differ by more than 2 and by more than 8.
export function apart(a, b) { let most = 0, sum = 0, few = 0, far = 0; const n = a.data.length; for (let i = 0; i < n; i += 4) { let d = 0; for (let k = 0; k < 3; k++) { const e = Math.abs(a.data[i + k] - b.data[i + k]); sum += e; if (e > d) d = e; } if (d > most) most = d; if (d > 2) few++; if (d > 8) far++; } return { most, mean: +((sum / n) * 4 / 3).toFixed(4), over2: Math.round((few / n) * 4e6), over8: Math.round((far / n) * 4e6), dots: n / 4 }; }
export function still(f) { const s = stage(), { hidden } = s; s.hidden = () => true; const back = () => { s.hidden = hidden; s.dirty = true; }; let out; try { out = f(s); } catch (e) { back(); throw e; } if (out?.then) return out.finally(back); back(); return out; }
export const picture = () => { const s = stage(); return copy(() => { s.renderer.shadowMap.needsUpdate = true; s.lens.render(s.frame); }); };
// What this moment takes to draw, in milliseconds, with the card waited for.
export function cost(render, times = 30) { const gl = stage().renderer.getContext(), dot = new Uint8Array(4), all = []; for (let i = 0; i < times; i++) { const t = performance.now(); render(); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); all.push(performance.now() - t); } all.sort((a, b) => a - b); return +all[times >> 1].toFixed(2); }
// The lens of the game (src/view/lens.js) against that of the clay kit.
export const lens = () => still((s) => {
  const { lens: own, renderer: r } = s, P = own.composer.passes, old = kits(r, P[0].scene, P[0].camera), u = (n) => P[n].uniforms, k = P.length; old.composer.passes[0] = P[0]; P.slice(1, k - 4).forEach((p, i) => old.composer.insertPass(p, i + 1));
  old.set({ focus: u(k - 4).uFocus.value, band: u(k - 4).uBand.value, blur: u(k - 4).uBlur.value, vignette: u(k - 1).uVignette.value, grain: u(k - 1).uGrain.value }); r.shadowMap.needsUpdate = false;
  const a = copy(() => old.render(s.frame)), b = copy(() => own.render(s.frame)), again = copy(() => own.render(s.frame)), was = [], now = []; for (let i = 0; i < 3; i++) { was.push(cost(() => old.render(s.frame), 12)); now.push(cost(() => own.render(s.frame), 12)); }
  const out = { apart: apart(a, b), itself: apart(b, again), was, now, dream: P[2].enabled, blur: u(k - 4).uBlur.value, size: [a.width, a.height] }; old.composer.dispose(); return out;
});

// Everything that stands on a level as it is drawn, and with all the triangles it has up close. A tile has already been thinned a little by then (src/models/form/thin.js): thin() is for that.
export const less = () => still((s) => {
  const T = window.clayhack.terrain, grounds = [T.ground, T.kept?.ground].filter(Boolean), seen = () => { s.renderer.shadowMap.needsUpdate = true; s.lens.render(s.frame); };
  const count = () => { const { info } = s.renderer; info.autoReset = false; info.reset(); seen(); info.autoReset = true; return info.render.triangles; }, near = () => { for (const g of grounds) { for (const t of g.all) t.seen(1e9); for (const o of g.group.children) if (!o.isInstancedMesh && o !== g.slab.root) seenAs(o, 1e9); g.slab.seen(1e9); } };
  const a = picture(), few = count(), quick = cost(seen, 14), kinds = [0, 0, 0]; for (const t of grounds.flatMap((g) => g.all)) if (t.mesh.visible) kinds[t.shapes.indexOf(t.mesh.geometry)]++; near(); const b = picture(), many = count(), slow = cost(seen, 14); for (const g of grounds) T.suit(g);
  return { apart: apart(a, b), few, many, quick, slow, kinds, pictures: [a, b] };
});
// The same, on the way from one level to another, so many milliseconds after it began.
export const shot = (after, what = less) => new Promise((ok) => { const s = stage(), { lens } = s, draw = lens.render; let t0 = null; lens.render = function (f) { draw.call(this, f); if (!s.shot) return; t0 ??= performance.now(); if (performance.now() - t0 < after) return; lens.render = draw; ok(what()); }; });
// The slab alone, its fine patches in so many pieces a side, against as they are up close.
export const slabs = (list) => still(() => { const T = window.clayhack.terrain, all = [T.ground, T.kept?.ground].filter(Boolean).map((g) => g.slab), put = (g) => { for (const s of all) s.fine.geometry = g; }; put(all[0].sharp); const b = picture(), out = {}; for (const n of list) { put(patch(n)); out[n] = apart(picture(), b); } for (const s of all) s.fine.geometry = s.afar || s.sharp; return out; });
// The tiles in the picture as the worker thinned them, against the same ones as they were sculpted, which are made here for it.
const whole = new Map(); export const thin = () => still((s) => {
  const { tiles } = window.clayhack.terrain, list = [...tiles].filter(([, t]) => t.mesh.visible && t.shapes.length > 1), now = list.map(([, t]) => t.mesh.geometry), a = picture(); let few = 0, many = 0;
  for (const [key, t] of list) { const name = key.slice(0, key.lastIndexOf('|')), [sym, variant, ...form] = name.split(':'); if (!whole.has(name)) build({ kind: 'terrain', sym, color: 7, variant: +variant, form: form.join(':') || undefined }).traverse((o) => { if (o.isMesh && !whole.has(name)) whole.set(name, o.geometry); }); few += (t.mesh.geometry.index.count / 3) * t.mesh.count; many += (whole.get(name).index.count / 3) * t.mesh.count; t.mesh.geometry = whole.get(name); }
  const b = picture(); list.forEach(([, t], i) => { t.mesh.geometry = now[i]; }); return { apart: apart(a, b), few, many, tiles: list.length, pictures: [a, b] };
});
