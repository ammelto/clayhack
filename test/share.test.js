import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import phrases from '../src/data/phrases.json' with { type: 'json' };
import { Atlas, KINDS } from '../src/game/atlas.js';
import { facts, inShort, packFacts, unpackFacts, grownOf } from '../src/game/facts.js';
import { MOST, pack, unpack } from '../src/game/run.js';
import { State } from '../src/game/state.js';
import { earned } from '../src/game/earned.js';
import { COLS, ROWS } from '../src/protocol.js';
import { card, heroPicture } from '../server/card.js';
import { ROLES } from '../src/game/roles.js';
import { creatures } from '../src/models/registry.js';
import { HARD } from '../src/view/sculpture/room/worth.js';
import { blank, jpeg, lay, readJpeg, readPng } from '../server/picture.js';
import { share } from '../server/share.js';
import { hunter, play } from './player.mjs';
import { saysOf } from '../src/view/sculpture/portrait.js';
import { SKY } from '../src/game/tower.js';
import { CLASS, fromLink, venueOf } from '../src/game/venue.js';
import { linkTo } from '../src/ui/share.js';

const art = (name) => readFile(new URL(`../server/art/${name}`, import.meta.url)), seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// How big a creature is and how it fights are not in a link, and nothing in the treasure room depends on them.
const seen = (m) => JSON.parse(JSON.stringify((({ treasures, ...e }) => [e, ...treasures.values()])(earned({ m: { ...m, events: [] }, atlas: new Atlas({ seed: 5, levels: [] }) })), (k, v) => (k === 'size' || k === 'fights' ? undefined : v)));
// A level as busy as they get, so that a link has to leave some out.
const level = (n) => { const r = seeded(n * 77 + 5), squares = new Uint8Array(COLS * ROWS), items = new Uint8Array(COLS * ROWS); for (let i = 0; i < squares.length; i++) if (r() < 0.8) { squares[i] = Math.floor(r() * KINDS.length); if (r() < 0.1) items[i] = 1 + Math.floor(r() * 10); } return { level: n, name: `Dlvl:${n}`, style: 'main', squares, items }; };
// One small room, for the link that has to go on working.
const room = () => { const l = { level: 3, name: 'Dlvl:3', style: 'mines', squares: new Uint8Array(COLS * ROWS), items: new Uint8Array(COLS * ROWS) }; for (let y = 5; y < 12; y++) for (let x = 20; x < 34; x++) l.squares[y * COLS + x] = KINDS.indexOf(y === 5 || y === 11 || x === 20 || x === 33 ? 'wall' : x === 26 && y === 8 ? 'down' : 'floor'); l.items[7 * COLS + 24] = 5; return l; };
const RUN = {
  m: {
    text: ['  | Zoë <b> |', '  | 12 Au |', '  | killed by a |', '  | newt |', '  | 2026 |', '_)/\\\\_//(\\/', '', 'Goodbye Zoë <b> the Wizard...', '', 'You were killed in The Dungeons of Doom on dungeon level 3 with 1204 points,', 'and 12 pieces of gold, after 2187 moves.', 'You were level 4 with a maximum of 26 hit points when you were killed.'],
    pages: [{ items: [{ key: 'a', text: 'a blessed quarterstaff (weapon in hands)', heading: false, thing: { kind: 'object', name: 'quarterstaff', cls: 'weapon', color: 3 } }, { key: 'b', text: 'a cursed odd thing', heading: false, thing: { kind: 'object', name: 'magic lamp', cls: 'tool', color: 11, tint: 0x40c0ff } }, { key: 'c', text: 'a newt corpse', heading: false, thing: { kind: 'corpse', name: 'newt', letter: ':', color: 11 } }] },
      { items: [{ text: 'The Dungeons of Doom: levels 1 to 3' }, { text: '   Level 1:', pick: true, level: 1 }, { text: '      A fountain.' }, { text: '   Level 2:', pick: true, level: 2 }, { text: '   Level 3: <- You were here.', pick: true, level: 3 }, { text: 'The Gnomish Mines: level 3' }, { text: '   Level 3:', pick: true, level: 51 }].map((i) => ({ key: '', heading: false, thing: null, ...i })) }, { lines: ['Achievement:', ' You entered the Gnomish Mines.'] }],
    events: [{ t: 'message', text: 'The newt bites!' }, { t: 'message', text: 'You die...' }, { t: 'message', text: 'You made the top ten list!' }, { t: 'message', text: '1  99999  Somebody-Else-Entirely' }],
  },
  who: { name: 'wizard', letter: '@', color: 15, x: 30, y: 9, kind: 'floor', wears: { weapon: { kind: 'object', name: 'quarterstaff', cls: 'weapon', color: 3 } } }, atlas: new Atlas({ seed: 123456789, levels: [level(3)] }),
};

