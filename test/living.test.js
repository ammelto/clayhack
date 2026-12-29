// What makes the set feel alive: what the clay remembers, squares that come up, decor that gives and rooms with a trim.
// None of it may touch the game, tell the player anything they have not seen, or go on for ever.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { COLS, ROWS } from '../src/protocol.js';
import tables from '../src/data/tables.json';
import { monsters } from '../src/engine/glyphs.js';
import { build, creatures, decorNamed } from '../src/models/registry.js';
import { pressed } from '../src/models/bodies/pressed.js';
import { KINDS, LIFE, MOST, Memory, damp, gaitOf, pitOf } from '../src/view/memory.js';
import { roomTrims } from '../src/view/rooms.js';
import { BURIED, STIRS, delay, opening, rise, stir } from '../src/view/stir.js';
import { THEME_NAMES, decorFor, themeFor } from '../src/view/themes.js';
import { TOOLS } from '../src/view/worked.js';

const dog = { letter: 'd', name: 'jackal', size: 1, moves: 'feet' }, man = { letter: '@', name: 'human', size: 2, moves: 'feet' }, foot = { kind: 'boot', w: 0.07, l: 0.12 };
describe('the clay remembers', () => {
  it('footprints, and smooths them out again as the hero walks on', () => {
    const m = new Memory(); m.tread(man, foot, 4.1, 3, 1); expect(m.marks).toMatchObject([{ kind: 'boot', x: 4.1, z: 3, turn: 1, w: 0.07, l: 0.12 }]);
    const one = m.marks[0], before = m.left(one); for (let i = 0; i < 30; i++) m.tick(); expect(m.left(one)).toBeLessThan(before); for (let i = 0; i < LIFE.boot; i++) m.tick(); expect(m.marks).toEqual([]);
  });
  it('nothing of whoever does not walk, or is only sensed', () => {
    const how = (name) => gaitOf(monsters.find((m) => m.name === name)); expect(gaitOf({ ...man, detected: true })).toBeNull(); expect(gaitOf({ ...man, steed: { moves: 'air' } })).toBeNull();
    for (const name of ['floating eye', 'bat', 'killer bee', 'ghost', 'red dragon', 'yellow light', 'fog cloud']) expect(how(name), name).toBeNull();
    for (const name of ['kobold', 'soldier ant', 'cave spider', 'cockatrice', 'grid bug', 'iron golem', 'newt', 'human']) expect(how(name), name).toBe('feet'); for (const name of ['garter snake', 'long worm', 'acid blob', 'gray ooze']) expect(how(name), name).toBe('belly');
  });
  it('one furrow behind whoever goes on their belly, as far as they have got', () => {
    const m = new Memory(); let f = null; for (const x of [3, 3.3, 3.7, 4]) f = m.drag(f, 0.1, { x: 3, z: 5 }, { x, z: 5 }); expect(m.marks.length).toBe(1); expect(m.marks[0]).toMatchObject({ kind: 'drag', x: 3.5, z: 5 }); expect(m.marks[0].l).toBeCloseTo(0.56);
    m.enter(7); f = m.drag(f, 0.1, { x: 1, z: 1 }, { x: 2, z: 1 }); expect(m.marks.length).toBe(1);
  });
  it('where something heavy came down, but not what it really is', () => {
    const heft = (name) => tables.objects.find((o) => o[0] === name)[2]; for (const name of ['rock', 'mace', 'boulder', 'heavy iron ball']) expect(pitOf(heft(name)), name).toBeGreaterThan(0); for (const name of ['arrow', 'dart', 'apple', 'leather gloves', 'scroll', 'gold piece']) expect(pitOf(tables.objects.find((o) => o[0] === name)?.[2]), name).toBe(0);
    expect(pitOf(heft('boulder'))).toBeGreaterThan(pitOf(heft('rock'))); for (const alike of [['luckstone', 'loadstone', 'touchstone', 'flint'], ['kicking boots', 'speed boots', 'levitation boots'], ['gauntlets of power', 'leather gloves'], ['helmet', 'helm of telepathy'], ['oil lamp', 'magic lamp']]) expect(new Set(alike.map((n) => heft(n))).size, alike[0]).toBe(1);
    const m = new Memory(); m.pit(5, 5, 0, 0.1, 0.1, 1); expect(m.marks).toEqual([]); m.pit(5, 5, 0, 0.1, 0.1, 10); expect(m.marks.length).toBe(1);
  });
  it('each level by itself, until a new game', () => {
    const m = new Memory(); m.enter(1); m.tread(dog, foot, 4, 3, 0); const n = m.marks.length; m.enter(2); expect(m.marks).toEqual([]); m.enter(1); expect(m.marks.length).toBe(n); m.forget(); m.enter(2); m.enter(1); expect(m.marks).toEqual([]);
  });
  it('blows, blasts, boulders and the dead, but never too much', () => {
    const m = new Memory(); m.blow(5, 5, 1, 0, dog); m.blast(6, 5, 0x222222); m.roll({ x: 7, y: 5 }, { x: 8, y: 5 }); m.smear(9, 5, 0x55aa55, dog); expect(m.marks.map((k) => k.kind)).toEqual(['gouge', 'crater', 'groove', 'smear']); expect(m.marks.every((k) => KINDS.includes(k.kind))).toBe(true);
    for (let i = 0; i < 2000; i++) m.smear(i % 70, 5, 0x55aa55, dog); expect(m.marks.length).toBeLessThanOrEqual(MOST);
  });
  it('knows wet from dry by what is near', () => {
    const out = damp([{ x: 10, y: 10, sym: 'S_pool' }, { x: 40, y: 10, sym: 'S_lava' }], COLS, ROWS, new Float32Array(COLS * ROWS * 2)), at = (x, y) => [...out.slice((y * COLS + x) * 2, (y * COLS + x) * 2 + 2)];
    expect(at(11, 10)[0]).toBeGreaterThan(0); expect(at(11, 10)[1]).toBe(0); expect(at(41, 10)[1]).toBeGreaterThan(0); expect(at(41, 10)[0]).toBe(0); expect(at(25, 10)).toEqual([0, 0]);
  });
});

