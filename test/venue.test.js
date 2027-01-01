// Where the sculptor works, and how what was done in the dungeon takes them on (game/progress.js). And that nobody loses anything by it: saved games, high scores and links from before are all as they were.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { readScores } from '../src/game/scores.js';
import { gameOf, grown } from '../src/game/progress.js';
import { CLASS, DOORS, LAST, NEEDS, SHELF, VETERAN, begun, fromLink, inLink, placeFrom, trying, venueOf } from '../src/game/venue.js';
import { dungeon } from './dungeon.js';
import { play } from './player.mjs';

const game = (o = {}) => ({ how: 'died', practice: false, xl: 1, floors: 1, deeds: [], ...o }), at = (step, o = {}) => ({ step, score: 0, firsts: [], entries: [], pieces: [], ...o });
const SMALL = ['mines', 'minetown', 'shop', 'temple', 'oracle', 'sokoban'], GREAT = { puzzle: 150, mine: 150, medusa: 300, bell: 500, gehennom: 500, candelabrum: 800, book: 800, amulet: 1500, ascended: 5000 };
// What a game is worth, by somebody who is as far as one can get and so never moves.
const worth = (o, place = at(LAST)) => grown(place, game(o)).score - place.score;

describe('what a game is worth', () => {
  it('is ten for the piece and five for every floor', () => { expect(worth({ floors: 1 })).toBe(15); expect(worth({ floors: 12 })).toBe(70); expect(worth({ floors: 0 })).toBe(10); });
  it('is twenty for each small first, once for every player and not for every game', () => {
    for (const d of SMALL) expect(worth({ deeds: [d] }), d).toBe(35); const once = grown(at(LAST), game({ deeds: SMALL })); expect(once.score).toBe(135); expect(once.firsts).toEqual(SMALL);
    expect(worth({ deeds: SMALL }, once)).toBe(15); expect(worth({ deeds: ['shop', 'oracle'] }, at(LAST, { firsts: ['shop'] }))).toBe(35);
  });
  it('is a great deal for a great deed, in every game', () => {
    for (const [d, n] of Object.entries(GREAT)) { const first = grown(at(LAST), game({ deeds: [d] })); expect(first.score, d).toBe(15 + n); expect(grown(first, game({ deeds: [d] })).score, d).toBe(2 * (15 + n)); }
  });
});

