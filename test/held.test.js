// Whatever a hero holds, their own or found, keeps clear of their body, clothes and hat, and no fist comes out through the front of a shield.
import { expect, it } from 'vitest';
import * as THREE from 'three';
import tables from '../src/data/tables.json';
import { BORN, HEROES, wearing } from './gear-tools.js';
import { build } from '../src/models/registry.js';
import { CLASS_NAMES } from '../src/protocol.js';
import { clear } from '../src/view/hands.js';

const DEEP = 0.015, V = (...a) => new THREE.Vector3(...a);
// The points of each thing as it lies in a hand (hands.js).
const things = tables.objects.filter(([n, c]) => (CLASS_NAMES[c] === 'weapon' || (CLASS_NAMES[c] === 'armor' && /shield/.test(n))) && !/^generic/.test(n)).map(([name, c, color]) => {
  const cls = CLASS_NAMES[c], m = build({ kind: 'object', name, cls, color }), shield = cls === 'armor', turned = new THREE.Group(), g = new THREE.Group(); m.rotation.y = -(m.userData.yaw || 0); turned.add(m); if (m.userData.flat) turned.rotation.x = shield ? Math.PI / 2 : -Math.PI / 2;
  turned.scale.setScalar(shield ? 0.62 : 0.8); if (!shield) { turned.position.y = m.userData.flat ? 0.16 : -0.05; clear(turned); } g.add(turned); g.updateMatrixWorld(true);
  const pts = []; g.traverse((o) => { const a = o.isMesh && o.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i += 4) pts.push(V().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); });
  return { name, slot: shield ? 'shield' : 'weapon', pts };
});
// Points on the surface of a piece, where it stands.
function skin(c, step = 0.012) { const [a, b, d, e, f, g] = c.bounds, pts = [], back = c.to.clone().invert(); for (let x = a; x <= e; x += step) for (let y = b; y <= f; y += step) for (let z = d; z <= g; z += step) if (Math.abs(c.f(x, y, z)) < step * 0.6) pts.push(V(x, y, z).applyMatrix4(back)); return pts; }
const WEAR = [{}, { body: 'plate mail', helmet: 'cornuthaum', gloves: 'leather gloves' }, { cloak: 'leather cloak', helmet: 'fedora' }, { cloak: 'robe', helmet: 'orcish helm' }];

function digs(role, levels, sets, kin) {
  const bad = [], q = V();
  for (const level of levels) for (const names of sets) {
    const list = wearing(role, level, names, kin), body = list.filter((c) => c.at !== 'held' && !/^arm/.test(c.at)), fist = list.filter((c) => c.at === 'arm-left').flatMap((c) => skin(c)), who = `${level} ${Object.values(names)}`;
    const own = list.filter((c) => c.at === 'held').map((c) => ({ name: `own ${c.held} ${c.color.toString(16)}`, slot: c.held, pts: skin(c).map((p) => p.applyMatrix4(list.hands[c.held].clone().invert())) }));
    for (const { name, slot, pts } of [...things, ...own]) {
      const to = list.hands[slot]; let deep = 0, what;
      for (const p of pts) for (const c of body) { q.copy(p).applyMatrix4(to); if (!c.box.containsPoint(q)) continue; const at = q.toArray().map((v) => v.toFixed(2)); q.applyMatrix4(c.to); const d = c.f(q.x, q.y, q.z); if (d < deep) { deep = d; what = `${c.color.toString(16)} ${c.at} at ${at}`; } if (d < 0) break; }
      if (deep < -DEEP) bad.push(`${who}: ${name} ${deep.toFixed(3)} into ${what}`);
    }
    const shields = things.filter((t) => t.slot === 'shield'), mine = own.filter((t) => t.slot === 'shield').flatMap((t) => t.pts), into = list.hands.shield.clone().invert(), knuckles = fist.map((p) => p.applyMatrix4(into)).filter((p) => p.z > 0);
    for (const { name, pts } of [...shields, ...(mine.length ? [{ name: 'own shield', pts: mine }] : [])]) {
      let out = 0; for (const k of knuckles) { let front = -9; for (const p of pts) if (Math.abs(p.x - k.x) < 0.02 && Math.abs(p.y - k.y) < 0.02 && p.z > front) front = p.z; if (front > -9) out = Math.max(out, k.z - front); }
      if (out > 0.002) bad.push(`${who}: the fist is ${out.toFixed(3)} through ${name}`);
    }
  }
  return bad;
}
it.each(HEROES)('nothing a %s holds goes into them', (role) => { expect(digs(role, [1, 3, 6, 10, 14, 18, 22, 26, 30], WEAR)).toEqual([]); }, 120000);
it.each(BORN)('nothing a %s holds goes into them', (name, role, kin) => { expect(digs(role, [1, 14, 30], WEAR.slice(0, 2), kin)).toEqual([]); }, 120000);
