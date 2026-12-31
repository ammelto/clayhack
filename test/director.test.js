import { describe, expect, it } from 'vitest';
import { Director } from '../src/game/director.js';
import { deep } from './deep.mjs';

const floor = { sym: 'S_room', color: 7 }, who = (id, name) => ({ id, name, letter: name[0], color: 1, size: 1, hero: id === 1 });
const cell = (x, y, w = null) => ({ t: 'cell', x, y, terrain: w ? null : floor, thing: null, who: w });
const acts = ({ steps }) => steps.map((s) => s.filter((c) => c.do !== 'cell').map((c) => c.do + (c.key ? `:${c.key}` : c.who ? `:${c.who.key}` : '')).join(' ')).filter(Boolean);

describe('the director', () => {
  const start = () => { const d = new Director(); d.take([{ t: 'clear' }, cell(5, 5, who(1, 'valkyrie')), cell(7, 5, who(9, 'newt')), cell(6, 5)]); return d; };
  it('turns a step into one move, whichever square NetHack redraws first', () => {
    expect(acts(start().take([cell(5, 5), cell(5, 6, who(1, 'valkyrie'))]))).toEqual(['move:1']);
    expect(acts(start().take([cell(5, 6, who(1, 'valkyrie')), cell(5, 5)]))).toEqual(['move:1']);
  });
  it('says where a thing that was thrown comes down, also at the feet of whoever it was meant for', () => {
    const rock = { kind: 'object', name: 'rock', cls: 'rock', color: 7, heft: 10 }, put = (x, thing = rock, w = null) => ({ ...cell(x, 9, w), thing }), beat = { t: 'beat' }, down = (...events) => start().take(events).steps.flat().filter((c) => c.landed).map((c) => [c.cell.x, c.landed]);
    expect(down(put(6), beat, put(6, null), put(7), beat, put(7, null), put(8), beat)).toEqual([[8, { dx: 1, dy: 0 }]]); expect(down(put(6), beat, put(6, null), put(7), beat, put(7, null), put(8), beat, put(8, null), put(8))).toEqual([[8, { dx: 1, dy: 0 }]]);
    expect(down(put(6), beat, put(6, null), put(7), beat, put(7, null), put(8, rock, who(9, 'newt')))).toEqual([[8, { dx: 1, dy: 0 }]]); expect(down(put(6), beat, put(6, null), put(7), beat, put(7, null))).toEqual([]); expect(down(put(6), put(7))).toEqual([]);
    // It fell behind the newt, and shows when the newt has gone: this turn, or a few turns on. On another level it is another rock.
    const after = (...turns) => { const d = start(); d.take([put(6), beat, put(6, null), put(7), beat, put(7, null, who(9, 'newt'))]); return turns.map((t) => d.take(t).steps.flat().filter((c) => c.landed).map((c) => c.cell.x)); };
    expect(after([], [put(7)], [put(7, null), put(7)])).toEqual([[], [7], []]); expect(after([{ t: 'clear' }, put(7)])).toEqual([[]]); expect(after(...Array(25).fill([]), [put(7)]).flat()).toEqual([]);
  });
  it('swaps two creatures without losing either', () => {
    const d = start(); d.take([cell(6, 5, who(9, 'newt')), cell(7, 5)]);
    expect(acts(d.take([cell(6, 5, who(1, 'valkyrie')), cell(5, 5, who(9, 'newt'))]))).toEqual(['move:1 move:9']); expect(d.state.creatures.size).toBe(2);
  });
  it('plays a fight in order: walk up, swing, die', () => {
    expect(acts(start().take([cell(6, 5, who(1, 'valkyrie')), cell(5, 5), { t: 'attack', attacker: 1, target: 9, hit: true }, { t: 'death', id: 9 }, cell(7, 5), { t: 'message', text: 'You kill the newt!' }]))).toEqual(['move:1', 'attack:1', 'die:9']);
  });
  it('only leaves, and does not die, when it walks out of sight', () => { expect(acts(start().take([cell(7, 5)]))).toEqual(['exit:9']); });
  it('lets the hero grow with their level, and shrink, but only when it changes', () => {
    const level = (value) => ({ t: 'status', field: 'level', value: String(value) }), d = new Director(), grows = (e) => d.take(e).steps.flat().filter((c) => c.do === 'grow').map((c) => c.level);
    expect(d.take([{ t: 'clear' }, cell(5, 5, who(1, 'tourist')), level(14)]).steps[0]).toEqual([{ do: 'grow', level: 14 }]); expect(grows([level(14)])).toEqual([]); expect(grows([level(15)])).toEqual([15]); expect(grows([level(13)])).toEqual([13]);
  });
  it('says why somebody is something else now: they grew up, the hero imagines it, or it was magic', () => {
    const say = (text) => ({ t: 'message', text }), why = (d, ...events) => d.take(events).steps.flat().filter((c) => c.who?.key === 9).map((c) => [c.do, c.cause]), hazy = () => { const d = start(); d.take([{ t: 'gear', worn: {}, shape: { name: 'valkyrie', letter: '@', color: 15, size: 2 }, steed: null, flags: ['hallucinating'] }]); return d; };
    expect(why(start(), cell(7, 5, who(9, 'crocodile')), say('The newt grows up into a crocodile!'))).toEqual([['change', 'growth']]);
    expect(why(start(), cell(7, 5, who(9, 'crocodile')), say('The kitten grows up into a housecat.'))).toEqual([['change', 'magic']]);
    expect(why(start(), cell(7, 5), cell(8, 5, who(9, 'red dragon')))).toEqual([['move', 'magic']]); expect(why(hazy(), cell(7, 5, who(9, 'red dragon')))).toEqual([['change', 'mind']]);
    expect(why(start(), cell(7, 5), cell(8, 5, who(9, 'newt')))).toEqual([['move', undefined]]);
  });
  it('flinches when the hero is hurt', () => { const d = start(); d.take([{ t: 'status', field: 'hp', value: '16' }]); expect(acts(d.take([{ t: 'status', field: 'hp', value: '12' }]))).toEqual(['hurt:1']); });
  it('jumps rather than walks across the map', () => { expect(start().take([cell(5, 5), cell(20, 9, who(1, 'valkyrie'))]).steps.flat().find((c) => c.do === 'move').far).toBe(true); });
  it('starts afresh on a new level', () => { const d = start(); expect(d.take([{ t: 'clear' }, cell(30, 3, who(1, 'valkyrie'))]).steps[0][0].do).toBe('reset'); expect(d.state.creatures.size).toBe(1); });

  it('keeps showing a hero who cannot be seen', () => {
    const d = start(), shape = { name: 'valkyrie', letter: '@', color: 15, size: 2 }; d.take([{ t: 'gear', worn: {}, shape, steed: null, flags: ['invisible'] }, cell(5, 5), { t: 'cursor', x: 5, y: 5, hero: true }]);
    expect(d.state.hero).toMatchObject({ x: 5, y: 5, name: 'valkyrie' }); expect(acts(d.take([{ t: 'cursor', x: 5, y: 6, hero: true }]))).toEqual(['move:1']); expect(d.state.creatures.size).toBe(2);
  });
  it('sends a thrown dagger through the air, and lets it land', () => {
    const dagger = { kind: 'object', name: 'dagger', cls: 'weapon', color: 6 }, at = (x, thing) => ({ t: 'cell', x, y: 5, terrain: floor, thing, who: null }), d = start();
    const cells = d.take([at(6, dagger), { t: 'beat' }, at(6, null), at(8, dagger), { t: 'beat' }, at(8, null), at(9, dagger)]).steps.flat().filter((c) => c.do === 'cell' && c.cell.thing);
    expect(cells.map((c) => c.fly || null)).toEqual([{ dx: 1, dy: 0 }, { dx: 1, dy: 0 }, null]);
  });
  describe('with something under the hero', () => {
    const coin = { kind: 'object', name: 'gold piece', cls: 'coin', color: 11, pile: false }, on = (x, thing) => ({ ...cell(x, 5, who(1, 'valkyrie')), thing }), bare = (x, thing = null) => ({ ...cell(x, 5), thing }), things = (r) => r.steps.flat().filter((c) => c.do === 'cell').map((c) => [c.cell.x, c.cell.thing?.name || null, !!c.cell.stood]);
    it('goes on showing it', () => { const d = start(); d.take([bare(6, coin)]); expect(things(d.take([bare(5), on(6, coin)]))).toEqual([[5, null, false], [6, 'gold piece', true]]); expect(things(d.take([bare(6, coin), on(5, null)]))).toEqual([[6, 'gold piece', false], [5, null, true]]); });
    it('lets the hero arrive before it is picked up, and does not take that for a throw', () => {
      const d = start(); d.take([bare(6, coin)]); const r = d.take([bare(5), on(6, coin), { t: 'beat' }, { t: 'atfeet', x: 6, y: 5, thing: null }]);
      expect(things(r).slice(1)).toEqual([[6, 'gold piece', true], [6, null, true]]); expect(r.steps.flat().some((c) => c.fly)).toBe(false);
    });
    it('says nothing when nothing has changed, and keeps it under a passing beam', () => {
      const d = start(); d.take([bare(5), on(6, coin)]); expect(d.take([{ t: 'atfeet', x: 6, y: 5, thing: { ...coin } }]).steps).toEqual([]);
      d.take([{ ...bare(6), terrain: null, thing: { kind: 'effect', name: 'hbeam', sym: 'S_hbeam', color: 4 } }]); expect(d.state.cell(6, 5)).toMatchObject({ stood: true, under: { name: 'gold piece' } });
    });
  });
  describe('with something under another creature', () => {
    const coin = { kind: 'object', name: 'gold piece', cls: 'coin', color: 11, pile: false }, on = (x, thing) => ({ ...cell(x, 5, who(9, 'newt')), thing }), bare = (x, thing = null) => ({ ...cell(x, 5), thing }), things = (r) => r.steps.flat().filter((c) => c.do === 'cell').map((c) => [c.cell.x, c.cell.thing?.name || null, !!c.cell.stood]);
    it('goes on showing it', () => { const d = start(); d.take([bare(6, coin)]); expect(things(d.take([bare(7), on(6, coin)]))).toEqual([[7, null, false], [6, 'gold piece', true]]); expect(things(d.take([bare(6, coin), on(7, null)]))).toEqual([[6, 'gold piece', false], [7, null, true]]); });
    it('takes it away when it is eaten or picked up there, and does not take that for a throw', () => {
      const d = start(); d.take([bare(6, coin)]); const r = d.take([bare(7), on(6, coin), { t: 'beat' }, { t: 'atfeet', x: 6, y: 5, thing: null }]);
      expect(things(r).slice(1)).toEqual([[6, 'gold piece', true], [6, null, true]]); expect(r.steps.flat().some((c) => c.fly)).toBe(false);
    });
    it('keeps it under a passing beam', () => { const d = start(); d.take([bare(7), on(6, coin)]); d.take([{ ...bare(6), terrain: null, thing: { kind: 'effect', name: 'hbeam', sym: 'S_hbeam', color: 4 } }]); expect(d.state.cell(6, 5)).toMatchObject({ stood: true, under: { name: 'gold piece' } }); });
  });
  // NetHack does not say what is under a boulder, so in a new hallway there is little to go by.
  describe('supposes the floor under a boulder', () => {
    const square = (x, y, sym) => ({ t: 'cell', x, y, terrain: { sym, color: 7 }, thing: null, who: null }), boulder = (x) => ({ t: 'cell', x, y: 5, terrain: null, thing: { kind: 'object', name: 'boulder', cls: 'boulder', color: 7 }, who: null });
    const push = (d, from, to) => { for (let x = from; x <= to; x++) { d.take([boulder(x + 1), cell(x, 5, who(1, 'valkyrie')), square(x - 1, 5, d.state.cell(x - 1, 5).terrain.sym)]); for (const at of [x, x + 1]) expect(d.state.cell(at, 5).terrain.sym, `${at} with the hero at ${x}`).toBe(d.hall); } };
    const start = (sym, more = []) => { const d = new Director(); d.hall = sym; d.take([{ t: 'clear' }, ...more, square(4, 5, sym), cell(5, 5, who(1, 'valkyrie')), boulder(6)]); return d; };
    it('to be hallway all along a hallway nobody has seen', () => { push(start('S_corr'), 6, 12); });
    it('to be hallway beside the wall of a room', () => { push(start('S_corr', Array.from({ length: 12 }, (_, i) => square(3 + i, 4, 'S_hwall'))), 6, 12); });
    it('to be as light as the hallway around it', () => { push(start('S_litcorr'), 6, 12); });
    it('to be hallway where something unseen had been sensed before', () => { push(start('S_corr', [{ t: 'cell', x: 8, y: 5, terrain: { sym: 'S_stone', color: 0, unknown: true }, thing: null, who: null }]), 6, 12); });
    it('to be room by the wall inside a room', () => { const d = new Director(); d.take([{ t: 'clear' }, square(4, 4, 'S_hwall'), square(5, 4, 'S_hwall'), square(6, 4, 'S_hwall'), square(4, 5, 'S_room'), boulder(5)]); expect(d.state.cell(5, 5).terrain.sym).toBe('S_room'); });
    it('afresh each turn, so that two guesses do not hold each other up', () => { const d = start('S_corr'); push(d, 6, 6); d.take([square(4, 5, 'S_room'), square(5, 5, 'S_room')]); expect(d.state.cell(7, 5).terrain.sym).toBe('S_room'); });
  });
  it('keeps the cast right over long real games', async () => {
    const games = await Promise.all([11, 22, 33, 44].map((seed) => deep(1500, { seed })));
    for (const { log, state, cues } of games) {
      expect(log.crash).toBeNull(); expect(cues.move).toBeGreaterThan(50);
      for (const [id, c] of state.creatures) expect(state.creatureAt(c.x, c.y)?.key).toBe(id);          // everyone is where the map says
    }
    expect(games.reduce((n, g) => n + (g.cues.die || 0), 0)).toBeGreaterThan(5);
  }, 30000);
  it('shows a trap under the hero, and takes it away when it is gone', () => {
    const d = start(), h = d.state.hero, web = { sym: 'S_web', color: 7 }, go = (terrain) => d.take([{ t: 'underfoot', x: h.x, y: h.y, terrain }]).steps.flat().filter((c) => c.do === 'cell').map((c) => c.cell.terrain.sym);
    expect(go(web)).toEqual(['S_web']); expect(go(web)).toEqual([]); expect(go(null)[0]).not.toBe('S_web'); expect(go(null)).toEqual([]);
  });
});
