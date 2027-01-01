// Where feet come down, and what they come down on. All of it is only for show.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build } from '../src/models/registry.js';
import { Legs, planted, solesOf } from '../src/view/feet.js';
import { Actors } from '../src/view/actors.js';
import { Memory } from '../src/view/memory.js';
import { HERO } from '../src/protocol.js';

const model = (name, letter = '@') => build({ kind: 'creature', name, letter, color: 7 });
const soleAt = (o, side) => new THREE.Box3().setFromObject(o.getObjectByName(`foot-${side > 0 ? 'right' : 'left'}`)).getCenter(new THREE.Vector3());

describe('what a doll stands on', () => {
  const man = model('valkyrie'), dog = model('little dog', 'd'), snake = model('garter snake', 'S'), wizard = model('wizard');
  it('is two feet for people, also under a robe', () => { for (const o of [man, wizard]) expect(solesOf(o).map((s) => [s.kind, s.side])).toEqual([['boot', -1], ['boot', 1]]); });
  it('is a paw for each leg of a dog, left and right alike', () => { const s = solesOf(dog); expect(s.length).toBe(4); expect(s.every((p) => p.kind === 'paw')).toBe(true); expect(Math.abs(s.reduce((n, p) => n + p.x, 0))).toBeLessThan(0.05); });
  it('is something for a snake', () => expect(solesOf(snake).length).toBeGreaterThan(0));
  it('is under its feet', () => { for (const s of solesOf(man)) { const c = soleAt(man, s.side); expect(Math.abs(c.x - s.x)).toBeLessThan(0.02); expect(Math.abs(c.z - s.z)).toBeLessThan(0.03); } });
});

describe('feet', () => {
  it('reach the very spot that is pressed, whichever way the body stands, and flat', () => {
    const o = model('valkyrie'), legs = Legs.of(o), body = new THREE.Group(); body.add(o); expect(legs).toBeTruthy();
    for (const turn of [0, 1.2, -2.5]) for (const lead of [-1, 1]) { body.position.set(5, 0, 7); body.rotation.y = turn; body.scale.set(1.03, 0.94, 1.03); const spots = planted(solesOf(o), 5, 7, turn, lead); expect(legs.reach(spots, 0, 1)).toBe(0); body.updateMatrixWorld(true); for (const s of spots) { const c = soleAt(o, s.side); expect(Math.hypot(c.x - s.x, c.z - s.z)).toBeLessThan(0.035); expect(c.y).toBeGreaterThan(0); expect(c.y).toBeLessThan(0.1); } }
  });
  it('come along when the body has gone too far, and hang as they were made after a rest', () => { const o = model('valkyrie'), legs = Legs.of(o); expect(legs.reach(planted(solesOf(o), 3, 0, 0), 0, 1)).toBeGreaterThan(2); expect(soleAt(o, 1).x).toBeLessThan(0.4); legs.rest(); expect(soleAt(o, 1).x).toBeCloseTo(solesOf(o)[1].x, 1); });
  it('come down one ahead of the other', () => { const to = planted(solesOf(model('valkyrie')), 0, 1, 0, 1); expect(to[1].z).toBeGreaterThan(to[0].z + 0.1); });
});

