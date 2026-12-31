// ClayHack's own options among NetHack's (game/extras.js).
import { describe, expect, it, vi } from 'vitest';
import { among, isOptions, settle } from '../src/game/extras.js';

const own = (on = false) => [{ name: 'textmap', about: 'the map in letters', on, flip: vi.fn() }], items = [{ index: 3, key: 'a', pick: true, text: 'fruit [slime mold]' }], list = (title = 'Options') => ({ kind: 'menu', how: 'one', title, items });
describe('options of our own', () => {
  it('stand at the end of both lists of options, and nowhere else', () => {
    for (const title of ['Options', 'Set what options?']) { const { items: all } = among(list(title), own()); expect(all[0]).toBe(items[0]); expect(all.at(-2)).toMatchObject({ heading: true }); expect(all.at(-1)).toMatchObject({ pick: true }); expect(all.at(-1).text).toMatch(/^textmap +\[ \]/); }
    for (const ask of [list('What do you want to drop?'), { kind: 'text', title: 'Options' }, null]) { expect(isOptions(ask)).toBe(false); expect(among(ask, own())).toBe(ask); }
  });
  it('say whether they are on', () => { expect(among(list(), own(true)).items.at(-1).text).toContain('[X]'); });
  it('are done here, and NetHack hears only of its own', () => {
    const o = own(), { index } = among(list(), o).items.at(-1); expect(settle({ picks: [{ index, count: -1 }] }, o)).toEqual({ picks: null }); expect(o[0].flip).toHaveBeenCalledTimes(1); expect(settle({ picks: [{ index: 3, count: -1 }, { index, count: -1 }] }, o)).toEqual({ picks: [{ index: 3, count: -1 }] }); expect(o[0].flip).toHaveBeenCalledTimes(2);
    for (const a of [{ picks: null }, { key: 'y' }, { picks: [{ index: 3 }] }]) expect(settle(a, o)).toBe(a); expect(o[0].flip).toHaveBeenCalledTimes(2);
  });
});
