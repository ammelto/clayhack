// What first person says can be done with what is ahead, and with what is at the hero's feet.
import { describe, expect, it } from 'vitest';
import { State } from '../src/game/state.js';
import { prompts } from '../src/ui/prompts.js';

const ROOM = { sym: 'S_room', color: 7 }, item = (name, cls, kind = 'object') => ({ kind, name, cls, color: 7 });
function world(squares) {
  const s = new State(); for (let y = 1; y < 6; y++) for (let x = 1; x < 9; x++) s.apply({ t: 'cell', x, y, terrain: ROOM, thing: null, who: null, ...squares[`${x},${y}`] });
  s.apply({ t: 'cursor', x: 3, y: 3, hero: true }); return s;
}
const words = (list) => list.map(([k, w]) => `${k}: ${w}`), at = (squares, to, scheme = 'clayhack') => { const p = prompts(world(squares), to, scheme); return { there: words(p.there), here: words(p.here) }; }, EAST = { x: 4, y: 3 };

describe('prompts', () => {
  it('say nothing about bare floor, or a place nobody has seen', () => { for (const to of [EAST, null, { x: 3, y: 3 }, { x: 40, y: 10 }]) expect(at({}, to)).toEqual({ there: [], here: [] }); });
  it('offer what lies at the hero\'s feet', () => {
    expect(at({ '3,3': { thing: item('dagger', 'weapon') } }, null).here).toEqual([',: Pick up', ':: Look', 'Enter: More']); expect(at({ '3,3': { thing: item('dagger', 'weapon') } }, null, 'classic').here).toEqual([',: Pick up', ':: Look']);
    expect(at({ '3,3': { thing: item('apple', 'food') } }, null).here).toContain('E: Eat'); expect(at({ '3,3': { thing: item('chest', 'tool') } }, null).here).toContain('Enter: Open, and more');
    expect(at({ '3,3': { terrain: { sym: 'S_dnstair' } } }, null).here[0]).toBe('>: Go down'); expect(at({ '3,3': { terrain: { sym: 'S_brupladder' } } }, null).here[0]).toBe('<: Go up'); expect(at({ '3,3': { terrain: { sym: 'S_fountain' } } }, null).here[0]).toBe('Q: Drink');
  });
  it('offer what can be done ahead, only from where it can be', () => {
    const door = { '4,3': { terrain: { sym: 'S_vcdoor' } }, '4,4': { terrain: { sym: 'S_vcdoor' } } }; expect(at(door, EAST).there).toEqual(['Click: Open', 'Ctrl+D: Kick', ';: Look', 'Right-click: More']); expect(at(door, { x: 4, y: 4 }).there[0]).toBe('Click: Go there');
    expect(at({ '4,3': { terrain: { sym: 'S_vodoor' } } }, EAST).there[0]).toBe('C: Close'); expect(at({ '4,3': { thing: item('boulder', 'rock') } }, EAST).there[0]).toBe('Click: Push'); expect(at({ '6,3': { thing: item('dagger', 'weapon') } }, { x: 6, y: 3 }, 'classic').there).toEqual(['Click: Go there', ';: Look']);
    const newt = { id: 5, name: 'newt', letter: ':' }; expect(at({ '4,3': { who: newt } }, EAST).there[0]).toBe('Click: Attack'); expect(at({ '4,3': { who: { ...newt, pet: true } } }, EAST).there[0]).toBe('Click: Swap places'); expect(at({ '7,3': { who: newt } }, { x: 7, y: 3 }).there[0]).toBe(';: Look');
  });
  it('never say what a thing is, since it may not be identified', () => { const p = at({ '3,3': { thing: item('bag of tricks', 'tool') }, '4,3': { thing: item('bag of tricks', 'tool') } }, EAST); expect(p).toEqual(at({ '3,3': { thing: item('sack', 'tool') }, '4,3': { thing: item('sack', 'tool') } }, EAST)); });
});
