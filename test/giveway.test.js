// Nobody is ever inside a boulder that rolls. Turns go in as NetHack tells them, and every pose of the set is looked at.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { CLEAR, startFor } from '../src/view/giveway.js';

vi.mock('../src/models/shelf.js', () => ({ keyOf: JSON.stringify, get: (spec) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhysicalMaterial()), g = spec.kind === 'terrain' ? m : new THREE.Group().add(m); g.userData.spec = spec; return g; }, want: async () => {} }));
const { Actors } = await import('../src/view/actors.js'), { Terrain } = await import('../src/view/terrain.js'), { Director } = await import('../src/game/director.js');

const floor = { sym: 'S_room', color: 7 }, ROCK = { kind: 'object', name: 'boulder', cls: 'rock', color: 7 }, HERO = { id: 1, name: 'valkyrie', letter: '@', color: 7, size: 2, hero: true }, DOG = { id: 9, name: 'little dog', letter: 'd', color: 7, size: 1 };
const cell = (x, y, what = null) => ({ t: 'cell', x, y, terrain: what ? null : floor, thing: what === ROCK ? ROCK : null, who: what && what !== ROCK ? what : null }), beat = { t: 'beat' };
const push = (x, y, dx, dy) => [cell(x + 2 * dx, y + 2 * dy, ROCK), cell(x + dx, y + dy), cell(x, y), cell(x + dx, y + dy, HERO)];
function scene(...things) {
  const stage = { scene: new THREE.Scene(), onPose: [], onView: [], onDeep: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, jab() {} };
  const terrain = new Terrain(stage), actors = new Actors(stage, terrain), director = new Director(), bare = []; let t = 0; for (let y = 1; y < 11; y++) for (let x = 1; x < 14; x++) bare.push(cell(x, y));
  const play = (events) => actors.play(director.take(events).steps), at = (id) => { const a = actors.all.get(id); return a?.group.visible ? [a.group.position.x, a.group.position.z] : null; };
  // The nearest anybody who can be seen comes to a boulder on its way, in so many poses.
  const run = (n) => { let near = Infinity; while (n--) { t += 1 / 12; for (const f of stage.onPose) f(t); for (const { now } of terrain.rolling.values()) for (const id of actors.all.keys()) { const p = at(id); if (p) near = Math.min(near, Math.hypot(p[0] - now.x, p[1] - now.y)); } } return near; };
  play([{ t: 'clear' }, ...bare, ...things]); run(8); return { play, run, at, terrain };
}

describe('a boulder that rolls', () => {
  it('lets a dog that crosses its way wait until it is past', () => {
    const s = scene(cell(3, 5, HERO), cell(4, 6, ROCK), cell(5, 6, DOG)); s.play([...push(3, 5, 1, 1), cell(5, 6), cell(4, 7, DOG)]);
    expect(s.run(10)).toBeGreaterThanOrEqual(CLEAR); expect(s.at(DOG.id)).toEqual([4, 7]); expect(s.at(HERO.id)).toEqual([4, 6]);
  });
  it('does not catch a dog that was still leaving when the player hurries', () => {
    const s = scene(cell(3, 5, HERO), cell(4, 5, ROCK), cell(5, 5, DOG)); s.play([cell(5, 5), cell(4, 4, DOG)]); s.run(1); s.play(push(3, 5, 1, 0));
    expect(s.run(10)).toBeGreaterThanOrEqual(CLEAR); expect(s.at(DOG.id)).toEqual([4, 4]);
  });
  it('leaves a groove all the way, however soon it is pushed again', () => {
    for (const wait of [0, 1, 2, 5]) {
      const s = scene(cell(3, 5, HERO), cell(4, 5, ROCK)); s.play(push(3, 5, 1, 0)); s.run(wait); s.play(push(4, 5, 1, 0)); s.run(10); const ways = s.terrain.memory.marks.filter((m) => m.kind === 'groove').map((m) => [m.x - m.l, m.x + m.l]).sort((a, b) => a[0] - b[0]);
      let to = 4; for (const [a, b] of ways) { expect(a, `after ${wait}`).toBeLessThanOrEqual(to); to = Math.max(to, b); } expect(to, `after ${wait}`).toBeGreaterThanOrEqual(6);
    }
  });
  it('stays ahead of whoever pushes it, at any pace and several squares at once', () => {
    for (const pace of [1, 2, 3, 8]) { const s = scene(cell(3, 5, HERO), cell(4, 5, ROCK)); for (let x = 3; x < 9; x++) { s.play(push(x, 5, 1, 0)); expect(s.run(pace)).toBeGreaterThanOrEqual(CLEAR); } }
    const s = scene(cell(3, 5, HERO), cell(4, 5, ROCK)); s.play([3, 4, 5, 6].flatMap((x) => push(x, 5, 1, 0))); expect(s.run(10)).toBeGreaterThanOrEqual(CLEAR); expect(s.at(HERO.id)).toEqual([7, 5]);
  });
  it('is off the square before whoever it rolled over comes up again', () => {
    const s = scene(cell(3, 5, HERO), cell(8, 5, ROCK)), turn = [cell(4, 5, HERO), cell(3, 5), cell(8, 5)]; for (let x = 8; x > 1; x--) turn.push(cell(x, 5, ROCK), beat, beat, x === 4 ? cell(x, 5, HERO) : cell(x, 5)); turn.push(cell(1, 5, ROCK)); s.play(turn);
    expect(s.run(40)).toBeGreaterThanOrEqual(CLEAR); expect(s.at(HERO.id)).toEqual([4, 5]);
  });
});

describe('when to start', () => {
  const roll = { from: { x: 4, y: 6 }, to: { x: 5, y: 7 }, dx: 1, dy: 1, at: 0 }, way = (from, to) => ({ from: { x: from[0], y: from[1] }, to: { x: to[0], y: to[1] }, last: 0.25 });
  it('is at once for whoever is not in the way', () => { expect(startFor(way([3, 5], [4, 6]), 0, [roll], 0)).toBe(0); expect(startFor(way([9, 9], [9, 8]), 0, [roll], 0)).toBe(0); });
  it('is soon for whoever is', () => { const at = startFor(way([5, 6], [4, 7]), 0, [roll], 0); expect(at).toBeGreaterThan(0); expect(at).toBeLessThan(0.34); });
  it('is not put off for whoever ends up on the same square', () => expect(startFor(way([6, 7], [5, 7]), 0, [roll], 0)).toBe(0));
});
