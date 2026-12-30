// What is thrown: how the director tells it (game/throws.js), how it goes through the air (view/flight.js), and what is left of it on the set (view/missiles.js).
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { DROPS, airtime, bitAt, burst, crown, drop, height, markOf, ruinOf, settle, settles, spinOf, turns } from '../src/view/flight.js';
import { build } from '../src/models/registry.js';
import { play as game } from './player.mjs';

vi.mock('../src/models/shelf.js', () => ({ keyOf: JSON.stringify, get: (spec) => {
  const box = () => new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3).translate(0, 0.15, 0), new THREE.MeshPhysicalMaterial({ color: 0xa8a29a })); if (spec.kind === 'terrain') return box(); const g = new THREE.Group(); g.userData.spec = spec;
  if (spec.name === 'shards') for (const name of ['shard0', 'shard1', 'shard2', 'shard3', 'neck', 'cork', 'drop', 'crumb']) { const p = new THREE.Group().add(box()); p.name = name; g.add(p); } else g.add(box()); return g;
}, want: async () => {} }));
const { Actors } = await import('../src/view/actors.js'), { Terrain } = await import('../src/view/terrain.js'), { Director } = await import('../src/game/director.js');

const floor = { sym: 'S_room', color: 7 }, beat = { t: 'beat' }, obj = (name, cls, color, heft) => ({ kind: 'object', name, cls, color, heft }), ROCK = obj('rock', 'rock', 7, 10), POTION = obj('ruby', 'potion', 1, 20), HERO = { id: 1, name: 'valkyrie', letter: '@', color: 7, size: 2, hero: true }, ORC = { id: 9, name: 'hill orc', letter: 'o', color: 3, size: 2 };
const cell = (x, y, { who = null, thing = null } = {}) => ({ t: 'cell', x, y, terrain: who ? null : floor, thing, who });
const shown = (x, thing, back = {}) => [cell(x, 5, { thing }), beat, cell(x, 5, back)], fly = (thing, ...xs) => xs.flatMap((x) => shown(x, thing));
const throws = (r) => r.steps.flat().filter((c) => c.do === 'throw');
const bare = () => { const l = [{ t: 'clear' }]; for (let y = 1; y < 11; y++) for (let x = 1; x < 16; x++) l.push(cell(x, y)); return l; };

describe('what the director says of a throw', () => {
  const start = (...more) => { const d = new Director(); d.take([...bare(), cell(3, 5, { who: HERO }), ...more]); return d; }, toss = { t: 'throw', id: 1, shot: false };
  it('is one flight, from the hand to where it lies', () => {
    const r = start().take([toss, ...fly(ROCK, 4, 5, 6), cell(7, 5, { thing: ROCK }), beat, cell(7, 5), cell(7, 5, { thing: ROCK })]), [f] = throws(r); expect(throws(r)).toHaveLength(1);
    expect(f).toMatchObject({ by: 1, thing: { name: 'rock' }, hit: null, lands: { x: 7, y: 5 } }); expect(f.path.map((p) => p.x)).toEqual([4, 5, 6, 7]); expect(r.steps.flat().filter((c) => c.do === 'beat').every((b) => b.air)).toBe(true);
    expect(r.steps.flat().filter((c) => c.ends).map((c) => c.cell.x)).toEqual([7]);
  });
  it('ends at whoever it hits, and says so if it comes apart', () => {
    const r = start(cell(6, 5, { who: ORC })).take([toss, ...fly(POTION, 4, 5), { t: 'missile', x: 6, y: 5, thing: POTION, broke: true, thrown: true, target: 9 }, { t: 'sound', name: 'potion_crash_and_break', volume: 50 }]);
    expect(throws(r)).toHaveLength(1); expect(throws(r)[0]).toMatchObject({ hit: { x: 6, y: 5, target: 9, broke: true }, lands: null }); expect(r.steps.flat().some((c) => c.do === 'missile' || c.do === 'sound')).toBe(false);
  });
  it('leaves whoever it flies over where they are', () => {
    const r = start(cell(5, 5, { who: ORC })).take([toss, ...shown(4, ROCK), ...shown(5, ROCK, { who: ORC }), ...shown(6, ROCK), cell(7, 5, { thing: ROCK })]); expect(r.steps.flat().some((c) => ['exit', 'enter', 'move'].includes(c.do))).toBe(false); expect(throws(r)[0].path.map((p) => p.x)).toEqual([4, 5, 6]);
  });
  it('is told of what goes no further than the next square', () => expect(throws(start().take([toss, cell(4, 5, { thing: ROCK })]))[0]).toMatchObject({ path: [], thing: { name: 'rock' }, lands: { x: 4, y: 5 } }));
});

