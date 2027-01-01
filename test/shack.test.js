// The same shed as at the title, round the table and the rack, under the finished sculpture and round the kiln (view/shack.js), at every step until there is a class to go to.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CLASS } from '../src/game/venue.js';
import { propNamed } from '../src/models/registry.js';
import { rackOf } from '../src/view/rack.js';
import { REAL } from '../src/view/size.js';
import { BENCH } from '../src/view/specs.js';
import { SIZE } from '../src/view/tablet.js';
import { boxer, called, together } from './placed.js';

let boxOf, WORK, S, P; const STEPS = Array.from({ length: CLASS - 1 }, (_, i) => i + 1);
beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ WORK } = await import('../src/view/tower.js')); S = await import('../src/view/shop.js'); P = await import('../src/view/plinth.js'); boxOf = await boxer(); });
const floors = (n) => Array.from({ length: n }, (_, i) => ({ level: i + 1, dungeon: 'The Dungeons of Doom', n: i + 1, col: 0, row: i + 1 }));
const shopAt = (step, n = 1) => { const rack = rackOf(floors(n), { legs: true }), work = new THREE.Vector3(0, rack.desk - SIZE.y0, WORK); return { rack, work, room: S.shopOf(rack, work, step), desk: S.deskAt(work).map((v) => v / REAL) }; };
// What is outside of the room, but for the cord of the bulb, which hangs from the roof, and what is in the way of something else.
const wrong = (room, more = []) => {
  const all = room.things.map((t) => [called(t), boxOf(t), t]), box = new THREE.Box3(new THREE.Vector3(room.x0, room.y0, room.z0), new THREE.Vector3(room.x1, room.y1, room.z1)).expandByScalar(0.35), out = [];
  all.forEach(([a, p, t], i) => { const q = p.clone().expandByScalar(-0.12); if (!box.containsBox(t.make === 'bulb' ? p.clone().setFromCenterAndSize(new THREE.Vector3(t.x, t.y, t.z), new THREE.Vector3(1, 1, 1)) : p)) out.push(`${a} is not in the room`); for (const [b, o] of more) if (q.intersectsBox(o)) out.push(`${a} and ${b}`); for (const [b, o, u] of all.slice(i + 1)) if (!together(t, u) && q.intersectsBox(o)) out.push(`${a} and ${b}`); }); return out;
};
const ROOMS = { workshop: (step) => shopAt(step).room, sculpture: (step) => P.plinthOf(30, 22, step).room, kiln: (step) => P.kilnCorner(step) };

