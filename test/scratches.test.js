// The texture of the ground is made patch by patch, by tools that nobody sees.
import { describe, expect, it } from 'vitest';
import { EDGE } from '../src/view/dig.js';
import { GROUND } from '../src/view/diorama.js';
import { PATCH, POSES, Strokes, middleOf, patchAt } from '../src/view/scratches.js';

const spot = (x, z) => Math.round((z - GROUND.z0) / GROUND.step) * GROUND.w + Math.round((x - GROUND.x0) / GROUND.step), me = { x: 20, z: 10 };
const field = (x0, z0, x1, z1, deep = 1) => { const f = new Float32Array(GROUND.w * GROUND.h); for (let z = z0; z <= z1; z += GROUND.step) for (let x = x0; x <= x1; x += GROUND.step) f[spot(x, z)] = deep; return f; };
const run = (s, most = 400, out) => { let n = 0; while (!s.idle && n < most) { s.step(me, out); n++; } return n; };

describe('the tools that work the ground', () => {
  it('have a patch for every spot of the slab', () => { for (let x = EDGE.x0; x <= EDGE.x1; x += 0.7) for (let z = EDGE.z0; z <= EDGE.z1; z += 0.3) { const t = patchAt(x, z), m = middleOf(t); expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThan(PATCH.cols * PATCH.rows); expect(Math.abs(m.x - x)).toBeLessThanOrEqual(PATCH.w / 2 + 1e-6); expect(Math.abs(m.z - z)).toBeLessThanOrEqual(PATCH.h / 2 + 1e-6); } });
  it('make it stroke by stroke: nothing is there before a tool has begun, and each patch takes a while', () => {
    const s = new Strokes(GROUND); s.aim(field(18, 9, 24, 12)); expect(s.from.some(Boolean)).toBe(false); expect(s.to.some(Boolean)).toBe(false); s.step(me); expect([...s.pass].filter(Boolean)).toEqual([expect.closeTo(1 / POSES)]);
    let was = [...s.pass]; for (let n = 0; n < POSES - 1; n++) { s.step(me); s.pass.forEach((p, t) => { if (was[t] && p) expect(p).toBeGreaterThanOrEqual(was[t]); }); expect(s.busy.size).toBeLessThanOrEqual(4); was = [...s.pass]; } expect(Math.max(...was)).toBe(1);
  });
  it('begin next to the hero, and leave exactly what was wanted', () => { const s = new Strokes(GROUND), f = field(18, 4, 30, 14); s.aim(f); s.step(me); const [t] = s.busy, m = middleOf(t); expect(Math.hypot(m.x - me.x, m.z - me.z)).toBeLessThan(1.6); expect(run(s)).toBeLessThan(400); expect(s.from).toEqual(f); expect(s.to).toEqual(f); expect(s.pass.some(Boolean)).toBe(false); });
  it('never go over again what is there: it only gets deeper', () => { const s = new Strokes(GROUND); s.aim(field(18, 9, 24, 12, 0.5)); run(s); s.aim(field(18, 9, 24, 12, 0.9)); expect(s.queue.size).toBe(0); run(s); expect(s.from[spot(20, 10)]).toBeCloseTo(0.9); });
  it('leave alone what was done before when more is found beside it', () => { const s = new Strokes(GROUND), k = spot(19, 10); s.aim(field(18, 9, 24, 12)); run(s); s.aim(field(18, 9, 30, 12)); for (let n = 0; n < 200 && !s.idle; n++) { s.step(me); expect(s.from[k]).toBe(1); expect(s.to[k]).toBe(1); } expect(s.idle).toBe(true); });
  it('are done at once where nobody looks, and when the hero is about to leave', () => { const s = new Strokes(GROUND), f = field(40, 9, 60, 12); s.aim(f); s.step(me, () => true); expect(s.to).toEqual(f); const h = new Strokes(GROUND); h.aim(f); h.step(me); h.finish(); expect(h.idle).toBe(true); expect(h.from).toEqual(f); });
  it('know whether there is still something to be done near a place', () => { const s = new Strokes(GROUND); s.aim(field(18, 9, 24, 12)); expect(s.waits({ x: 20, z: 10 }, 2)).toBe(true); expect(s.waits({ x: 50, z: 10 }, 2)).toBe(false); s.step(me); expect(s.waits({ x: 20, z: 10 }, 2)).toBe(true); run(s); expect(s.waits({ x: 20, z: 10 }, 2)).toBe(false); });
  it('let it go again where a floor is found', () => { const s = new Strokes(GROUND); s.aim(field(18, 9, 24, 12)); run(s); s.aim(new Float32Array(GROUND.w * GROUND.h)); run(s); expect(s.from.some(Boolean)).toBe(false); expect(s.to.some(Boolean)).toBe(false); });
});
