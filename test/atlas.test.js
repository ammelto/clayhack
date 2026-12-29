import { describe, expect, it } from 'vitest';
import { Atlas, ITEMS, KINDS, extent, find, kindOf } from '../src/game/atlas.js';
import { State } from '../src/game/state.js';
import tables from '../src/data/tables.json';
import { visit } from './visitor.mjs';

const copy = (l) => l && { ...l, squares: l.squares.slice(), items: l.items.slice() };
describe('the atlas', () => {
  it('has a kind for every symbol that is part of a level', () => {
    const syms = tables.symbols.map((s) => s[1]).filter((s) => !/expl|_ss\d|_sw_|beam|slant|boom|goodpos|poisoncloud/.test(s));
    for (const s of syms) { expect(KINDS, s).toContain(kindOf(s)); if (s !== 'S_stone') expect(kindOf(s), s).not.toBe('none'); }
    expect(kindOf('S_trap_door')).toBe('trap'); expect(kindOf('S_vodoor')).toBe('doorway'); expect(kindOf('S_lavawall')).toBe('lava'); expect(kindOf('S_brdnladder')).toBe('branch down'); expect(kindOf('S_squeaky_board')).toBe('trap');
  });
  it('keeps two levels called the same apart, and has each as it was left', async () => {
    let first; const mark = {};
    const { atlas, log } = await visit([{ keys: ['\x06'] }, 'soko4', { keys: ['\x06'] }, { look: ({ state, atlas }) => { mark.soko = state.here.level; first = copy(atlas.get(mark.soko)); } }, 'oracle', { keys: ['\x06'] }, { look: ({ state }) => { mark.main = state.here.level; } }, 'soko4', { look: ({ atlas }) => { mark.back = copy(atlas.get(mark.soko)); } }]);
    expect(log.crash).toBeNull(); expect(mark.soko).not.toBe(mark.main); expect(atlas.levels.size).toBe(3);
    expect(atlas.get(mark.soko).name).toBe(atlas.get(mark.main).name);      // both are "Dlvl:7"
    expect(first.style).toBe('sokoban'); expect(find(atlas.get(mark.main), 'fountain').length).toBeGreaterThan(0); expect(find(first, 'fountain')).toEqual([]); expect(first.items.filter((i) => ITEMS[i] === 'boulder').length).toBeGreaterThan(3);
    expect(mark.back.squares).toEqual(first.squares); expect(extent(first).x1).toBeGreaterThan(extent(first).x0 + 10);
  });
  it('is not spoilt by what is seen from inside a monster', () => {
    const s = new State(), a = new Atlas(), cell = (x, sym) => s.apply({ t: 'cell', x, y: 3, terrain: { sym, color: 7 }, thing: null, who: null });
    cell(4, 'S_room'); cell(5, 'S_altar'); s.apply({ t: 'here', level: 9, hidden: false }); a.note(s); const was = copy(a.get(9));
    s.apply({ t: 'clear' }); s.apply({ t: 'here', level: 9, hidden: true }); expect(a.note(s)).toBeNull(); expect(a.get(9)).toEqual(was); expect(find(was, 'altar')).toEqual([{ x: 5, y: 3, kind: 'altar' }]);
  });
  it('treats rock and a place nobody has been alike, and never says what a thing is', () => {
    const s = new State(), a = new Atlas(); s.apply({ t: 'here', level: 1, hidden: false });
    s.apply({ t: 'cell', x: 4, y: 3, terrain: { sym: 'S_stone', color: 7 }, thing: null, who: null }); s.apply({ t: 'cell', x: 9, y: 9, terrain: { sym: 'S_stone', color: 0, unknown: true }, thing: null, who: null });
    s.apply({ t: 'cell', x: 20, y: 5, terrain: null, thing: { kind: 'object', name: 'wand of wishing', cls: 'wand', color: 3 }, who: null });
    const l = a.note(s); expect([...l.squares].filter(Boolean)).toEqual([]); expect(ITEMS[l.items[5 * 80 + 20]]).toBe('wand'); expect(JSON.stringify(a.save())).not.toMatch(/wishing/); expect(a.note(s)).toBeNull();
  });
  it('goes with a saved game, and does without one from before there was an atlas', async () => {
    let kept = null; const { atlas } = await visit([{ keys: ['\x06'] }, 'oracle', { keys: ['s'], checkpoint: true }, { keys: ['s'] }], { onOther: (m) => { kept = m; } });
    const saved = structuredClone(atlas.save()); expect(saved.levels.length).toBe(2);
    const files = { ...kept.keep, ...kept.files }, again = await visit([{ tower: () => null }], { atlas: new Atlas(saved), files }); expect(again.log.crash).toBeNull(); expect(again.towers[0].items.filter((i) => i.pick).every((i) => again.atlas.get(i.level))).toBe(true);
    const old = await visit([{ tower: () => null }], { atlas: new Atlas(undefined), files }); expect(old.towers[0].items.filter((i) => i.pick).length).toBe(2); expect(old.atlas.levels.size).toBe(1);
  });
});