describe('a run in a link', () => {
  it('comes back as it was', () => {
    const { code, left } = pack(RUN, 9999), back = unpack(code); expect(left).toEqual([]); expect(code).toMatch(/^[\w-]+$/); expect(seen(back.m)).toEqual(seen(RUN.m)); expect(back.who).toEqual(RUN.who); expect(back.atlas.seed).toBe(123456789); expect(back.atlas.get(3)).toEqual(RUN.atlas.get(3));
    expect(back.m.events.map((e) => e.text)).toEqual(['The newt bites!', 'You die...']);      // and not the names of others in the list of high scores
  });
  it('leaves nothing out of real games, and is short', async () => {
    const games = await Promise.all([['Valkyrie', 21], ['Wizard', 22], ['Tourist', 23], ['Dwarf', 24]].map(async ([role, seed]) => {
      const state = new State(), atlas = new Atlas({ seed }), bot = hunter(1200, seeded(seed * 101)); let quit = false;
      const log = await play((ask, m) => { for (const e of m.events) state.apply(e); if (ask.kind === 'command') atlas.note(state); if (quit) return ask.kind === 'extended' ? { name: 'quit' } : { key: 'y', picks: null, text: null }; const a = bot(ask, m); if (!a) { quit = true; return { key: '#' }; } return a.key === '<' ? { key: 's' } : a; }, { options: { name: 'Zed', role: role === 'Dwarf' ? 'Archeologist' : role, ...(role === 'Dwarf' && { race: 'dwarf', align: 'lawful' }) }, seed, timeout: 40000 }); return { m: log.over, atlas, who: { ...state.hero, kind: 'floor', wears: state.gear?.worn } };
    }));
    for (const run of games) { const { code, left } = pack(run), back = unpack(code); expect(left).toEqual([]); expect(code.length).toBeLessThan(MOST); expect(seen(back.m)).toEqual(seen(run.m)); expect([...back.atlas.levels.keys()].sort()).toEqual([...run.atlas.levels.keys()].sort()); for (const [k, l] of run.atlas.levels) expect(back.atlas.get(k)).toEqual(l); expect(facts(back).name).toBe('Zed'); }
  }, 60000);
  it('is never too long for a chat, and says what it left out', () => {
    const deep = { ...RUN, atlas: new Atlas({ seed: 1, levels: Array.from({ length: 30 }, (_, i) => level(i + 1)) }) }, { code, left } = pack(deep); expect(code.length).toBeLessThanOrEqual(MOST); expect(left.join()).toMatch(/^the maps? of \d+ levels?$/); expect(unpack(code).left).toEqual([]);
    const long = { ...RUN, m: { ...RUN.m, pages: [...RUN.m.pages, { lines: ["Zoë's attributes:", ...Array.from({ length: 300 }, (_, i) => ` You were ${(i * 7919).toString(36)} ${(i * 104729).toString(36)}.`)] }] } }, cut = pack(long); expect(cut.code.length).toBeLessThanOrEqual(MOST); expect(cut.left).toContain('who they were'); expect(unpack(cut.code).left).toContain('who they were');
  });
  it('still opens every link that was ever shared', () => {
    // If one of these fails, links that people have already sent are broken. Do not change it: give the new way of packing a number of its own.
    expect(createHash('sha256').update(phrases.text).digest('hex')).toBe('5ea816e33ec198eb9362d94f7b95ffd4232842fea440050ab6015c39a338d135'); const old = '1ADxpOByeKOAc-AjzyLVwZg29vUOsRqFWtF344Gbd4KoAGQQCP9D5S_45MIsPM6cjcuxu7sStw0qwHeuhtqGI0GOpcuJ4cxPXegAisMQvTrQUJw9kKptDIh1TMDeTEMP9bdkrw_3MNa9wka2H7dPlBn4Wy98awDiHAnpLANLLuzQKSccqYgcdVVjCsPHVsWQawyo_wIJL-cuHU-eLUB5IQahI2t5nHbM3';
    const back = unpack(old), at = facts(back); expect(at).toMatchObject({ name: 'Zoë <b>', title: 'Wizard', end: 'Killed by a newt', points: 1204, turns: 2187, level: 4, cups: 1 }); expect(seen(back.m)).toEqual(seen(RUN.m)); expect(back.atlas.get(3)).toEqual(room()); expect(at).toMatchObject(unpackFacts('1ADxpOByeKOAc-AjruDSlsxLIgkeuGfQpEUPQrr4Dx9151_Q0NKgxNEW5YwESVko'));      // the card of that day, which says nothing of a treasure room
  });
  it('says where the piece was made, beside the run and not in it', async () => {
    const from = 'https://clay.test/play/', plain = await linkTo(RUN, from), made = await linkTo({ ...RUN, place: 3 }, from), code = (l) => new URL(l.url).searchParams.get('run'), search = (l) => new URL(l.url).search;
    expect(made.url).toBe(`${plain.url}&at=3`); expect(code(made)).toBe(code(plain)); expect(fromLink(search(made))).toBe(3); expect(unpack(code(made)).who).toEqual(RUN.who); expect(made.named.endsWith(`](${made.url})`)).toBe(true);
    // Nothing was said of it before, and then it was the class.
    expect(fromLink(search(plain))).toBeNull(); expect(venueOf(fromLink(search(plain)))).toBe(CLASS);
    const long = { ...RUN, place: 30, atlas: new Atlas({ seed: 1, levels: Array.from({ length: 30 }, (_, i) => level(i + 1)) }) }; expect((await linkTo(long, from)).named.length).toBeLessThanOrEqual(1950);
  });
  it('knows a broken link', () => { for (const bad of [null, '', '1', '2abc', '1zzzz', '1!!', 'x'.repeat(9000), `${pack(RUN).code[0]}${'A'.repeat(300)}`]) expect(() => earned(unpack(bad)) && facts(unpack(bad)).wings.length && unpack(bad)).not.toThrow(RangeError); expect(() => unpack('2abc')).toThrow(); expect(() => unpack(null)).toThrow(); });
});

