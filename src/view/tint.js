// A copy of a model in a colour the player chose with NetHack's own options (glyph:G_newt/255-0-0). Light and shade stay as they
// were, and so do eyes, teeth and anything else that is nearly black or white, unless there is hardly anything else.
import * as THREE from 'three';

const A = { h: 0, s: 0, l: 0 }, B = { h: 0, s: 0, l: 0 }, C = new THREE.Color(), RGB = THREE.SRGBColorSpace, painted = new WeakMap();
const plain = (l) => l > 0.16 && l < 0.93, level = (c) => c.getHSL(A, RGB).l;
const shade = (c, want, l, mid) => { want.getHSL(B, RGB); return c.setHSL(B.h, B.s, Math.min(0.95, Math.max(0.05, B.l * (0.55 + 0.45 * l / (mid || 1)))), RGB); };
// Sculpted bodies carry their colours in the clay itself, one for each point; small parts have one colour each.
const baked = (m) => m.material.vertexColors && m.geometry.attributes.color && level(m.material.color) > 0.98;
export function tint(o, rgb) {
  if (rgb === null || rgb === undefined) return o; const want = new THREE.Color(rgb), parts = [];
  o.traverse((m) => { if (m.isMesh && m.material?.color) parts.push({ m, baked: baked(m), l: level(m.material.color) }); });
  const bodies = parts.filter((p) => p.baked), bits = parts.filter((p) => !p.baked), some = bits.filter((p) => plain(p.l));
  for (const { m } of bodies) m.geometry = repaint(m.geometry, want);
  const list = some.length || bodies.length ? some : bits, mid = list.reduce((n, p) => n + p.l / list.length, 0);
  for (const { m, l } of list) {
    const from = m.material, c = from.clone(); c.onBeforeCompile = from.onBeforeCompile; c.customProgramCacheKey = from.customProgramCacheKey;
    shade(c.color, want, l, mid); if (from.emissive?.getHex()) c.emissive = c.color.clone().multiplyScalar(0.5); m.material = c;
  }
  return o;
}
// The same shape with other colours. Kept, so that a crowd of one creature shares it.
function repaint(shape, want) {
  let kept = painted.get(shape); if (!kept) painted.set(shape, kept = new Map()); const key = want.getHex(); if (kept.has(key)) return kept.get(key);
  const from = shape.attributes.color, n = from.count, ls = new Float32Array(n); let mid = 0, count = 0, all = 0;
  for (let i = 0; i < n; i++) { const l = ls[i] = level(C.fromBufferAttribute(from, i)); all += l / n; if (plain(l)) { mid += l; count++; } }
  const every = count < n * 0.2, middle = every ? all : mid / count, to = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { C.fromBufferAttribute(from, i); if (every || plain(ls[i])) shade(C, want, ls[i], middle); C.toArray(to, i * 3); }
  const g = new THREE.BufferGeometry(); g.index = shape.index; for (const [k, a] of Object.entries(shape.attributes)) g.setAttribute(k, k === 'color' ? new THREE.BufferAttribute(to, 3) : a);
  g.morphAttributes = shape.morphAttributes; g.groups = shape.groups; g.boundingBox = shape.boundingBox; g.boundingSphere = shape.boundingSphere; g.userData = shape.userData; kept.set(key, g); return g;
}
