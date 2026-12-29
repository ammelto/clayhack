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
  it('swaps two creatures without losing either', () => {
    const d = start(); d.take([cell(6, 5, who(9, 'newt')), cell(7, 5)]);
    expect(acts(d.take([cell(6, 5, who(1, 'valkyrie')), cell(5, 5, who(9, 'newt'))]))).toEqual(['move:1 move:9']); expect(d.state.creatures.size).toBe(2);
  });
  it('plays a fight in order: walk up, swing, die', () => {
    expect(acts(start().take([cell(6, 5, who(1, 'valkyrie')), cell(5, 5), { t: 'attack', attacker: 1, target: 9, hit: true }, { t: 'death', id: 9 }, cell(7, 5), { t: 'message', text: 'You kill the newt!' }]))).toEqual(['move:1', 'attack:1', 'die:9']);
  });
  it('only leaves, and does not die, when it walks out of sight', () => { expect(acts(start().take([cell(7, 5)]))).toEqual(['exit:9']); });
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
