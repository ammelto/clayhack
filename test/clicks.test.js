// Clicks on the finished sculpture (view/sculpture/view.js): they go to what is seen under the pointer, from wherever one is, and there is always a way out.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { Cave } from '../src/view/sculpture/cave.js';
import { Room } from '../src/view/sculpture/room/room.js';
import { View } from '../src/view/sculpture/view.js';

const lump = (x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); m.updateMatrixWorld(true); return m; };
const piece = (mesh, storey, box = new THREE.Box3().setFromObject(mesh)) => ({ cuts: [[mesh]], storey, box, job: {} });
// Seen from above, from left to right: a floor (x = 0), bare hill (4 to 6), a floor nobody was on (8), another floor (12), and the treasure room (20) with a cup in it (21). The box of the hill holds everything.
function sculpture() {
  const one = { level: 1 }, two = { level: 2 }, hidden = { level: 9, raw: true }, half = { level: 2, twin: two }, hill = lump(6, -1, 0, 24, 1, 6), pieces = [piece(hill, undefined, new THREE.Box3(new THREE.Vector3(-6, -1.5, -3), new THREE.Vector3(18, 5, 3))), piece(lump(0, 0, 0, 2, 1, 2), one), piece(lump(8, 0, 0, 1, 1, 2), hidden), piece(lump(12, 0, 0, 2, 1, 2), two), piece(lump(12, 0, 5, 2, 1, 2), half)];
  const cup = new THREE.Group().add(lump(21, 1, 0, 0.5, 1, 0.5)); cup.userData.box = new THREE.Box3().setFromObject(cup); const room = { parts: [{ cuts: [[lump(20, 0, 0, 4, 1, 4)]] }], things: new Map([['cup', cup]]), root: new THREE.Group(), before: Room.prototype.before, meet: Room.prototype.meet, at: (ray) => (new THREE.Raycaster(ray.origin, ray.direction).intersectObject(cup, true)[0] ? 'cup' : null), near: () => null, lift: () => {} };
  const v = Object.create(View.prototype); Object.assign(v, { over: true, held: false, tablet: null, stage: { renderer: { domElement: { clientHeight: 1000 } }, rayAt: (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0)) }, trophy: { cave: { pieces, at: Cave.prototype.at }, room }, room: new THREE.Box3(new THREE.Vector3(18, -1, -2), new THREE.Vector3(22, 2, 2)) });
  v.stops = [{ kind: 'level', s: two }, { kind: 'level', s: one }, { kind: 'whole' }, { kind: 'room' }, { kind: 'treasure', key: 'cup' }]; v.home = 2; v.index = 2; v.visit = vi.fn((i) => { v.index = i; if (v.stops[i].kind !== 'treasure') { v.held = false; v.key = null; } }); v.holdUp = vi.fn(() => { v.held = true; }); v.putDown = vi.fn(() => { v.held = false; }); return v;
}
const LEVEL2 = 0, LEVEL1 = 1, WHOLE = 2, ROOM = 3, CUP = 4;

