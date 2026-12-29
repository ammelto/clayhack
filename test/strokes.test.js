import { describe, expect, it } from 'vitest';
import { cutOf, strokes, wideOf } from '../src/view/strokes.js';

const ALL = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i));
describe('the letters that are cut into clay', () => {
  it('has every letter NetHack can print, each its own', () => { const box = cutOf('漢'); for (const c of ALL) expect(cutOf(c), c).not.toBe(box); expect(new Set(ALL.map((c) => JSON.stringify(cutOf(c)))).size).toBe(ALL.length); });
  it('keeps them within the line and their own width', () => { for (const c of ALL) { const [w, ...cuts] = cutOf(c); for (const [x, y] of cuts.flat()) { expect(x, c).toBeGreaterThan(-0.06); expect(x, c).toBeLessThan(w + 0.06); expect(y, c).toBeGreaterThan(-0.36); expect(y, c).toBeLessThan(1.12); expect(Number.isFinite(x + y)).toBe(true); } } });
  it('cuts small letters unlike capitals, and accents without the accent', () => { for (const c of 'abcdefghijklmnopqrstuvwxyz') expect(cutOf(c)).not.toBe(cutOf(c.toUpperCase())); expect(cutOf('é')).toBe(cutOf('e')); });
  it('goes on from letter to letter, the same way each time', () => { expect(wideOf('')).toBe(0); expect(wideOf('ab')).toBeGreaterThan(wideOf('a')); expect(strokes('Goodbye you')).toEqual(strokes('Goodbye you')); const xs = strokes('nn').flat().map((p) => p[0]); expect(Math.max(...xs)).toBeLessThan(wideOf('nn') + 0.08); });
});
