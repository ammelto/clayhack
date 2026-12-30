// How near the camera is, how steeply it looks down from there, and what lies past either end (view/zoom.js).
import { describe, expect, it } from 'vitest';
import { IN, OUT, PAUSE, Reach, tiltAt } from '../src/view/zoom.js';

const deg = (zoom) => (tiltAt(zoom) * 180) / Math.PI, NOTCH = Math.exp(0.12);      // one notch of a mouse wheel
// Turns the wheel n times, 50 ms apart, from this far off. Stops where that leads somewhere.
const turn = (r, f, zoom, { first = false, n = 40, every = 50, hold } = {}) => { for (let i = 1; i <= n; i++) { const { to, go } = r.by(f, zoom, first, r.t = (r.t || 0) + every, hold); zoom = to; if (go) return { zoom, go, i }; } return { zoom, go: null, i: n }; };
describe('how the camera looks down', () => {
  it('is 44 degrees as a rule, lower from near by and steeper from further off, with no jump', () => {
    expect(deg(1)).toBeCloseTo(44); expect(deg(IN)).toBeCloseTo(36); expect(deg(OUT)).toBeCloseTo(66); let was = deg(IN); for (let z = IN; z < OUT; z *= 1.02) { expect(deg(z)).toBeGreaterThanOrEqual(was); expect(deg(z) - was).toBeLessThan(1); was = deg(z); }
    for (const z of [0.01, 9]) { expect(deg(z)).toBeGreaterThan(z < 1 ? 35 : 65); expect(deg(z)).toBeLessThan(z < 1 ? 45 : 67); }
  });
});
describe('zooming', () => {
  it('goes in behind the eyes past the near end, and to the map past the far end', () => { const a = turn(new Reach(), 1 / NOTCH, 1); expect(a.go).toBe('first'); expect(a.zoom).toBe(IN); const b = turn(new Reach(), NOTCH, 1); expect(b.go).toBe('map'); expect(b.zoom).toBe(OUT); });
  it('holds at an end, so that nobody goes past it by accident', () => {
    for (const [f, end] of [[1 / NOTCH, IN], [NOTCH, OUT]]) { const r = new Reach(); expect(turn(r, f, end, { n: 2 }).go).toBeNull(); expect(turn(r, f, end, { n: 5 }).i).toBe(1); expect(turn(new Reach(), f, end, { n: 12, every: PAUSE + 50 }).go).toBeNull(); }
    const r = new Reach(); turn(r, NOTCH, OUT, { n: 2 }); const back = turn(r, 1 / NOTCH, OUT, { n: 1 }); expect(back.zoom).toBeLessThan(OUT); expect(turn(r, NOTCH, OUT, { n: 2 }).go).toBeNull();
  });
  it('comes out again as near as it gets, and goes on from there', () => {
    const r = new Reach(), out = turn(r, NOTCH, 1, { first: true }); expect(out.go).toBe('third'); expect(out.zoom).toBe(IN); expect(out.i).toBeGreaterThan(1); expect(turn(r, NOTCH, out.zoom, { n: 1 }).zoom).toBeCloseTo(IN * NOTCH);
    expect(turn(new Reach(), 1 / NOTCH, 1, { first: true })).toEqual({ zoom: 1, go: null, i: 40 });      // further in than that there is nothing
  });
  it('takes a stick held for about half a second at the end', () => { const { i } = turn(new Reach(), Math.exp(-16 * 0.0015), IN, { every: 16, hold: 0.4, n: 99 }); expect(i * 16).toBeGreaterThan(350); expect(i * 16).toBeLessThan(800); });
});
