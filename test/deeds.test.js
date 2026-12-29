// The marks a game leaves for its sculpture: where there was fighting, where the hero's health fell, and where each kind of creature was first slain.
import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { Director } from '../src/game/director.js';
import { State } from '../src/game/state.js';
import { hunter, play } from './player.mjs';

const floor = { sym: 'S_room', color: 7 }, who = (id, name) => ({ id, name, letter: name[0], color: 3, hero: id === 1 }), cell = (x, y, w = null) => ({ t: 'cell', x, y, terrain: w ? null : floor, thing: null, who: w });
const hp = (now, max = 100) => [{ t: 'status', field: 'hp', value: String(now) }, { t: 'status', field: 'hpmax', value: String(max) }], here = (level) => ({ t: 'here', level, hidden: false }), hit = (attacker, target, hit = true) => ({ t: 'attack', attacker, target, hit }), say = (text) => ({ t: 'message', text });
// A hero at 5,5 on level 3 with full health, a newt at 6,5 and a jackal at 5,6. Each list of events is one turn.
function game(saved) {
  const atlas = new Atlas(saved), d = new Director(new State(), atlas), turn = (...events) => { d.take(events); atlas.note(d.state); return atlas.deeds.get(d.state.here.level); };
  turn({ t: 'clear' }, cell(5, 5, who(1, 'valkyrie')), cell(6, 5, who(8, 'newt')), cell(5, 6, who(9, 'jackal')), ...hp(100), here(3)); return { atlas, d, turn };
}
describe('the marks of a game', () => {
  it('are glaze where a blow was struck, whoever struck it, unless the hero had no part in it', () => {
    const { turn } = game(); expect(turn(hit(8, 9))).toBeNull(); expect(turn(hit(1, 8))).toEqual({ glaze: [[6, 5]], scars: [], firsts: [], taken: [] }); expect(turn(hit(9, 1, false), hit(8, 1)).glaze).toEqual([[6, 5], [5, 5]]);
  });
  it('are scars where the health bar turns yellow or red, once each time', () => {
    const { turn } = game(), scars = (...e) => turn(...e)?.scars; expect(scars(...hp(61))).toBeUndefined(); expect(scars(...hp(60))).toEqual([{ x: 5, y: 5, how: 'yellow' }]); expect(scars(cell(4, 5, who(1, 'valkyrie')), cell(5, 5), ...hp(40)).length).toBe(1);
    expect(scars(...hp(33)).at(-1)).toEqual({ x: 4, y: 5, how: 'red' }); expect(scars(...hp(10)).length).toBe(2); expect(scars(...hp(90)).length).toBe(2);
    expect(scars(...hp(50))).toEqual([{ x: 5, y: 5, how: 'yellow' }, { x: 4, y: 5, how: 'red' }]);      // a worse one on the same square stays
    expect(scars(...hp(90), cell(3, 5, who(1, 'valkyrie')), cell(4, 5), ...hp(5)).at(-1)).toEqual({ x: 3, y: 5, how: 'red' });      // straight into the red leaves one mark, not two
  });
  it('do not count another shape’s health as a wound, nor half of the numbers', () => { const { turn } = game(); expect(turn(...hp(5, 5))).toBeNull(); expect(turn(...hp(100, 100))).toBeNull(); });
  it('are a figure where the hero first slew one of each kind, but not what others killed', () => {
    const { turn } = game(); expect(turn({ t: 'death', id: 8 })).toBeNull(); expect(turn(cell(7, 5, who(10, 'newt')), hit(1, 10), { t: 'death', id: 10 }).firsts).toEqual([{ x: 7, y: 5, name: 'newt', letter: 'n', color: 3 }]);
    expect(turn(cell(8, 5, who(11, 'newt')), hit(1, 11), { t: 'death', id: 11 }).firsts.length).toBe(1); expect(turn(say('You kill the jackal!'), { t: 'death', id: 9 }).firsts.map((f) => f.name)).toEqual(['newt', 'jackal']);      // with an arrow, say
  });
  it('are not of things the hero only imagined', () => { const { turn } = game(); expect(turn({ t: 'conditions', list: ['hallu'], looks: {} }, hit(1, 8), { t: 'death', id: 8 }).firsts).toEqual([]); });
  it('go on the right level when the hero falls to another in the middle of a turn', () => {
    const { atlas, turn } = game(); const below = turn(hit(1, 8), { t: 'clear' }, { t: 'level', name: 'Dlvl:4' }, cell(9, 9, who(1, 'valkyrie')), ...hp(50), hit(12, 1), here(4)); expect(below).toMatchObject({ glaze: [[9, 9]], scars: [{ x: 9, y: 9, how: 'yellow' }] });
    expect(atlas.deeds.get(3)).toMatchObject({ glaze: [[6, 5]], scars: [] }); expect(atlas.order).toEqual([3, 4]);
    expect(turn({ t: 'clear' }, cell(9, 9, who(1, 'valkyrie')), cell(9, 8, who(12, 'rat')), hit(1, 12)).glaze).toEqual([[9, 9], [9, 8]]);      // the map was only drawn again
  });
  it('are what was picked up too', () => { const { turn } = game(); expect(turn({ t: 'pickup', x: 5, y: 5, thing: { kind: 'object', name: 'dagger', cls: 'weapon' } }).taken).toEqual([{ x: 5, y: 5, item: 3 }]); });
  it('are kept with a saved game, and go on from there', () => {
    const { atlas, turn } = game(); turn(...hp(50), hit(1, 8), { t: 'death', id: 8 }); const saved = JSON.parse(JSON.stringify(atlas.save())), after = game(saved); expect(after.atlas.deeds.get(3)).toEqual(atlas.deeds.get(3));
    after.atlas.deeds.band = 'mid'; expect(after.turn(...hp(45)).scars.length).toBe(1); expect(after.turn(hit(1, 8), { t: 'death', id: 8 }).firsts.length).toBe(1);
  });
  it('are none in an atlas from before there were any', () => { const { deeds, ...old } = new Atlas().save(), atlas = new Atlas(old); expect(atlas.deeds.get(1)).toBeNull(); expect(atlas.begun).toBeNull(); expect(atlas.born.size).toBe(0); expect(new Atlas(undefined).deeds.save().levels).toEqual([]); });
});