describe('the shed the work goes on in', () => {
  for (const step of STEPS) it(`has room for everything round the table, at step ${step}`, () => { for (const n of [1, 6, 48]) { const { room, desk } = shopAt(step, n); expect(wrong(room, [['the table', new THREE.Box3(new THREE.Vector3(desk[0], room.y0, desk[2]), new THREE.Vector3(desk[1], room.y0 + BENCH, desk[3]))]]), `${n} levels`).toEqual([]); } });
  for (const step of STEPS) it(`has room for everything round the sculpture, whatever its size, at step ${step}`, () => { for (const [w, d] of [[8, 6], [30, 22], [60, 48]]) { const { k, room } = P.plinthOf(w, d, step), t = room.things.find((o) => o.make === 'trestle'); expect(wrong(room), `${w} by ${d}`).toEqual([]); expect(t.w * k).toBeGreaterThan(w); expect(t.d * k).toBeGreaterThan(d); } });
  // The kiln is the ending's own, and what goes in front of it, with the tools, comes from there.
  for (const step of STEPS) it(`leaves the kiln free, at step ${step}`, () => { expect(wrong(P.kilnCorner(step), [['the kiln', new THREE.Box3(new THREE.Vector3(-2, BENCH + 0.02, -0.7), new THREE.Vector3(0.78, 7, 1.1))]])).toEqual([]); });
  it('has a model for all of it, and is built of planks', () => { for (const [name, of] of Object.entries(ROOMS)) for (const step of STEPS) { const room = of(step); expect(room.built, name).toBe('planks'); for (const t of room.things) if (t.name) expect(propNamed(t.name), t.name).toBeTruthy(); } });
  it('is the place of one person: one stool and one mug, and nothing that the class left', () => { for (const of of [ROOMS.workshop, ROOMS.sculpture]) for (const step of STEPS) { const { things } = of(step), many = (n) => things.filter((t) => t.name === n).length; expect(many('shop-stool')).toBe(1); expect(many('class-mug')).toBe(1); expect(things.some((t) => /cardigan|specs|sketch|student/.test(t.name || ''))).toBe(false); } });
  it('has a tower that stands as high as the table', () => { const { rack, room } = shopAt(1, 6), stand = boxOf(room.things.find((t) => t.boards?.includes(BENCH))); expect(stand.max.y * REAL).toBeCloseTo(rack.desk, 1); expect(stand.min.x * REAL).toBeLessThan(rack.x0); expect(stand.max.x * REAL).toBeGreaterThan(rack.x1); });
  it('stops raining in when somebody has been on the roof, and the stain is left', () => { for (const [name, of] of Object.entries(ROOMS)) { const pails = (step) => of(step).things.filter((t) => t.name === 'shed-pail').length; expect(pails(1), name).toBe(of(1).leaks.length); expect(pails(1), name).toBeGreaterThan(0); expect(pails(2), name).toBe(0); expect(of(2).leaks.every((l) => l[3] === 0), name).toBe(true); } });
  it('has walls that the graphics card does not take for the table', async () => { const { Room } = await import('../src/view/room.js'), src = (await import('node:fs')).readFileSync(new URL('../src/view/table.js', import.meta.url), 'utf8'), names = [...src.matchAll(/customProgramCacheKey = \(\) => '(\w+)'/g)].map((m) => m[1]); expect(names.length).toBeGreaterThan(1); const r = new Room(), { wall, floor, foot } = r.stuff('planks'), keys = [wall, floor, foot, r.plaster, r.stone, r.rubber].map((m) => m.customProgramCacheKey()); expect(new Set([...keys, ...names]).size).toBe(keys.length + names.length); });
  it('gets better in the same steps as at the title', async () => { const { shackRound } = await import('../src/view/shed.js'), has = (room) => ({ patch: room.things.some((t) => t.name === 'shed-patch'), bench: room.things.some((t) => t.make === 'bench'), shade: room.things.some((t) => t.make === 'bulb' && t.shade), window: room.things.some((t) => t.name === 'shop-window'), sign: room.things.some((t) => t.name === 'shed-sign'), rug: room.things.some((t) => t.name === 'shed-rug'), gaps: room.gaps }); for (const step of STEPS) { const as = { ...has(shackRound(step)), rug: step > 4 };      // the title is all on top of the bench, so the rug is not to be seen there
    for (const [name, of] of Object.entries(ROOMS)) expect(has(of(step)), `${name} ${step}`).toEqual(name === 'kiln' ? { ...as, bench: false } : as); } });
  it('is brown in the evening too, as the sun hardly comes in', async () => { const { daylight, shedlight } = await import('../src/view/daylight.js'); for (const hour of [6, 8, 13, 17.6, 18.5, 22]) { const c = new THREE.Color(0x8d7968).multiply(new THREE.Color(shedlight(daylight(hour)).sun)); expect(c.g / c.r, `${hour}`).toBeGreaterThan(0.5); } });
  it('is left behind for the class, which is what it was', () => { expect(S.shopOf(shopAt(1).rack, shopAt(1).work, CLASS)).toEqual(S.shopOf(shopAt(1).rack, shopAt(1).work)); expect(P.plinthOf(30, 22, CLASS)).toEqual(P.plinthOf(30, 22)); expect(P.kilnCorner(CLASS)).toEqual(P.kilnCorner()); expect(P.kilnCorner().built).toBeUndefined(); });
});

describe('the workshop on the stairs', () => {
  it('is made once for every place, and never while it is to be seen', async () => {
    const { Passage } = await import('../src/view/passage.js'), { settle } = await import('../src/game/venue.js'); let made = 0; const p = Object.assign(Object.create(Passage.prototype), { on: false, view: { shop: { fit() { made++; } } } });
    settle({ step: 5 }); p.warm(); p.warm(); expect(made).toBe(1); settle({ step: 6 }); p.on = true; p.warm(); expect(made).toBe(1); p.on = false; p.warm(); p.warm(); expect(made).toBe(2); for (const [name, d] of Object.entries(Object.getOwnPropertyDescriptors(Passage.prototype))) if (d.value) expect(Object.hasOwn(p, name), name).toBe(false);      // the stage calls step() of whatever has the picture
  });
});
