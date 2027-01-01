import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Actors } from '../src/view/actors.js';
import { Terrain } from '../src/view/terrain.js';
import { hang } from '../src/view/slab.js';
import { Director } from '../src/game/director.js';
import { Atlas } from '../src/game/atlas.js';
import { COLS } from '../src/protocol.js';
import { play } from './player.mjs';

// What is in `bench` is still being sculpted: it is asked for, and handed over later.
const bench = vi.hoisted(() => ({ slow: null, waiting: [] }));
vi.mock('../src/models/shelf.js', () => ({ keyOf: JSON.stringify, get: (spec, ready) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhysicalMaterial()), g = spec.kind === 'terrain' ? m : new THREE.Group().add(m); g.userData.spec = spec; if (spec.sym && spec.sym === bench.slow) { bench.waiting.push(() => ready(g)); return null; } return g; }, want: async () => {}, busy: () => false }));

const floor = { sym: 'S_room', color: 7 }, me = { id: 1, name: 'valkyrie', letter: '@', color: 15, size: 2, hero: true, key: 1 }, dog = { id: 9, name: 'little dog', letter: 'd', color: 15, size: 1, key: 9 };
const cell = (x, y, who = null, thing = null) => ({ do: 'cell', cell: { x, y, terrain: floor, thing, who } }), room = (x0, sort) => { const out = []; for (let x = x0; x < x0 + 5; x++) for (let y = 3; y < 7; y++) out.push(cell(x, y)); return [{ do: 'reset', place: sort === 'mines' ? 52 : 3 }, { do: 'level', name: 'Dlvl:3', style: sort }, ...out]; };
function scene() {
  const stage = { scene: new THREE.Scene(), onPose: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, trail() {} }, terrain = new Terrain(stage), actors = new Actors(stage, terrain);
  return { stage, terrain, actors, take: (cues) => actors.step(cues, true) };
}
const count = (g) => g.all.reduce((n, t) => n + t.mesh.count, 0);