describe('the way through the air', () => {
  it('begins in the hand, ends where it should, and goes over things in between', () => { expect(height(0, 0.6, 0.1, 0.5)).toBe(0.6); expect(height(1, 0.6, 0.1, 0.5)).toBeCloseTo(0.1); expect(height(0.5, 0.6, 0.1, 0.5)).toBeGreaterThan(0.7); });
  it('takes longer the further it is, but never long, and less for what is shot', () => { for (let n = 1; n < 20; n++) { expect(airtime(n + 1)).toBeGreaterThanOrEqual(airtime(n)); expect(airtime(n)).toBeLessThanOrEqual(0.75); expect(airtime(n, true)).toBeLessThan(airtime(n)); } });
  it('has arrows go point first, coins spin flat, and bottles tumble', () => { expect(['arrow', 'dagger', 'spear'].map((name) => spinOf({ name, cls: 'weapon' }))).toEqual(['point', 'point', 'point']); expect(spinOf({ name: 'gold piece', cls: 'coin' })).toBe('flat'); expect(spinOf(POTION)).toBe('over'); expect(turns(5, 'point')).toBe(0); expect(turns(1, 'over')).toBeGreaterThan(0); });
  it('dents with what is hard and heavy, and with nothing soft', () => { expect(markOf(ROCK)).toBe('dent'); expect(markOf({ name: 'dagger', cls: 'weapon', heft: 10 })).toBe('stab'); expect(markOf(POTION)).toBeNull(); expect(markOf({ name: 'apple', cls: 'food', heft: 2 })).toBeNull(); });
  it('comes to rest: whole, in its place, and still', () => { for (const spin of ['over', 'flat', 'point']) for (const heft of [1, 10, 480]) { const n = settles(spin, heft); expect(settle(0, spin, heft).back).toBe(1); expect(settle(n - 1 / 12, spin, heft)).toEqual({ back: 0, up: 0, tall: 1, turn: 0 }); expect(settle(n, spin, heft)).toBeNull(); } expect(drop(DROPS - 1 / 12)).toEqual({ gone: 1, up: 0, tall: 1 }); expect(drop(DROPS)).toBeNull(); });
});

describe('what is left of a bottle', () => {
  const ruin = ruinOf(POTION);
  it('is glass, its neck and its cork, and what was in it', () => { expect(new Set(burst(ruin).map((b) => b.sort))).toEqual(new Set(['shard', 'neck', 'cork', 'drop'])); expect(ruinOf({ name: 'mirror', cls: 'tool' })).toEqual({ shell: 'glass', wet: false }); expect(ruinOf({ name: 'cream pie', cls: 'food' }).shell).toBeNull(); });
  it('is soon gone, for nothing may lie on a floor that is not there', () => { for (const seed of [1, 5, 77]) for (const b of burst(ruin, { y: 0.5, dx: 1, seed })) { expect(bitAt(b, 0, 0.5).y).toBeCloseTo(0.5); expect(bitAt(b, b.land - 1e-4, 0.5).y).toBeLessThan(0.02); expect(bitAt(b, 3, 0.5)).toBeNull(); } expect(crown(1)).toBeNull(); });
  it('does not go through walls', () => { for (const b of burst(ruin, { y: 0.4, dx: 1, seed: 3, open: () => false })) expect(Math.max(Math.abs(b.x), Math.abs(b.z))).toBeLessThanOrEqual(0.44 + 1e-9); });
  it('is sculpted: every bit there is a name for', () => { const g = build({ kind: 'effect', name: 'shards', color: 7 }); for (const b of burst({ ...ruin, crumbs: 3 })) expect(g.getObjectByName(b.sort === 'shard' ? `shard${b.n % 4}` : b.sort), b.sort).toBeTruthy(); });
});

