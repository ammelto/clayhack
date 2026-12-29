import { describe, expect, it } from 'vitest';
import { creatureIn, monsters } from '../src/engine/glyphs.js';
import { FITS, WIDE, blocks, grave, readOut, trophies, wrap } from '../src/game/trophies.js';
import { hunter, play } from './player.mjs';

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, hero = { role: 'Valkyrie', race: 'human', align: 'neutral', pettype: 'none' };
const quitting = (ask) => (ask.kind === 'command' ? { key: '#' } : ask.kind === 'extended' ? { name: 'quit' } : ask.kind === 'key' ? { key: 'y' } : { picks: null, text: null });
const all = (room) => [...room.middle, ...room.left, ...room.right];
const flat = (s) => s.replace(/\s+/g, ' ').trim();
// Every word NetHack had to show is somewhere in the room. How far down each part of the dungeon goes is told level by level.
const missing = (log, room) => { const said = flat(readOut(room).flatMap((p) => [p.title, ...p.lines]).join(' ')), low = said.toLowerCase(); return log.over.pages.flatMap((p) => p.lines || p.items.filter((i) => !i.heading).map((i) => i.text)).map(flat).filter((l) => l && !/:$|^[-*_/\\|)( ]+/.test(l) && !/: levels -?\d+ (up )?to -?\d+$/.test(l) && !/^[ABC][^:]*$/.test(l) && !/^Your (str|dex|con|int|wis|cha)/.test(l) && !said.includes(l) && !(/^Level \d+: /.test(l) && low.includes(l.replace('<- ', '').toLowerCase()))); };

