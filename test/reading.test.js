import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { pageOfWords, paragraphs, readingsIn } from '../src/game/reading.js';
import { play } from './player.mjs';

// Gives these answers in a row, and returns what there was to read after each command.
async function read(steps, options = {}) {
  const out = [], pages = []; const log = await play((ask, m) => {
    const r = readingsIn(m.events.filter((e) => e.t === 'message').map((e) => e.text)); out.push(...r); if (ask.kind === 'text') { pages.push(ask); return {}; }
    if (ask.kind === 'key' && ask.choices) return { key: ask.choices.includes('n') ? 'n' : ask.choices[0] }; const s = steps.shift(); return s === undefined ? null : typeof s === 'function' ? s(ask) : s;
  }, { seed: 7, options: { playmode: 'debug', role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none', ...options } }); expect(log.crash).toBeNull(); return { out, pages, said: log.events.filter((e) => e.t === 'message').map((e) => e.text) };
}
const wish = (text) => [{ key: '\x17' }, { text }], away = [{ key: 'l' }, { key: 'h' }];

describe('words in the dungeon', () => {
  it('are read from what NetHack says', () => {
    const one = (...m) => readingsIn(m);
    expect(one('Something is written here in the dust.', 'You read: "Elbereth".')).toEqual([{ on: 'dust', from: 'Something is written here in the dust.', words: ['Elbereth'] }]);
    expect(one('Something is engraved here on the headstone.', 'You read: "Who dares?"')[0]).toMatchObject({ on: 'grave', words: ['Who dares?'] });
    expect(one('Some text has been burned into the floor here.', 'You read: "ad aerarium".')[0].on).toBe('burnt'); expect(one('Some text has been melted into the ice here.', 'You read: "x".')[0].on).toBe('frost'); expect(one("There's some graffiti on the floor here.", 'You read: "x".')[0].on).toBe('paint'); expect(one('You see a message scrawled in blood here.', 'You feel the words: "x".')[0].on).toBe('blood');
    expect(one('This cookie has a scrap of paper inside.', 'It reads:', 'They say that a dog knows.', 'You hear a door open.')).toEqual([{ on: 'paper', from: 'It reads:', words: ['They say that a dog knows.'] }]);
    expect(one('It reads:', '"Bank of Zork"', '"10203 4501 000".', 'The newt bites!')[0].words).toEqual(['Bank of Zork', '10203 4501 000']); expect(one('The wrapper reads: "Apollo".')[0].words).toEqual(['Apollo']);
    expect(one('You read: "stray".', 'The dog bites!', '"Hello," says somebody.')).toEqual([]);
  });
  it('are found on the floor, on a headstone and in a cookie, by the real engine', async () => {
    const dust = await read([{ key: 'E' }, { key: '-' }, (a) => (a.kind === 'line' ? { text: 'Elbereth' } : {}), ...away, { key: '\x1b' }]); expect(dust.out.at(-1), dust.said.join('|')).toMatchObject({ on: 'dust' });
    const grave = await read([{ key: 'h' }, ...wish('grave'), ...away, { key: '\x1b' }]); expect(grave.out.at(-1), grave.said.join('|')).toMatchObject({ on: 'grave' }); expect(grave.out.at(-1).words[0].length).toBeGreaterThan(0);
    const cookie = await read([...wish('blessed fortune cookie'), { key: 'e' }, { key: 'e' }, { key: '\x1b' }]); expect(cookie.out.at(-1), cookie.said.join('|')).toMatchObject({ on: 'paper' });
  });
  it('take up a page when NetHack tells a story, but not when it makes a list or explains something', async () => {
    const story = await read([{ key: '\x1b' }], { legacy: true }); expect(pageOfWords(story.pages[0]), JSON.stringify(story.pages[0])).toMatchObject({ on: 'page' });
    const quest = readFileSync('engine/dat/quest.lua', 'utf8'), all = [...quest.matchAll(/output = "(?:text|menu)",\s*text = \[\[([\s\S]*?)\]\]/g)].map((m) => ({ kind: 'text', prose: true, lines: m[1].split('\n') })).filter((a) => !/return\(/.test(a.lines[0])); expect(all.length).toBeGreaterThan(100); expect(all.filter((a) => !pageOfWords(a))).toEqual([]);
    const seen = await read([{ key: '\\' }, { key: '#' }, { name: 'chronicle' }, { key: '#' }, { name: 'conduct' }, { key: '#' }, { name: 'attributes' }, { key: '#' }, { name: 'versionshort' }, { key: '&' }, { key: 'i' }, { key: '\x1b' }]); expect(seen.pages.length).toBeGreaterThan(1); for (const p of seen.pages) expect(pageOfWords(p), p.lines.join('\n')).toBeNull();
    expect(pageOfWords({ kind: 'text', prose: true, lines: ['Wish details:', '', 'You may specify \'nothing\' to explicitly decline this wish, if that is what you would like to do.'] })).toBeNull();
    expect(pageOfWords({ kind: 'text', lines: ['The Oracle meditates for a moment and then intones:', '', 'It is well known that a wise adventurer knows how to look for things.'] })).toMatchObject({ on: 'oracle', words: ['It is well known that a wise adventurer knows how to look for things.'] });
  });
  it('are put together again before they are broken to fit', () => { expect(paragraphs(['one', 'two', '', 'three', '     [by me]'])).toEqual(['one two', 'three', '[by me]']); });
});
