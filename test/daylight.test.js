// The light: it goes by the day of the game (game/clock.js), which gets later the further down the hero is, and never by the player's own clock. It is moody at any time, and never so dark that nothing can be
// made out. And the end of a game, which shows the sculpture finished, in the evening or at night.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, propNamed } from '../src/models/registry.js';
import { setClock } from '../src/models/props/classroom.js';
import { OPENING, closing, farOf, hourOf } from '../src/game/clock.js';
import { LOOKS, SHOW, daylight, onTable } from '../src/view/daylight.js';
import { Lamps } from '../src/view/lamps.js';
import { GAMES, dungeon } from './dungeon.js';

const bright = (c) => 0.3 * ((c >> 16) & 255) + 0.6 * ((c >> 8) & 255) + 0.1 * (c & 255), light = (l) => l.bright * bright(l.sun) + l.soft * bright(l.sky), been = (...names) => ({ levels: new Map(names.map((name, i) => [i, { name }])) }), down = (n) => been(...Array.from({ length: n }, (_, i) => `Dlvl:${i + 1}`));

describe('the day of a game', () => {
  it('begins early in the morning, before there is a game, and in the morning on the first level', () => { expect(daylight(OPENING).name).toMatch(/dawn|morning/); for (const a of [undefined, been(), down(1)]) { expect(hourOf(a)).toBe(8); expect(hourOf(a)).toBeGreaterThan(OPENING); expect(daylight(hourOf(a)).name).toBe('morning'); } });
  it('goes on with every level further down, and is never over before the game is', () => { for (let n = 1; n < 50; n++) { expect(hourOf(down(n + 1)), n).toBeGreaterThan(hourOf(down(n))); expect(closing(down(n + 1)), n).toBeGreaterThan(closing(down(n))); expect(closing(down(n)), n).toBeGreaterThan(hourOf(down(n)) + 1); } });
  it('does not go back when the hero does, and jumps ahead for whoever falls', () => { expect(farOf(been('Dlvl:1', 'Dlvl:9', 'Dlvl:2'))).toBe(9); expect(farOf(been(...Array.from({ length: 9 }, (_, i) => `Dlvl:${i + 1}`), 'Dlvl:6', 'Home 1'))).toBeCloseTo(9.5); expect(hourOf(been('Dlvl:1', 'Astral Plane'))).toBeGreaterThan(hourOf(down(50))); });
  it('ends in the evening, or at night for whoever got far, with the lamps on either way', () => {
    const end = (g) => daylight(closing(dungeon(GAMES[g]).atlas)); expect(end('short').name).toBe('golden'); expect(end('middle').name).toBe('dusk'); expect(end('whole').name).toBe('night'); expect(end('short').show).toBeGreaterThan(0.3); expect(end('middle').show).toBeGreaterThan(end('short').show); expect(end('whole').show).toBe(1); expect(closing(dungeon(GAMES.whole).atlas)).toBeLessThan(24);
  });
});