describe('on the set', () => {
  function scene(...things) {
    const stage = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), onPose: [], onView: [], onDeep: [], angle: 0, at: new THREE.Vector3(), goal: new THREE.Vector3(), fires: new Map(), heat: { watch() {} }, torch: new THREE.Object3D(), setting() {}, mood() {}, look() {}, jab() {} };
    const terrain = new Terrain(stage), actors = new Actors(stage, terrain), director = new Director(), heard = []; let t = 0; actors.onCue = (c) => heard.push(c.do);
    const play = (events) => actors.play(director.take(events).steps), run = (n) => { while (n--) { t += 1 / 12; for (const f of stage.onPose) f(t); } }; play([...bare(), cell(3, 5, { who: HERO }), ...things]); run(8);
    const lies = (x, y = 5) => (terrain.squares.get(y * 80 + x)?.lying || []).length, marks = (kind) => terrain.memory.marks.filter((m) => m.kind === kind), size = () => { let n = 0; terrain.scene.traverse(() => n++); return n; }; return { stage, terrain, actors, play, run, lies, marks, heard, size };
  }
  const toss = { t: 'throw', id: 1, shot: false }, rock = [toss, ...fly(ROCK, 4, 5, 6), ...shown(7, ROCK), cell(7, 5, { thing: ROCK })], bottle = [toss, ...fly(POTION, 4, 5, 6), { t: 'missile', x: 6, y: 5, thing: POTION, broke: true, thrown: true, target: null }];
  it('a rock thuds into the clay short of where it lies, and only lies there once it has rolled there', () => {
    const s = scene(); s.play(rock); s.run(4); expect(s.marks('thud')).toEqual([]); expect(s.lies(7)).toBe(0); s.run(6); expect(s.marks('thud')).toHaveLength(1); expect(s.marks('thud')[0].x).toBeLessThan(6.8); expect(s.marks('thud')[0].deep).toBeGreaterThan(0.05); expect(s.marks('pit')).toEqual([]);
    s.run(30); expect(s.lies(7)).toBe(1); expect(s.actors.missiles.busy).toBe(false); expect(s.heard.filter((h) => /thrown|landed/.test(h))).toEqual(['thrown', 'landed']);
  });
  it('a bottle bursts, stains the clay in its colour, and leaves nothing lying about', () => {
    const s = scene(), before = s.size(); s.play(bottle); s.run(12); expect(s.size()).toBeGreaterThan(before + 10); expect(s.marks('splash')).toHaveLength(1); expect(s.marks('splash')[0].color).not.toBeNull(); s.run(40); expect(s.size()).toBe(before); expect(s.marks('nick').length).toBeGreaterThan(0); expect(s.heard.filter((h) => h === 'broken')).toHaveLength(1); expect(s.lies(6)).toBe(0);
  });
  it('a rock dents whoever it hits, as it hits them. The hero is never dented, and a bottle dents nobody', () => {
    const at = (thing, broke) => { const s = scene(cell(6, 5, { who: ORC })); s.play([toss, ...fly(thing, 4, 5), { t: 'missile', x: 6, y: 5, thing, broke, thrown: true, target: 9 }]); s.run(3); expect(s.terrain.memory.blows(9)).toHaveLength(0); s.run(12); return s.terrain.memory.blows(9).map((b) => b.kind); }; expect(at(ROCK, false)).toEqual(['dent']); expect(at(POTION, true)).toEqual([]);
    const s = scene(cell(7, 5, { who: ORC })); s.play([{ t: 'throw', id: 9, shot: false }, ...fly(ROCK, 6, 5, 4), { t: 'missile', x: 3, y: 5, thing: ROCK, broke: false, thrown: false, target: 1 }]); s.run(20); expect(s.terrain.memory.blows(1)).toEqual([]);
  });
  it('leaves the same behind for a player in a hurry', () => {
    const s = scene(cell(5, 8, { who: ORC })), before = s.size(); s.play([...rock, ...bottle, toss, { t: 'missile', x: 5, y: 8, thing: ROCK, broke: false, thrown: true, target: 9 }]); s.play([]); expect(s.marks('splash')).toHaveLength(1); expect(s.terrain.memory.blows(9)).toHaveLength(1);
    s.run(50); expect(s.marks('thud')).toHaveLength(1); expect(s.lies(7)).toBe(1);      // that one was in the air already, and flies on expect(s.size() - before).toBeLessThan(8); expect(s.actors.missiles.busy).toBe(false);
  });
  it('what comes back ends in the hand', () => { const s = scene(), f = { thing: ROCK, by: null, hit: null, lands: null, on: { x: 7, y: 5 }, path: [{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }] }; expect(s.actors.missiles.course(f).end).toEqual({ x: 3, y: 5 }); });
  it('takes nothing along to another level', () => { const s = scene(); s.play(bottle); s.run(7); s.play([...bare(), cell(3, 5, { who: HERO })]); s.run(3); expect(s.actors.missiles.busy).toBe(false); expect(s.marks('splash')).toEqual([]); });
  it('does without tumbling and crumbs where the player wants it calm', () => { const s = scene(); s.stage.calm = true; s.play(rock); s.run(40); expect(s.lies(7)).toBe(1); expect(s.marks('thud')).toHaveLength(1); });
});

