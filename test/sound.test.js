import { describe, expect, it } from 'vitest';
import tables from '../src/data/tables.json';
import { recipes, tune } from '../src/sound/recipes.js';
import { count, feat } from '../src/game/feats.js';

describe('the sounds', () => {
  it('has one for everything NetHack can sound like', () => { expect(tables.sounds.filter((n) => !recipes.has(n))).toEqual([]); });
  it('names nothing NetHack does not have', () => { const real = new Set(tables.sounds); expect([...recipes.keys()].filter((n) => !real.has(n) && !n.startsWith('clay_'))).toEqual([]); });
  it('keeps every layer sensible', () => { for (const [name, layers] of recipes) for (const l of layers) { expect([name, l.f.every((f) => f >= 20 && f < 12000), l.d > 0 && l.d <= 2.1, l.g > 0 && l.g <= 1]).toEqual([name, true, true, true]); expect([name, !l.n || l.gap > 0]).toEqual([name, true]); } });
  it('plays a tune note by note', () => { const t = tune(74, 'AECBD'); expect(new Set(t.map((l) => l.at)).size).toBe(5); expect(tune(47, 'x-')).toEqual([]); expect(tune(117, 'CC').length).toBeGreaterThan(1); });
});
describe('the achievements', () => {
  it('announces each once, for heroes of any gender', () => { expect(count).toBe(32); expect(feat({ id: 21, moment: 0, again: false })).toBe('Entered Sokoban'); expect(feat({ id: -23, moment: 0, again: false })).toBe('A new rank'); expect(feat({ id: 21, moment: 0, again: true })).toBeNull(); expect(feat({ id: 0, moment: 2 })).toBeNull(); });
});