describe('a click on the finished sculpture', () => {
  it('goes to a level from anywhere, though the box of a hill is round it', () => { for (const from of [WHOLE, ROOM, CUP, LEVEL2]) { const v = sculpture(); v.index = from; v.held = from === CUP; v.pick(0, 0); expect([from, v.index, v.held]).toEqual([from, LEVEL1, false]); } });
  it('goes to the whole level from either half of it', () => { const v = sculpture(); v.pick(12, 5); expect(v.index).toBe(LEVEL2); });
  it('takes the land, and floors nobody was on, for what is nearest', () => { for (const [x, to] of [[4, LEVEL1], [8, LEVEL2], [9, LEVEL2], [17, ROOM]]) { const v = sculpture(); v.pick(x, 0); expect([x, v.index]).toEqual([x, to]); } });
  it('comes back to a level one has looked away from', () => { const v = sculpture(); v.index = LEVEL1; v.pick(0, 0); expect(v.visit).toHaveBeenCalledWith(LEVEL1); });
  it('opens a treasure, and goes out into the room by its bare clay, with nothing in between', () => { const v = sculpture(); v.pick(21, 0); expect([v.index, v.held, v.key]).toEqual([CUP, true, 'cup']); v.pick(19, 0); expect([v.index, v.held]).toEqual([ROOM, false]); });
  it('goes a step back beside the clay, until all of it is seen', () => { const v = sculpture(), seen = []; v.index = CUP; v.held = true; for (let i = 0; i < 4; i++) { v.pick(60, 0); seen.push(v.index); } expect(seen).toEqual([ROOM, WHOLE, WHOLE, WHOLE]); v.index = LEVEL2; v.pick(60, 0); expect(v.index).toBe(WHOLE); });
  it('does not see a treasure through what stands before it', () => { const v = sculpture(); v.trophy.cave.pieces.push(piece(lump(21, 5, 0, 2, 1, 2), v.stops[LEVEL1].s)); v.pick(21, 0); expect(v.index).toBe(LEVEL1); });
  it('says what can be clicked also while a tablet is held up', () => { const v = sculpture(); v.held = true; expect(v.point(0, 0)).toBe(v.stops[LEVEL1]); expect(v.point(60, 0)).toBeNull(); });
  // A ring lies beside a cup: one looks right through it.
  it('takes a click through a hole in a treasure, or just beside a small one, for that treasure, also while another is held up', () => {
    const v = sculpture(), { room } = v.trophy, ring = new THREE.Group().add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 24).rotateX(Math.PI / 2).translate(19.4, 0.55, 0), new THREE.MeshBasicMaterial())); ring.updateMatrixWorld(true); ring.userData.box = new THREE.Box3().setFromObject(ring); room.things.set('ring', ring); room.treasures = new Map([['cup', {}], ['ring', {}]]); room.near = Room.prototype.near; room.parts[0].part = 'floor'; v.stops.push({ kind: 'treasure', key: 'ring' });
    const click = (from, held, x, z) => { v.index = from; v.key = v.stops[from].key || null; v.held = held; v.pick(x, z); return [v.stops[v.index].key || v.stops[v.index].kind, v.held]; }; expect(click(CUP, true, 19.4, 0)).toEqual(['ring', true]); expect(click(ROOM, false, 19.4, 0)).toEqual(['ring', true]); expect(click(CUP, true, 19.65, 0)).toEqual(['ring', true]); expect(click(5, true, 21, 0)).toEqual(['cup', true]); expect(click(CUP, true, 20.2, 0)).toEqual(['room', false]); expect(click(WHOLE, false, 19.4, 0)).toEqual(['room', false]);
    room.parts.push({ part: 'shell', cuts: [[lump(19.4, 5, 0, 1, 1, 1)]] }); expect(click(CUP, true, 19.4, 0)).toEqual(['room', false]);
  });
  // Looked at from the side, and pointed at everywhere from above it to below its foot.
  it('holds a treasure up steadily for as long as somebody points at it', () => {
    const cup = new THREE.Group().add(lump(0, 0.5, 0, 0.4, 0.4, 0.4)), low = new THREE.Group().add(lump(0, 0.75, -1, 0.4, 0.3, 0.4)); for (const g of [cup, low]) g.userData.box = new THREE.Box3().setFromObject(g); const r = Object.create(Room.prototype); Object.assign(r, { root: new THREE.Group(), parts: [], box: new THREE.Box3(new THREE.Vector3(-3, -3, -3), new THREE.Vector3(3, 3, 3)), things: new Map([['cup', cup], ['low', low]]), treasures: new Map([['cup', {}], ['low', {}]]), plan: { F: -2 }, shape: { inside: () => 0 }, lifted: null });
    let up = 0, slipped = 0; for (let y = 0.2; y < 1.1; y += 0.01) { const line = new THREE.Ray(new THREE.Vector3(0, y, 5), new THREE.Vector3(0, 0, -1)), seen = []; for (const g of [cup, low]) { g.position.y = 0; g.updateMatrixWorld(true); } r.lifted = null; for (let i = 0; i < 90; i++) { const key = r.before(line, Infinity) ? r.at(line) : null; seen.push(key); r.lift(key); r.move(0.016); r.root.updateMatrixWorld(true); for (const g of [cup, low]) g.updateMatrixWorld(true); }
      const late = new Set(seen.slice(1)); if (late.size > 1) slipped++; if (seen.at(-1) === 'cup') up++; } expect(slipped).toBe(0); expect(up).toBeGreaterThan(38);
  });
});
