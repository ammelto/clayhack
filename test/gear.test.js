// Nothing a hero has on comes out through what is worn over it, or is lost just under the face of it. The first and the last rank wear everything, and those between take turns. Each outfit is looked at from all round, a line of sight at a time: the first thing met may not be one that belongs underneath, with the thing worn over it just behind.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { HEROES, SLOT, wearing } from './gear-tools.js';

const BETWEEN = [3, 6, 10, 14, 18, 22, 26], NEAR = 0.004, FAR = 0.06, FEW = 3;      // how far behind it the other is, and how many lines of sight are only the edge of something
const V = (...a) => new THREE.Vector3(...a), p = V(), o = V(), d = V(), ray = new THREE.Ray();
// Everything a line of sight goes into, nearest first.
function meets(list, from, way, far) {
  const out = []; ray.set(from, way);
  for (const c of list) {
    if (c.box.containsPoint(from)) p.copy(from); else if (!ray.intersectBox(c.box, p)) continue;
    const b = c.bounds; let t = p.distanceTo(from) + 1e-4; o.copy(from).applyMatrix4(c.to); d.copy(way).transformDirection(c.to);
    for (let n = 0; n < 160 && t < far; n++) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, e = Math.max(b[0] - x, x - b[3], b[1] - y, y - b[4], b[2] - z, z - b[5]); if (e > 0.004) break;
      const f = Math.max(c.f(x, y, z), e); if (f < 0.0006) { out.push([t, c]); break; } t += Math.max(0.002, f * 0.75);
    }
  }
  return out.sort((a, b) => a[0] - b[0]);
}
const WAYS = [0, 0.7].flatMap((up) => Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI * 2; return V(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)); }));
const HEIGHTS = [0.03, 0.08, 0.13, 0.18, 0.22, 0.26, 0.29, 0.32, 0.36, 0.4, 0.44, 0.48, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.86, 0.92];
function spots(list) {
  const out = HEIGHTS.map((y) => V(0, y, 0));
  for (const side of ['arm-left', 'arm-right']) { const m = list.filter((c) => c.at === side).pop().box.getCenter(V()), root = V(Math.sign(m.x) * 0.13, 0.46, 0); for (const t of [0, 0.25, 0.5, 0.75, 1]) out.push(m.clone().lerp(root, t)); }
  return out;
}

const on = { gloves: 'leather gloves', boots: 'low boots', amulet: 'x' }, OUTFITS = [{ ...on, eyes: 'blindfold' }, { body: 'plate mail', cloak: 'alchemy smock', ...on }, { shirt: 'Hawaiian shirt' }, { shirt: 'T-shirt', cloak: 'leather cloak', amulet: 'x' }];
for (const helmet of ['helm of brilliance', 'orcish helm', 'dwarvish iron helm', 'elven leather helm', 'fedora', 'cornuthaum', 'dented pot']) OUTFITS.push({ helmet, eyes: 'towel' });
for (const body of ['plate mail', 'dwarvish mithril-coat', 'red dragon scale mail', 'chain mail', 'studded leather armor', 'ring mail', 'leather armor', 'leather jacket']) OUTFITS.push({ body, ...on }, { body, cloak: 'leather cloak', ...on }, { body, cloak: 'dwarvish cloak', ...on });
for (const cloak of ['leather cloak', 'alchemy smock', 'dwarvish cloak', 'robe', 'mummy wrapping']) OUTFITS.push({ cloak, ...on });

// Is `a`, seen at `at`, something that belongs under what is worn there? `as` says what a piece is (bodies/person.js): what has it lies on top by right.
function under(worn, names, a, at) {
  if (worn === 'body' || worn === 'shirt') return a.at === 'trunk' && !a.as;
  if (worn === 'amulet') return true;
  if (worn === 'gloves') return a.color !== 0x5b4bb8;      // the Wizard's sleeves are wide enough to go over them
  if (worn === 'boots') return a.at !== 'trunk';           // a robe comes down over them
  if (worn === 'helmet') return at.y > 0.8;                // hair may show below it
  if (worn === 'eyes') return Math.abs(at.y - 0.688) < 0.028 && !(at.z > 0.2 && Math.abs(at.x) < 0.06) && at.z > -0.22;      // not the nose, nor a tail of hair that falls over the knot
  if (a.at !== 'trunk') return false;
  if (names.cloak === 'alchemy smock') return false;       // it is open at the sides and behind
  if (names.cloak === 'robe') return a.bounds[4] > 0.15 && a.as !== 'gear';
  if (names.cloak === 'mummy wrapping') return !a.as;
  return !(at.z > 0 && Math.abs(at.x) < 0.05 + 0.62 * at.z);      // a cloak is open in front
}

it.each(HEROES)('nothing comes out through what a %s wears', (role) => {
  const bad = [];
  for (const [i, names] of OUTFITS.entries()) for (const level of [1, 30, BETWEEN[i % 7]]) {
    const list = wearing(role, level, names), seen = new Map(), lost = new Map();
    for (const s of spots(list)) for (const w of WAYS) {
      const way = w.clone().negate(), from = s.clone().addScaledVector(w, 1.2), hits = meets(list, from, way, 1.6); if (hits.length < 2) continue;
      const [t, a] = hits[0];
      for (const [u, c] of hits) if (c.as === 'kit' && (u === t || (u - t < 0.02 && SLOT.get(a.color) === 'body'))) { const n = lost.get(c) || [0, 0]; n[u === t ? 0 : 1]++; lost.set(c, n); }
      if (SLOT.has(a.color) || a.at === 'held' || a.as === 'on') continue;
      const at = from.addScaledVector(way, t), over = hits.slice(1).find(([u, b]) => u - t >= NEAR && u - t <= FAR && b.at === a.at && SLOT.has(b.color) && under(SLOT.get(b.color), names, a, at)); if (!over) continue;
      const what = `${a.as || 'their own'} ${a.color.toString(16)} (${a.at}) through ${names[SLOT.get(over[1].color)]}`; seen.set(what, [...(seen.get(what) || []), at.toArray().map((v) => v.toFixed(2)).join(' ')]);
    }
    for (const [c, [out, in_]] of lost) if (in_ > 20 && in_ > out) bad.push(`${level} ${Object.values(names)}: ${c.color.toString(16)} is lost in what they wear, ${in_} times of ${in_ + out}`);
    for (const [what, at] of seen) if (at.length > FEW) bad.push(`${level} ${Object.values(names)}: ${what}, ${at.length} times, first at ${at[0]}`);
  }
  expect(bad).toEqual([]);
}, 120000);