describe('a step', () => {
  // Just enough of a set to walk on. The models are not there, so what they stand on is given to them.
  const set = (takes = () => true) => {
    const memory = new Memory(), none = () => {}, stage = { scene: new THREE.Scene(), onPose: [], angle: 0, torch: new THREE.Object3D(), look: none }, terrain = { memory, takes, under: () => null, height: () => 0, lift: () => 0, brush: none, meet: none, spring: none, ready: () => true };
    globalThis.navigator ??= {}; globalThis.Worker ??= class { postMessage() {} }; const actors = new Actors(stage, terrain); return { memory, actors, run: (from, to) => { for (let t = from; t <= to + 1e-9; t += 1 / 12) stage.onPose[0](t); } };
  };
  const who = (more) => ({ key: HERO, id: HERO, name: 'human', letter: '@', color: 7, size: 2, moves: 'feet', x: 3, y: 3, ...more }), soles = [-1, 1].map((side) => ({ x: side * 0.1, z: 0.05, w: 0.066, l: 0.115, kind: 'boot', side }));
  const go = (s, w, x) => { const a = s.actors.all.get(w.key); if (a && !a.soles.length) { a.soles = soles; a.size = 1; a.stands = null; } s.actors.play([[{ do: 'move', key: w.key, from: { x: x - 1, y: 3 }, to: { x, y: 3 }, who: { ...w, x } }]]); };
  it('leaves no print until the feet are down, and then right there', () => {
    const s = set(), w = who(); s.actors.play([[{ do: 'enter', who: w }]]); s.run(0, 0.5); expect(s.memory.marks).toEqual([]); go(s, w, 4); s.run(0.55, 0.6); expect(s.memory.marks).toEqual([]); s.run(0.7, 1.2);
    const a = s.actors.all.get(HERO); expect(s.memory.marks.map((m) => m.kind)).toEqual(['boot', 'boot']); expect(s.memory.marks.map((m) => [m.x, m.z])).toEqual(a.stands.map((f) => [f.x, f.z])); for (const m of s.memory.marks) expect(Math.hypot(m.x - 4, m.z - 3)).toBeLessThan(0.2); s.run(1.3, 4); expect(s.memory.marks.length).toBe(2);
  });
  it('takes no longer because of what the clay does after it, and whoever does something else is done with it', () => {
    const s = set(), w = who(); s.actors.play([[{ do: 'enter', who: w }]]); s.run(0, 0.2); go(s, w, 4); const a = s.actors.all.get(HERO); s.run(0.3, 0.6); expect(a.to.x).toBe(4); expect(a.group.position.x).toBe(4); expect(a.acts.map((k) => [k.kind, !!k.down])).toEqual([['move', true]]); a.act('flinch', { dx: 0, dy: 0 }); expect(a.acts.map((k) => k.kind)).toEqual(['flinch']);
    s.run(0.7, 1.6); expect(a.acts).toEqual([]); expect(a.group.position.y).toBe(0);
  });
  it('is the plain hop until the tenth level, and more with every ten after it; but only for the hero, and in their own shape', () => {
    const walk = (level, more = {}) => {
      const s = set(), w = who({ hero: true, ...more }); s.actors.play([[{ do: 'grow', level }, { do: 'enter', who: w }]]); s.run(0, 0.2); go(s, w, 4); const a = s.actors.all.get(HERO), seen = { lean: 0, turn: 0, arms: false }, none = () => {}; a.joints = { right: {}, left: {} }; a.legs = { swing: none, reach: none, rest: none }; a.bend = (b) => { if (b?.right) seen.arms = true; };
      for (let t = 0.3; t < 0.75; t += 1 / 12) { s.run(t, t); seen.lean = Math.max(seen.lean, Math.abs(a.body.rotation.x)); seen.turn = Math.max(seen.turn, Math.abs(a.body.rotation.y)); } expect(a.to.x).toBe(4); expect(a.group.position.x).toBe(4); return [seen.lean > 0.05, seen.arms, seen.turn > 0.05];
    };
    expect([1, 9, 10, 19, 20, 29, 30].map((l) => walk(l))).toEqual([[false, false, false], [false, false, false], [true, false, false], [true, false, false], [true, true, false], [true, true, false], [true, true, true]]);
    expect(walk(1, { hero: false })).toEqual([true, true, true]); expect(walk(1, { name: 'jackal', letter: 'd' })[0]).toBe(true);
  });
  it('is a plain hop with reduced motion, with nothing turned or bent, and over as soon as before', () => {
    const s = set(), w = who(); s.actors.stage.calm = true; s.actors.play([[{ do: 'enter', who: w }]]); s.run(0, 0.2); go(s, w, 4); const a = s.actors.all.get(HERO); let high = 0; for (let t = 0.3; t < 0.55; t += 1 / 12) { s.run(t, t); high = Math.max(high, a.group.position.y); expect([a.body.rotation.x, a.body.rotation.y, a.body.rotation.z].every((v) => Math.abs(v) < 0.05)).toBe(true); expect(a.limber).toBeFalsy(); } expect(high).toBeGreaterThan(0.1); s.run(0.6, 0.75); expect(a.acts).toEqual([]);
  });
  it('leaves its prints also when the player is in a hurry', () => { const s = set(), w = who(); s.actors.play([[{ do: 'enter', who: w }]]); s.run(0, 0.2); for (const x of [4, 5, 6]) go(s, w, x); expect(new Set(s.memory.marks.map((m) => Math.round(m.x)))).toEqual(new Set([4, 5])); s.run(0.3, 1); expect(s.memory.marks.length).toBe(6); });
  it('leaves nothing in the air, on water, or of whoever flies', () => {
    for (const [w, takes, floating] of [[who({ moves: 'air' })], [who(), () => false], [who(), undefined, true]]) { const s = set(takes); s.actors.play([[{ do: 'gear', gear: { flags: floating ? ['floating'] : [], worn: {} } }, { do: 'enter', who: w }]].map((l) => (s.actors.stage.mood = () => {}, l))); s.run(0, 0.2); go(s, w, 4); s.run(0.3, 1.2); expect(s.memory.marks).toEqual([]); }
  });
  it('drags a furrow along behind a belly', () => { const s = set(), w = who({ key: 9, id: 9, name: 'garter snake', letter: 'S', moves: 'belly' }); s.actors.play([[{ do: 'enter', who: w }]]); s.run(0, 0.2); go(s, w, 4); s.run(0.25, 0.42); const [m] = s.memory.marks; expect(m.kind).toBe('drag'); expect(m.x + m.l).toBeLessThan(4); s.run(0.5, 1); expect(s.memory.marks.length).toBe(1); expect(m.x).toBeCloseTo(3.5); });
});
