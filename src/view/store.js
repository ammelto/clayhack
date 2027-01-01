// The storeroom, through the wall to the left of the stand: everything that ever came out of the kiln and is not on that, on shelves as long as it takes, the newest first. See agents 41.02.
// `hall0` is the shelf that is nearest to the stand, and the next ones are further to the left. Only those round the one that is looked at are out of the browser's store, as there may be many of them.
import * as THREE from 'three';
import { isShed } from '../game/venue.js';
import { kept, drop } from './keeps.js';
import { plaque, wipe } from './plaque.js';
import { lookOf } from './places.js';
import { Room } from './room.js';
import { WALL, labelOf, lying, older } from './whoops.js';

export const BAY = { w: 8.8, d: 3.2, high: 8.3, boards: [1.25, 3.05, 4.85, 6.65] }, PITCH = 9.5;
const FILLED = [2, 1, 3, 0], INNER = BAY.w / 2 - 0.25, GAP = 0.45, EDGE = 3.6, WALLED = 0.6, PIER = 4.2;      // FILLED: which board comes first. EDGE: from the wall to the first of the shelves, where the list hangs. WALLED: how thick the wall between it and the workshop is, and PIER: how much of that there is, as the rest would be in the way of whoever comes along
// How high there is room over a board, up to what the next one lies on.
const roof = (b) => (b + 1 < BAY.boards.length ? BAY.boards[b + 1] - BAY.boards[b] - 0.46 : Infinity), wide = (o) => Math.max(o.w, 1.5);      // wide: with its label, which may be wider than it is

// Where each of them is: [{ p, bay, x, y, z, turn, size, roof }], x from the middle of its shelf and z from the wall. From the right to the left, as one comes from there. What is deeper than the board looks out over the front of it, as long as it stands safely.
export function stored(pieces) {
  const out = []; let bay = 0, free = new Map(FILLED.map((b) => [b, INNER]));
  for (const p of older(pieces)) {
    const o = lying(p.size), w = Math.min(wide(o), 2 * INNER), fits = () => FILLED.find((b) => o.h < roof(b) && free.get(b) - w >= -INNER - 1e-6); let b = fits(); if (b === undefined) { bay++; free = new Map(FILLED.map((n) => [n, INNER])); b = fits(); }
    out.push({ p, bay, x: free.get(b) - w / 2, y: BAY.boards[b], z: WALL + Math.max(o.d, BAY.d) / 2, turn: o.turn, size: o, roof: roof(b) }); free.set(b, free.get(b) - w - GAP);
  } return out;
}
const middle = (edge, bay) => edge - EDGE - BAY.w / 2 - PITCH * bay, edgeOf = (x0) => x0 - WALLED;
// The room round them. x0: the wall it is behind. scores: the best games, as NetHack has them (game/scores.js). There is always room for more.
export function storeOf(step, x0, pieces, scores = []) {
  const x1 = edgeOf(x0), bays = Math.max(2, (stored(pieces).at(-1)?.bay ?? 0) + 1), shed = isShed(step), look = lookOf(step), left = middle(x1, bays - 1) - BAY.w / 2 - 5.4, things = [], put = (o, ...walls) => things.push({ y: 0, turn: 0, size: 1, walls, ...o });
  for (let i = 0; i < bays; i++) { const x = middle(x1, i); put({ ...(look?.rack || { make: shed ? 'planks' : 'rack' }), x, z: WALL + BAY.d / 2, ...BAY, goes: `hall${i}` }, 'back'); if (shed) put({ make: 'bulb', x: x + 1.2, y: 9.6, z: 5.6, shade: step > 2 }); }
  if (scores.length) { put({ sign: [{ text: 'HIGH SCORES', head: true }, ...scores.slice(0, 6).map((s, i) => ({ text: `${i + 1}. ${s.points.toLocaleString('en')} ${s.name}` }))], x: x1 - 1.35, y: 5.3, z: 0.1, w: 2.1, h: 2.6, tilt: 0.02, big: 0.26, goes: 'scores' }, 'back'); }
  put({ name: 'shop-bags', x: left + 2.3, z: 1.9, turn: 0.1, size: 0.9 }, 'back'); put({ make: 'crate', x: x1 - 1.4, z: 1.4, w: 2, d: 1.9, high: 1.9, turn: -0.06 }, 'back');
  put({ make: 'pier', x: x1 + WALLED / 2, z: PIER / 2, w: WALLED - 0.04, d: PIER, high: 21, of: shed ? 'worn' : { tent: 'cloth', museum: 'oak', hall: 'marble' }[look?.built] || 'white' });
  return { x0: left, x1, ends: [12, 0], y0: 0, y1: 21, z0: 0, z1: 17, things, ...(shed ? { built: 'planks', gaps: 0.2 } : look && { built: look.built }) };
}

