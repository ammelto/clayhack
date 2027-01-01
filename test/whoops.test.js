// The finished pieces on the shelf: the whole sculpture, in one light mesh, as big as it was in the kiln. All of them stand on something and none goes through another, and one size holds from the dungeon to the shelf.
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { bisque, dip } from '../src/view/sculpture/glaze.js';
import { WHOOPS } from '../src/view/desk.js';
import { HERO, MINI } from '../src/view/size.js';
import { SHELF, latest, older, prideAt, prideWith, shelfWith } from '../src/view/whoops.js';
import { dice } from './dungeon.js';

globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
const piece = (id, size, fate = 'burst') => ({ id, who: 'wizard', fate, size });

describe('the whoops shelf', () => {
  it('has only what went wrong, on every board, and nothing to go to', async () => { const { propNamed } = await import('../src/models/registry.js'), things = []; shelfWith((o) => things.push(o), { x: 0, z: 0 }); expect(things.some((t) => t.goes || t.kept)).toBe(false); const ware = things.filter((t) => t.name); for (const t of ware) expect(propNamed(t.name), t.name).toBeTruthy(); expect(new Set(ware.map((t) => t.y))).toEqual(new Set(SHELF.boards)); });
  it('leaves the newest piece to the stand, and the rest to the storeroom', () => { const list = ['a', 'b', 'c', 'd'].map((id) => piece(id, [1, 0.3, 1])); delete list[3].size; delete list[1].id; expect(latest(list).id).toBe('c'); expect(older(list).map((p) => p.id)).toEqual(['a']); expect([latest([]), latest(), older()]).toEqual([null, null, []]); });
  it('has the newest piece somewhere else at each step, away from the shelf, and on something as large as it has to be', () => {
    const sizes = [[1.3, 0.3, 1.7], [4.6, 0.65, 2.5], [7.9, 0.7, 4.4]], seen = new Set(); for (const step of [1, 2, 3, 4, 5, 6, 11, 16, 21, 26, 30]) for (const size of sizes) {
      const things = []; prideWith((o) => things.push(o), [piece('a', [2, 0.4, 1.5], 'glazed'), piece('b', size, 'glazed')], step); const [on, me] = things, s = prideAt(step, [piece('b', size, 'glazed')]); expect(me.kept).toBe('b'); expect(on.w).toBeGreaterThan(size[me.turn ? 2 : 0]); expect(on.d).toBeGreaterThan(Math.min(3.6, size[me.turn ? 0 : 2])); expect(Math.abs(me.x - on.x)).toBeLessThan(on.w / 2); expect(me.z).toBeGreaterThanOrEqual(on.z); expect(me.z).toBeLessThan(on.z + on.d / 2); expect(me.z - size[me.turn ? 0 : 2] / 2).toBeGreaterThan(0.3); expect(on.x + on.w / 2).toBeLessThan(WHOOPS.x - SHELF.w / 2 - 0.3); expect(s.y).toBe(me.y); if (size === sizes[0]) seen.add([on.make, s.x, s.y, s.show].join());
    }
    expect(seen.size).toBe(10); const none = []; prideWith((o) => none.push(o), [], 3); expect(none).toEqual([]); expect(prideAt(3, [])).toBe(null); for (const [a, b] of [[10, 6], [15, 11], [20, 16], [25, 21], [29, 26], [30, 4]]) expect(prideAt(a, [piece('b', sizes[0], 'glazed')])).toEqual(prideAt(b, [piece('b', sizes[0], 'glazed')]));
  });
});

describe('a click on the title', () => {
  it('goes to the stand through whatever small thing is before it, and to nothing that is behind the kiln, the bench or the heroes', async () => {
    globalThis.Worker ??= class { postMessage() {} terminate() {} }; const { TitleSet } = await import('../src/view/title.js'), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100); camera.position.z = 10; camera.updateMatrixWorld();
    const thing = (z, t) => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); o.position.z = z; return [o, [], t]; }, shelf = thing(0, { make: 'planks', goes: 'pride' }), to = (far, near = []) => Object.assign(Object.create(TitleSet.prototype), { on: true, seat: null, stage: { camera, renderer: { domElement: { clientWidth: 100, clientHeight: 100 } } }, yonder: { camera }, store: { key: null }, now: { set: { things: near, missing: 0 }, far: { things: far, missing: 0 }, letters: 0 } }).goesTo(50, 50);
    expect(to([shelf])).toBe('pride'); for (const t of [{ name: 'mini-brushes' }, { make: 'bulb' }, { sign: [] }]) expect(to([shelf, thing(3, t)])).toBe('pride'); for (const t of [{ name: 'mini-kiln' }, { make: 'bench' }]) expect(to([shelf, thing(3, t)])).toBe(null); expect(to([shelf, thing(-3, { make: 'bench' })])).toBe('pride'); expect(to([shelf], [thing(5, { hero: 1 })])).toBe(null); expect(to([shelf], [thing(5, { make: 'stand' })])).toBe('pride'); expect(to([])).toBe(null);
  });
});

