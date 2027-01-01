// Our own tutorial (src/game/tutorial.js), played by the real engine with the keys its signs name.
import { describe, expect, it, vi } from 'vitest';
import { engine as workers, play } from './player.mjs';
import { Atlas } from '../src/game/atlas.js';
import { MOST, open, seal } from '../src/game/run.js';
import { State } from '../src/game/state.js';
import { Director } from '../src/game/director.js';
import { Session } from '../src/game/session.js';
import { FIRST, SECOND, lessons } from '../src/game/tutorial.js';
import { pageIn, withPages } from '../src/engine/pages.js';
import { kept } from '../src/settings.js';
import { read, stepKey } from '../src/ui/controls/schemes.js';

// The file as it comes in the engine, which is asked for it and then not played.
const { default: engine } = await import('../src/engine/wasm/nethack.js');
const nhdat = await new Promise((ok) => { const M = { print() {}, printErr() {}, noInitialRun: true, onRuntimeInitialized() { ok(M.FS.readFile('/nhdat')); } }; engine(M); });
// What NetHack hears when somebody presses this on a keyboard with the ClayHack controls.
const heard = (key) => { const a = read({ key, code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key === ' ' ? 'Space' : key, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false }, { scheme: 'clayhack', kind: 'command' }); return a.step === undefined ? a.key : stepKey(a.step); };
const symOf = (d, x, y) => d.state.cell(x, y)?.terrain.sym || '';

// A game that follows a plan: a generator that is given the game so far, and gives the next key, or an answer to what is asked.
async function follow(plan, { role = 'Samurai', touch = false, seed = 6 } = {}) {
  const atlas = new Atlas({ seed: 77 }), d = new Director(new State(), atlas), signs = new Set(), places = []; let going = null;
  const log = await play((ask, m) => {
    d.take(m.events); if (ask.kind === 'command') atlas.note(d.state); if (d.state.place && places.at(-1) !== d.state.place) places.push(d.state.place); for (const e of m.events) if (e.t === 'message' && /^You read/.test(e.text)) signs.add(/"(.*)"/.exec(e.text)[1]);
    if (ask.kind === 'text' || ask.kind === 'pause') return {}; if (!d.state.hero) return { key: '\x1b' };
    going ||= plan(d); const { value, done } = going.next(ask); return done ? null : typeof value === 'string' ? { key: value } : value;
  }, { options: { role, tutorial: true }, pages: lessons({ touch }), seed, number: atlas.seed, timeout: 60000 });
  return { atlas, d, log, signs: [...signs], places };
}
// Everything the signs ask for, from the first to the portal. The hero may miss, and doors may stick, so each thing is tried until it is done.
function* everything(d) {
  let ox = d.state.hero.x - FIRST.start[0], oy = d.state.hero.y - FIRST.start[1], ask; const here = () => [d.state.hero.x - ox, d.state.hero.y - oy];
  const to = function* (key, x, y) { for (let n = 0; here()[0] !== x || here()[1] !== y; n++) { if (n > 90) throw new Error(`stuck at ${here()} on the way to ${x},${y}: ${d.state.messages.slice(-4).join(' / ')}`); ask = yield heard(key); while (ask.kind !== 'command') ask = yield { key: 'y' }; } };
  const all = (a) => ({ picks: a.items.filter((i) => i.key).map((i) => ({ index: i.index, count: -1 })) });
  yield* to('d', 15, 2); for (let n = 0; /cdoor/.test(symOf(d, 16 + ox, 2 + oy)); n++) { if (n > 60) throw new Error('the door holds'); ask = yield '\x04'; ask = yield 'l'; }
  yield* to('d', 19, 2); ask = yield ','; if (ask.kind === 'menu') ask = yield all(ask);
  ask = yield 'w'; ask = yield d.state.messages.join().match(/(\w) - .*dagger/)[1]; const wear = d.state.messages.join('|').match(/(\w) - [^|]*(armor|gloves)/)[1]; ask = yield 'W'; ask = yield wear; while (ask.kind !== 'command') ask = yield { key: '\x1b' };
  yield* to('d', 34, 2); ask = yield ','; while (ask.kind !== 'command') ask = yield ask.kind === 'menu' ? all(ask) : { key: 'y' };
  yield* to('d', 36, 2); const darts = d.state.messages.join('|').match(/(\w) - 8 darts/)[1]; ask = yield 't'; ask = yield darts; while (ask.kind === 'key') ask = yield 'l';
  yield* to('a', 35, 2); yield* to('s', 35, 5); yield* to('d', 36, 5); yield* to('s', 36, 6);
  ask = yield '#'; while (ask.kind !== 'command') ask = yield ask.kind === 'extended' ? { name: 'loot' } : ask.kind === 'menu' ? (/what/i.test(ask.title) && ask.how !== 'any' ? { picks: [{ index: ask.items.find((i) => i.key === 'o').index, count: -1 }] } : all(ask)) : { key: 'y' };
  yield* to('a', 34, 6); ask = yield 'e'; ask = yield d.state.messages.join('|').match(/(\w) - 2 .*fortune cookies/)[1]; while (ask.kind !== 'command') ask = yield { key: 'y' };
  yield* to('a', 33, 6); for (let n = 0; !/door/.test(symOf(d, 32 + ox, 6 + oy)); n++) { if (n > 200) throw new Error('no door'); ask = yield heard(' '); }
  yield* to('a', 22, 6); yield* to('s', 22, 7); yield* to('a', 10, 7); yield* to('w', 10, 6); ask = yield '>';
  ox = d.state.hero.x - 2; oy = d.state.hero.y - 2; yield* to('d', 4, 2); yield* to('s', 4, 3); yield* to('d', 8, 3); yield* to('s', 8, 4); yield* to('d', 10, 4); yield* to('s', 10, 5); yield* to('d', 11, 5);
  for (let n = 0; /^Tutorial/.test(d.state.place) && n < 9; n++) ask = yield ask.kind === 'command' ? heard('d') : { key: 'y' }; yield 'i';
}
const wanted = (touch) => [...FIRST.signs, ...SECOND.signs].filter(([x, y]) => x !== 1).map(([, , keys, fingers = keys]) => (touch ? fingers : keys));

