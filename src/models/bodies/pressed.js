// Somebody squashed where they stand, by degrees: for the moment in which a creature dies. It gives way as squashed.js says clay does, but with no
// finer clay and no new shading, so that it can be made while the game is running.
import * as THREE from 'three';
import { crush, eyesOf } from './squashed.js';

const SAMPLE = 2400;      // how many points are enough to tell how a body gives way
// `model` stands on y = 0 and stays as it was. Returns { model, color, high, press(k), dispose() }: press(0) is as it was, press(1) is flat,
// and color is what most of its clay is.
export function pressed(model, left = 0.3) {
  const g = new THREE.Group(), eyes = eyesOf(model), parts = [], M = new THREE.Matrix4(), N = new THREE.Matrix3(), p = new THREE.Vector3(), c = new THREE.Color(), mix = [0, 0, 0, 0]; model.updateMatrixWorld(true); const home = model.parent ? model.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
  const look = (o) => { if (!o.visible || eyes.includes(o)) return; if (o.isMesh && !o.isInstancedMesh) parts.push(o); o.children.forEach(look); }; look(model);
  const shapes = parts.map((o) => {
    const from = o.geometry, a = from.attributes, shape = new THREE.BufferGeometry(); for (const [k, v] of Object.entries(a)) shape.setAttribute(k, k === 'position' || k === 'normal' ? v.clone() : v); shape.setIndex(from.index); M.multiplyMatrices(home, o.matrixWorld); shape.applyMatrix4(M); N.getNormalMatrix(M);
    if (M.determinant() < 0 && from.index) { const i = [...from.index.array]; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; shape.setIndex(i); }
    const n = a.position.count, col = o.material.vertexColors && a.color, own = o.material.color, step = Math.max(1, Math.floor(n / 300)); if (own) for (let i = 0; i < n; i += step) { c.copy(own); if (col) { c.r *= col.getX(i); c.g *= col.getY(i); c.b *= col.getZ(i); } mix[0] += c.r * step; mix[1] += c.g * step; mix[2] += c.b * step; mix[3] += step; }
    const m = new THREE.Mesh(shape, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; g.add(m); return { shape, a: shape.attributes.position.array.slice(), na: shape.attributes.normal?.array.slice() };
  });
  const all = shapes.reduce((n, s) => n + s.a.length / 3, 0), every = Math.max(1, Math.floor(all / SAMPLE)), points = []; let i = 0; for (const { a } of shapes) for (let k = 0; k < a.length; k += 3) if (i++ % every === 0) points.push([a[k], a[k + 1], a[k + 2]]);
  const { high, warp } = crush(points, left), here = [], q = [0, 0, 0];
  for (const s of shapes) {
    const b = s.b = new Float32Array(s.a.length); for (let k = 0; k < b.length; k += 3) { q[0] = s.a[k]; q[1] = s.a[k + 1]; q[2] = s.a[k + 2]; warp(q, here); b[k] = here[0]; b[k + 1] = Math.max(0, here[1]); b[k + 2] = here[2]; }
    if (s.na) { const at = s.shape.attributes, was = at.position.array; at.position.array = b; s.shape.computeVertexNormals(); s.nb = at.normal.array.slice(); at.position.array = was; at.normal.array.set(s.na); }
  }
  const beads = eyes.map((e) => { const o = e.clone(); M.multiplyMatrices(home, e.matrixWorld).decompose(o.position, o.quaternion, o.scale); const a = o.position.clone(); warp(a.toArray(), here); p.set(here[0] * 1.08, Math.max(0.03, here[1]), here[2] * 1.08); g.add(o); return { o, a, b: p.clone() }; });
  const press = (k) => {
    for (const { shape, a, b, na, nb } of shapes) for (const [to, from, then] of [[shape.attributes.position, a, b], [shape.attributes.normal, na, nb]]) if (then) { const l = to.array; for (let j = 0; j < l.length; j++) l[j] = from[j] + (then[j] - from[j]) * k; to.needsUpdate = true; }
    for (const { o, a, b } of beads) o.position.lerpVectors(a, b, k);
  };
  return { model: g, high, press, color: mix[3] ? c.setRGB(mix[0] / mix[3], mix[1] / mix[3], mix[2] / mix[3]).getHex() : 0xb9b3aa, dispose() { for (const { shape } of shapes) shape.dispose(); } };
}