describe('what is kept of a piece', () => {
  // A land of two tiles, with a pond and somebody who stands on it.
  const trophy = () => {
    const root = new THREE.Group(), cave = { root: new THREE.Group(), pieces: [] }, room = { root: new THREE.Group(), parts: [], things: new Map() }; root.add(cave.root, room.root); const put = (into, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); into.add(o); return o; }, land = bisque(clay(0x40a040)), water = dip(clay(0x3060c0), 'liquid');
    for (const x of [-10, 10]) cave.pieces.push({ cuts: [[put(cave.root, new THREE.PlaneGeometry(20, 30, 80, 120).rotateX(-Math.PI / 2), land, x, 0, 0)]] }); cave.pieces[0].cuts[0].push(put(cave.root, new THREE.PlaneGeometry(4, 4, 8, 8).rotateX(-Math.PI / 2), water, -10, 0.2, 5)); const me = put(room.root, new THREE.CapsuleGeometry(0.5, 1, 6, 16), clay(0xd04040), 0, 1, 0); me.visible = false; room.things.set('hero', me); root.position.set(30, 4, 2); root.updateMatrixWorld(true);
    return { root, cave, room, plan: { big: 1.2 }, box: new THREE.Box3(new THREE.Vector3(-20, 0, -15), new THREE.Vector3(20, 2, 15)) };
  };
  it('is all of it, at the one size that everything has, in one mesh that is light', async () => {
    const { keepsake } = await import('../src/view/keepsake.js'), { geometryOf } = await import('../src/view/keeps.js'), t = trophy(), go = keepsake(t); let steps = 0, out; for (; !out; steps++) { const { done, value } = go.next(); if (done) out = value; } expect(t.room.things.get('hero').visible).toBe(false);
    const k = t.plan.big * MINI; expect(out.size[0]).toBeCloseTo(40 / k, 1); expect(out.size[2]).toBeCloseTo(30 / k, 1); expect(out.size[1]).toBeCloseTo(2 / k, 2); expect(1 / MINI).toBe(HERO); expect(out.position.length / 3).toBeLessThan(65536); expect(out.wet).toBeGreaterThan(0);
    const g = geometryOf(out); g.computeBoundingBox(); const b = g.boundingBox; expect(b.min.y).toBeCloseTo(0, 5); expect(b.max.x).toBeCloseTo(out.size[0] / 2, 4); expect(g.groups.length).toBe(2); expect(g.groups[1].start + g.groups[1].count).toBe(g.index.count);
    const r = new THREE.Raycaster(new THREE.Vector3(0.0005, 5, 0.4), new THREE.Vector3(0, -1, 0)); expect(r.intersectObject(new THREE.Mesh(g, [new THREE.MeshBasicMaterial({ side: 2 }), new THREE.MeshBasicMaterial({ side: 2 })])).length, 'no gap where two tiles meet').toBeGreaterThan(0);
  });
  it('is fetched once, and is gone when it is not out any more', async () => { const { comesFrom, kept, only, fresh } = await import('../src/view/keeps.js'), { keepsake } = await import('../src/view/keepsake.js'), go = keepsake(trophy()); let out; while (!out) { const { done, value } = go.next(); if (done) out = value; } const load = vi.fn(async (id) => (id === 'a' ? out : null)); comesFrom(load); const [a, b] = [await kept('a'), await kept('a')]; expect(a.geometry).toBe(b.geometry); expect(load).toHaveBeenCalledTimes(1); expect(await kept('x')).toBe(null); fresh('c', out); expect(await kept('c')).toBeTruthy(); only([]); await kept('a'); expect(load).toHaveBeenCalledTimes(3); });
});
