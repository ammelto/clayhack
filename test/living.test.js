// What makes the set feel alive: what the clay remembers, squares that come up, decor that gives, rooms with a trim, and life on the land below.
// None of it may touch the game, tell the player anything they have not seen, or go on for ever.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { COLS, ROWS } from '../src/protocol.js';
import { build, creatures, decorNamed, propNamed } from '../src/models/registry.js';
import { pressed } from '../src/models/bodies/pressed.js';
import { KINDS, LIFE, MOST, Memory, damp, gaitOf } from '../src/view/memory.js';
import { roomTrims } from '../src/view/rooms.js';
import { BURIED, STIRS, delay, rise, stir } from '../src/view/stir.js';
import { TOOLBOX, LAND, THEME_NAMES, belowFor, decorFor, themeFor } from '../src/view/themes.js';
import { TOOLS } from '../src/view/worked.js';

const dog = { letter: 'd', name: 'jackal', size: 1 }, man = { letter: '@', name: 'human', size: 2 };
describe('the clay remembers', () => {
  it('footprints, and smooths them out again as the hero walks on', () => {
    const m = new Memory(); m.step(man, { x: 3, y: 3 }, { x: 4, y: 3 }); expect(m.marks.length).toBeGreaterThan(0); expect(m.marks.every((k) => k.kind === 'boot' && k.x > 2.4 && k.x < 4.6 && Math.abs(k.z - 3) < 0.5)).toBe(true);
    const one = m.marks[0], before = m.left(one); for (let i = 0; i < 30; i++) m.tick(); expect(m.left(one)).toBeLessThan(before); for (let i = 0; i < LIFE.boot; i++) m.tick(); expect(m.marks).toEqual([]);
  });
  it('nothing of whoever does not walk, or is only sensed', () => {
    const m = new Memory(); for (const who of [{ letter: 'e', name: 'floating eye', size: 1 }, { ...man, detected: true }]) { expect(gaitOf(who)).toBeNull(); m.step(who, { x: 1, y: 1 }, { x: 2, y: 1 }); } expect(m.marks).toEqual([]);
  });
  it('each level by itself, until a new game', () => {
    const m = new Memory(); m.enter(1); m.step(dog, { x: 3, y: 3 }, { x: 4, y: 3 }); const n = m.marks.length; m.enter(2); expect(m.marks).toEqual([]); m.enter(1); expect(m.marks.length).toBe(n); m.forget(); m.enter(2); m.enter(1); expect(m.marks).toEqual([]);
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

describe('the land below', () => {
  it('has something of its own to live in every theme, and tools that made it', () => {
    for (const n of THEME_NAMES) { const t = themeFor(n, n); expect(TOOLS, n).toContain(t.tool); expect(t.below.length, n).toBeGreaterThan(0); for (const m of [...t.below, ...TOOLBOX]) expect(propNamed(`below-${m}`), m).toBeTruthy(); }
  });
  it('goes by the place alone, with the workshop only past the edges of the map', () => {
    const t = themeFor('main', 'Dlvl:3'); let homes = 0, tools = 0; for (let i = -8; i < 48; i++) for (let j = -6; j < 18; j++) { const b = belowFor(i, j, t, COLS, ROWS); expect(belowFor(i, j, t, COLS, ROWS)).toEqual(b); if (!b) continue; const inside = i * LAND > -1 && i * LAND < COLS && j * LAND > -1 && j * LAND < ROWS; expect(b.tool && inside).toBe(false); if (b.tool) tools++; else homes++; }
    expect(homes).toBeGreaterThan(20); expect(homes).toBeLessThan(200); expect(tools).toBeGreaterThan(10);
  });
});
