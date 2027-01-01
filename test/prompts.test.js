// What the buttons under a thumb offer to do with what is at the hero's feet (ui/prompts.js). More of it is in thumb.test.js.
import { describe, expect, it } from 'vitest';
import { State } from '../src/game/state.js';
import { quick } from '../src/ui/prompts.js';

const ROOM = { sym: 'S_room', color: 7 }, item = (name, cls, kind = 'object') => ({ kind, name, cls, color: 7 });
const at = (here) => { const s = new State(); s.apply({ t: 'cell', x: 3, y: 3, terrain: ROOM, thing: null, who: null, ...here }); s.apply({ t: 'cursor', x: 3, y: 3, hero: true }); return quick(s).map(({ key, what }) => `${key}: ${what}`); };

describe('prompts', () => {
  it('offer what lies at the hero\'s feet', () => {
    expect(at({})).toEqual(['s: Search']); expect(at({ thing: item('dagger', 'weapon') })).toEqual([',: Pick up']); expect(at({ thing: item('apple', 'food') })).toContain('e: Eat'); expect(at({ thing: item('chest', 'tool') })[0]).toBe('#loot: Open');
    expect(at({ terrain: { sym: 'S_dnstair' } })).toEqual(['>: Go down']); expect(at({ terrain: { sym: 'S_brupladder' } })).toEqual(['<: Go up']); expect(at({ terrain: { sym: 'S_fountain' } })).toEqual(['q: Drink']);
  });
  it('never say what a thing is, since it may not be identified', () => { expect(at({ thing: item('bag of tricks', 'tool') })).toEqual(at({ thing: item('sack', 'tool') })); });
});
