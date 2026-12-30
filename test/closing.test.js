import { describe, expect, it } from 'vitest';
import { creatureIn, monsters } from '../src/engine/glyphs.js';
import { Atlas } from '../src/game/atlas.js';
import { grave } from '../src/game/closing.js';
import { earned } from '../src/game/earned.js';
import { hunter, play } from './player.mjs';

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, hero = { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' };
const quitting = (ask) => (ask.kind === 'command' ? { key: '#' } : ask.kind === 'extended' ? { name: 'quit' } : ask.kind === 'key' ? { key: 'y' } : { picks: null, text: null });
// What a finished game won, with everything there is to read on its treasures. No maps: only what NetHack says counts here.
const read = (m) => earned({ m, atlas: new Atlas({ seed: 5, levels: [] }) }), textOf = (e, key) => [...e.treasures.values()].filter((t) => t.key.startsWith(key)).flatMap((t) => t.lines.map((l) => l.text));
const flat = (s) => s.replace(/\s+/g, ' ').trim();
// Every word NetHack had to show is on some treasure. How far down each part of the dungeon goes is told level by level.
const missing = (log, e) => { const said = flat([...e.treasures.values()].flatMap((p) => [p.title, ...p.lines.map((l) => l.text)]).join(' ')), low = said.toLowerCase(); return log.over.pages.flatMap((p) => p.lines || p.items.filter((i) => !i.heading).map((i) => i.text)).map(flat).filter((l) => l && !/:$|^[-*_/\\|)( ]+/.test(l) && !/: levels -?\d+ (up )?to -?\d+$/.test(l) && !/^[ABC][^:]*$|^[A-Z][a-z]+( [a-z/]+)*$/.test(l) && !/^Your (str|dex|con|int|wis|cha)/.test(l) && !said.includes(l) && !(/^Level \d+: /.test(l) && low.includes(l.replace('<- ', '').toLowerCase()))); };

describe('the end of a game', () => {
  it('asks nothing, whatever the player once told NetHack to ask', async () => {
    for (const disclose of ['ni na nv ng nc no', '+i +a +v +g +c +o', 'yi ya yv yg yc yo']) {
      const asked = []; const log = await play((ask) => { asked.push(ask.query || ask.kind); return quitting(ask); }, { options: { ...hero, role: 'Archeologist' }, files: { '/.nethackrc': new TextEncoder().encode(`OPTIONS=disclose:${disclose}\n`) }, seed: 7 });
      expect(log.crash).toBeNull(); expect(asked.at(-1)).toMatch(/Really quit/); expect(log.over.how).toBe('ended');
      const e = read(log.over); expect(e.how).toBe('quit'); expect(missing(log, e)).toEqual([]); expect(textOf(e, 'urn').map((l) => /^Your (\w+)/.exec(l)[1])).toEqual(['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma']);
      const had = [...textOf(e, 'item'), ...textOf(e, 'chest')]; expect(had.length).toBeGreaterThan(5); expect(had.join()).toMatch(/fedora/); expect(e.items).toContainEqual(expect.objectContaining({ kind: 'object', name: 'fedora' }));
    }
  });
  it('still leaves out what the player has told NetHack never to show', async () => {
    const log = await play(quitting, { options: hero, files: { '/.nethackrc': new TextEncoder().encode('OPTIONS=disclose:-i -a -v -g -c -o\n') }, seed: 7 }); const e = read(log.over);
    expect([e.items, e.six, e.slain, e.cups, e.rosettes]).toEqual([[], [], [], [], []]); expect(textOf(e, 'plate').join(' ')).toMatch(/when you quit/);
  });
  it('shows whom the hero killed, how they died, and leaves nothing out', async () => {
    let kills = 0, graves = 0; for (let seed = 1; seed <= 12; seed++) {
      const bot = hunter(4000, seeded(seed * 101)), log = await play((ask, m) => { const a = bot(ask, m); return a?.key === '<' ? { key: 's' } : a; }, { options: hero, seed }), e = log.over && read(log.over); expect(log.crash).toBeNull(); if (!e) continue;
      expect(e.how).toMatch(/died|escaped/); expect(missing(log, e), `seed ${seed}`).toEqual([]); const plate = textOf(e, 'plate').join(' '); if (/\d+ Au .* \d{4} /.test(plate)) { graves++; expect(e.end).toMatch(/burst|cracked/); }
      kills += e.slain.length; e.slain.forEach((who, k) => expect(who.count).toBe(+(/^\d+/.exec(textOf(e, `statue ${k}`)[0]) || [1])[0]));
    }
    expect(kills).toBeGreaterThan(15); expect(graves).toBeGreaterThan(3);
  }, 120000);
  it('knows every creature by NetHack’s own word for many of them', async () => {
    const letters = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHJKLMNOPQRSTUVWXYZ;:\'& @'].filter((c) => c !== ' '), left = [...letters], steps = []; let key = '';
    const log = await play((ask, m) => {
      for (const e of m.events) if (e.t === 'message') key = /^(\w) - .*scroll/.exec(e.text)?.[1] || key;
      if (ask.kind === 'command') { if (!left.length) return { key: '#' }; steps.push(1); return steps.length % 2 ? { key: '\x17' } : { key: 'r' }; } if (steps.length > 150) return null;
      if (ask.kind === 'extended') return { name: 'quit' }; if (ask.kind === 'line') return { text: /wish/i.test(ask.query) ? 'blessed scroll of genocide' : left.shift() ?? null };
      if (ask.kind === 'key') return { key: /read/i.test(ask.query) ? key : 'y' }; return { picks: null };
    }, { options: { ...hero, playmode: 'debug' }, seed: 3, timeout: 20000 });
    expect(log.crash).toBeNull(); const page = log.over.pages.find((p) => /^(Genocided|Extinct)/.test(p.lines?.[0])), names = page.lines.map((l, i) => [l, page.who[i]]).filter(([l]) => /^ /.test(l)); expect(names.length).toBeGreaterThan(200);
    expect(names.filter(([, w]) => !w).map(([l]) => l)).toEqual([]); expect(new Set(names.map(([, w]) => `${w.name}${w.letter}`)).size).toBeGreaterThan(names.length - 4);
  }, 60000);
});