describe('the way from one place to the next', () => {
  it('asks for just so much at every step', () => {
    expect(NEEDS).toEqual([40, 80, 120, 180, 250, 350, 450, 600, 750, 900, 1100, 1300, 1600, 1900, 2300, 2700, 3200, 3800, 4500, 5300, 6200, 7200, 8400, 9800, 11500, 13500, 15500, 18000, 21000]); expect(NEEDS.length).toBe(LAST - 1);
    const all = Object.values(DOORS); for (let step = 1; step < LAST; step++) { const from = (score) => grown(at(step, { score, entries: all }), game({ floors: 0 })); expect(from(NEEDS[step - 1] - 11).step, `${step}`).toBe(step); expect(from(NEEDS[step - 1] - 10), `${step}`).toMatchObject({ step: step + 1, score: 0 }); }
  });
  it('is one step for one game, and what is left over counts for the next', () => {
    let p = grown(begun(), game({ how: 'ascended', xl: 20, floors: 50, deeds: [...SMALL, ...Object.keys(GREAT)] })); expect(p).toMatchObject({ step: 2, score: 10 + 250 + 120 + 9700 - 40 }); const left = p.score;
    p = grown(p, game()); expect(p).toMatchObject({ step: 3, score: left + 15 - 80 });
  });
  it('takes somebody who dies early to the class in a few evenings', () => { let p = begun(), n = 0; while (p.step < CLASS) { p = grown(p, game({ floors: 4, deeds: n > 3 ? ['mines'] : [] })); expect(++n).toBeLessThan(40); } expect(n).toBeGreaterThan(5); expect(n).toBeLessThan(25); });
  it('does not open a big door without the piece for it, from this game or any before', () => {
    const doors = [[11, game({ xl: 5 }), game({ xl: 4 })], [16, game({ deeds: ['puzzle'] }), game({ deeds: ['sokoban'] })], [16, game({ deeds: ['mine'] }), game({ deeds: ['mines', 'minetown'] })], [21, game({ deeds: ['gehennom'] }), game({ deeds: ['medusa'] })], [26, game({ how: 'ascended', deeds: ['ascended'] }), game({ how: 'escaped', deeds: ['amulet'] })]];
    for (const [to, opens, not] of doors) {
      const before = at(to - 1, { score: 1e6 }); expect(grown(before, not).step, `${to}`).toBe(to - 1); expect(grown(before, opens).step, `${to}`).toBe(to);
      // Long ago will do, and nothing that was made while the door was shut is lost.
      const early = grown(at(2), opens); expect(early.entries).toContain(DOORS[to]); expect(grown({ ...early, step: to - 1, score: 1e6 }, game()).step).toBe(to); expect(grown(before, not).score).toBeGreaterThan(1e6);
    }
    expect(Object.keys(DOORS).map(Number)).toEqual([11, 16, 21, 26]); expect(DOORS[CLASS]).toBeUndefined();
  });
  it('never goes back, and ends at the last', () => {
    let p = begun(), was = p.step; for (let n = 0; n < 400; n++) { p = grown(p, n % 7 ? game({ how: n % 3 ? 'died' : 'quit', practice: n % 5 === 0 }) : game({ how: 'ascended', xl: 30, floors: 55, deeds: Object.keys(GREAT) })); expect(p.step).toBeGreaterThanOrEqual(was); expect(p.step - was).toBeLessThanOrEqual(1); was = p.step; } expect(p.step).toBe(LAST);
  });
  it('is never for practice mode', () => { const all = game({ practice: true, how: 'ascended', xl: 30, floors: 50, deeds: [...SMALL, ...Object.keys(GREAT)] }); for (const p of [begun(), at(5, { score: 179 }), at(25, { score: 1e5 })]) expect(grown(p, all)).toEqual(p); });
  it('does not move for a hero who was given up, but remembers what they did', () => {
    let p = begun(); for (let n = 0; n < 50; n++) p = grown(p, game({ how: 'quit' })); expect(p).toEqual(begun()); p = grown(p, game({ how: 'quit', floors: 9, deeds: ['shop', 'puzzle'] })); expect(p).toEqual(at(1, { score: 170, firsts: ['shop'], entries: ['branch'] })); expect(grown(p, game()).step).toBe(2);
  });
  it('leaves what it was given alone, and can be kept', () => { const p = Object.freeze(at(3, { score: 119, firsts: Object.freeze(['shop']), entries: Object.freeze([]) })), q = grown(p, game({ deeds: ['oracle'], xl: 7 })); expect(q).toEqual(at(4, { score: 34, firsts: ['shop', 'oracle'], entries: ['seasoned'] })); expect(structuredClone(q)).toEqual(q); });
  it('begins at the beginning where nothing is kept, or nothing that makes sense, and leaves alone what it does not know', () => {
    for (const odd of [null, undefined, {}, 'x', 7, { step: 'six' }, { step: NaN, score: -4, firsts: 'shop' }, { step: 0 }]) expect(grown(odd, game()), JSON.stringify(odd)).toMatchObject({ step: 1, score: 15, firsts: [], entries: [] });
    expect(grown({ step: 99, score: 3 }, null)).toMatchObject({ step: LAST, score: 3 }); expect(grown({ ...at(2), later: { a: 1 } }, game()).later).toEqual({ a: 1 });
  });
  it('begins where VETERAN says for who has finished games here before, and at 1 for everybody else', () => { expect(begun()).toEqual(at(1)); expect(begun(false).step).toBe(1); expect(begun(true)).toEqual(at(VETERAN)); expect(VETERAN).toBeGreaterThanOrEqual(1); expect(VETERAN).toBeLessThanOrEqual(CLASS); });
});