describe('the real game', () => {
  // Plays these commands, [key, what, which way], and gives back every throw that was told of.
  async function throwsIn(todo, seed) {
    const pack = {}, d = new Director(), seen = []; let i = 0, now = null;
    const log = await game((ask, m) => {
      for (const e of m.events) if (e.t === 'message') { const r = /^(\w) - (.*)\.$/.exec(e.text); if (r) pack[r[1]] = r[2]; } seen.push(...throws(d.take(m.events)));
      if (ask.kind === 'command') { now = todo[i++]; return now ? { key: now[0] } : null; } if (ask.kind === 'line') return { text: now[1] };
      if (ask.kind === 'key') return { key: /want to/.test(ask.query) ? Object.keys(pack).filter((k) => new RegExp(now[1]).test(pack[k])).at(-1) || '\x1b' : /direction/.test(ask.query) ? now[2] : '\x1b' }; return ask.kind === 'menu' ? { picks: null } : { key: '\x1b' };
    }, { seed, options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none', legacy: false } });
    expect(log.crash).toBeNull(); return seen;
  }
  it('says who throws what, and what comes of it', async () => {
    const seen = await throwsIn([['\x17', '3 potions of water'], ['\x17', '3 rocks'], ['t', 'potion', 'h'], ['t', 'rock', 'h'], ['t', 'rock', 'l']], 7);
    expect(seen).toHaveLength(3); for (const f of seen) expect(f.by).toBe(1); const [water, ...rocks] = seen; expect(water.thing.cls).toBe('potion'); expect(water.hit.broke).toBe(true); for (const r of rocks) { expect(r.thing.name).toBe('rock'); expect(r.lands || r.hit).toBeTruthy(); }
  });
  it('tells what comes back as going out, and then home', async () => { const [out, home] = await throwsIn([['\x17', 'blessed +3 aklys'], ['w', 'aklys|thonged'], ['t', 'aklys|thonged', 'h']], 10); expect(out).toMatchObject({ by: 1, lands: null }); expect(home).toMatchObject({ by: null, on: out.path.at(-1) }); });
  it('tells what is kicked, which nobody lets go of', async () => { const [f] = await throwsIn([['\x17', 'rock'], ['d', 'rock'], ['h'], ['\x04', null, 'l']], 9); expect(f).toMatchObject({ by: null, thing: { name: 'rock' } }); expect(f.lands).toBeTruthy(); });
});
