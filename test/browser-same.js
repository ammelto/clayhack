// Whether two ways to draw the same moment give the same picture: const s = await import('/test/browser-same.js'); await s.lens(). Nothing moves meanwhile.
import { clayLens as kits } from 'claymation/post';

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