describe('the light', () => {
  it('goes through all of the day in turn', () => { const seen = []; for (let h = 0; h < 24; h += 0.1) { const { name } = daylight(h); if (seen.at(-1) !== name) seen.push(name); } expect(seen).toEqual(['night', 'dawn', 'morning', 'noon', 'golden', 'dusk', 'night']); });
  it('changes little by little, all round the clock', () => {
    for (const of of [daylight, onTable]) for (let i = 0; i < 1440; i++) { const a = of(i / 60), b = of(((i + 1) % 1440) / 60); for (const k of ['bright', 'soft', 'rim', 'lamps', 'shade', 'page', 'show']) if (k in a) expect(Math.abs(a[k] - b[k]), `${k} at ${i / 60}`).toBeLessThan(0.05); for (const k of ['sun', 'sky', 'ground', 'edge', 'dark']) if (k in a) for (const s of [16, 8, 0]) expect(Math.abs(((a[k] >> s) & 255) - ((b[k] >> s) & 255)), `${k} at ${i / 60}`).toBeLessThan(6); }
  });
  it('is darkest at night, when the lamps are brightest, but never black', () => { const { night, noon } = LOOKS; for (const [name, l] of Object.entries(LOOKS)) { expect(light(l), name).toBeGreaterThan(110); expect(l.from[1], name).toBeGreaterThan(3); if (l !== night) { expect(light(l), name).toBeGreaterThan(light(night)); expect(l.lamps, name).toBeLessThan(night.lamps); expect(l.show, name).toBeLessThan(night.show); } expect(light(l)).toBeLessThanOrEqual(light(noon)); } });
  it('has the sun on the left in the morning and on the right in the evening, on the table as well', () => { for (const of of [daylight, onTable]) { expect(of(8).from[0]).toBeLessThan(-1.5); expect(of(17.5).from[0]).toBeGreaterThan(1.5); } });
  it('leaves the slab that is played on easy to see at any hour, with short shadows', () => { const noon = light(onTable(12)); for (let h = 0; h < 24; h += 0.25) { const l = onTable(h); expect(light(l), h).toBeGreaterThan(noon * 0.7); expect(l.from[1] / Math.hypot(l.from[0], l.from[2]), h).toBeGreaterThan(1); } });
  it('has a window for each, and a clock that tells it', () => {
    for (const { pane } of Object.values(LOOKS)) expect(propNamed(`shop-window${pane}`), pane).toBeTruthy();
    const c = build({ kind: 'prop', name: 'class-clock' }), tip = (name) => { const h = c.getObjectByName(name), p = new THREE.Vector3(0, 1, 0).applyEuler(h.rotation); return [p.x, p.y].map((v) => Math.round(v * 100) / 100 + 0); }; setClock(c, 15); expect([tip('hour'), tip('minute')]).toEqual([[1, 0], [0, 1]]); setClock(c, 6.25); expect(tip('minute')).toEqual([1, 0]);
  });
});

describe('the lamps on the finished sculpture', () => {
  const made = (much = 1) => { const sun = new THREE.DirectionalLight(), scene = new THREE.Scene(), whole = new THREE.Box3(new THREE.Vector3(-10, 0, -6), new THREE.Vector3(10, 4, 6)); return { sun, scene, whole, lamps: new Lamps(scene, sun, whole, much) }; }, at = (turn = 0) => ({ x: 0, y: 1, z: 0, turn });
  it('are three: a key, a weaker and cooler fill from the other side, and one from behind', () => { const { key, fill, back } = SHOW; expect(Object.keys(SHOW)).toEqual(['key', 'fill', 'back']); expect(fill.much).toBeLessThan(key.much / 3); expect(Math.sign(fill.from[0])).toBe(-Math.sign(key.from[0])); expect(key.from[2]).toBeGreaterThan(0); expect(fill.from[2]).toBeGreaterThan(0); expect(back.from[2]).toBeLessThan(0); expect(fill.color & 255).toBeGreaterThan(fill.color >> 16); expect(key.color >> 16).toBeGreaterThan(key.color & 255); });
  it('shine on all of it from wherever it is looked at, and go round with whoever looks', () => {
    const { lamps, whole } = made(), p = new THREE.Vector3(), a = new THREE.Vector3(), eye = new THREE.Vector3(); for (let turn = 0; turn < 6.3; turn += 0.7) { lamps.look(at(turn), 12); eye.set(Math.sin(turn), 0, Math.cos(turn)); for (const [name, l] of Object.entries(lamps.all)) { a.copy(l.target.position).sub(l.position).normalize(); expect(Math.sign(-a.dot(eye)), name).toBe(name === 'back' ? -1 : 1); for (let i = 0; i < 8; i++) { p.set(i & 1 ? whole.max.x : whole.min.x, i & 2 ? whole.max.y : whole.min.y, i & 4 ? whole.max.z : whole.min.z).sub(l.position).normalize(); expect(p.angleTo(a), name).toBeLessThan(l.angle); } } }
  });
  it('are off when there is nothing of it in the picture, and gone when it is closed', () => { const { lamps, scene } = made(0.5); lamps.look(at(), 12); expect(lamps.all.key.intensity).toBeCloseTo(SHOW.key.much / 2); lamps.look(at(), 12, true); for (const l of Object.values(lamps.all)) expect(l.intensity).toBe(0); lamps.done(); expect(scene.children).toEqual([]); });
});

