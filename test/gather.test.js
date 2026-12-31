import { describe, expect, it } from 'vitest';
import { PLACE, counterCols, counterShape } from '../src/game/bill.js';
import { LOOKS, RIM, opened, tabletShape } from '../src/game/reading.js';
import { Gather } from '../src/ui/gather.js';
import { layout } from '../src/view/reading.js';
import { wideOf } from '../src/view/strokes.js';

class Some extends Gather {
  constructor(list, some = true) { super(); this.list = list; this.some = some; this.done = null; this.start(); }
  items() { return this.list; } mark() {} tell() {} take() { this.done = [...this.chosen]; } leave() { this.done = 'left'; }
  type(keys) { for (const k of keys) this.key(k); return this.done; }
}
const list = [{ index: 1, key: 'a', group: ')' }, { index: 2, key: 'b', group: '!' }, { index: 4, key: 'c', group: '!' }];

describe('picking some of what is listed', () => {
  it('goes by the keys of a list in NetHack', () => {
    expect(new Some(list).type('\r')).toEqual([[1, -1], [2, -1], [4, -1]]); expect(new Some(list).type('b\r')).toEqual([[2, -1]]); expect(new Some(list).type('12b\r')).toEqual([[2, 12]]);
    expect(new Some(list).type('!\r')).toEqual([[2, -1], [4, -1]]); expect(new Some(list).type(',a\r')).toEqual([[2, -1], [4, -1]]); expect(new Some(list).type('a@\r')).toEqual([[2, -1], [4, -1]]);
    expect(new Some(list).type('ab-c ')).toEqual([[4, -1]]); expect(new Some(list).type(' ')).toBe('left'); expect(new Some(list).type('a\x1b')).toBe('left'); expect(new Some(list).type('3\x1b')).toBeNull(); expect(new Some(list, false).type('3a\r')).toEqual([[1, -1]]);
  });
});
describe('the counter and what words are carved into', () => {
  it('has room for all of a bill', () => { for (const [w, h] of [[375, 812], [1280, 800]]) for (let n = 1; n <= 24; n++) { const cols = counterCols(n, w, h), rows = Math.ceil(n / cols), s = counterShape(cols, rows); expect(cols * rows).toBeGreaterThanOrEqual(n); expect(-s.left * 2).toBeLessThan(s.width); expect(s.grid + rows * PLACE.h).toBeLessThan(s.height); } });
  it('has room for the words, whatever they are and however narrow the window', () => {
    const long = Array.from({ length: 14 }, (_, i) => `    Line ${i} of a long story about the Amulet of Yendor, and more.`);
    for (const on of Object.keys(LOOKS)) for (const words of [['x'], ['Elbereth'], ['They say that a dog knows more than it lets on.'], long]) for (const wide of [250, 355, 640]) {
      const l = layout({ on, words }, wide), size = tabletShape(on, l.cols, l.rows); expect(l.text.join('').length, on).toBeGreaterThan(0); expect(size.w * 150, `${on} ${wide}`).toBeLessThanOrEqual(Math.max(wide, 0) + 40);
      const o = opened(on, l.cols, l.rows, 430 / 150); expect(o.rows).toBeLessThanOrEqual(l.rows); expect(o.h + RIM * 2, `${on} is no higher than the window`).toBeLessThanOrEqual(Math.max(430 / 150, 0)); expect(o.at.y + o.at.h).toBeLessThan(o.h + RIM * 2 - RIM); if (o.rows === l.rows) expect(o.at.above + l.words.h + o.at.below, 'nothing to scroll').toBeLessThanOrEqual(o.at.h + 1e-6);
      expect(l.text.length * l.size * 1.3).toBeLessThanOrEqual(l.words.h); for (const t of l.text) expect(wideOf(t) * 0.7 * l.size, t).toBeLessThanOrEqual(l.words.w + 0.01); expect(l.text.join(' ').replace(/\s+/g, ' ')).toBe(words.map((w) => w.trim()).join(' '));
    }
  });
});
