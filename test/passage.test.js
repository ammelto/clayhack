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
vi.mock('../src/models/shelf.js', () => ({ keyOf: JSON.stringify, get: (spec, ready) => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshPhysicalMaterial()), g = spec.kind === 'terrain' ? m : new THREE.Group().add(m); g.userData.spec = spec; if (spec.sym && spec.sym === bench.slow) { bench.waiting.push(() => ready(g)); return null; } return g; }, want: async () => {} }));

const floor = { sym: 'S_room', color: 7 }, me = { id: 1, name: 'valkyrie', letter: '@', color: 15, size: 2, hero: true, key: 1 }, dog = { id: 9, name: 'little dog', letter: 'd', color: 15, size: 1, key: 9 };
const cell = (x, y, who = null, thing = null) => ({ do: 'cell', cell: { x, y, terrain: floor, thing, who } }), room = (x0, sort) => { const out = []; for (let x = x0; x < x0 + 5; x++) for (let y = 3; y < 7; y++) out.push(cell(x, y)); return [{ do: 'reset', place: sort === 'mines' ? 52 : 3 }, { do: 'level', name: 'Dlvl:3', style: sort }, ...out]; };
function scene() {
  const stage = { scene: new THREE.Scene(), onPose: [], onView: [], onDeep: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, jab() {} }, terrain = new Terrain(stage), actors = new Actors(stage, terrain);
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
    const now = terrain.ground; terrain.keeping = true; take(room(5, 'main')); expect(terrain.ground).toBe(old); expect(terrain.kept.ground).toBe(now); expect(old.group.visible).toBe(true); terrain.drop();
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