describe('the end of a game', () => {
  let Ending; beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ Ending } = await import('../src/view/ending.js')); });
  // Only the acting, with nothing drawn.
  const acted = ({ fate = 'cracked', hero = true, built = true, first = 'kiln' } = {}) => {
    const statue = new THREE.Group(), face = new THREE.Group(); face.name = 'face'; statue.add(face); const moves = fate === 'burst' ? face : statue; statue.userData.box = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5)); const e = Object.create(Ending.prototype), cave = { built, root: new THREE.Group() }, seen = [], bare = () => { const { intensity } = new THREE.PointLight(); return { intensity, isObject3D: true }; };
    Object.assign(e, { playing: true, isReady: true, waited: 0, fateOf: fate, exposure: 1, heard: new Set(), sound: (n) => seen.push(n), stage: { renderer: {} }, scene: { add() {} }, camera: { aspect: 1.5 }, class: { g: new THREE.Group() }, shop: new THREE.Group(), plan: { hx: 0, hz: 0, F: 0, rings: 0, big: 1, burst: fate === 'burst' }, k: 2.5, setter: { g: new THREE.Group(), open() {}, hold(x, y, z, wide, off = 0) { this.g.visible = off < 1; return { x: 0, y: off, z: 0 }; } }, lamp: bare(), glow: bare(), at: { turn: 0 }, whole: new THREE.Box3(), room: new THREE.Box3(), trophy: { cave, room: { things: new Map(hero ? [['hero', statue]] : []) } }, kiln() {}, far: () => ({ turn: 0 }), fit: () => ({ turn: 0, room: true }), finish() { this.playing = false; } });
    e.enter(first); const steps = []; for (let i = 0; i < 24 * 40 && e.playing; i++) { e.go_(1 / 24); if (!e.playing) break; e.draw(); steps.push({ phase: e.phase, t: e.t, y: moves.position.y, on: moves.visible && statue.visible, sculpture: cave.root.visible, held: e.setter.g.visible, inside: !!e.goal.room }); } return { steps, seen, e };
  };
  for (const fate of ['burst', 'cracked', 'glazed']) it(`${fate}: after the kiln it is there, finished, and then the hero is set down in the treasure room`, () => {
    const { steps, e, seen } = acted({ fate }), set = steps.filter((s) => s.phase === 'set'); expect(e.playing).toBe(false); expect([...new Set(steps.map((s) => s.phase))]).toEqual(['kiln', 'set']); expect(steps.filter((s) => s.phase === 'kiln').some((s) => s.sculpture)).toBe(false); expect(set.every((s) => s.sculpture)).toBe(true);
    expect(set.filter((s) => !s.inside).at(-1).t).toBeGreaterThan(1.5); expect(set.filter((s) => !s.inside).some((s) => s.on)).toBe(false); const down = set.filter((s) => s.on); expect(down[0].y).toBeGreaterThan(0.4); expect(down[0].held).toBe(true); expect(set.at(-1)).toMatchObject({ y: 0, on: true, held: false }); expect(set.every((s) => s.y >= 0)).toBe(true); expect(seen).toContain(fate === 'burst' ? 'bone_rattle' : 'thud');
  });
  it('goes without the tweezers for whoever gave up', () => { const { steps, e } = acted({ hero: false, first: 'wait' }); expect(e.playing).toBe(false); expect(steps.some((s) => s.held && s.phase === 'set' && s.t > 2 && e.hero)).toBe(false); expect(steps.at(-1).inside).toBe(true); });
  it('keeps the fire on until the towns are there, but not for ever', () => { const { steps, e } = acted({ built: false }); expect(e.playing).toBe(false); expect(steps.filter((s) => s.phase === 'kiln').length / 24).toBeGreaterThan(9); });
});