describe('two levels at once', () => {
  const both = () => { const s = scene(); s.take([...room(5, 'main'), { do: 'enter', who: { ...me, x: 6, y: 4 } }, { do: 'enter', who: { ...dog, x: 7, y: 4 } }]); const old = s.terrain.ground, n = count(old); s.terrain.keeping = true; s.take([...room(40, 'mines'), { do: 'enter', who: { ...me, x: 41, y: 4 } }]); return { ...s, old, n }; };
  it('keeps the one the hero leaves as it was, and makes the next beside it', () => {
    const { terrain, actors, old, n } = both(), k = terrain.kept; expect(n).toBeGreaterThan(0); expect(k.ground).toBe(old); expect(count(old)).toBe(n); expect(terrain.ground).not.toBe(old); expect(count(terrain.ground)).toBeGreaterThan(0); expect(terrain.style).toBe('mines');
    expect(k.actors.map((a) => a.who.key).sort()).toEqual([1, 9]); expect(k.hero.group.parent).toBe(old.group); expect(actors.all.get(1).group.parent).toBe(terrain.ground.group); expect(actors.all.has(9)).toBe(false); expect(terrain.ground.u).not.toBe(old.u);
  });
  it('leaves nothing of it behind once it has been put away, and uses its place for the next', () => {
    const { terrain, take, old } = both(); terrain.drop(); expect(terrain.kept).toBeNull(); expect(count(old)).toBe(0); expect(old.group.visible).toBe(false); expect(old.group.children.filter((o) => o.userData.alive)).toEqual([]);
    const now = terrain.ground; terrain.keeping = true; take(room(5, 'main')); expect(terrain.ground).toBe(old); expect(terrain.kept.ground).toBe(now); expect(old.group.visible).toBe(false); terrain.drop(); expect(old.group.visible).toBe(true); expect(now.group.visible).toBe(false);      // never one on top of the other
  });
  it('lets nothing more come up on the clay while somebody looks at the map, and goes on from there after it', () => {
    const { stage, terrain: { crew } } = both(); stage.renderer = {}; let open = false, grown = 0; crew.paused = () => open; crew.grow = () => { grown++; }; crew.pose(1); const { now } = crew, n = grown; open = true; for (let t = 1; t < 9; t += 0.5) crew.pose(t); expect(crew.now).toBe(now); expect(grown).toBe(n);
    open = false; crew.pose(9); crew.pose(9.25); expect(crew.now).toBeGreaterThan(now); expect(crew.now).toBeLessThan(now + 1);
  });
  const at = (x, y) => y * COLS + x, small = (x, z) => ({ x, z, r: 0.3, step: true, small: true, road: { a: 'trim', b: null }, go: { at: 0, now: false, wait: true } }), large = (x, z) => ({ ...small(x, z), small: false }), house = (x, z = 7) => ({ x, z, r: 1, kept: {}, parts: [{}, {}], go: { at: 0, now: false, wait: true } }), up = (all) => all.filter((o) => !o.go.wait).length;
  const waiting = (all, me, squares) => { const { terrain: { crew } } = both(); crew.hero = () => me; crew.now = 10; crew.halt = 0; crew.seen = new Map(squares.map(([x, y]) => [at(x, y), 'floors'])); crew.land = { open: true }; crew.out = crew.off = () => false; crew.things = new Map(all.map((o, i) => [i, o])); return crew; };
  it('brings a small thing now and then in a passage, right after the wall it is behind, and nothing large', () => {
    const hall = [[40, 5], [41, 5], [42, 5], [60, 5]], near = [38, 39, 40, 41, 42].map((x) => small(x, 7)), far = small(60, 7), big = large(41, 8), crew = waiting([...near, far, big], { x: 41, y: 5 }, hall); crew.first(); expect(up([...near, far, big])).toBe(0);
    crew.opened = new Map([[at(42, 5), 10.2]]); crew.discover([[42, 5]], []); crew.first(); expect(up(near)).toBe(0); crew.discover([[42, 5]], []); crew.first(); expect(up(near)).toBe(1); for (let n = 0; n < 9; n++) crew.discover([[42, 5]], []); crew.first(); expect(up(near)).toBe(3); expect(up([far, big])).toBe(0); crew.first(); expect(up(near)).toBe(3);
  });
  it('brings the more the larger the room is that was found, one thing after another, the large ones first, and the buildings near it before those', () => {
    const came = (wide) => { const floors = []; for (let y = 4; y < 8; y++) for (let x = 40; x < 40 + wide; x++) floors.push([x, y]); const all = []; for (let n = 0; n < 40; n++) all.push(small(40 + n * wide / 40, 9 + (n % 3) / 3), large(40 + n * wide / 40, 10)); all.push(house(41, 2), house(44, 2)); const crew = waiting(all, { x: 40, y: 5 }, floors); crew.discover(floors, []); crew.first(); expect(up(all)).toBeLessThanOrEqual(1); for (let n = 0; n < 47; n++) { crew.now += 1 / 12; crew.first(); } const on = all.filter((o) => !o.go.wait).sort((a, b) => a.go.at - b.go.at); expect(Math.max(...on.map((o) => o.go.at))).toBeLessThan(14); expect(on.slice(0, 2).every((o) => !o.step)).toBe(true); expect(on.findLastIndex((o) => !o.small)).toBeLessThan(on.filter((o) => !o.small).length); return [on.filter((o) => o.small).length, on.filter((o) => o.step && !o.small).length, on.filter((o) => !o.step).length]; };
    const closet = came(3), room = came(7), hall = came(15); expect(closet[0]).toBeLessThan(room[0]); expect(room[0]).toBeLessThan(hall[0]); expect(closet[1]).toBeLessThan(room[1]); expect(room[1]).toBeLessThan(hall[1]); expect([closet[2], room[2], hall[2]]).toEqual([2, 2, 2]); expect(hall[0]).toBeLessThanOrEqual(12); expect(hall[1]).toBeLessThanOrEqual(6);
  });
  it('lets the small things round a room wait for the large ones while it is still being worked out what belongs there, but not for long', () => {
    const floors = []; for (let y = 4; y < 8; y++) for (let x = 40; x < 50; x++) floors.push([x, y]); const begun = (ready) => { const bits = [41, 43, 45].map((x) => small(x, 9)), crew = waiting(bits, { x: 40, y: 5 }, floors), from = crew.now; crew.more = ready ? null : {}; crew.late = null; crew.discover(floors, []); for (let n = 0; n < 24; n++) { crew.first(); crew.now += 1 / 12; } return Math.min(...bits.map((o) => o.go.at)) - from; };
    expect(begun(true)).toBeLessThan(0.1); expect(begun(false)).toBeGreaterThan(0.9); expect(begun(false)).toBeLessThan(1.2);
  });
  it('makes what is large round a room first, even at the edge of the picture, with what is small beside it after that', () => {
    const floors = []; for (let y = 4; y < 8; y++) for (let x = 40; x < 50; x++) floors.push([x, y]); const edge = large(46, 9), bits = [small(45, 9), small(47, 9)], all = [...bits, edge], crew = waiting(all, { x: 40, y: 5 }, floors); crew.off = (o) => o === edge; crew.discover(floors, []); for (let n = 0; n < 24; n++) { crew.first(); crew.now += 1 / 12; } for (const o of bits) expect(o.go.at).toBeGreaterThan(edge.go.at);
  });
  it('has the buildings near a new room stand before anything small begins, whatever was found first beside them, and leaves those further off for later', () => {
    const floors = []; for (let y = 4; y < 8; y++) for (let x = 40; x < 50; x++) floors.push([x, y]); const homes = [house(36, 5), house(53, 6)], away = house(60, 5), bits = [41, 43, 45, 47].map((x) => small(x, 9)), all = [...bits, away, ...homes], crew = waiting(all, { x: 40, y: 5 }, [...floors, [37, 5], [53, 5], [60, 4]]), from = crew.now; crew.discover(floors, []); for (let n = 0; n < 60; n++) { crew.first(); crew.now += 1 / 12; }
    const stand = Math.max(...homes.map((o) => o.go.at + crew.posesOf(o) / 12)), begin = Math.min(...bits.map((o) => o.go.at)); for (const o of homes) expect(o.go.at).toBeLessThan(from + 0.5); expect(begin).toBeGreaterThan(stand - 0.4); expect(begin).toBeLessThan(stand + 0.2); expect(up(bits)).toBe(4); expect(away.go.wait).toBe(true);
    // Where nobody sees them go up, nothing waits for that.
    const out = house(36, 5), by = [small(45, 9)], edge = waiting([out, ...by], { x: 40, y: 5 }, floors); edge.off = (o) => o === out; edge.discover(floors, []); for (let n = 0; n < 12; n++) { edge.first(); edge.now += 1 / 12; } expect(by[0].go.at).toBeLessThan(from + 0.5);
  });
  // What waits while the hero stands still, for so many seconds: everything in the order it was begun.
  const work = (crew, all, seconds) => { const out = []; for (let n = 0; n < seconds * 12; n++) { crew.now += 1 / 12; for (const o of all) if (o.go?.wait) crew.later(o); crew.work(); for (const o of all) if (o.go && !o.go.wait && !out.includes(o)) out.push(o); } return out; };
  it('lets all the rest come up over time, one after another, for whoever stays to watch, and never during a fight', () => {
    const all = [40, 44, 48, 52].map((x) => house(x)), crew = waiting(all, { x: 40, y: 5 }, [[40, 5]]); expect(work(crew, all, 1)).toEqual([]); crew.hold(20); expect(work(crew, all, 19)).toEqual([]);
    const came = work(crew, all, 60), at = came.map((o) => o.go.at); expect(came).toEqual(all); for (let n = 1; n < 4; n++) expect(at[n] - at[n - 1]).toBeGreaterThan(1);
    // Out of sight what is large is kept for a while, for somebody to watch, and is there in the end. What is small is just there.
    const far = house(60), bit = small(60, 7); crew.out = () => true; crew.later(bit); expect(bit.go).toMatchObject({ wait: false, now: true }); crew.later(far); crew.now += 30; crew.later(far); expect(far.go.wait).toBe(true); crew.now += 120; crew.later(far); expect(far.go).toMatchObject({ wait: false, now: true });
  });
  it('finishes one spot before it begins another, and goes from what is large to what is small there', () => {
    const near = [small(43, 8), small(40, 9), large(43, 7), house(41, 8)], next = [small(51, 8), large(52, 7), small(53, 8), house(50, 7)], all = [...next, ...near], came = work(waiting(all, { x: 40, y: 5 }, [[40, 5]]), all, 90); expect(new Set(came.slice(0, 4))).toEqual(new Set(near));
    for (const half of [came.slice(0, 4), came.slice(4)]) expect(half.map((o) => (o.small ? 's' : o.step ? 'l' : 'h')).join('')).toBe('hlss');
  });
  it('makes first what can be seen, and leaves a spot when the hero goes away', () => {
    const seen = small(47, 8), off = house(41, 8), crew = waiting([off, seen], { x: 40, y: 5 }, [[40, 5]]); crew.off = (o) => o === off; expect(work(crew, [off, seen], 30)).toEqual([seen, off]);
    const here = [house(41, 8), small(42, 8), small(40, 8)], there = [house(60, 8)], all = [...here, ...there], on = waiting(all, { x: 40, y: 5 }, [[40, 5]]); while (!here.some((o) => !o.go.wait)) work(on, all, 0.1); on.hero = () => ({ x: 60, y: 5 }); expect(work(on, all, 20).indexOf(there[0])).toBe(1);
  });
  it('waits for the ground to be worked before anything is made on it, but not for long', () => {
    const begun = (busy) => { const all = [house(41, 8)], crew = waiting(all, { x: 40, y: 5 }, [[40, 5]]); crew.strokes.waits = () => crew.now < busy; work(crew, all, 20); return all[0].go.at; }, at = begun(0); expect(begun(at + 0.5)).toBeGreaterThan(at + 0.4); expect(begun(1e9)).toBeLessThan(at + 1.5);
  });
  it('lays a path step by step when what it leads to is there', () => {
    const a = house(40, 8), b = house(43, 8), road = { id: 9, a: 1, b: 2, steps: [] }, steps = [41, 41.5, 42].map((x) => ({ x, z: 9, r: 0.25, step: true, small: false, flat_: true, road, kept: [x, 9, 0], go: { at: 0, now: false, wait: true } })); road.steps = steps.map((o) => o.kept); const all = [...steps, a, b], crew = waiting(all, { x: 40, y: 5 }, [[40, 5]]); crew.works = new Map([[1, a], [2, b]]); crew.things = new Map(steps.map((o) => [o.kept, o]));
    const came = work(crew, all, 30); expect(new Set(came.slice(0, 2))).toEqual(new Set([a, b])); expect(came.slice(2)).toEqual(steps); expect(steps[1].go.at).toBeGreaterThan(steps[0].go.at); expect(steps[2].go.at).toBeGreaterThan(steps[1].go.at);
  });
  it('is much sooner done where all round it has been explored, or the clay is bare', () => {
    const takes = (known, bare = 0) => { const some = Array.from({ length: 6 }, (_, i) => large(40 + i * 2, 7)), crew = waiting(some, { x: 40, y: 5 }, [[40, 5]]); crew.land = { open: true, share: new Float32Array(COLS * 21).fill(known) }; crew.bareAt = () => bare; const from = crew.now; work(crew, some, 90); expect(up(some)).toBe(6); return Math.max(...some.map((o) => o.go.at)) - from; };
    expect(takes(1)).toBeLessThan(takes(0.5) / 2); expect(takes(0.5, 1)).toBeLessThan(takes(0.5) / 2); expect(takes(0.5, 0.5)).toBeLessThan(takes(0.5)); expect(takes(1)).toBeGreaterThan(4);
    // It is bare where neither a floor nor anything that stands there is near.
    const lone = large(60, 12), by = large(40, 7), there = Object.assign(large(63, 12), { put: true, go: null }), fresh = (list) => waiting(list, { x: 40, y: 5 }, [[40, 5]]); expect(fresh([lone]).bareAt(lone)).toBe(1); expect(fresh([by]).bareAt(by)).toBeLessThan(1); lone.bare = null; expect(fresh([lone, there]).bareAt(lone)).toBeLessThan(1);
  });
  it('lets nobody see what is being built while the hero is on the way to another level', () => {
    const { stage, terrain } = both(), { crew } = terrain; terrain.drop(); stage.renderer = {}; stage.shot = {}; let grown = 0; crew.grow = () => { grown++; }; crew.root.visible = true; crew.pose(1); expect(crew.root.visible).toBe(false); expect(grown).toBe(0);
  });
  it('keeps nothing unless it is asked to', () => { const s = scene(); s.take(room(5, 'main')); const g = s.terrain.ground; s.take(room(40, 'mines')); expect(s.terrain.kept).toBeNull(); expect(s.terrain.ground).toBe(g); });
  it('lets a slab hang by its ends, and lie flat again', () => {
    const { terrain, old } = both(), t = old.all.find((x) => x.mesh.count), y = () => t.mesh.instanceMatrix.array[13], x = t.mesh.instanceMatrix.array[12], was = y(); old.bend(1); expect(y()).toBeCloseTo(was - hang(x), 4); old.bend(0); expect(y()).toBeCloseTo(was, 4); expect(hang(-9)).toBe(0); terrain.drop();
  });
  it('sets down what is only finished while the slab hangs, or comes up out of it then, as low as all the rest', () => {
    const { terrain, take } = both(), g = terrain.ground, sq = (x, y) => terrain.squares.get(y * COLS + x).props[0]; bench.slow = 'S_sink'; take([{ do: 'cell', cell: { x: 42, y: 5, terrain: { sym: 'S_sink', color: 7 }, thing: null } }]); terrain.hurry(); expect(bench.waiting).toHaveLength(1);
    take([{ do: 'cell', cell: { x: 43, y: 5, terrain: { sym: 'S_altar', color: 7 }, thing: null } }]); terrain.hurry(); g.bend(1); bench.waiting.pop()(); bench.slow = null; const late = sq(42, 5), early = sq(43, 5); expect(late.position.y).toBeCloseTo(-hang(42), 4); expect(early.position.y).toBeCloseTo(-hang(43), 4);
    terrain.heave(5 * COLS + 43); expect(early.position.y).toBeCloseTo(-hang(43), 4); g.bend(0.4); expect(late.position.y).toBeCloseTo(-0.4 * hang(42), 4); g.bend(0); expect(late.position.y).toBeCloseTo(0, 4); expect(early.position.y).toBeCloseTo(0, 4); terrain.drop();
  });
});

