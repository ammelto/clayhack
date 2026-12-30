// The places the levels of the finished dungeon are in (view/sculpture/bodies): whether one can walk to every door of them, and whether they would stand.
import { describe, expect, it } from 'vitest';
import { dungeonOf } from '../src/game/whole.js';
import { BUILDS, PORCH, T } from '../src/view/sculpture/builds.js';
import { bodyOf } from '../src/view/sculpture/bodies/index.js';
import { gapOf, topOf } from '../src/view/sculpture/halls/raise.js';
import { BACK, FRONT, HIGH, HIGHEST, layoutOf } from '../src/view/sculpture/layout.js';
import { restOf } from '../src/view/sculpture/rest.js';
import { GAMES, dungeon } from './dungeon.js';

const ROOM = { high: 8, front: 5.8, back: -6, wide: 5.6, deeds: 4, land: [] }, games = [...Object.values(GAMES).map((g) => [g, undefined]), ...Array.from({ length: 8 }, (_, k) => [GAMES.whole, 50 + k * 911])], bodies = [], lands = [];
for (const [how, seed] of games) { const g = dungeon(how), l = layoutOf(dungeonOf(g), g.atlas, seed ?? g.atlas.seed, ROOM); lands.push(l); for (const job of restOf(l)) if (job.what === 'body' && !job.share && job.place) bodies.push(job); }
const kinds = Object.keys(BUILDS).filter((n) => BUILDS[n].body), inside = (f, x, z) => { const c = Math.cos(f.turn), s = Math.sin(f.turn), a = x - f.u, b = z - f.v; return [a * c - b * s, a * s + b * c]; }, outside = (f, a, b) => [f.u + a * Math.cos(f.turn) + b * Math.sin(f.turn), f.v - a * Math.sin(f.turn) + b * Math.cos(f.turn)];

describe('the places', () => {
  it('stand in a land whose height is known', () => { for (const l of lands) expect(Number.isFinite(l.top) && l.top < 40).toBe(true); });
  it('are all there in some game', () => { for (const n of kinds) expect(bodies.some((b) => b.name === n), n).toBe(true); });
  // One walks from the foot of it, a finger's breadth at a time, always on from where a door is nearest.
  it('have steps from the ground to every door of every floor', () => { for (const job of bodies) {
    const all = bodyOf(job), D = 0.12, { place, floors, turret } = job, [u0, v0, u1, v1] = place.box, doors = floors.filter((f) => !turret || f.yard).flatMap((f) => f.doors.map((z) => ({ f, z, at: outside(f, f.cut * (f.wide + T + PORCH * 0.45), z), y: f.F + 0.1 }))), left = new Set(doors), seen = new Set(), far = (x, y, z) => { let d = 99; for (const q of left) d = Math.min(d, Math.hypot(q.at[0] - x, q.at[1] - z) + 1.6 * Math.abs(q.y - y)); return d; }, todo = [[Math.round(place.foot[0] / D), Math.round(place.foot[1] / D), 0.05, 0]];
    while (todo.length && left.size) {
      let k = 0; for (let n = 1; n < todo.length; n++) if (todo[n][3] < todo[k][3]) k = n; const [i, j, y] = todo.splice(k, 1)[0];
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + a, J = j + b, x = I * D, z = J * D; if (x < u0 - 1 || x > u1 + 1 || z < v0 || z > v1 + 1) continue; const h = Math.max(0, topOf(all, x, z, y + 0.45, y - 0.4) ?? (y < 0.35 ? 0 : -9)), key = `${I},${J},${Math.round(h / 0.35)}`; if (Math.abs(h - y) > 0.27 || seen.has(key)) continue; seen.add(key); if (gapOf(all, x, h + 0.35, z) < 0.03) continue; todo.push([I, J, h, far(x, h, z)]); for (const q of left) if (Math.hypot(q.at[0] - x, q.at[1] - z) < 0.2 && Math.abs(q.y - h) < 0.12) left.delete(q); }
    }
    expect([...left].map((q) => `${job.name} of ${place.n}, floor at ${q.f.F.toFixed(2)}`)).toEqual([]); for (const { f, z } of doors) for (const t of [-0.1, 0.05, 0.14, 0.24]) { const [x, w] = outside(f, f.cut * (f.wide + t), z); expect(gapOf(all, x, f.F + 0.4, w), `the door of ${job.name}`).toBeGreaterThan(0.05); }
  } }, 120000);
  it('leave the room over every floor free, and what is before it', () => { for (const job of bodies) { const all = bodyOf(job); for (const f of job.floors) for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) for (const b of [BACK + 0.15, 0, FRONT - 0.15]) for (const y of [0.1, 0.35, 0.8, f.yard ? 1.9 : 1.2]) { const [x, z] = outside(f, a * f.wide, b); expect(gapOf(all, x, f.F + y, z), `${job.name} at ${a} ${b} ${y}`).toBeGreaterThan(0); } } });
  it('are solid under every floor, down to the ground', () => { for (const job of bodies) { const all = bodyOf(job), rooms = job.floors.filter((f) => !f.yard); for (const f of job.floors) for (const a of [-0.8, 0, 0.8]) for (const b of [BACK + 0.2, 0, FRONT - 0.2]) for (let y = f.F - 0.06; y > 0; y -= 0.2) { const [x, z] = outside(f, a * f.wide, b); if (rooms.some((o) => { const [p, q] = inside(o, x, z); return Math.abs(p) < o.wide + 0.1 && q > BACK - 0.1 && q < FRONT + 1 && y > o.F - 0.05 && y < o.F + HIGH + 0.1; })) continue; expect(gapOf(all, x, y, z), `${job.name} under ${f.F}`).toBeLessThan(0.05); } } });
  it('have no room with more than one other over it, and none too high', () => { for (const { floors } of bodies) for (const f of floors) { expect(f.F).toBeLessThan(HIGHEST); const over = floors.filter((o) => o.F > f.F + 1 && inside(f, o.u, o.v).every((v, i) => Math.abs(v) < [f.wide + o.wide, 2.3][i])); expect(over.length).toBeLessThan(3); } });
});
