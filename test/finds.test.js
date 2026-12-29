import { describe, expect, it } from 'vitest';
import { abreast, findsOf } from '../src/game/finds.js';
import { modelKey } from '../src/models/registry.js';
import { hollowOf } from '../src/models/bodies/block.js';

const floor = (lines, o = {}) => ({ lines, note: '', here: false, ...o }), brief = (lines, o) => findsOf(floor(lines, o)).map((f) => [f.kind, f.many, f.words]);

describe('what was found on a level', () => {
  it('reads every kind of place, and how many there were', () => {
    expect(brief(['A lighting shop, an altar to Mitra, a throne, some fountains, many sinks, a grave, a tree.'])).toEqual([['shop', 1, 'Lighting shop'], ['altar', 1, 'Altar to Mitra'], ['throne', 1, ''], ['fountain', 2, ''], ['sink', 3, ''], ['grave', 1, ''], ['tree', 1, '']]);
    expect(brief(['Many shops, a temple and some altars to Odin.'])).toEqual([['shop', 3, ''], ['temple', 1, ''], ['altar', 2, 'Altar to Odin']]); expect(brief(['Some temples.'])).toEqual([['temple', 2, '']]);
  });
  it('knows every shop NetHack can name, and what it sells', () => {
    // shtypes[] in engine/src/shknam.c, as shop_string() in dungeon.c says them.
    const wares = { 'A general store': 'general', 'An armor shop': 'armor', 'A scroll shop': 'scroll', 'A potion shop': 'potion', 'A weapon shop': 'weapon', 'A food shop': 'food', 'A ring shop': 'ring', 'A wand shop': 'wand', 'A tool shop': 'tool', 'A bookstore': 'spellbook', 'A vegetarian food shop': 'food', 'A lighting shop': 'light', 'An untended shop': null };
    for (const [text, ware] of Object.entries(wares)) expect(findsOf(floor([`${text}.`]))).toMatchObject([{ kind: 'shop', many: 1, ware }]);
  });
  it('marks where the hero was, and how they died there', () => {
    expect(brief(['A fountain.', 'Final resting place for', 'you, killed by a gnome, while praying,', 'Fred-Val-Hum-Fem-Neu, killed by a newt.'], { here: true, you: 'You were here' })).toEqual([['you', 1, 'You were here'], ['grave', 1, 'Killed by a gnome, while praying'], ['fountain', 1, ''], ['grave', 1, 'Fred-Val-Hum-Fem-Neu, killed by a newt']]);
    expect(brief([], { here: true, you: 'You left from here' })).toEqual([['you', 1, 'You left from here']]);
  });
  it('reads ways and famous places', () => {
    expect(brief(['Oracle of Delphi.', 'Stairs down to The Gnomish Mines.'])).toEqual([['oracle', 1, 'Oracle of Delphi'], ['stairs down', 1, 'To The Gnomish Mines']]); expect(brief(['Stairs up to Sokoban, level 5.', 'Portal to The Quest.', 'Sealed portal to The Quest.'])).toEqual([['stairs up', 1, 'To Sokoban, level 5'], ['portal', 1, 'To The Quest'], ['portal', 1, 'Sealed portal to The Quest']]);
    expect(brief(['Solved.', 'Unsolved.', 'The castle (play notes "ABCDE" to open or close drawbridge).', 'Valley of the Dead.', "Moloch's Sanctum.", "Gateway to Moloch's Sanctum."]).map(([k]) => k)).toEqual(['solved', 'unsolved', 'castle', 'ghost', 'altar', 'gateway']);
  });
  it('puts whatever it does not know on a signpost, word for word', () => { expect(brief(['A very big room.', 'Home (no way back...).', 'A fountain, a thing from a later NetHack.'], { note: 'my stash' })).toEqual([['sign', 1, 'my stash'], ['sign', 1, 'A very big room'], ['sign', 1, 'Home (no way back...)'], ['sign', 1, 'A fountain, a thing from a later NetHack']]); });
});
describe('standing side by side', () => {
  const check = (things, lo, hi) => { const xs = abreast(things, lo, hi), at = things.map((t, i) => [xs[i] - t.wide / 2, xs[i] + t.wide / 2]).sort((a, b) => a[0] - b[0]); expect(at[0][0]).toBeGreaterThan(lo - 1e-9); expect(at.at(-1)[1]).toBeLessThan(hi + 1e-9); at.slice(1).forEach(([a], i) => expect(a).toBeGreaterThan(at[i][1] - 1e-9)); return xs; };
  it('leaves things where they want to be when there is room', () => { expect(check([{ want: 2, wide: 1 }, { want: -1, wide: 1 }], -3, 3)).toEqual([2, -1]); });
  it('never lets them overlap or stand outside, however tight it is', () => { check([{ want: 9, wide: 1 }, { want: 9, wide: 2 }, { want: -9, wide: 1 }], -2, 2); check(Array.from({ length: 6 }, () => ({ want: 0, wide: 1 })), -3, 3); });
  it('has a mouth wide enough to stand in, even where nothing was seen', () => { expect(hollowOf(null)).toBeNull(); for (const least of [1, 3, 6]) { const h = hollowOf(null, least); expect(h.r - h.l).toBeGreaterThanOrEqual(Math.max(1.6, least) - 1e-9); expect(h.back).toBeLessThan(0); } });
});
describe('their models', () => { it('are all there', async () => { const { MODELS, WARES } = await import('../src/view/finds.js'); for (const spec of [...Object.values(MODELS), ...Object.values(WARES)]) { expect(modelKey(spec)).toBeTruthy(); expect(modelKey(spec)).not.toMatch(/symbol|undefined/); } }); });
