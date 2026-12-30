// What the two tests of the heroes' gear share: a hero in given clothes as shapes that were never sculpted, so that each piece can still be asked how far off a point is.
import * as THREE from 'three';
import * as kit from 'claymation/kit';
import { seen } from '../src/models/bodies/outfit.js';
import { unsculpted } from '../src/models/form/figure.js';
import { RACES } from '../src/models/bodies/kin.js';
import { everyone, roleOf } from '../src/game/roles.js';
import { creatures } from '../src/models/registry.js';
export const HEROES = ['archeologist', 'barbarian', 'cave dweller', 'healer', 'knight', 'monk', 'cleric', 'rogue', 'ranger', 'samurai', 'tourist', 'valkyrie', 'wizard'];
const TINTS = { helmet: 0x010101, cloak: 0x020202, body: 0x030303, amulet: 0x040404, eyes: 0x050505, shirt: 0x060606, gloves: 0x070707, boots: 0x080808 };
export const SLOT = new Map(Object.entries(TINTS).map(([k, v]) => [v, k]));
// Every race and gender of every role, each with one of the alignments that go with it: [what to call them, role, kin].
export const BORN = [...new Map(everyone().map(({ role, ...kin }, i) => [`${kin.race} ${kin.gender} ${roleOf(role).model}`, [roleOf(role).model, kin]]))].map(([name, [model, kin]]) => [name, model, kin]);
// A height on a human, on somebody of another race, and back again.
const made = (kin) => ({ size: 1, tall: 1, big: 1, ...RACES[kin?.race] }), NECK = 0.475;
export const onKin = (y, kin) => { const { size, tall, big } = made(kin); return size * (y < NECK ? y * tall : NECK * tall + (y - NECK) * big); };
export const offKin = (y, kin) => { const { size, tall, big } = made(kin), u = y / size; return u < NECK * tall ? u / tall : NECK + (u - NECK * tall) / big; };
export function wearing(role, level, names, kin) {
  const wears = names && seen(Object.fromEntries(Object.entries(names).map(([slot, name]) => [slot, { name, color: 7, tint: TINTS[slot] }]))), list = [];
  const g = unsculpted(() => creatures.find((d) => [].concat(d.name).includes(role)).make({ THREE, kit, sd: kit.sd, op: kit.op, wears }, { color: 0xffffff, level, kin })); g.updateMatrixWorld(true);
  g.traverse((o) => { if (!o.clay) return; let at = 'trunk', held; for (let p = o; p; p = p.parent) { if (/^(weapon|shield|off)$/.test(p.name)) { at = 'held'; held = p.name; break; } if (/^(arm|foot|leg|head)/.test(p.name)) { at = p.name; break; } } const { bounds: b } = o.clay; list.push({ ...o.clay, at, held, to: o.matrixWorld.clone().invert(), box: new THREE.Box3(new THREE.Vector3(...b.slice(0, 3)), new THREE.Vector3(...b.slice(3))).applyMatrix4(o.matrixWorld) }); });
  list.hands = Object.fromEntries(['weapon', 'shield', 'off'].map((n) => [n, g.getObjectByName(n)?.matrixWorld.clone()])); return list;
}
// Where a line first meets each piece: [{ color, at }], the nearest first.
const p = new THREE.Vector3(), ray = new THREE.Ray();
export function meets(list, from, way, far = 2) {
  const out = []; ray.set(new THREE.Vector3(...from), new THREE.Vector3(...way).normalize());
  for (const c of list) {
    if (!ray.intersectBox(c.box, p) && !c.box.containsPoint(ray.origin)) continue; const b = c.bounds;
    for (let t = c.box.containsPoint(ray.origin) ? 0 : p.distanceTo(ray.origin); t < far;) { ray.at(t, p); if (!c.box.containsPoint(p) && t > 0 && ray.direction.dot(c.box.getCenter(new THREE.Vector3()).sub(p)) < 0) break; p.applyMatrix4(c.to); const d = Math.max(c.f(p.x, p.y, p.z), b[0] - p.x, p.x - b[3], b[1] - p.y, p.y - b[4], b[2] - p.z, p.z - b[5]); if (d < 0.0005) { out.push({ color: c.color, at: t, c }); break; } t += Math.max(0.0015, d * 0.7); }
  }
  return out.sort((a, b) => a.at - b.at);
}