describe('a new level', () => {
  it('is told with its number and the style of its walls, before any of it is drawn', async () => {
    const log = await play((ask) => (ask.kind === 'command' ? null : {}), { seed: 7 }), e = log.events.find((x) => x.t === 'clear' && x.level); expect(log.crash).toBeNull(); expect(e).toMatchObject({ level: 1, style: 'main' });
    const cues = new Director().take([{ t: 'clear', level: 52, style: 'mines' }]).steps[0]; expect(cues).toEqual([{ do: 'reset', place: 52 }, { do: 'level', style: 'mines' }]);
  });
  it('has its style in the atlas although no wall has been seen', () => {
    const d = new Director(), a = new Atlas(); d.take([{ t: 'clear', level: 52, style: 'mines' }, { t: 'here', level: 52, hidden: false }, { t: 'cell', x: 5, y: 5, terrain: floor, thing: null, who: null }]); expect(a.note(d.state).style).toBe('mines');
  });
});
describe('a new game', () => {
  it('has told what the hero wears and wields by the time it shows its story', async () => {
    let seen = null; const events = []; const log = await play((ask, m) => { events.push(...m.events); if (ask.kind !== 'command') { seen ||= { kind: ask.kind, gear: events.find((e) => e.t === 'gear'), here: events.find((e) => e.t === 'here') }; return {}; } return null; }, { options: { role: 'Samurai', race: 'human', align: 'lawful', legacy: true }, seed: 7 });
    expect(log.crash).toBeNull(); expect(seen.kind).toBe('text'); expect(seen.gear.worn.weapon.name).toBe('katana'); expect(seen.gear.worn.body.name).toBe('splint mail'); expect(seen.here.level).toBe(1);
  });
  it('dresses the hero before anything else', () => { const gear = { t: 'gear', worn: {}, flags: [], steed: null }, { steps } = new Director().take([{ t: 'clear' }, { t: 'cell', x: 5, y: 5, terrain: null, thing: null, who: me }, gear]); expect(steps[0][0].do).toBe('gear'); });
});
