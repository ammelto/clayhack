// What a room (src/view/room.js) is full of, as boxes, and whether any of it is in the way of anything else. For shop.test.js and classroom.test.js.
import * as THREE from 'three';
import { build } from '../src/models/registry.js';

const made = new Map();
export async function boxer() {
  const { FURNITURE, specOf } = await import('../src/view/room.js');
  const model = (t) => { if (t.kept) return new THREE.Mesh(new THREE.BoxGeometry(...t.box).translate(0, t.box[1] / 2, 0)); if (t.make) { const g = new THREE.Group(); for (const [geo, of] of FURNITURE[t.make](t)) if (of !== 'wire') g.add(new THREE.Mesh(geo)); return g; } if (t.sign) return new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, 0.1)); return build(specOf(t)); };
  return (t) => { const key = t.kept ? JSON.stringify(t.box) : t.make || t.sign ? JSON.stringify([t.make, t.sign, t.w, t.d, t.h, t.high, t.boards, t.cells, t.lid, t.r]) : JSON.stringify(specOf(t)); if (!made.has(key)) made.set(key, model(t)); const o = made.get(key).clone(); o.position.set(t.x, t.y, t.z); o.rotation.y = t.turn; o.scale.multiplyScalar(t.size); return new THREE.Box3().setFromObject(o, true); };
}
export const called = (t) => (t.kept ? `the ${t.who}'s game` : '') || t.name || t.statue || t.creature || t.object || t.scenery || t.make || t.sign[0].text;
const seat = (t) => t.name === 'shop-stool';
// Whether two things may share a place: what stands on a table or a rack does with it, a card hangs on the front of its rack, a stool goes under a table, and a cardigan is thrown over a stool.
export function together(t, u) {
  for (const [a, b] of [[t, u], [u, t]]) {
    if (a.make && a.make !== 'lamp' && (b.sign || seat(b) || b.y > a.y && (!b.make || b.make === 'board' || b.make === 'foot'))) return true;
    if (a.statue && b.name === 'shop-shelf-bare' || a.sign && !b.make) return true; if (seat(a) && b.name === 'class-cardigan') return true; if (a.name === 'mini-kiln' && b.name === 'mini-kiln-door') return true;
  } return false;
}
