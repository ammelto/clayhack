// The finished pieces that stand on a shelf (whoops.js): what was made of them in the end (keepsake.js) comes out of the browser's store when a room wants it, and is clay again. Each is fetched once, and stays as long as it is out.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { bisque, dip } from './sculpture/glaze.js';

const have = new Map(), mine = new Map(); let from = async () => null, skins = null;
// load(id) gives a Keepsake, or null (storage.js). Who it is, is only known to main.js.
export const comesFrom = (load) => { from = load; };
const stuff = () => (skins ||= [bisque(clay(0xffffff, { vertexColors: true, scale: 14, prints: 0.5, detail: 0.5, shine: 0.25, boil: 0 })), dip(clay(0xffffff, { vertexColors: true, scale: 14, prints: 0.1, detail: 0.25, boil: 0 }), 'liquid')]);
export function geometryOf({ size: [w, h, d], position, normal, color, index, wet }) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(position, (v, i) => (i % 3 === 0 ? (v / 65535 - 0.5) * w : i % 3 === 1 ? (v / 65535) * h : (v / 65535 - 0.5) * d)), 3)); g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true)); g.setAttribute('color', new THREE.BufferAttribute(color, 3, true)); g.setIndex(new THREE.BufferAttribute(index, 1));
  const dry = index.length - wet; g.addGroup(0, dry, 0); if (wet) g.addGroup(dry, wet, 1); return g;
}
// One that has just been made need not be fetched, and is there as long as the page is, also where the browser keeps nothing.
export const fresh = (id, piece) => { mine.set(id, piece); };
// A mesh of it, or null if there is nothing left of it. The geometry belongs to all who ask.
export async function kept(id) {
  if (!have.has(id)) have.set(id, Promise.resolve(mine.get(id) ?? from(id)).then((k) => k && geometryOf(k)).catch(() => null)); const g = await have.get(id); return g && new THREE.Mesh(g, stuff());
}
// What is not out any more takes up no room.
export function drop(id) { const g = have.get(id); have.delete(id); g?.then((o) => o?.dispose()); }
export function only(ids) { for (const id of [...have.keys()]) if (!ids.includes(id)) drop(id); }