const over = (how, xl = 9) => ['Goodbye Clay the Samurai...', '', 'You went with 1234 points,', 'and 77 pieces of gold, after 4321 moves.', `You were level ${xl} with a maximum of 61 hit points when you ${how}.`];
const ended = (made, { how = 'died', xl, cups = [], lines = [] } = {}) => { const { atlas, m } = dungeon(made); return { atlas, m: { ...m, text: over(how, xl), pages: [...m.pages, ...(cups.length ? [{ lines: ['Achievements:', ...cups.map((c) => ` ${c}`)] }] : []), ...(lines.length ? [{ lines }] : [])] } }; };
describe('what NetHack says at the end', () => {
  it('tells every deed by its own words', () => {
    const said = { mines: 'You entered the Gnomish Mines.', minetown: 'You entered Minetown.', shop: 'You entered a shop.', temple: 'You entered a temple.', oracle: 'You consulted the Oracle of Delphi.', sokoban: 'You entered Sokoban.', puzzle: 'You completed Sokoban.', mine: 'You completed the Gnomish Mines.', medusa: 'You defeated Medusa.', bell: 'You handled the Bell of Opening.', gehennom: 'You entered Gehennom.', candelabrum: 'You had the Candelabrum of Invocation.', book: 'You had the Book of the Dead.', amulet: 'You delivered the Amulet of Yendor.', ascended: 'You ascended!' };
    expect(Object.keys(said).sort()).toEqual([...SMALL, ...Object.keys(GREAT)].sort()); for (const [d, text] of Object.entries(said)) expect(gameOf(ended({ main: 2 }, { cups: [text] })).deeds, d).toEqual([d]);
    for (const text of ['You entered the Big Room.', 'You attained the rank of Stripling.', 'You read from a Discworld novel.', "You gained access to Moloch's Sanctum.", 'You reached the Astral Plane.']) expect(gameOf(ended({ main: 2 }, { cups: [text] })).deeds, text).toEqual([]);
  });
  it('is not needed for the great deeds, which the game has noted itself', () => { const e = ended({ main: 2 }); for (const id of [1, 2, 3, 4, 9, 10, 11, 12]) e.atlas.won.add(id); expect(gameOf(e).deeds.sort()).toEqual(Object.keys(GREAT).filter((d) => d !== 'amulet').sort()); });
  it('counts the floors that were seen, in every part of the dungeon, and neither those fallen past nor the tutorial', () => {
    expect(gameOf(ended({ main: 1 })).floors).toBe(1); expect(gameOf(ended({ main: 12, mines: 4, sokoban: 4 })).floors).toBe(20); expect(gameOf(ended({ main: 14, missed: [5, 6, 7, 10], mines: 2 })).floors).toBe(12);
    const e = ended({ main: 3 }), [l] = e.atlas.levels.values(); e.atlas.levels.set(90, { ...l, level: 90, name: 'Tutorial:1' }); expect(gameOf(e).floors).toBe(3);
    const silent = { atlas: e.atlas, m: { ...e.m, pages: [] } }; expect(gameOf(silent).floors).toBe(3);      // a player can have NetHack say less. Then the maps know
  });
  it('tells how it ended, and how far the hero got', () => { for (const how of ['died', 'escaped', 'ascended', 'quit']) expect(gameOf(ended({ main: 2 }, { how: how === 'died' ? 'died' : how, xl: 7 }))).toMatchObject({ how, xl: 7, practice: false }); });
  it('knows practice mode, whichever way NetHack tells of it', () => {
    expect(gameOf(ended({ main: 2 }, { lines: ["Clay's attributes:", '', 'Miscellaneous:', ' You were running in explore mode.'] })).practice).toBe(true); const e = ended({ main: 2 }), line = 'Since you were in discover mode, the score list will not be checked.';
    expect(gameOf({ ...e, m: { ...e.m, text: [...e.m.text, line] } }).practice).toBe(true); expect(gameOf({ ...e, m: { ...e.m, events: [{ t: 'message', text: line }] } }).practice).toBe(true);
  });
  it('is understood as the real NetHack says it', async () => {
    const quits = (options, choices) => play((ask) => (ask.kind === 'command' ? { key: '#' } : ask.kind === 'extended' ? { name: 'quit' } : ask.kind === 'key' ? { key: 'y' } : ask.kind === 'menu' ? { picks: null } : ask.kind === 'line' ? { text: null } : {}), { seed: 4, options, choices });
    const [real, tries, silent] = await Promise.all([quits({}), quits({ playmode: 'explore' }), quits({ playmode: 'explore' }, { disclose: '-i -a -v -g -c -o' })]); for (const l of [real, tries, silent]) { expect(l.crash).toBeNull(); expect(l.over).toBeTruthy(); }
    const of = (l) => gameOf({ m: l.over, atlas: new Atlas({ seed: 4, levels: [] }) }); expect(of(real)).toEqual({ how: 'quit', practice: false, xl: 1, floors: 1, deeds: [], piece: null }); expect(of(tries).practice).toBe(true); expect(of(silent).practice).toBe(true);
  }, 60000);
});

