// How far along the game a thing belongs, which is what its shape and its mood go by.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { creatureIn, monsters } from '../src/engine/glyphs.js';
import { RANKS, lateOf, lateOfHero, rankOf } from '../src/models/late.js';

describe('how late a creature belongs', () => {
  it('goes by a difficulty that every monster has', () => { expect(monsters.filter((m) => !Number.isInteger(m.difficulty) || m.difficulty < 1)).toEqual([]); });
  it('runs from the gnome to the red dragon', () => { expect(lateOf('newt')).toBe(0); expect(lateOf('gnome')).toBe(0); expect(lateOf('mind flayer')).toBeGreaterThan(0.4); expect(lateOf('mind flayer')).toBeLessThan(0.8); expect(lateOf('red dragon')).toBe(1); expect(lateOf('blue dragon')).toBe(1); });
  it('never falls as they get harder', () => {
    const hardest = new Map(); for (const m of monsters) hardest.set(m.name, Math.max(m.difficulty, hardest.get(m.name) ?? 0));
    const all = [...hardest].sort((a, b) => a[1] - b[1]).map(([name]) => lateOf(name)); for (let i = 1; i < all.length; i++) expect(all[i]).toBeGreaterThanOrEqual(all[i - 1]); expect(Math.min(...all)).toBe(0); expect(Math.max(...all)).toBe(1);
  });
  it('takes a name NetHack does not have for an early one', () => { expect(lateOf('creature')).toBe(0); });
  it('stays out of what is told of the dead', () => { expect(creatureIn('a newt')).not.toHaveProperty('difficulty'); });
});

describe('how late the hero belongs', () => {
  it('takes a step where NetHack gives a new title', () => {
    const steps = []; for (let level = 1; level <= 30; level++) if (level === 1 || rankOf(level) !== rankOf(level - 1)) steps.push(level);
    expect(steps).toEqual([1, 3, 6, 10, 14, 18, 22, 26, 30]); expect(steps).toHaveLength(RANKS);
    expect(readFileSync('engine/src/botl.c', 'utf8')).toContain('return (xlev <= 2) ? 0 : (xlev <= 30) ? ((xlev + 2) / 4) : 8;');
  });
  it('goes from one end to the other, a step at a time', () => { expect(lateOfHero(1)).toBe(0); expect(lateOfHero(30)).toBe(1); for (let level = 2; level <= 30; level++) { const step = lateOfHero(level) - lateOfHero(level - 1); expect(step === 0 || step === 1 / (RANKS - 1)).toBe(true); } });
});
