// A hero is made as the player chose them: every race, gender and alignment has a figure of its own, for every role, and all who show the hero are told.
import { describe, expect, it } from 'vitest';
import { wearing } from './gear-tools.js';
import { Director } from '../src/game/director.js';
import { earned } from '../src/game/earned.js';
import { ROLES, everyone, kinOf, roleOf } from '../src/game/roles.js';
import { isFemale } from '../src/engine/glyphs.js';
import tables from '../src/data/tables.json';
import { modelKey } from '../src/models/registry.js';

const ALL = everyone().map(({ role, ...kin }) => ({ role, model: roleOf(role).model, kin })), spec = (model, kin, more) => ({ kind: 'creature', name: model, letter: '@', color: 15, level: 1, ...(kin && { kin }), ...more });
// All a figure is made of: every piece, its colour and its place. And how high it stands.
const made = (list) => list.map((c) => `${c.at} ${c.color.toString(16)} ${[...c.box.min.toArray(), ...c.box.max.toArray()].map((v) => v.toFixed(3))}`).sort().join('\n'), tall = (list) => Math.max(...list.filter((c) => c.at === 'head').map((c) => c.box.max.y));
const figures = new Map(ALL.map(({ model, kin }) => [modelKey(spec(model, kin)), made(wearing(model, 1, null, kin))]));

describe('everybody a player can be', () => {
  it('has a figure of their own', () => { expect(figures.size).toBe(ALL.length); expect(new Set(figures.values()).size).toBe(ALL.length); });
  it('looks as on the shelf when nothing is said of them', () => { for (const { model } of ROLES) { expect(modelKey(spec(model))).not.toContain('~'); expect(wearing(model, 1, null).some((c) => c.color === 0x565d80 && c.as === 'on')).toBe(false); } });
  it('only counts for heroes', () => expect(modelKey(spec('newt', { race: 'orc', gender: 'male', align: 'chaotic' }))).toBe(modelKey(spec('newt'))));
  it('stands as high as their race does', () => {
    for (const { model, races } of ROLES) { const high = Object.fromEntries(races.map((race) => { const { kin } = ALL.find((a) => a.model === model && a.kin.race === race && (race === 'human' || a.kin.gender === 'female')); return [race, tall(wearing(model, 1, null, { ...kin, gender: 'female' }))]; })); if (high.dwarf) expect(high.dwarf).toBeLessThan(high.human); if (high.gnome) expect(high.gnome).toBeLessThan(high.dwarf ?? high.human); if (high.elf) expect(high.elf).toBeGreaterThan(high.human); }
  });
  it('shows whose side they are on over armour and a cloak', () => {
    const CLOTH = { lawful: 0xf6f0e4, neutral: 0xb9b3aa, chaotic: 0x565d80 };
    for (const { model, kin } of ALL) for (const names of [null, { body: 'plate mail', cloak: 'leather cloak' }, { cloak: 'robe' }]) expect(wearing(model, 1, names, kin).filter((c) => c.as === 'on' && c.color === CLOTH[kin.align]).length, `${model} ${Object.values(kin)}`).toBe(1);
  });
});

describe('what the hero is now', () => {
  const begun = { role: 'Wizard', race: 'elf', gender: 'female', align: 'chaotic' }, who = (female) => ({ t: 'cell', x: 3, y: 3, terrain: null, thing: null, who: { id: 1, name: 'wizard', letter: '@', color: 15, size: 2, hero: true, ...(female !== undefined && { female }) } }), align = (value) => ({ t: 'status', field: 'align', value });
  it('is what they began as, until NetHack says otherwise', () => {
    const d = new Director(), kin = () => kinOf(d.state, begun); expect(kin()).toEqual({ race: 'elf', gender: 'female', align: 'chaotic' }); d.take([who(true), align('Chaotic')]); expect(kin()).toEqual({ race: 'elf', gender: 'female', align: 'chaotic' });
    d.take([who(false)]); expect(kin().gender).toBe('male'); d.take([who()]); expect(kin().gender).toBe('male'); d.take([align('Lawful')]); expect(kin().align).toBe('lawful');
  });
  it('leaves out what an old save does not say', () => expect(kinOf(new Director().state, null)).toEqual({}));
  it('has the hero made again when their alignment changes, and not when it is first told', () => { const d = new Director(), acts = (l) => d.take(l).steps.flat().map((c) => c.do); expect(acts([align('Neutral')])).not.toContain('grow'); expect(acts([align('Chaotic')])).toContain('grow'); expect(acts([align('Chaotic')])).not.toContain('grow'); });
  it('knows the glyphs of either gender', () => { const [, male, female] = tables.runs; expect(isFemale(tables.runs[0][0])).toBe(false); expect(isFemale(male[0] - 1)).toBe(false); expect(isFemale(male[0])).toBe(true); expect(isFemale(female[0] - 1)).toBe(true); });
  it('stands in the finished dungeon as they began, which a link knows too', () => {
    const atlas = { levels: new Map(), get: () => null, seed: 1, begun }, hero = { name: 'wizard', letter: '@', color: 15, level: 3, kin: { race: 'elf', gender: 'female', align: 'lawful' } };
    expect(earned({ m: {}, who: hero, atlas }).hero.kin).toEqual({ race: 'elf', gender: 'female', align: 'chaotic' }); expect(earned({ m: {}, who: { ...hero, kin: undefined }, atlas: { ...atlas, begun: null } }).hero.kin).toBeUndefined();
  });
});