describe('our tutorial', () => {
  // A Monk may wear no armor on the body, and a Tourist is the weakest there is.
  for (const [role, own, touch] of [['Valkyrie', /small shield/], ['Monk', /robe/, true], ['Tourist', /Hawaiian shirt/]]) it(`takes a ${role} from its first sign to the real game, past every sign${touch ? ', for fingers' : ''}`, async () => {
    const { log, signs, places, d } = await follow(everything, { role, touch: !!touch });
    expect(log.crash).toBeNull(); expect(places).toEqual(['Tutorial:1', 'Tutorial:2', 'Dlvl:1']); expect(signs.sort()).toEqual(wanted(!!touch).sort());
    const said = d.state.messages.join('|'), pack = log.turns.at(-1).ask; expect(said).not.toMatch(/disorder|rotten/i); expect(JSON.stringify(pack.items || pack.lines)).toMatch(own); expect(+d.state.status.time).toBeLessThan(10);
  }, 70000);
  it('is the first thing that is ever seen of a game, and not the level that NetHack has built before it', async () => {
    const d = new Director(new State()), shown = []; await play((ask, m) => { const { steps } = d.take(m.events); shown.push(...steps.flat()); return null; }, { options: { role: 'Valkyrie', tutorial: true }, pages: lessons({}), seed: 6, number: 77, timeout: 60000 });
    const resets = shown.filter((c) => c.do === 'reset'), levels = shown.filter((c) => c.do === 'level'); expect(resets.length).toBe(1); expect(levels.map((c) => c.name)).toEqual(['Tutorial:1']); expect(levels[0].style).toBe('main');
    expect(shown.some((c) => c.do === 'gear')).toBe(true); expect(shown.filter((c) => c.do === 'enter' && c.who.hero).length).toBe(1); expect(shown.filter((c) => c.do === 'cell').length).toBeGreaterThan(20);
  }, 60000);
  it('comes before the note of a game, which is read where the real one begins, and no level is seen before its time', async () => {
    vi.stubGlobal('Worker', function () { return workers.worker(); }); const d = new Director(new State()), turns = []; let session, keys = 0;
    await new Promise((ok, no) => {
      session = new Session({ onCrash: no, onOver: no, onTurn(m) {
        const t = { kind: m.ask.kind, note: /^It is written/.test(m.ask.lines?.join(' ').trim() || ''), ...d.take(m.events), place: d.state.place }; turns.push(t); if (turns.length > 40) return no(new Error('it never ends'));
        if (m.ask.kind === 'command' && turns.at(-2)?.note) return ok(); session.answer(m.ask.kind === 'command' ? { key: 'hbssssss'[keys++] || 's' } : m.ask.kind === 'text' ? {} : { key: 'y' });      // to the portal beside the start
      } }); session.start({ options: { role: 'Valkyrie', legacy: true, tutorial: true }, pages: lessons({}), seed: 6, number: 77 }, { taught: true });
    });
    const shown = turns.flatMap((t) => t.steps.flat()), note = turns.findIndex((t) => t.note); expect(turns[0]).toMatchObject({ kind: 'command', place: 'Tutorial:1' }); expect(turns.filter((t) => t.note).length).toBe(1); expect(turns.slice(0, note).every((t) => t.place === 'Tutorial:1')).toBe(true);
    expect([...new Set(shown.filter((c) => c.do === 'level').map((c) => c.name))]).toEqual(['Tutorial:1', 'Dlvl:1']); expect(turns[0].messages.join()).toMatch(/You read/); expect(turns[note]).toMatchObject({ place: 'Dlvl:1', messages: [] }); expect(turns[note].steps.flat().some((c) => c.do === 'enter' && c.who.hero)).toBe(true); expect(session.opening).toBeNull();
    const kind = await new Promise((ok) => { session.onTurn = (m) => ok(m.ask.kind); session.answer({ key: 's' }); }); expect(kind).toBe('command'); session.stop(); vi.unstubAllGlobals();      // and the engine goes on from there
  }, 60000);
  it('can be left from the start, by the portal beside it', async () => {
    const { log, places } = await follow(function* (d) { let ask = yield 'h'; ask = yield 'b'; for (let n = 0; /^Tutorial/.test(d.state.place) && n < 9; n++) ask = yield ask.kind === 'command' ? 's' : { key: 'y' }; });
    expect(log.crash).toBeNull(); expect(places).toEqual(['Tutorial:1', 'Dlvl:1']);
  });
  it('is in a shared dungeon as it was, though a link has NetHack build its own', async () => {
    const { atlas } = await follow(everything, { role: 'Valkyrie' }), run = { m: { text: [], pages: [], events: [] }, who: null, atlas }, { code } = await seal(run, MOST, workers), back = await open(code, workers);
    expect(code[0]).toBe('2'); expect([...back.atlas.levels.values()].map((l) => l.name).sort()).toEqual(['Dlvl:1', 'Tutorial:1', 'Tutorial:2']); for (const l of atlas.levels.values()) expect([...back.atlas.get(l.level).squares], l.name).toEqual([...l.squares]);
  }, 30000);
  it('has signs that NetHack can carve and the page can draw', () => {
    for (const s of [...FIRST.signs, ...SECOND.signs]) for (const text of s.slice(2)) { expect(text).toMatch(/^[ -~]+$/); expect(text.length, text).toBeLessThan(125); }
  });
  it('says nothing to fingers about a keyboard or a mouse', () => { for (const text of wanted(true)) expect(text).not.toMatch(/click|press|wheel|\bkey|W A S D|Enter|Space\b|Shift|Tab\b/i); });
});
describe('the pages of NetHack', () => {
  it('are the same file when nothing is changed', () => { expect(Buffer.compare(Buffer.from(withPages(nhdat, {})), Buffer.from(nhdat))).toBe(0); });
  it('can be swapped, and leave the others alone', () => {
    const now = withPages(nhdat, { 'tut-1.lua': 'one', 'tut-2.lua': 'a longer page\n'.repeat(900) }); expect(pageIn(now, 'tut-1.lua')).toBe('one'); expect(pageIn(now, 'tut-2.lua')).toHaveLength(12600);
    for (const p of ['nhlib.lua', 'oracle.lua', 'valley.lua', 'data']) { expect(pageIn(nhdat, p), p).toBeTruthy(); expect(pageIn(now, p), p).toBe(pageIn(nhdat, p)); }
  });
  it('are only swapped if they are there', () => { expect(() => withPages(nhdat, { 'nothing.lua': '' })).toThrow(/no page/); });
});
describe('the controls that were kept', () => {
  it('are ClayHack\'s for whoever never chose, also where the old tutorial left the classic ones', () => { expect(kept(null).controls).toBe('clayhack'); expect(kept('{"controls":"classic","volume":0.2}')).toMatchObject({ controls: 'clayhack', volume: 0.2, asked: true }); expect(kept('nonsense').controls).toBe('clayhack'); });
  it('are the classic ones for whoever chose them', () => { expect(kept('{"controls":"classic","asked":true}').controls).toBe('classic'); });
});