export class Store {
  // into: the scene of the workshop. changed(): something more is there.
  constructor(into, changed) { Object.assign(this, { changed, room: new Room(changed), out: new Map(), slots: [], key: null }); this.g = new THREE.Group(); into.add(this.room.g, this.g); }
  get bays() { return this.room.room.things.filter((t) => t.make === 'rack' || t.make === 'planks').length; }
  raise(step, x0, pieces, scores) {
    const key = JSON.stringify([step, x0, older(pieces).map((p) => p.id), scores]); if (key === this.key) return; this.clear(); this.key = key; this.edge = edgeOf(x0);
    this.slots = stored(pieces).map((s) => { const x = middle(this.edge, s.bay) + s.x, { w, h, d } = s.size; return { ...s, x, box: new THREE.Box3(new THREE.Vector3(x - w / 2, s.y - 0.5, s.z - d / 2), new THREE.Vector3(x + w / 2, s.y + h, Math.max(s.z + d / 2, WALL + BAY.d))) }; }); this.room.raise(storeOf(step, x0, pieces, scores));
  }
  // Have all that is near this shelf there, and put away what is not.
  near(bay) {
    for (const s of this.slots) {
      const on = Math.abs(s.bay - bay) < 2, have = this.out.get(s.p.id); if (on === !!have) continue;
      if (!on) { this.out.delete(s.p.id); have.removeFromParent(); wipe(have); drop(s.p.id); continue; }
      const g = new THREE.Group(), label = plaque(labelOf(s.p), 1.3, 0.5, { paper: '#f7f1e0', size: 0.13, align: 'center', middle: true, fine: 220 }); this.out.set(s.p.id, g); g.position.set(s.x, s.y, 0); label.position.set(0, -0.3, WALL + BAY.d + 0.16); label.rotation.z = 0.03 * Math.sin(s.x * 5); g.add(label); this.g.add(g);
      kept(s.p.id).then((o) => { if (!o || this.out.get(s.p.id) !== g) return; o.position.z = s.z; o.rotation.y = s.turn; o.castShadow = o.receiveShadow = true; g.add(o); this.changed(); });
    } this.changed();
  }
  slot(id) { return this.slots.find((s) => s.p.id === id) || null; }
  // What a ray meets there first: { far, what }.
  hit(ray, mid) {
    let far = Infinity, what = null; const look = (box, name) => { const d = ray.intersectBox(box, mid)?.distanceTo(ray.origin) ?? Infinity; if (d < far) { far = d; what = name; } }; for (const s of this.slots) look(s.box, `piece:${s.p.id}`); if (what) return { far, what };
    for (const [o, , t] of this.room.things) if (t.goes) look((o.userData.around ||= new THREE.Box3().setFromObject(o)), t.goes); return { far, what };
  }
  // All there is to see of a shelf, from corner to corner, and with the first of them the list beside it.
  bay(i) { const x = middle(this.edge, i), w = BAY.w / 2 + 0.3; return { lo: [x - w, 0.3, WALL], hi: [i ? x + w : this.edge - 0.15, 8.5, WALL + BAY.d], yaw: 0, tilt: 0.06 }; }
  face(eye) { if (!this.key) return; this.room.face(eye); this.room.walls.get('right').visible = false; }
  clear() { for (const [id, g] of this.out) { g.removeFromParent(); wipe(g); drop(id); } this.out.clear(); this.slots = []; this.room.clear(); this.key = null; }
}