describe('the pieces on the shelf', () => {
  const who = { who: 'samurai', kin: {} };
  it('are those that came out of the kiln, with what it did to them', () => {
    const of = (o) => { const p = gameOf(ended({ main: 2 }, o)).piece; if (!p) return p; const { name, points, end, ...rest } = p; expect([name, points]).toEqual(['Clay', 1234]); expect(end).toBeTruthy(); return rest; }; expect(of({ xl: 2 })).toEqual({ ...who, xl: 2, fate: 'burst', floors: 2 }); expect(of({ xl: 9 })).toEqual({ ...who, xl: 9, fate: 'cracked', floors: 2 }); for (const how of ['escaped', 'ascended']) expect(of({ how })).toEqual({ ...who, xl: 9, fate: 'glazed', floors: 2 }); expect(of({ how: 'quit' })).toBeNull();
    const e = ended({ main: 2 }); e.atlas.begun = { number: 5, role: 'Samurai', race: 'human', gender: 'female', align: 'lawful' }; expect(gameOf(e).piece.kin).toEqual({ race: 'human', gender: 'female', align: 'lawful' });
  });
  it('are kept in the order they were made, each with the place it was made in, and only the last of very many', () => {
    const piece = (xl) => ({ ...who, xl, fate: 'burst' }); let p = grown(at(1, { score: 39 }), game({ piece: piece(1) })); expect([p.step, p.pieces]).toEqual([2, [{ ...piece(1), step: 1 }]]); p = grown(p, game({ piece: piece(2) })); expect(p.pieces).toEqual([{ ...piece(1), step: 1 }, { ...piece(2), step: 2 }]);
    for (const o of [{ practice: true, piece: piece(3) }, { how: 'quit', piece: null }]) expect(grown(p, game(o)).pieces).toEqual(p.pieces); for (let n = 0; n < SHELF + 20; n++) p = grown(p, game({ piece: piece(n) })); expect(p.pieces.length).toBe(SHELF); expect(p.pieces.at(-1).xl).toBe(SHELF + 19);
    expect(grown(at(1, { pieces: [null, 'x', { who: 'knight' }, { ...piece(1), step: 1 }] }), null).pieces).toEqual([{ ...piece(1), step: 1 }]);
  });
});

describe('which place is shown', () => {
  it('is the one of that step, and the class for whatever does not say', () => {
    for (let s = 1; s <= LAST; s++) expect(venueOf(s)).toBe(s); for (const odd of [null, undefined, 0, -1, 31, 2.5, NaN, '3']) expect(venueOf(odd)).toBe(CLASS);
  });
  it('is known once the saved games have been read, and not before', async () => {
    vi.resetModules(); const v = await import('../src/game/venue.js'); expect(v.venueNow()).toBeNull(); expect(v.piecesNow()).toEqual([]); let said = null; v.known.then((n) => { said = n; }); await null; expect(said).toBeNull();
    const pieces = [{ who: 'knight', kin: {}, xl: 1, fate: 'burst', step: 2 }]; v.settle(at(3, { pieces })); expect([v.venueNow(), v.piecesNow()]).toEqual([3, pieces]); expect(await v.known).toBe(3); v.settle(at(9)); expect([v.venueNow(), v.piecesNow()]).toEqual([9, []]);
  });
  it('can be tried, each of them, and any game leads on from there as long as there is no door', () => {
    for (let s = 1; s <= LAST; s++) { const p = trying(`?debug&place=${s}`); expect(p.step).toBe(s); expect(grown(p, game()).step).toBe(s === LAST || DOORS[s + 1] ? s : s + 1); expect(grown(p, game({ how: 'quit' })).step).toBe(s); } for (const odd of ['', '?place=', '?place=0', '?place=31', '?place=x', '?place=1.5', '?place=-1', '?at=3']) expect(trying(odd)).toBeNull();
  });
  it('goes along in a link', () => { for (let s = 1; s <= LAST; s++) expect(fromLink(`?run=abc${inLink(s)}`)).toBe(s); for (const odd of [null, undefined, 0, 31, 'x', 1.5]) expect(inLink(odd)).toBe(''); for (const odd of ['?run=abc', '?run=abc&at=', '?run=abc&at=0', '?run=abc&at=99', '?run=abc&at=<b>']) { expect(fromLink(odd)).toBeNull(); expect(venueOf(fromLink(odd))).toBe(CLASS); } });
});