describe('the card of a run', () => {
  const ask = (path) => share(new Request(`https://clay.test/play/${path}`), { page: async () => '<head><!--card--><title>Old</title><!--/card--></head>', art });
  it('is in the head of the page, with nothing in it taken for HTML', async () => {
    const r = await ask(`trophies?run=${pack(RUN).code}`), html = await r.text(), tag = (n) => new RegExp(`"${n}" content="([^"]*)"`).exec(html)?.[1]; expect(tag('og:title')).toBe('Zoë &#60;b&#62; the Wizard reached dungeon level 3'); expect(tag('og:description')).toContain('Killed by a newt. 1,204 points, 2,187 turns'); expect(tag('twitter:card')).toBe('summary_large_image'); expect(html).not.toMatch(/<b>|Old/);
    const at = tag('og:image'); expect(at).toMatch(/^https:\/\/clay\.test\/play\/trophies\.jpg\?card=/); expect(at.length).toBeLessThan(300); const p = await share(new Request(at), { art }), b = new Uint8Array(await p.arrayBuffer()); expect(p.headers.get('content-type')).toBe('image/jpeg'); expect([b[0], b[1], b.at(-2), b.at(-1)]).toEqual([0xff, 0xd8, 0xff, 0xd9]); expect(b.length).toBeLessThan(300000);
  });
  it('is the same wherever the piece was made', async () => { const code = pack(RUN).code, of = async (more) => (await ask(`trophies?run=${code}${more}`)).text(); expect(await of('&at=3')).toBe(await of('')); });
  it('is the plain page for a broken link, and nothing for other pages', async () => { expect(await (await ask('trophies?run=2x')).text()).toContain('Old'); expect((await ask('trophies.jpg?card=2x')).status).toBe(404); expect(await ask('index.html')).toBeNull(); });
  it('can be made of any run', async () => {
    const f = facts(RUN); expect(unpackFacts(packFacts(f))).toEqual(f); const D = 'The Dungeons of Doom', w = (name, col, from, to, here = null) => ({ name, col, from, to, here, n: to });
    for (const odd of [{ ...f, name: '太郎', wings: [] }, { ...f, name: 'M'.repeat(200), end: 'crushed '.repeat(60), cups: 40 }, { ...f, who: 'grid bug', title: '', points: null, turns: null }, { ...f, how: 'ascended', wings: [w('The Elemental Planes', 0, -4, 0, -4), w(D, 0, 1, 28), w('Gehennom', 0, 29, 50), w('Sokoban', -1, 3, 6)] }]) { expect((await card(odd, art)).length).toBeGreaterThan(20000); expect(inShort(odd).title).toBeTruthy(); }
  }, 30000);
  it('shows the building of their class, however much they won, and never says more than its address can hold', async () => {
    const f = facts(RUN), all = HARD.map((type, i) => ({ type, k: i % 3 })), slain = Object.keys(JSON.parse(await art('statues.json')).named).slice(0, 44), of = (o) => ({ ...f, fate: 'glazed', how: 'escaped', slain, cups: 12, ...o }), seen = new Set();
    for (const g of [...HARD.map((type, i) => of({ rooms: [{ type, k: i % 3 }], fate: 'cracked' })), ...[2, 3, 4, 5, 6, 7].map((n) => of({ rooms: all.slice(0, n) })), of({ rooms: all }), of({ rooms: all, vows: ['nudist'] }), of({ rooms: all, vows: ['pacifist', 'vegetarian', 'nudist', 'illiterate'] }), of({ grade: 2 }), of({ fate: 'burst', grade: 0 }), of({ fate: '', how: 'quit' })]) {
      const code = packFacts(g); expect(code.length).toBeLessThan(700); expect(unpackFacts(code)).toEqual(g); const p = await card(unpackFacts(code), art); expect(p.length).toBeGreaterThan(40000); expect(p.length).toBeLessThan(290000); seen.add(createHash('sha256').update(p).digest('hex'));
    }
    expect(seen.size).toBe(20);
  }, 60000);
  it('has a likeness of every hero in every state, and of everything that can be slain', async () => {
    const heroes = JSON.parse(await art('heroes.json')); for (const { model } of ROLES) for (const fate of ['glazed', 'bare', 'cracked', 'burst']) for (const level of [null, 1, 9, 10, 21, 22, 30]) { const name = heroPicture(model, fate, grownOf(level)), p = await readPng(await art(`${name}.png`)); expect(p.w).toBeGreaterThan(40); expect(heroes[name]).toHaveLength(3); }
    const { named } = JSON.parse(await art('statues.json')); for (const c of creatures) for (const n of [c.name].flat()) expect(named, n).toHaveProperty([n]);
  });
  it('shows a hero as grown as they got', async () => { const of = async (level) => createHash('sha256').update(await card({ ...facts(RUN), fate: 'cracked', level }, art)).digest('hex'), [low, still, middle, late] = [await of(5), await of(9), await of(14), await of(30)]; expect(still).toBe(low); expect(new Set([low, middle, late]).size).toBe(3); });
  it('still draws a card that was shared before there was a treasure room', async () => { const p = await card(unpackFacts('1ADxpOByeKOAc-AjruDSlsxLIgkeuGfQpEUPQrr4Dx9151_Q0NKgxNEW5YwESVko'), art); expect(p.length).toBeGreaterThan(30000); });
  it('reads back what it writes', () => { const to = { w: 40, h: 24, data: new Uint8ClampedArray(40 * 24 * 4) }; for (let y = 0; y < 24; y++) for (let x = 0; x < 40; x++) to.data.set([x * 6, y * 10, 200 - x * 3, 255], (y * 40 + x) * 4); const back = readJpeg(jpeg(to, 95)); expect([back.w, back.h]).toEqual([40, 24]); let most = 0; for (let i = 0; i < to.data.length; i++) most = Math.max(most, Math.abs(to.data[i] - back.data[i])); expect(most).toBeLessThan(14); expect(() => readJpeg(new Uint8Array([1, 2, 3, 4]))).toThrow(); });
  it('knows how each run ended', () => { const f = facts(RUN); expect(inShort({ ...f, how: 'ascended' }).title).toMatch(/ascended$/); expect(inShort({ ...f, how: 'escaped' }).title).toMatch(/got out alive$/); expect(inShort({ ...f, wings: [], points: null, turns: null, level: null }).title).toMatch(/met their end$/); });
});

