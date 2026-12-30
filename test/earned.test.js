// What a finished game won (game/earned.js): every closing line of NetHack's has to be on a treasure, each once, and the room has to be the one that was earned.
import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { earned, gather } from '../src/game/earned.js';
import { dice, dungeon } from './dungeon.js';
import { hunter, play } from './player.mjs';

const flat = (s) => s.replace(/\s+/g, ' ').trim(), hero = { name: 'Clay', role: 'Samurai', race: 'human', gender: 'female', align: 'lawful' };
// The lines a game ended with, without the names of lists, and how often each is said by the treasures.
const closing = ({ text = [], pages }) => [...[text].flat(), ...pages.flatMap((p) => p.lines || p.items.filter((i) => !i.heading && i.level === undefined).map((i) => i.text))].map(flat).filter((l) => l && !/:$|^[-*_/\\|)( ]+/.test(l) && !/: levels? -?\d+/.test(l) && !/^[A-Z][A-Za-z/ -]+$/.test(l));
const lost = (m, all) => { const said = [...all.values()].map((t) => [t.key, flat([t.title, ...t.lines.map((l) => l.text)].join(' '))]); return closing(m).filter((l) => !said.some(([, s]) => s.includes(l) || s.toLowerCase().includes(l.toLowerCase().replace('<- ', '')))); };
const page = (...lines) => ({ lines }), item = (text, cls, name = cls, key = 'a') => ({ key, text, thing: { kind: 'object', name, cls, color: 7 } }), over = (how, xl = 9) => ['Goodbye Clay the Samurai...', '', 'You went with 1234 points,', 'and 77 pieces of gold, after 4321 moves.', `You were level ${xl} with a maximum of 61 hit points when you ${how}.`];
const won = (achievements, vows = [], { how = 'ascended', xl = 14, pages = [] } = {}) => { const g = dungeon({ main: 4 }); return { atlas: g.atlas, m: { text: over(how, xl), events: [], pages: [...g.m.pages, page('Voluntary challenges:', ...vows.map((v) => ` ${v}`), '', 'Achievements:', ...achievements.map((a) => ` ${a}`)), ...pages] } }; };
const ALL = [['puzzle', 'You completed Sokoban.'], ['mine', 'You completed the Gnomish Mines.'], ['grotto', 'You defeated Medusa.'], ['heroes', 'You handled the Bell of Opening.'], ['forge', 'You entered Gehennom.'], ['vampire', 'You handled the Candelabrum of Invocation.'], ['library', 'You had the Book of the Dead.'], ['heaven', 'You ascended!']];

describe('the room a game earns', () => {
  it('knows each of the eight by NetHack’s own words, and nothing that only sounds like one', () => {
    for (const [type, text] of ALL) expect(earned(won([text])).rooms.map((r) => r.type)).toEqual([type]); expect(earned(won(ALL.map((a) => a[1]))).rooms.length).toBe(8); expect(earned(won(['You entered Sokoban.', 'You entered the Gnomish Mines.', 'You entered a shop.'])).rooms).toEqual([]);
    const source = fs.readFileSync('engine/src/insight.c', 'utf8'); for (const w of ['completed Sokoban', 'completed the Gnomish Mines', 'defeated Medusa', 'the Bell of Opening', 'entered Gehennom', 'the Candelabrum of Invocation', 'the Book of the Dead', 'You ascended!', 'faithfully nudist', 'without any armor', 'without food', 'strict vegan diet', 'vegetarian', 'a pacifist', 'illiterate']) expect(source).toContain(w);
  });
  it('shows the hero as far as they had come, which NetHack says itself, so that a link need not', () => {
    const who = { name: 'tourist', letter: '@', color: 15, level: 3 }, e = earned({ ...won([], [], { xl: 18 }), who }); expect([e.xl, e.hero.level]).toEqual([18, 18]);
    const { atlas } = won([]), going = (w) => earned({ m: {}, atlas, who: w }).hero.level; expect(going(who)).toBe(3); expect(going({ ...who, level: undefined })).toBe(1);
  });
  it('has the same look for the same game', () => { const a = earned(won([ALL[0][1]])), b = earned(won([ALL[0][1]])); expect(a.rooms).toEqual(b.rooms); expect([0, 1, 2]).toContain(a.rooms[0].k); });
  it('knows the four vows, and leaves those that were broken to the hero', () => {
    const e = earned(won([], ['You were vegetarian.', 'You were a pacifist.', 'You were illiterate.', 'You were faithfully nudist.', 'You were an atheist.', 'You used 2 wishes.'])); expect([...e.vowed].sort()).toEqual(['illiterate', 'nudist', 'pacifist', 'vegetarian']); expect(e.rosettes.length).toBe(5); expect(e.treasures.get('hero').lines.at(-1).text).toBe('You used 2 wishes.');
    expect(earned(won(['You went without any armor.'], ['You went without food.'])).vowed.sort()).toEqual(['nudist', 'vegetarian']);
  });
  it('bursts a beginner, cracks who has seen something, and lets out who got away', () => {
    const end = (how, xl) => { const { end: q, posed, how: h } = earned(won([], [], { how, xl })); return [h, q, posed]; }; expect(end('died', 4)).toEqual(['died', 'burst', false]); expect(end('died', 5)).toEqual(['died', 'cracked', false]); expect(end('escaped', 3)).toEqual(['escaped', null, true]); expect(end('ascended', 20)).toEqual(['ascended', null, true]); expect(end('quit', 9)).toEqual(['quit', null, false]);
    const g = dungeon({ main: 2 }), on = earned({ m: g.m, atlas: g.atlas }); expect([on.how, on.end, on.posed]).toEqual(['going', null, false]); expect(on.clays.length).toBe(1);
  });
});