describe('what moves', () => {
  it('comes up in a ripple, soon, and then rests', () => {
    expect(delay(0)).toBe(0); expect(delay(3)).toBeLessThan(delay(9)); expect(delay(80)).toBeLessThanOrEqual(0.7);
    for (const wall of [true, false]) { expect(rise(-0.1, wall).y).toBe(BURIED); expect(rise(0.1, wall)).not.toBeNull(); expect(rise(0.5, wall)).toBeNull(); }
  });
  it('sinks the clay open as a square comes up, never back, and is through when the square is', () => { let was = 0; for (let t = -0.2; t < 1; t += 0.02) { const now = opening(t); expect(now).toBeGreaterThanOrEqual(was); expect(now).toBeLessThanOrEqual(1); if (t < -0.01) expect(now).toBe(0); if (!rise(t, false)) expect(now).toBe(1); was = now; } });
  it('gives only when stirred, and always comes to rest', () => {
    for (const [model, s] of Object.entries(STIRS)) { expect(decorNamed(model), model).toBeTruthy(); for (const how of ['pass', 'shake']) if (s[how]) for (const luck of [0, 0.4, 1]) { expect(stir(model, how, 2, luck), model).toBeNull(); expect(Object.values(stir(model, how, 0.15, luck)).every(Number.isFinite), model).toBe(true); } }
    expect(stir('pillar', 'pass', 0)).toBeNull(); expect(stir('urn', 'pass', 0)).toBeNull();
  });
  it('squashes the dying flat without losing a point, and leaves the living model alone', () => {
    const body = new THREE.Group(), g = new THREE.SphereGeometry(0.3, 16, 12), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x44aa44 })); m.position.y = 0.3; body.add(m); const was = [...g.attributes.position.array], p = pressed(body), top = () => new THREE.Box3().setFromObject(p.model, true);
    const tall = top().max.y; p.press(1); const flat = top(); expect(flat.max.y).toBeLessThan(tall * 0.6); expect(flat.max.x).toBeGreaterThan(0.3); expect(flat.min.y).toBeGreaterThanOrEqual(-1e-6); expect([...g.attributes.position.array]).toEqual(was); p.press(0); expect(top().max.y).toBeCloseTo(tall, 4); expect(p.color).toBe(0x44aa44); p.dispose();
  });
  it('gives cats and dogs an ear to twitch', () => {
    for (const name of ['little dog', 'kitten', 'jackal', 'sewer rat']) { expect(creatures.some((c) => [].concat(c.name).includes(name)), name).toBe(true); expect(build({ kind: 'creature', name, letter: 'd', color: 3 }).getObjectByName('ear'), name).toBeTruthy(); }
  });
});

describe('rooms the player can tell apart', () => {
  const room = (extra = {}, known = () => true) => (x, y) => { if (x < 5 || x > 11 || y < 5 || y > 9 || !known(x, y)) return null; const edge = x === 5 || x === 11 ? 'S_vwall' : y === 5 || y === 9 ? 'S_hwall' : 'S_room'; return { sym: 'S_room', thing: null, ...(edge !== 'S_room' && { sym: edge }), ...extra[`${x},${y}`] }; };
  const ware = { thing: { kind: 'object' } }, wares = { '6,6': ware, '7,6': ware, '8,6': ware };
  it('is a shop only with a keeper and wares, and stays one', () => {
    const seed = { what: 'shop', x: 9, y: 7 }; expect(roomTrims(room(), [seed]).size).toBe(0); const trims = roomTrims(room(wares), [seed]); expect(trims.size).toBe(7 * 5 - 5 * 3); expect(new Set(trims.values())).toEqual(new Set(['shop'])); expect(roomTrims(room(), [seed]).size).toBe(20); expect(roomTrims(room(wares), []).size).toBe(0);
  });
  it('is a temple only where the altar has been seen too', () => { expect(roomTrims(room(), [{ what: 'temple', x: 7, y: 7 }]).size).toBe(0); expect(roomTrims(room({ '8,7': { sym: 'S_altar' } }), [{ what: 'temple', x: 7, y: 7 }]).size).toBe(20); });
  it('trims no wall that has not been seen', () => { const trims = roomTrims(room({ '8,7': { sym: 'S_throne' } }, (x) => x < 10), [{ what: 'throne', x: 8, y: 7 }]); expect(trims.size).toBeGreaterThan(0); expect([...trims.keys()].every((sq) => sq % COLS < 10)).toBe(true); });
  it('hangs the trim on walls that face the room, with nothing but fire beside it', () => {
    for (const what of ['shop', 'temple', 'throne']) { expect(decorNamed(`trim-${what}`)).toBeTruthy(); for (const n of THEME_NAMES) { const t = themeFor(n, n), at = (x, y) => (y === 5 ? { sym: 'S_hwall' } : y > 5 ? { sym: 'S_room' } : null); for (let x = 4; x < 12; x++) { const put = decorFor(x, 5, at, t, what).map((d) => d.model); expect(put.filter((m) => m === `trim-${what}`).length).toBe(1); expect(put.some((m) => /banner|vines|crest/.test(m)), n).toBe(false); expect(decorFor(x, 5, at, t).some((d) => /^trim/.test(d.model))).toBe(false); } } }
  });
});