describe('pictures', () => {
  it('reads what a browser wrote, and lays one thing over another', async () => { const p = await readPng(await art('cup.png')); expect(p.w * p.h * 4).toBe(p.data.length); expect(p.data[3]).toBe(0); const to = blank(8, 8), dot = blank(4, 4); dot.data.fill(255); lay(to, dot, 2, 2, 4, 4, { tint: 0x804020 }); expect([...to.data.slice((3 * 8 + 3) * 4, (3 * 8 + 3) * 4 + 3)]).toEqual([128, 64, 32]); expect(to.data[3]).toBe(0); });
  it('writes a whole JPEG, whatever its size', () => { for (const [w, h] of [[8, 8], [13, 5], [1, 1]]) { const p = blank(w, h); p.data.fill(200); const b = jpeg(p); expect([b[0], b[1], b.at(-1)]).toEqual([0xff, 0xd8, 0xd9]); } });
});

describe('the slab under the hero in the picture of a shared dungeon', () => {
  const f = { name: 'Ann', title: 'Knight', how: 'died', end: 'Killed by a newt', points: 1234, turns: 56, level: 3, wings: [{ name: 'The Dungeons of Doom', from: 1, to: 4 }] };
  it('says who it was, what became of them and how far they got', () => { expect(saysOf(f)).toEqual({ who: ['Ann the Knight'], end: ['Killed by a newt'], rows: [['Depth', '4'], ['Level', '3'], ['Points', '1,234'], ['Turns', '56']] }); expect(saysOf({ ...f, wings: [...f.wings, { name: SKY, from: 0, to: 1 }] }).rows[0]).toEqual(['Depth', 'the Planes']); });
  it('is short, whatever there is to say, and leaves out what is not known', () => {
    const long = saysOf({ ...f, name: 'Bartholomew', title: 'Archeologist', end: 'Killed by a hallucinogen-distorted giant soldier ant, while praying to a very angry god' }); expect(long.who).toEqual(['Bartholomew', 'the Archeologist']); expect(long.end.length).toBe(3); expect(long.end[2]).toMatch(/\w\.\.\.$/);
    expect(saysOf({ ...f, title: '', end: '', points: null, turns: null, level: null, wings: [] })).toEqual({ who: ['Ann'], end: [], rows: [] }); expect(saysOf({ ...f, points: 0 }).rows[2]).toEqual(['Points', '0']);
  });
});
