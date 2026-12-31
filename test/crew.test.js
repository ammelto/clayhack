import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { raised } from '../src/view/grip.js';

describe('what is built in the dungeon', () => {
  it('comes up by itself: no hand is ever seen there, only on the stairs, in the kiln and in the classroom', () => {
    const named = readdirSync('src/view').filter((f) => f.endsWith('.js') && /'hand-|handOf\(/.test(readFileSync(`src/view/${f}`, 'utf8'))).sort();
    expect(named).toEqual(['ending.js', 'passage.js', 'person.js']);
  });
  it('is pinched up out of the clay, never wider than it will be, since there may be a floor beside it', () => {
    const all = Array.from({ length: 61 }, (_, i) => raised(i / 60)); expect(all[0].tall).toBeLessThan(0.1); expect(all[0].raw).toBeCloseTo(1); for (const s of all) { expect(s.wide ?? 1).toBeLessThanOrEqual(1); expect(s.tall).toBeLessThan(1.15); }
    expect(raised(1)).toMatchObject({ raw: 0, tall: 1, hold: 0, twist: 0 }); expect(all.some((s) => s.hold > 0.5)).toBe(true);
  });
});
