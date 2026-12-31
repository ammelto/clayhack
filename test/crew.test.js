import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PUSHES, STICKS, made, makes, wayOf, pinched, pinches, pushed, stuck } from '../src/view/grip.js';
import { MOST, TOOLS, leftAt, stepOf } from '../src/view/table.js';
import { ROUND, thinking } from '../src/view/thinker.js';

const poses = (how, many) => Array.from({ length: many }, (_, n) => how(n));
describe('what is built in the dungeon', () => {
  it('comes up by itself: no hand is ever seen there, nor on the map, only on the stairs and in the kiln', () => {
    const named = readdirSync('src/view').filter((f) => f.endsWith('.js') && /'hand-|handOf\(/.test(readFileSync(`src/view/${f}`, 'utf8'))).sort(); expect(named).toEqual(['ending.js', 'passage.js', 'person.js']);
    const people = readdirSync('src/view').filter((f) => f.endsWith('.js') && /new Person\(/.test(readFileSync(`src/view/${f}`, 'utf8'))); expect(people).toEqual(['journey.js']);
  });
  it('is pinched up as the walls are: taken hold of, drawn up too high, and let go of so that it settles, higher each time', () => {
    for (const times of [2, 3]) {
      const all = poses((n) => pinched(n, times), pinches(times)); expect(pinched(-1, times)).toBeUndefined(); expect(pinched(pinches(times), times)).toBeNull(); expect(all[0].tall).toBeLessThan(0.35); expect(all[0].raw).toBeGreaterThan(0.6);
      for (let k = 0; k < times; k++) { const [grab, draw, rest] = all.slice(k * 3); expect(draw.tall).toBeGreaterThan(grab.tall); expect(draw.tall).toBeGreaterThan(rest.tall); expect(draw.wide).toBeLessThan(1); expect(draw.hold).toBe(1); if (k) { expect(rest.tall).toBeGreaterThan(all[k * 3 - 1].tall); expect(draw.turn).not.toBe(all[k * 3 - 2].turn); } }
      for (let n = 1; n < all.length; n++) expect(all[n].raw).toBeLessThanOrEqual(all[n - 1].raw);
    }
  });
  it('is made by what shape it is if it is small: rolled and pinched, drawn up until it is too long, or pressed flat, and never pops into being', () => {
    expect([wayOf(0.45, 0.45), wayOf(0.8, 0.38), wayOf(0.18, 0.4)]).toEqual(['rolled', 'drawn', 'pressed']); expect(Math.max(...poses((n) => made('drawn', n), makes('drawn')).map((s) => s.tall))).toBeGreaterThan(1.1); expect(made('pressed', 0).tall).toBeGreaterThan(made('pressed', 2).tall);
    for (const way of ['rolled', 'drawn', 'pressed']) { const all = poses((n) => made(way, n), makes(way)); expect(made(way, -1)).toBeUndefined(); expect(made(way, makes(way))).toBeNull(); expect(all[0].raw).toBe(1); expect(all.at(-1).raw).toBeLessThanOrEqual(0.1); expect(Math.abs(all.at(-1).tall - 1)).toBeLessThan(0.11); for (let n = 0; n < all.length; n++) { expect(all[n].wide).toBeLessThan(1.15); if (n) { expect(all[n].raw).toBeLessThan(all[n - 1].raw); expect(Math.abs(all[n].tall - all[n - 1].tall)).toBeLessThan(0.55); } } }
  });
  it('has its roof stuck on and worked in, and its pebbles pushed in with a thumb, and is never much wider than it will be, since there may be a floor beside it', () => {
    const roof = poses(stuck, STICKS), stone = poses(pushed, PUSHES); expect(stuck(-1)).toBeUndefined(); expect(stuck(STICKS)).toBeNull(); expect(pushed(PUSHES)).toBeNull(); expect(roof[1].tall).toBeLessThan(roof[0].tall); expect(roof.at(-1).raw).toBeLessThan(0.2); expect(roof.some((s) => s.hold > 0.5)).toBe(true); expect(stone[1].tall).toBeLessThan(stone[0].tall);
    for (const s of [...roof, ...poses((n) => pinched(n, 3), pinches(3))]) expect(s.wide).toBeLessThan(1.1); for (const s of stone) expect(s.wide).toBeLessThan(1.2);
  });
});
describe('the map, where it is planned', () => {
  it('has somebody who thinks: still for most of the time, only another pose twelve times a second, and back as they were in the end', () => {
    const at = (t) => Object.values(thinking(t)), rest = [0, 0, 0, 0]; let still = 0, n = 0; for (let t = 0; t < ROUND; t += 1 / 12) { n++; if (at(t).every((v) => !v)) still++; for (const v of at(t)) expect(Math.abs(v)).toBeLessThanOrEqual(1); expect(at(t + 0.04)).toEqual(at(t + 0.01)); }
    expect(still / n).toBeGreaterThan(0.45); expect(at(0)).toEqual(rest); expect(at(ROUND - 0.1)).toEqual(rest); expect(at(ROUND + 4)).toEqual(at(4));
  });
  const known = (n) => ({ squares: Uint8Array.from({ length: 1700 }, (_, i) => (i < n ? 1 : 0)) });
  it('has something else done on the table for every room or so that is found, and nothing for whoever only looks again', () => {
    expect(stepOf(null)).toBe(0); expect(stepOf(known(30))).toBe(0); expect(leftAt(0)).toEqual(TOOLS); let last = 0, at = 0;
    for (let n = 0; n < 1700; n++) { const s = stepOf(known(n)); if (s !== last) { expect(s).toBe(last + 1); expect(n - at).toBeGreaterThanOrEqual(60); expect(leftAt(s)).not.toEqual(leftAt(last)); last = s; at = n; } } expect(last).toBe(MOST);
  });
});
