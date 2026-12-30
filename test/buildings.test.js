// The buildings and what lies between them (src/models/scenery): they stand flat, nothing of them hangs in the air, and each fits the lot it is put on.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { decor, scenery } from '../src/models/registry.js';
import { BITS, LOTS, STYLES, WILD, WORLDS, workOf } from '../src/view/diorama.js';
import { themeFor } from '../src/view/themes.js';

const made = new Map(), def = (name) => scenery.find((d) => d.name === name) || decor.find((d) => d.name === name);
const model = (name) => { if (!made.has(name)) { const g = def(name).make({}), all = []; g.updateMatrixWorld(true); g.traverse((o) => { if (o.isMesh) all.push(o); }); made.set(name, { g, all, box: new THREE.Box3().setFromObject(g) }); } return made.get(name); };
const reach = ({ g }) => { let r = 0; const v = new THREE.Vector3(); g.traverse((o) => { const a = o.isMesh && o.geometry.attributes.position; for (let i = 0; a && i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld); r = Math.max(r, Math.hypot(v.x, v.z)); } }); return r; };
const tops = new Map(), top = (name) => { if (!tops.has(name)) tops.set(name, model(name).box.max.y); return tops.get(name); };
const lots = Object.entries(LOTS).filter(([n]) => n !== 'pillar').map(([name, l]) => ({ name, l, w: workOf({ name }, themeFor('main', 'Dlvl:3')) }));

describe('the buildings', () => {
  it('has a model for everything the hands put up', () => {
    const want = new Set([...Object.keys(BITS), ...Object.values(WILD).flat(), ...lots.flatMap(({ w }) => [w.base, ...w.parts.map((p) => p.model)])]);
    for (const [kind, styles] of Object.entries(STYLES)) styles.forEach((_, i) => [0, 1].forEach((n) => want.add(`pillar-${kind}-${i}-${n}`)));
    for (const w of Object.values(WORLDS)) for (const n of [...w.homes, ...w.more, ...w.great, w.wonder]) expect(LOTS[n], n).toBeTruthy();
    for (const n of want) expect(def(n), n).toBeTruthy();
  });
  it('stands flat on the slab, and is not heavier than it needs to be', () => {
    for (const { name } of scenery) { const m = model(name), points = m.all.reduce((n, o) => n + o.geometry.attributes.position.count, 0); expect(m.box.min.y, name).toBeLessThan(0.04); expect(m.box.min.y, name).toBeGreaterThan(-0.13); expect(points, name).toBeLessThan(20000); expect(points, name).toBeGreaterThan(200); }
  }, 60000);
  it('leaves nothing hanging in the air', () => {
    // Lumps of clay that touch are one piece, in whatever colour: every one has to reach the slab through the others.
    for (const { name } of scenery) {
      const lumps = []; for (const o of model(name).all) { const geo = o.geometry, n = geo.attributes.position.count, up = Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, ix = geo.index.array, v = new THREE.Vector3(); for (let i = 0; i < ix.length; i += 3) { up[root(ix[i + 1])] = root(ix[i]); up[root(ix[i + 2])] = root(ix[i]); } const by = new Map(); for (const i of new Set(ix)) { const r = root(i); if (!by.has(r)) by.set(r, []); by.get(r).push(v.fromBufferAttribute(geo.attributes.position, i).applyMatrix4(o.matrixWorld).toArray()); } lumps.push(...by.values()); }
      const CELL = 0.05, cells = (l) => new Set(l.flatMap(([x, y, z]) => [-1, 0, 1].flatMap((d) => [`${Math.round(x / CELL) + d},${Math.round(y / CELL)},${Math.round(z / CELL)}`, `${Math.round(x / CELL)},${Math.round(y / CELL) + d},${Math.round(z / CELL)}`, `${Math.round(x / CELL)},${Math.round(y / CELL)},${Math.round(z / CELL) + d}`]))), all = lumps.map((l) => ({ in: cells(l), box: new THREE.Box3().setFromPoints(l.map((p) => new THREE.Vector3(...p))), low: l.reduce((m, p) => Math.min(m, p[1]), 9) }));
      const held = all.filter((l) => l.low < 0.05), left = new Set(all.filter((l) => l.low >= 0.05)); for (let i = 0; i < held.length; i++) for (const l of left) { const h = held[i]; if (!h.box.clone().expandByScalar(0.05).intersectsBox(l.box)) continue; let hit = false; for (const c of l.in) if (h.in.has(c)) { hit = true; break; } if (hit || h.box.containsBox(l.box)) { held.push(l); left.delete(l); } }
      expect([...left].map((l) => l.box.min.toArray().map((v) => +v.toFixed(2))), name).toEqual([]);
    }
  }, 90000);
  it('fits its lot, and each part sits on the one under it', () => {
    for (const { name, l, w } of lots) {
      const parts = [{ model: w.base, big: w.big, x: 0, y: 0, z: 0 }, ...w.parts];
      for (const p of parts) { expect(p.y + top(p.model) * p.big, `${name}: ${p.model} is too tall`).toBeLessThan(l.tall + (/^pond/.test(w.base) ? 0.6 : 0.13)); expect(Math.hypot(p.x, p.z) * (p.x || p.z ? 0.6 : 0) + reach(model(p.model)) * p.big, `${name}: ${p.model} is too wide`).toBeLessThan(l.r + 0.34); }
      for (const p of w.parts.filter((q) => q.y > 0.2)) { const under = parts.filter((q) => q.y < p.y).some((q) => q.y + top(q.model) * q.big > p.y - 0.06); expect(under, `${name}: nothing holds up ${p.model}`).toBe(true); }
    }
  }, 60000);
  it('gives leaves their own clay, so that the diorama can dye them', () => {
    for (const n of ['tree', 'fir', 'bush', 'flowers', 'great-tree']) expect(model(n).all.some(({ material: { color: c } }) => c.g > c.r * 1.05 && c.g > c.b), n).toBe(true);
  });
});