describe('the end of a game', () => {
  it('asks nothing, whatever the player once told NetHack to ask', async () => {
    for (const disclose of ['ni na nv ng nc no', '+i +a +v +g +c +o', 'yi ya yv yg yc yo']) {
      const asked = []; const log = await play((ask) => { asked.push(ask.query || ask.kind); return quitting(ask); }, { options: { ...hero, role: 'Archeologist' }, files: { '/.nethackrc': new TextEncoder().encode(`OPTIONS=disclose:${disclose}\n`) }, seed: 7 });
      expect(log.crash).toBeNull(); expect(asked.at(-1)).toMatch(/Really quit/); expect(log.over.how).toBe('ended');
      const room = trophies(log.over); expect(room.how).toBe('quit'); expect(missing(log, room)).toEqual([]);
      expect(all(room).map((p) => p.kind)).toEqual(expect.arrayContaining(['tablet', 'strengths', 'things', 'honours'])); const six = all(room).find((p) => p.kind === 'strengths').items; expect(six.map((i) => i.name)).toEqual(['Str', 'Dex', 'Con', 'Int', 'Wis', 'Cha']);
      const had = all(room).filter((p) => p.kind === 'things').flatMap((p) => p.items); expect(had.length).toBeGreaterThan(5); expect(had.find((i) => /fedora/.test(i.text)).thing).toMatchObject({ kind: 'object', name: 'fedora' });
    }
  });
  it('still leaves out what the player has told NetHack never to show', async () => {
    const log = await play(quitting, { options: hero, files: { '/.nethackrc': new TextEncoder().encode('OPTIONS=disclose:-i -a -v -g -c -o\n') }, seed: 7 }); const room = trophies(log.over);
    expect([...room.left, ...room.right]).toEqual([]); expect(room.middle.length).toBe(1);
  });
  it('shows whom the hero killed, how they died, and leaves nothing out', async () => {
    let kills = 0, graves = 0; for (let seed = 1; seed <= 12; seed++) {
      const bot = hunter(4000, seeded(seed * 101)), log = await play((ask, m) => { const a = bot(ask, m); return a?.key === '<' ? { key: 's' } : a; }, { options: hero, seed }), room = log.over && trophies(log.over); expect(log.crash).toBeNull(); if (!room) continue;
      expect(room.how).toMatch(/died|escaped/); expect(missing(log, room), `seed ${seed}`).toEqual([]); if (room.epitaph.length > 2) { graves++; expect(room.title).toBe('Rest in peace'); expect(room.epitaph.join(' ')).toMatch(/\d+ Au .* \d{4}$/); }
      const heads = all(room).filter((p) => p.kind === 'heads').flatMap((p) => p.items); kills += heads.length; for (const h of heads) expect(h.who.count).toBe(+(/^\d+/.exec(h.text) || [1])[0]);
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

describe('trophies', () => {
  it('reads NetHack’s lists of the dead', () => {
    expect(creatureIn('  3 jackals')).toMatchObject({ name: 'jackal', letter: 'd', count: 3 }); expect(creatureIn('  an acid blob')).toMatchObject({ name: 'acid blob', count: 1 }); expect(creatureIn('the Oracle')).toMatchObject({ name: 'Oracle' }); expect(creatureIn('the Wizard of Yendor (twice)')).toMatchObject({ name: 'Wizard of Yendor', count: 2 });
    expect(creatureIn(' 12 fire vortices').name).toBe('fire vortex'); expect(creatureIn('    Medusa').name).toBe('Medusa'); expect(creatureIn('23 creatures vanquished.')).toBeNull(); expect(creatureIn('')).toBeNull(); expect(monsters.length).toBeGreaterThan(300);
  });
  it('lifts the words off NetHack’s gravestone', () => { expect(grave(['', '   ----------', '  /  REST  \\', ' |   Clay   |', ' |  7 Au  |', '*|  *  *  | *', ' _)/\\_//(\\/|_)___', '', 'Goodbye Clay the Samurai...'])).toEqual({ words: ['Clay', '7 Au'], after: ['Goodbye Clay the Samurai...'] }); });
  it('never puts more on a panel than there is room for', () => {
    const long = Array.from({ length: 90 }, (_, i) => ` You did thing number ${i}, which took a good deal longer to describe than anybody had reason to expect.`);
    const room = trophies({ pages: [{ lines: ["Clay the Knight's attributes:", '', 'Background:', ...long] }, { items: Array.from({ length: 52 }, (_, i) => ({ key: 'a', text: `thing ${i}`, thing: { kind: 'object', name: 'dagger', cls: 'weapon' } })) }, { lines: ['Voluntary challenges:', ...long, '', 'Achievements:', ' You entered a shop.'] }, { lines: ['Something new in a later NetHack', 'which nobody here has heard of'] }] });
    for (const p of all(room)) { expect((p.lines || p.items).length).toBeLessThanOrEqual(FITS[p.kind]); for (const l of p.lines || []) expect(l.text.length).toBeLessThanOrEqual(WIDE); }
    const said = flat(readOut(room).flatMap((p) => p.lines).join(' ')); for (const l of long) expect(said).toContain(flat(l)); expect(said).toMatch(/nobody here has heard of/); expect(all(room).find((p) => p.title === 'Achievements').items).toEqual([{ text: 'You entered a shop.', cup: true }]);
  });
  it('knows a win, and ordinary words', () => { const end = (w) => trophies({ text: ['Goodbye Clay the Demigod...', '', 'You went to your reward with 9 points,', `You were level 9 with a maximum of 9 hit points when you ${w}.`] }); expect(end('ascended')).toMatchObject({ how: 'ascended', title: 'Ascended' }); expect(end('escaped').how).toBe('escaped'); expect(end('were turned to stone').how).toBe('died'); expect(trophies({}).epitaph.length).toBeGreaterThan(0); expect(wrap('a bb ccc', 4)).toEqual(['a bb', 'ccc']); });
});

describe('the dungeon on its pedestals', () => {
  it('has all that NetHack said of the levels, and no list of them beside it', () => {
    const items = list(`${deep(3)}\n      A fountain.\n      Final resting place for\n         you, killed by a gnome.${wings}\n      Unsolved.`), room = trophies({ pages: [{ items }] });
    expect(all(room).map((p) => p.kind)).toEqual(['world']); expect(readOut(room).at(-1)).toEqual({ title: 'The dungeon', lines: ['Level 1', 'Level 2', 'Level 3: You were here. A fountain. Final resting place for you, killed by a gnome.', 'Gnomish Mines, level 3', 'Gnomish Mines, level 5', 'Sokoban, level 5', 'Sokoban, level 6: Unsolved.'] });
  });
  const list = (text) => text.split('\n').map((l) => { const m = /^(\s+)\[(\d+)\] (.*)/.exec(l); return m ? { text: `${m[1]}${m[3]}`, pick: true, level: +m[2] } : { text: l }; });
  const deep = (n) => `The Dungeons of Doom: levels 1 to ${n}\n${Array.from({ length: n }, (_, i) => `   [${i + 1}] Level ${i + 1}:${i + 1 === n ? ' <- You were here.' : ''}`).join('\n')}`;
  const wings = '\nThe Gnomish Mines: levels 3 to 5\n   [51] Level 3:\n   [53] Level 5:\nSokoban: levels 6 up to 5\n   [66] Level 5:\n   [65] Level 6:';
  it('keeps the wings beside the main dungeon, whether or not NetHack marks its headings', () => {
    for (const heading of [true, false]) {
      const [one, ...rest] = blocks(list(`${deep(7)}\n      Stairs down to The Gnomish Mines.${wings}`).map((i) => ({ ...i, heading: heading && !/^\s/.test(i.text) }))); expect(rest).toEqual([]); expect(one.top).toBe(true);
      const at = Object.fromEntries(one.plan.floors.map((f) => [f.level, [f.dungeon, f.row]])); expect(at[53]).toEqual(['The Gnomish Mines', 5]); expect(at[65]).toEqual(['Sokoban', 6]); expect(new Set(one.plan.floors.map((f) => f.col)).size).toBe(3); expect(one.plan.floors.find((f) => f.here).level).toBe(7);
    }
  });
  it('cuts a deep one into pieces, and no level or stairway is lost or doubled', () => {
    const all = blocks(list(`${deep(50)}${wings}`)); expect(all.length).toBe(7); expect(all.map((b) => b.top)).toEqual([true, ...Array(6).fill(false)]);
    const levels = all.flatMap((b) => b.plan.floors).map((f) => f.level).filter((l) => l !== null); expect(new Set(levels).size).toBe(levels.length); expect(levels.length).toBe(54);
    for (const { plan } of all) { const rows = plan.floors.map((f) => f.row); expect(Math.max(...rows) - Math.min(...rows)).toBeLessThan(8); for (const j of plan.joins) expect(plan.floors[j.from] && plan.floors[j.to]).toBeTruthy(); }
  });
  it('gives the Elemental Planes a place of their own', () => {
    const [sky, ground] = blocks(list(`The Elemental Planes:\n   [90] Astral Plane: <- You were here.\n   [91] Plane of Water:\n${deep(4)}`)); expect(sky.plan.floors.map((f) => f.title).sort()).toEqual(['Astral Plane', 'Plane of Water']); expect(ground.top).toBe(true); expect(ground.plan.floors.length).toBe(4);
  });
});