// As much of the browser's database as storage.js asks of it. `had` is what is in it from before, and room how many finished pieces there is space for. Anything else takes as much of that as it says (takes). Transactions wait for each other, as they do there.
function browser(had = {}, room = Infinity) {
  const files = new Map(Object.entries(had)), opened = []; let last = Promise.resolve();
  const soon = (r, result) => { r.result = result; queueMicrotask(() => r.onsuccess?.()); return r; };
  const transaction = () => {
    const t = {}, todo = []; let open = false; const ask = (f) => { const r = {}; (open ? (g) => g() : (g) => todo.push(g))(() => soon(r, f())); return r; };
    t.objectStore = () => ({ get: (k) => ask(() => structuredClone(files.get(k))), put: (v, k) => { const copy = structuredClone(v); return ask(() => { files.set(k, copy); }); }, delete: (k) => ask(() => { files.delete(k); }), getAllKeys: () => ask(() => [...files.keys()]) });
    last = last.then(async () => { open = true; const was = new Map(files); for (const f of todo) f(); await new Promise((ok) => setTimeout(ok)); if ([...files].reduce((n, [k, v]) => n + (k.startsWith('piece:') ? 1 : v?.takes || 0), 0) > room) { files.clear(); for (const [k, v] of was) files.set(k, v); t.error = Object.assign(new Error('full'), { name: 'QuotaExceededError' }); (t.onabort || t.onerror)?.(); } else t.oncomplete?.(); }); return t;
  };
  vi.stubGlobal('indexedDB', { open: (name, version) => { opened.push([name, version]); const r = {}; return soon(r, { transaction, close() {} }); } }); return { files, opened };
}
const fresh = async () => { vi.resetModules(); return import('../src/storage.js'); };
const RECORD = new TextEncoder().encode('5.0.1 1204 0 3 3 0 26 1 20260304 20260304 0 Wiz Hum Mal Neu Zed,killed by a newt\n');

