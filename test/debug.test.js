// Debug mode (debug/README.md): what it can do, and that nothing of it is in the game that ships.
// The engine of a debug build is made here and not kept in git. Where it has not been built (npm run debug), what needs it is skipped; the rest always runs.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { play } from './player.mjs';
import { FILES, hooked } from '../debug/engine/hooks.mjs';
import { STEPS, Walk, route, wayOut } from '../debug/walk.js';
import { State } from '../src/game/state.js';
import { spellsIn } from '../src/game/spells.js';
import { monsters } from '../src/engine/glyphs.js';
import { find, shelve } from '../src/ui/bench/commands.js';
import tables from '../src/data/tables.json';

const root = new URL('..', import.meta.url).pathname, built = existsSync(join(root, 'debug/wasm/nethack.wasm'));
// What only debug mode has: names and words that would be in any bundle or engine with it.
const TRACES = ['clayDebug', 'clay_debug', 'clayTold', 'debugSign', 'data-debug-game', 'Debug mode is', 'Debug mode:', 'switch debug mode', 'testroom', 'Test place', 'The Test Place', 'debug chart'];

describe('the game that ships', () => {
  const out = mkdtempSync(join(tmpdir(), 'clayhack-ships-')); let files = [];
  beforeAll(async () => { await promisify(execFile)(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--logLevel', 'error', '--outDir', out, '--emptyOutDir'].map((a) => (a.startsWith('node_modules') ? [root, join(root, '../../..')].map((d) => join(d, a)).find(existsSync) : a)), { cwd: root, env: { ...process.env, NODE_ENV: 'production', VITEST: '' }, maxBuffer: 1e8 }); files = readdirSync(out, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)); }, 180000);
  afterAll(() => rmSync(out, { recursive: true, force: true }));
  it('has nothing of debug mode in any file, the engine included', () => {
    expect(files.some((f) => f.endsWith('.wasm'))).toBe(true); expect(files.some((f) => f.endsWith('index.html'))).toBe(true); expect(files.filter((f) => f.endsWith('.wasm')).length).toBe(1);
    const found = files.flatMap((f) => { const b = readFileSync(f); return TRACES.filter((t) => b.includes(t)).map((t) => `${f}: ${t}`); }); expect(found).toEqual([]);
  });
  it('is built without the debug folder where it goes live, which has no other way to build it', () => {
    expect(readFileSync(join(root, '.dockerignore'), 'utf8').split('\n')).toContain('debug'); const { scripts } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')); expect(scripts.release).toContain('vite build &&'); expect(scripts.release + scripts.build + readFileSync(join(root, 'Dockerfile'), 'utf8')).not.toMatch(/--mode|debug/);
  });
  it('knows no command called debug', async () => {
    let list = null; await play((ask) => { if (ask.kind === 'extended') { list = ask.commands; return null; } return ask.kind === 'command' ? { key: '#' } : { key: '\x1b', picks: null }; }, { seed: 3 }); expect(list.length).toBeGreaterThan(50);
    expect(find(shelve(list), 'debug')).toEqual([]); for (const name of ['exit', 'entrance', 'testroom', 'creatures', 'back']) expect(list.some((c) => c.name === name), name).toBe(false);
  });
  it('has an engine that pays no heed to somebody who asks it', async () => {
    let asked = false; const log = await play((ask) => { if (ask.kind !== 'command') return { key: '\x1b', picks: null }; if (asked) return null; asked = true; return { key: 's' }; }, { seed: 3, onPost: () => ({ type: 'debug', do: 'on' }) }); expect(log.crash).toBeNull(); expect(log.events.some((e) => e.t === 'debug')).toBe(false);
  });
});

describe('the hooks of debug mode', () => {
  it('fit NetHack as it is in engine/, which has none of them', () => { for (const f of FILES) { const text = readFileSync(join(root, 'engine', f), 'utf8'); expect(text, f).not.toContain('clay_debug'); expect(hooked(f, text), f).toContain('claydebug'); } });
  it('say so when they do not', () => { expect(() => hooked('src/end.c', '#include "hack.h"\n')).toThrow(/src\/end\.c once/); });
});

describe('finding the way', () => {
  // . floor, + door, s a secret one, 0 a boulder, } water, @ from here, > to there
  const level = (...rows) => rows.flatMap((r, y) => [...r].map((c, x) => ({ x: x + 1, y, sym: c === '>' ? 'S_dnstair' : c === '<' ? 'S_upstair' : 'S_room', way: c === '#' ? 0 : c === '+' || c === 's' ? 2 : c === '}' ? 3 : 1, ...(c === 's' && { hidden: true }), ...(c === '0' && { boulder: true }), ...(c === 'G' && { who: {}, peaceful: true }) })).filter((q) => q.way || rows[q.y][q.x - 1] === '#'));
  const where = (rows, c) => { const y = rows.findIndex((r) => r.includes(c)); return { x: rows[y].indexOf(c) + 1, y }; }, way = (...rows) => route(level(...rows), where(rows, '@'), where(rows, '>'))?.map(({ x, y }) => `${x},${y}`);
  it('goes straight where it can, and never at a slant through a door', () => { expect(way('@..', '...', '..>')).toEqual(['2,1', '3,2']); expect(way('@##', '.+.', '##>')).toEqual(['1,1', '2,1', '3,1', '3,2']); });
  it('goes round a boulder or somebody at peace, and through what is hidden only if there is nothing else', () => { expect(way('@0>', '...')).toEqual(['2,1', '3,0']); expect(way('@G>', '...')).toEqual(['2,1', '3,0']); expect(way('@s>')).toEqual(['2,0', '3,0']); expect(way('@s>', '...')).toEqual(['2,1', '3,0']); });
  it('does not swim', () => { expect(way('@}>')).toBeUndefined(); });
  it('knows the way on from the way back', () => { const l = level('<..>'); expect(wayOut(l, true).x).toBe(4); expect(wayOut(l, false).x).toBe(1); expect(wayOut(l, true, { upwards: true }).x).toBe(1); expect(wayOut(level('...'), true)).toBe(null); });
  it('walks a step at a time, has what is in the way cleared, and jumps where no way leads', () => {
    const rows = ['@s>'], l = level(...rows), w = new Walk({ x: 3, y: 0 }); expect(w.go(l, { x: 1, y: 0 })).toEqual({ clear: { x: 2, y: 0 } }); l[1].hidden = false; expect(STEPS[w.go(l, { x: 1, y: 0 }).step]).toEqual([1, 0]); expect(w.go(l, { x: 3, y: 0 })).toEqual({ done: 'there' });
    expect(new Walk({ x: 3, y: 0 }).go(level('@}>'), { x: 1, y: 0 })).toEqual({ leap: { x: 3, y: 0 } });
  });
});

describe.skipIf(!built)('debug mode', () => {
  // Plays a game as a list of steps. Each gets what the game is like when a command is wanted and returns an answer, a message to the engine, or nothing to go on to the next at once. answer(ask) has other questions.
  const game = async (steps, { answer, ...more } = {}) => {
    const state = new State(), seen = { now: { on: false, floor: 0, squares: [] }, said: [], asked: [], menus: [] }; let n = 0;
    const log = await play((ask, m) => {
      for (const e of m.events) { state.apply(e); if (e.t === 'debug') seen.now = e; else if (e.t === 'message') seen.said.push(e.text); }
      if (ask.kind !== 'command') { seen.asked.push(ask); return answer?.(ask, seen) || (ask.kind === 'menu' ? { picks: null } : ask.kind === 'key' ? { key: ask.choices?.includes('y') ? 'y' : '\x1b' } : ask.kind === 'line' ? { text: null } : ask.kind === 'extended' ? { name: null } : {}); }
      while (n < steps.length) { const a = steps[n](state, seen); if (a !== 'again') n++; if (a && a !== 'again') return a.do ? { type: 'debug', ...a } : a; if (a === 'again') return { key: 's' }; } return null;
    }, { seed: 11, debug: true, options: { role: 'Valkyrie' }, timeout: 50000, ...more }); expect(log.crash).toBeNull(); return { log, state, ...seen };
  };
  const on = () => ({ do: 'on' }), off = () => ({ do: 'off' }), key = (k) => () => ({ key: k });

  it('lends the hero every spell, and takes back those they did not know', async () => {
    const lists = [], list = { answer: (ask) => { if (spellsIn(ask).length) lists.push(spellsIn(ask)); return null; } };
    const all = tables.objects.filter(([name, cls]) => cls === 10 && name && !/generic|blank|novel|Book of the Dead/i.test(name)).length, { said } = await game([on, key('+'), (s) => { expect(+s.status.power).toBe(+s.status.powermax); expect(+s.status.power).toBeGreaterThanOrEqual(200); }, off, key('+'), () => null], { ...list, options: { role: 'Wizard' } });
    expect(all).toBeGreaterThan(35); expect(lists[0].length).toBe(all); expect(lists[0].every((s) => s.fail === 0)).toBe(true); expect(lists[1].length).toBeGreaterThan(0); expect(lists[1].length).toBeLessThan(4); expect(said.join(' ')).toMatch(/Debug mode is on.*Debug mode is off/);
  }, 60000);
  it('shows the whole level, and the hero knows no more of it than before', async () => {
    let before = 0; const { now } = await game([(s) => { before = s.cells.size; }, on, (s, { now }) => { expect(now.squares.length).toBeGreaterThan(s.cells.size + 100); expect(s.cells.size).toBe(before); expect(wayOut(now.squares, true)).toBeTruthy(); expect(wayOut(now.squares, false)).toBeTruthy(); }, off, () => null]); expect(now).toMatchObject({ on: false, squares: [] });
  }, 60000);
  it('walks to the way down by itself, and to the way up', async () => {
    const trip = (down) => { let w = null; return (s, { now }) => { w ||= new Walk(wayOut(now.squares, down)); const a = w.go(now.squares, s.cursor); if (a.done) { expect(a.done).toBe('there'); return null; } return a; }; };
    const walk = (down) => { const f = trip(down); return Array.from({ length: 250 }, () => (s, seen) => { const a = f(s, seen); return !a ? null : a.clear ? { do: 'clear', ...a.clear } : a.leap ? { do: 'leap', ...a.leap } : { key: 'kulnjbhy'[a.step] }; }); };
    const ends = []; await game([on, ...walk(true), (s) => { ends.push(s.cell(s.cursor.x, s.cursor.y).terrain.sym); }, ...walk(false), (s) => { ends.push(s.cell(s.cursor.x, s.cursor.y).terrain.sym); }, () => null]); expect(ends[0]).toMatch(/^S_(br)?dnstair$/); expect(ends[1]).toMatch(/^S_(br)?upstair$/);
  }, 60000);
  it('does not let the hero die, and lets them once it is off', async () => {
    // Nobody lives through praying time and again.
    const pray = () => ({ key: '#' }), answer = (ask) => (ask.kind === 'extended' ? { name: 'pray' } : ask.kind === 'key' && /Keep playing/.test(ask.query) ? { key: 'n' } : null), many = Array.from({ length: 400 }, () => pray);
    const alive = await game([on, ...many, () => null], { answer }); expect(alive.log.over).toBeNull(); expect(alive.said.some((t) => /^Debug mode: that would have been the end/.test(t))).toBe(true); expect(+alive.state.status.hp).toBeGreaterThan(0);
    const gone = await game([on, off, ...many, () => null], { answer }); expect(gone.log.over).toBeTruthy(); expect(gone.asked.some((a) => /Keep playing in practice mode/.test(a.query || ''))).toBe(true);
  }, 100000);
  it('has a test place with all the gear and every creature, who do nothing, and leads back from it', async () => {
    const floors = {}, look = (s, { now }) => { floors[now.floor] = now.squares; expect(now.floor).toBeGreaterThan(0); return null; }; let from = null, hp = 0, before = null; const turns = Array.from({ length: 30 }, () => key('s'));
    const { said, now, state } = await game([on, (s, { now }) => { from = { ...s.cursor, level: s.here.level }; before = now.squares.length; return { do: 'go', floor: 1 }; }, look, (s) => { hp = +s.status.hp; return { do: 'go', floor: 2 }; }, look, ...turns, (s, { now }) => { expect(now.squares.filter((q) => q.who && q.who.name !== 'x').map((q) => `${q.x},${q.y},${q.who?.name}`)).toEqual(floors[2].filter((q) => q.who).map((q) => `${q.x},${q.y},${q.who.name}`)); expect(+s.status.hp).toBe(hp); return { do: 'leap', x: 2, y: 19 }; }, key('>'), look, () => ({ do: 'go', floor: 0 }), (s, { now }) => { expect(now.floor).toBe(0); expect({ ...s.cursor, level: s.here.level }).toEqual(from); expect(Math.abs(now.squares.length - before)).toBeLessThan(5); }, off, () => null]);
    expect(now.on).toBe(false); expect(state.here.level).toBe(from.level); expect(said.join(' ')).not.toMatch(/program in disorder|impossible/i);
    const things = new Set(floors[1].filter((q) => q.thing).map((q) => q.thing.name)), all = tables.objects.slice(0).filter(([name, cls]) => name && cls >= 2 && cls <= 16 && !/^generic /.test(name)).map(([n]) => n); expect(all.filter((n) => !things.has(n))).toEqual([]);
    for (const [f, l] of Object.entries(floors)) expect(l.filter((q) => (q.thing || q.who) && !(q.x === 2 && q.y === 10) && !route(l.map(({ who, ...rest }) => rest), { x: 2, y: 10 }, q)).map((q) => `${f}: ${q.thing?.name || q.who.name}`)).toEqual([]);      // each can be walked up to
    const who = Object.entries(floors).filter(([f]) => f > 1).flatMap(([, l]) => l.filter((q) => q.who)); expect(monsters.map((m) => m.name).filter((n) => n !== 'long worm tail' && !who.some((q) => q.who.name === n))).toEqual([]); expect(who.filter((q) => !q.peaceful)).toEqual([]);
  }, 60000);
  it('has creatures there who mind only if they are attacked, and then only the one who was', async () => {
    const angry = (now) => now.squares.filter((q) => q.who && !q.peaceful && !q.pet && !(q.x === at.x && q.y === at.y)).map((q) => q.who.name); let at = null, foe = null, calm = null, after = null;
    await game([on, () => ({ do: 'go', floor: 2 }), key('l'), key('l'), (s, { now }) => { at = s.cursor; calm = angry(now); foe = now.squares.find((q) => q.x === at.x && q.y === at.y - 1).who.name; return { key: 'F' }; }, key('k'), ...Array.from({ length: 18 }, (_, i) => (s, { now }) => { at = s.cursor; after = [...(after || []), ...angry(now)]; return { key: 'sFk'[i % 3] }; }), () => null]);
    expect(calm).toEqual([]); expect(foe).toBeTruthy(); expect([...new Set(after)]).toEqual([foe]);
  }, 60000);
  it('has a way in that is always the same, from wherever', async () => {
    const at = []; const stood = (s, { now }) => { at.push([now.floor, s.cursor.x, s.cursor.y]); }; await game([on, () => ({ do: 'go', floor: 2 }), stood, key('j'), key('j'), () => ({ do: 'go', floor: 1 }), stood, key('j'), () => ({ do: 'go', floor: 1 }), stood, key('j'), () => ({ do: 'go', floor: 2 }), stood, () => null]);
    expect(at).toEqual([[2, 2, 10], [1, 2, 10], [1, 2, 10], [2, 2, 10]]);
    const pets = []; await game([on, (s, { now }) => { pets.push(now.squares.some((q) => q.pet)); return { do: 'go', floor: 2 }; }, (s, { now }) => { pets.push(now.squares.some((q) => q.pet)); return { do: 'go', floor: 0 }; }, (s, { now }) => { pets.push(now.squares.some((q) => q.pet)); }, () => null]); expect(pets).toEqual([true, false, true]);      // who waits at home
  }, 60000);
  it('lets the hero carry anything, until it is off', async () => {
    const take = (way) => Array.from({ length: 34 }, () => [key(','), key(way)]).flat(), burden = []; let had = 0;
    const { said } = await game([on, () => ({ do: 'go', floor: 1 }), (s, { now }) => { had = now.squares.filter((q) => q.thing).length; }, ...Array(8).fill(key('k')), key('l'), key('l'), key('k'), ...take('l'), key('j'), key('j'), ...take('h'), (s, { now }) => { had -= now.squares.filter((q) => q.thing).length; burden.push(s.status.burden); }, off, (s) => { burden.push(s.status.burden); }, () => null],
      { answer: (ask) => (ask.kind === 'menu' ? { picks: ask.items.filter((i) => i.key).map((i) => ({ index: i.index })) } : null) });
    expect(had).toBeGreaterThan(55); expect(burden[0]).toBe(''); expect(burden[1]).not.toBe(''); expect(said.join(' ')).not.toMatch(/cannot carry|accommodate|much trouble/i);
  }, 60000);
});