describe('the marks of a real game', () => {
  const luck = (r) => () => (r = (r * 16807) % 2147483647) / 2147483647;
  it('are where the engine says it happened, and are there again after a crash', async () => {
    let atlas = new Atlas({ seed: 8 }), d = new Director(new State(), atlas), kept = null, n = 0; const hunt = hunter(700, luck(5)), blows = [], options = { role: 'Valkyrie', race: 'human', align: 'neutral' };
    const log = await play((ask, m) => {
      const slain = m.events.filter((e, i) => e.t === 'attack' && e.attacker === 1 && m.events.slice(i).some((x) => x.t === 'death' && x.id === e.target)); d.take(m.events); if (ask.kind === 'command') { atlas.note(d.state); if (++n === 500) return { type: 'checkpoint' }; }
      blows.push(...slain); return hunt(ask, m);
    }, { seed: 6, number: atlas.seed, options, onOther: (m) => { kept = { files: { ...m.keep, ...m.files }, atlas: JSON.parse(JSON.stringify({ ...atlas.save(), levels: [] })), levels: [...atlas.levels.values()] }; } });
    expect(log.crash).toBeNull(); const all = atlas.order.map((l) => atlas.deeds.get(l)).filter(Boolean), firsts = all.flatMap((l) => l.firsts); expect(blows.length).toBeGreaterThan(1); expect(firsts.length).toBeGreaterThan(0); expect(new Set(firsts.map((f) => f.name)).size).toBe(firsts.length); expect(all.flatMap((l) => l.glaze).length).toBeGreaterThan(3);
    expect(atlas.begun).toMatchObject({ number: atlas.seed, role: 'Valkyrie', race: 'human' }); for (const l of atlas.order) expect(atlas.born.get(l)).toMatchObject({ level: l });
    // The page is closed without a word, and opened again.
    expect(kept).toBeTruthy(); const back = new Atlas({ ...kept.atlas, levels: kept.levels }), s = new Director(new State(), back); const again = await play((ask, m) => { s.take(m.events); if (ask.kind === 'command') { back.note(s.state); return null; } return { key: '\x1b' }; }, { seed: 1, number: back.seed, files: kept.files, options });
    expect(again.crash).toBeNull(); expect(back.deeds.save()).toEqual(new Atlas(kept.atlas).deeds.save()); expect(back.begun).toEqual(atlas.begun); expect(again.events.some((e) => e.t === 'begun')).toBe(false);
  }, 30000);
});