describe('NetHack’s own words', () => {
  it('reads NetHack’s lists of the dead', () => {
    expect(creatureIn('  3 jackals')).toMatchObject({ name: 'jackal', letter: 'd', count: 3 }); expect(creatureIn('  an acid blob')).toMatchObject({ name: 'acid blob', count: 1 }); expect(creatureIn('the Oracle')).toMatchObject({ name: 'Oracle' }); expect(creatureIn('the Wizard of Yendor (twice)')).toMatchObject({ name: 'Wizard of Yendor', count: 2 });
    expect(creatureIn(' 12 fire vortices').name).toBe('fire vortex'); expect(creatureIn('    Medusa').name).toBe('Medusa'); expect(creatureIn('23 creatures vanquished.')).toBeNull(); expect(creatureIn('')).toBeNull(); expect(monsters.length).toBeGreaterThan(300);
  });
  it('lifts the words off NetHack’s gravestone', () => { expect(grave(['', '   ----------', '  /  REST  \\', ' |   Clay   |', ' |  7 Au  |', '*|  *  *  | *', ' _)/\\_//(\\/|_)___', '', 'Goodbye Clay the Samurai...'])).toEqual({ words: ['Clay', '7 Au'], after: ['Goodbye Clay the Samurai...'] }); });
  it('knows a win from ordinary words', () => { const end = (w) => read({ text: ['Goodbye Clay the Demigod...', '', 'You went to your reward with 9 points,', `You were level 9 with a maximum of 9 hit points when you ${w}.`] }).how; expect(['ascended', 'escaped', 'quit', 'were turned to stone'].map(end)).toEqual(['ascended', 'escaped', 'quit', 'died']); expect(read({}).how).toBe('going'); });
});