describe('the words on the treasures', () => {
  it('puts the best of what they had in front, and the rest in chests', () => {
    const bag = [item('a - junk', 'food', 'apple'), item('the Amulet of Yendor', 'amulet', 'Amulet of Yendor'), item('the blessed +5 Excalibur (weapon in right hand)', 'weapon', 'long sword'), item('a +0 small shield (being worn)', 'armor', 'small shield'), item('3 rubies', 'gem', 'ruby'), item('77 gold pieces', 'coin', 'gold piece'), ...Array.from({ length: 30 }, (_, i) => item(`potion number ${i}`, 'potion'))];
    const e = earned(won([], [], { pages: [{ items: bag }, page('Contents of the bag:', ' a lamp', ' 2 candles')] })); expect(e.items.slice(0, 2).map((i) => i.name).sort()).toEqual(['Amulet of Yendor', 'long sword']); expect(e.items.length).toBe(14); expect(e.weapon.name).toBe('long sword'); expect(e.shield.name).toBe('small shield'); expect(e.gems).toBe(3); expect(e.gold).toBe(77);
    const chests = [...e.treasures.values()].filter((t) => /^chest/.test(t.key)); expect(chests.length).toBe(e.chests); expect(chests.flatMap((t) => t.lines.map((l) => l.text))).toEqual(expect.arrayContaining(['a lamp', '2 candles', 'Contents of the bag']));
  });
  it('gives what a scene has no place for to the last box', () => {
    const e = earned(won(ALL.map((a) => a[1]))), some = gather(e.treasures, ['hero', 'plate', 'cup 0']); const n = (all) => [...all.values()].flatMap((t) => t.lines.filter((l) => !l.head).map((l) => l.text)).sort(); expect(n(some)).toEqual(n(e.treasures)); expect([...some.keys()]).toEqual(expect.arrayContaining(['plate', 'cup 0', 'odds'])); expect(some.has('cup 1')).toBe(false);
  });
  it('loses nothing of games as NetHack ends them', async () => {
    let kills = 0; for (let seed = 1; seed <= 8; seed++) {
      const bot = hunter(3000, dice(seed * 101)), log = await play((ask, m) => { const a = bot(ask, m); return a?.key === '<' ? { key: 's' } : a; }, { options: hero, seed }); expect(log.crash).toBeNull(); if (!log.over) continue; const e = earned({ m: log.over, atlas: new Atlas({ seed, levels: [] }) });
      expect(lost(log.over, e.treasures), `seed ${seed}`).toEqual([]); kills += e.slain.length; expect(e.six.length).toBe(6); expect(e.turns).toBeGreaterThan(0); expect(e.name).toBeTruthy(); const lines = [...e.treasures.values()].filter((t) => /^(statue|cup|rosette|item)/.test(t.key)); expect(lines.every((t) => t.lines.length === 1)).toBe(true);
    } expect(kills).toBeGreaterThan(8);
  }, 120000);
  it('loses nothing of long games', () => { for (const [name, m] of Object.entries(JSON.parse(fs.readFileSync('test/long-games.json')))) expect(lost(m, earned({ m, atlas: new Atlas({ seed: 5, levels: [] }) }).treasures), name).toEqual([]); });
});
