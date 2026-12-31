// The one dial from right behind the hero to the slab on the table (view/zoom.js): what goes by it, where it rests, and that nobody leaves the game by accident.
import { describe, expect, it } from 'vitest';
import { Dial, FORGET, HEAD, IN, OUT, SLAB, closeAt, dreamAt, mapAt, tiltAt } from '../src/view/zoom.js';

const deg = (z) => (tiltAt(z) * 180) / Math.PI, NOTCH = Math.exp(0.18), LO = HEAD, HI = 8;      // NOTCH: one notch of a mouse wheel
const at = (z) => { const d = new Dial(); d.set(z); return d; };
// Turns it n times, so many milliseconds apart.
const turn = (d, f, n, every = 50) => { d.t ??= 1000; for (let i = 0; i < n; i++) d.by(f, (d.t += every), LO, HI); return d.goal; };
describe('what goes by the dial', () => {
  it('looks down 44 degrees as a rule, less from near by and more from further off, with no jump, and a little more again right behind the hero, who would have the clay in front of their feet', () => { expect(deg(HEAD)).toBeCloseTo(40); expect(deg(1)).toBeCloseTo(44); expect(deg(IN)).toBeCloseTo(36); expect(deg(OUT)).toBeCloseTo(66); expect(deg(SLAB)).toBeCloseTo(70); });
  it('goes one way only, and never jumps', () => { for (const [f, way, most] of [[(z) => deg(Math.max(IN, z)), 1, 1], [(z) => deg(Math.min(IN, z)), -1, 1], [closeAt, -1, 0.04], [mapAt, 1, 0.09], [dreamAt, -1, 0.05]]) for (let z = HEAD, was = f(z); z < 9; z *= 1.02) { const v = f(z); expect((v - was) * way).toBeGreaterThanOrEqual(-1e-9); expect(Math.abs(v - was)).toBeLessThan(most); was = v; } });
  it('is all a dream in the game as usual, and none of it on the map', () => { expect(dreamAt(1)).toBe(1); expect(dreamAt(SLAB)).toBe(0); expect(mapAt(OUT)).toBe(0); expect(mapAt(SLAB)).toBe(1); expect(closeAt(HEAD)).toBe(1); expect(closeAt(IN)).toBe(0); });
});
describe('turning it', () => {
  const ways = [['in behind the hero', IN, 1 / NOTCH], ['out to the map', OUT, NOTCH], ['up from behind them', HEAD, NOTCH], ['from the map into the game', SLAB, 1 / NOTCH]];
  for (const [name, gate, f] of ways) {
    const way = Math.sign(Math.log(f)), beyond = (z) => way * Math.log(z / gate);
    it(`holds against one notch, ${name}`, () => { const d = at(gate); expect(beyond(turn(d, f, 1))).toBeGreaterThan(0); expect(beyond(d.goal)).toBeLessThan(0.121); });
    it(`gives way to whoever goes on, within half a second, ${name}`, () => { const d = at(gate); let n = 0; while (beyond(d.goal) < 0.2 && n < 99) { turn(d, f, 1); n++; } expect(n).toBeGreaterThan(2); expect(n * 50).toBeLessThanOrEqual(500); });
    it(`does not let a flick through, ${name}`, () => { expect(beyond(turn(at(gate), f ** 3, 4, 16))).toBeLessThan(0.121); });
    it(`forgets being nudged now and then, ${name}`, () => { const d = at(gate); for (let i = 0; i < 9; i++) { turn(d, f, 1, FORGET + 50); expect(Math.abs(Math.log(d.goal / gate))).toBeLessThan(0.121); d.to(gate); } });
  }
  it('turns freely everywhere else, and where nothing is to hold it', () => { expect(turn(at(1), NOTCH, 2)).toBeCloseTo(NOTCH ** 2); expect(turn(at(OUT), 1 / NOTCH, 2)).toBeCloseTo(OUT / NOTCH ** 2); const d = at(SLAB); d.by(0.5, 1000, 1, HI, true); expect(d.goal).toBeCloseTo(SLAB / 2); });
  it('yields at once to whoever turns back', () => { const d = at(OUT); turn(d, NOTCH, 2); const z = d.goal; expect(turn(d, 1 / NOTCH, 1)).toBeCloseTo(z / NOTCH); });
  for (const [name, gate, f] of ways) {
    it(`never lets a pinch that began somewhere else through, however long it goes on, ${name}`, () => { const d = at(gate / f ** 2); d.grip(true); turn(d, f, 40); expect(Math.abs(Math.log(d.goal / gate))).toBeLessThan(0.121); });
    it(`lets a pinch through that began there, ${name}`, () => { const d = at(gate); d.grip(true); turn(d, f, 14); expect(Math.sign(Math.log(f)) * Math.log(d.goal / gate)).toBeGreaterThan(0.2); });
    it(`lets a wheel through again when the fingers are gone, ${name}`, () => { const d = at(gate / f ** 2); d.grip(true); turn(d, f, 9); d.grip(false); d.to(gate); turn(d, f, 14); expect(Math.sign(Math.log(f)) * Math.log(d.goal / gate)).toBeGreaterThan(0.2); });
  }
  it('gets where it is going, sooner in a hurry, and not in one step', () => { const run = (hurry) => { const d = at(1); d.to(HEAD); d.hurry = hurry; let n = 0, most = 0; while (d.moving && n < 999) { const z = d.z; d.step(1 / 60); most = Math.max(most, Math.abs(Math.log(d.z / z))); n++; } return [n, most]; }, [slow, most] = run(false), [quick] = run(true); expect(slow).toBeLessThan(120); expect(quick).toBeLessThan(slow * 0.7); expect(most).toBeLessThan(0.15); });
});
