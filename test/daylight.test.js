// The light on the finished sculpture: that of the hour it is for the player, moody at any time, and never so dark that nothing can be made out. And the end of a game, which shows it finished.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, propNamed } from '../src/models/registry.js';
import { setClock } from '../src/models/props/classroom.js';
import { LOOKS, daylight, sunOf } from '../src/view/daylight.js';

const north = (d) => (d.getMonth() > 2 && d.getMonth() < 10 ? -300 : -360), south = (d) => (d.getMonth() > 2 && d.getMonth() < 9 ? 600 : 660), still = () => 330;
const at = (hour, month = 11, day = 29) => new Date(2026, month, day, Math.floor(hour), Math.round((hour % 1) * 60)), bright = (c) => 0.3 * ((c >> 16) & 255) + 0.6 * ((c >> 8) & 255) + 0.1 * (c & 255), light = (l) => l.bright * bright(l.sun) + l.soft * bright(l.sky);

describe('the time of day', () => {
  it('has short days in winter and long ones in summer, on either half of the world', () => {
    const long = (d, o) => { const { rise, set } = sunOf(d, o); expect(rise).toBeGreaterThan(3.5); expect(set).toBeLessThan(22.5); return set - rise; };
    expect(long(at(12), north)).toBeLessThan(10); expect(long(at(12, 5), north)).toBeGreaterThan(14.5); expect(long(at(12), south)).toBeGreaterThan(13.5); expect(long(at(12, 5), south)).toBeLessThan(10.5); expect(Math.abs(long(at(12), still) - 12)).toBeLessThan(1.6);
  });
  it('goes through all of them in turn', () => { for (const o of [north, south, still]) for (const m of [0, 5, 11]) { const seen = []; for (let h = 0; h < 24; h += 0.1) { const { name } = daylight(at(h, m), o); if (seen.at(-1) !== name) seen.push(name); } expect(seen).toEqual(['night', 'dawn', 'morning', 'noon', 'golden', 'dusk', 'night']); } });
  it('changes little by little, all round the clock', () => {
    for (let i = 0; i < 1440; i++) { const a = daylight(at(i / 60), north), b = daylight(at(((i + 1) % 1440) / 60), north); for (const k of ['bright', 'soft', 'rim', 'lamps', 'shade', 'page']) expect(Math.abs(a[k] - b[k]), `${k} at ${i / 60}`).toBeLessThan(0.05); for (const k of ['sun', 'sky', 'ground', 'edge', 'dark']) for (const s of [16, 8, 0]) expect(Math.abs(((a[k] >> s) & 255) - ((b[k] >> s) & 255)), `${k} at ${i / 60}`).toBeLessThan(6); }
  });
  it('is darkest at night, when the lamps are brightest, but never black', () => { const all = Object.entries(LOOKS), { night, noon } = LOOKS; for (const [name, l] of all) { expect(light(l), name).toBeGreaterThan(200); expect(l.from[1], name).toBeGreaterThan(3); if (l !== night) { expect(light(l), name).toBeGreaterThan(light(night)); expect(l.lamps, name).toBeLessThan(night.lamps); } expect(light(l)).toBeLessThanOrEqual(light(noon)); } });
  it('has the sun on the left in the morning and on the right in the evening', () => { expect(daylight(at(8.3), north).from[0]).toBeLessThan(-5); expect(daylight(at(15.8), north).from[0]).toBeGreaterThan(5); });
  it('has a window for each, and a clock that tells it', () => {
    for (const { pane } of Object.values(LOOKS)) expect(propNamed(`shop-window${pane}`), pane).toBeTruthy();
    const c = build({ kind: 'prop', name: 'class-clock' }), tip = (name) => { const h = c.getObjectByName(name), p = new THREE.Vector3(0, 1, 0).applyEuler(h.rotation); return [p.x, p.y].map((v) => Math.round(v * 100) / 100 + 0); }; setClock(c, 15); expect([tip('hour'), tip('minute')]).toEqual([[1, 0], [0, 1]]); setClock(c, 6.25); expect(tip('minute')).toEqual([1, 0]);
  });
});

describe('the end of a game', () => {
  let Ending; beforeAll(async () => { globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ||= class { postMessage() {} }; ({ Ending } = await import('../src/view/ending.js')); });
  // Only the acting, with nothing drawn.
  const acted = ({ fate = 'cracked', hero = true, built = true, first = 'kiln' } = {}) => {
    const statue = new THREE.Group(); statue.userData.box = new THREE.Box3(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5)); const e = Object.create(Ending.prototype), cave = { built, root: new THREE.Group() }, seen = [], bare = () => { const { intensity } = new THREE.PointLight(); return { intensity, isObject3D: true }; };
    Object.assign(e, { playing: true, isReady: true, waited: 0, fateOf: fate, exposure: 1, heard: new Set(), sound: (n) => seen.push(n), stage: { renderer: {} }, scene: { add() {} }, camera: { aspect: 1.5 }, class: { g: new THREE.Group() }, shop: new THREE.Group(), setter: new THREE.Group(), lamp: bare(), glow: bare(), at: { turn: 0 }, whole: new THREE.Box3(), room: new THREE.Box3(), trophy: { cave, room: { things: new Map(hero ? [['hero', statue]] : []) } }, kiln() {}, far: () => ({ turn: 0 }), fit: () => ({ turn: 0, room: true }), finish() { this.playing = false; } });
    e.enter(first); const steps = []; for (let i = 0; i < 24 * 40 && e.playing; i++) { e.go_(1 / 24); if (!e.playing) break; e.draw(); steps.push({ phase: e.phase, t: e.t, y: statue.position.y, on: statue.visible, sculpture: cave.root.visible, hand: e.setter.visible, inside: !!e.goal.room }); } return { steps, seen, e };
  };
  for (const fate of ['burst', 'cracked', 'glazed']) it(`${fate}: after the kiln it is there, finished, and then the hero falls into the treasure room`, () => {
    const { steps, e, seen } = acted({ fate }), set = steps.filter((s) => s.phase === 'set'); expect(e.playing).toBe(false); expect([...new Set(steps.map((s) => s.phase))]).toEqual(['kiln', 'set']); expect(steps.filter((s) => s.phase === 'kiln').some((s) => s.sculpture)).toBe(false); expect(set.every((s) => s.sculpture)).toBe(true);
    expect(set.filter((s) => !s.inside).at(-1).t).toBeGreaterThan(1.5); expect(set.filter((s) => !s.inside).some((s) => s.on)).toBe(false); const falling = set.filter((s) => s.on); expect(falling[0].y).toBeGreaterThan(0.4); expect(set.at(-1)).toMatchObject({ y: 0, on: true, hand: false }); expect(set.every((s) => s.y >= 0)).toBe(true); expect(seen).toContain(fate === 'burst' ? 'bone_rattle' : 'thud');
  });
  it('goes without the hand for whoever gave up', () => { const { steps, e } = acted({ hero: false, first: 'wait' }); expect(e.playing).toBe(false); expect(steps.some((s) => s.hand && s.phase === 'set' && s.t > 2 && e.hero)).toBe(false); expect(steps.at(-1).inside).toBe(true); });
  it('keeps the fire on until the towns are there, but not for ever', () => { const { steps, e } = acted({ built: false }); expect(e.playing).toBe(false); expect(steps.filter((s) => s.phase === 'kiln').length / 24).toBeGreaterThan(9); });
});