describe('what was kept before there was any of this', () => {
  afterEach(() => vi.unstubAllGlobals());
  const OLD = () => ({ game: { files: { '/save/0Zed.gz': new Uint8Array([1, 2, 3]) }, about: 'Zed, level 3, turn 2187', atlas: { seed: 5, levels: [] } }, keep: { '/record': RECORD, '/bonD0.3': new Uint8Array([9]), '/.nethackrc': new TextEncoder().encode('OPTIONS=time') } });
  it('is all still there: the saved game, the high scores, the bones and the options', async () => {
    const old = OLD(), b = browser(old), s = await fresh(); const first = s.ask(), [game1, keep, place] = await s.all(); expect(await first).toBe(VETERAN); expect(placeFrom(keep, place)).toEqual(begun(true)); expect(placeFrom({}, null)).toEqual(begun()); expect(placeFrom(keep, at(4))).toEqual(at(4)); expect(game1).toEqual(old.game); expect(keep).toEqual(old.keep); expect(readScores(keep['/record'])).toMatchObject([{ name: 'Zed', points: 1204 }]); expect(place).toBeNull();
    // A game ends: the place moves on, and touches nothing else.
    const now = await s.movePlace((was) => grown(was || begun(true), game({ floors: 6 }))); expect(now.step).toBe(VETERAN + (NEEDS[VETERAN - 1] <= 40 ? 1 : 0)); expect(b.files.get('game')).toEqual(old.game); expect(b.files.get('keep')).toEqual(old.keep); expect(await s.all()).toEqual([old.game, old.keep, now]);
    // Never another version of the database: see agents 11.04.
    expect(new Set(b.opened.map(String))).toEqual(new Set(['clayhack,1'])); expect(b.files.size).toBe(3);
  });
  it('and the place outlives what a new game and its end do to the rest', async () => {
    browser(OLD()); const s = await fresh(), p = await s.movePlace(() => at(4, { score: 7, firsts: ['shop'] })); await s.saveKeep({ '/record': RECORD }); await s.clearGame(); await s.saveGame({ files: {} }); expect(await s.loadPlace()).toEqual(p);
  });
  it('counts both of two games that end at once', async () => { browser(); const s = await fresh(), one = (was) => grown(was || begun(), game({ floors: 1 })); await Promise.all([s.movePlace(one), s.movePlace(one)]); expect(await s.loadPlace()).toMatchObject({ step: 1, score: 30 }); });
  it('tells at once which place to show, the one that is tried before the one that is kept', async () => {
    const piece = { who: 'valkyrie', kin: {}, xl: 4, fate: 'burst', step: 4 }; browser({ place: at(4, { pieces: [piece] }) }); const mine = await fresh(), first = mine.ask(); expect(await mine.made()).toEqual([piece]); expect(await first).toBe(4); expect((await mine.all())[2].pieces).toEqual([piece]); browser(); expect(await (await fresh()).made()).toEqual([]);
    browser({ place: at(4) }); expect(await (await fresh()).ask()).toBe(4); browser({ place: at(17) }); expect(await (await fresh()).ask()).toBe(17); browser(); expect(await (await fresh()).ask()).toBe(1);
    vi.stubGlobal('location', { search: '?place=2' }); browser({ place: at(4) }); const s = await fresh(); expect(await s.ask()).toBe(2); expect((await s.all())[2]).toEqual(at(4));
  });
  it('keeps every finished piece, and lets go of the oldest when there are too many of them or the browser is full', async () => {
    const one = (n) => ({ who: 'valkyrie', kin: {}, xl: n, fate: 'burst', step: 4, id: `p${n}` }), mesh = { size: [1, 1, 1] };
    for (const [room, most] of [[Infinity, SHELF], [30, 30]]) {
      const b = browser({ place: at(4), game: 1 }, room), s = await fresh(), all = SHELF + 7; let now; for (let n = 0; n < all; n++) { await s.movePlace((was) => ({ ...was, pieces: [...was.pieces, one(n)].slice(-SHELF) })); now = await s.savePiece(`p${n}`, mesh); }
      const kept = [...b.files.keys()].filter((k) => k.startsWith('piece:')), said = now.pieces.filter((p) => p.size).map((p) => `piece:${p.id}`); expect(kept.sort()).toEqual(said.sort()); expect(kept.length).toBeLessThanOrEqual(most); expect(kept.length).toBeGreaterThan(most / 4); expect(kept).toContain(`piece:p${all - 1}`); expect(b.files.get('game')).toBe(1); expect(await s.loadPlace()).toEqual(now);
    }
  });
  it('makes room for the running game by letting go of the oldest pieces, and only then', async () => {
    const ids = Array.from({ length: 20 }, (_, n) => `p${n}`), had = () => ({ place: at(4, { pieces: ids.map((id) => ({ who: 'valkyrie', kin: {}, xl: 1, fate: 'burst', step: 4, id, size: [1, 1, 1] })) }), game: { files: 'old' }, ...Object.fromEntries(ids.map((id) => [`piece:${id}`, { mesh: id }])) }), left = (b) => [...b.files.keys()].filter((k) => k.startsWith('piece:')).map((k) => k.slice(6));
    let b = browser(had(), 20), s = await fresh(); expect(await s.saveGame({ takes: 8 })).toBe(true); expect(b.files.get('game')).toEqual({ takes: 8 }); expect(left(b)).toEqual(ids.slice(10)); const { pieces } = await s.loadPlace(); expect(pieces.map((p) => p.id)).toEqual(ids); expect(pieces.filter((p) => p.size).map((p) => p.id)).toEqual(ids.slice(10));
    b = browser(had(), 20); s = await fresh(); expect(await s.saveKeep({ takes: 20 })).toBe(true); expect(left(b)).toEqual([]); expect(b.files.get('game')).toEqual({ files: 'old' });      // all of them, if it takes that
    b = browser(had(), 20); s = await fresh(); expect(await s.saveGame({ takes: 21 })).toBe(false); expect(b.files.get('game')).toEqual({ files: 'old' });      // it never fits, and what was saved before is still there
    b = browser(had(), 20); s = await fresh(); const first = s.saveGame({ takes: 15 }), second = s.saveGame({ takes: 2 }); await Promise.all([first, second]); expect(b.files.get('game')).toEqual({ takes: 2 });      // the newer one stays
    b = browser(had(), 20); s = await fresh(); const late = s.saveGame({ takes: 15 }); await s.clearGame(); await late; expect(b.files.has('game')).toBe(false);      // a game that is over stays over
    b = browser(had()); vi.stubGlobal('indexedDB', { open: () => { const r = {}; queueMicrotask(() => { r.error = new Error('odd'); r.onerror(); }); return r; } }); s = await fresh(); expect(await s.saveGame({})).toBe(false); expect(left(b)).toEqual(ids);
  });
  it('does no harm where a browser keeps nothing', async () => {
    vi.stubGlobal('indexedDB', { open: () => { throw new Error('not here'); } }); const s = await fresh(); expect(await s.ask()).toBe(1); expect(await s.all()).toEqual([null, {}, null]); expect(await s.movePlace((was) => grown(was, game()))).toBeNull();
  });
});
