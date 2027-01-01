// Whoever dies is a ghost in the next dungeon: always, on one of its first levels, with what they had, and only once.
import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { Director } from '../src/game/director.js';
import { MOST, open, seal } from '../src/game/run.js';
import { State } from '../src/game/state.js';
import { carry } from '../src/storage.js';
import { compare } from './linker.mjs';
import { engine, play } from './player.mjs';

const choices = { bones: true }, DEATH = { wish: 'wand of death', key: 'z' }, STONE = { wish: 'cockatrice corpse', key: 'e' };
const ghosts = (keep) => Object.keys(keep).filter((f) => /ghost/.test(f)), bones = (keep) => Object.keys(keep).filter((f) => /bon/.test(f));
// Goes to these levels in debug mode (a number, or the name of a special one) and does what is asked there. `ends`: how to die on the last one. NetHack asks about bones in debug mode; `take` answers.
async function game({ to = [], ends, take = 'n', files, seed = 2, name = 'Clay', number, on = true, detect = 'monster', onPost, onTurn, then } = {}) {
  const todo = to.map((l) => () => ({ key: '\x16', level: l })), said = [], met = {}; const been = new Set(); let level = 1, asks = 0, letter = '', over = false;
  const wish = (text) => () => ({ key: '\x17', wish: text }); let now = {};
  const plan = [...(files ? [...(detect === 'monster' ? [wish('blessed potion of monster detection'), () => ({ key: 'q' })] : [])] : []), ...todo, ...(detect === 'object' ? [wish('blessed potion of object detection'), () => ({ key: 'q' })] : []), ...(ends ? [wish(ends.wish), () => ({ key: ends.key })] : [])];
  const log = await play((ask, m) => {
    if (++asks > 1500) throw new Error(`goes round in circles: ${ask.query || ask.kind}`); onTurn?.(m, ask);
    for (const e of m.events) { if (e.t === 'message') { said.push(e.text); letter = /^(\w) - /.exec(e.text)?.[1] || letter; } if (e.t === 'cell' && e.who?.name === 'ghost') (met[level] ||= {})[e.who.id] = { x: e.x, y: e.y }; }
    const q = ask.query || ask.title || '';
    if (ask.kind === 'command') { if (!plan.length) { if (over || !then) return null; const a = then({ met, said, level }); if (!a) over = true; else now = a; return a; } now = plan.shift()(); if (now.level) level = now.level; return { key: now.key }; }
    if (/level do you want/i.test(q)) return { text: typeof level === 'number' ? String(level) : '?' }; if (ask.kind === 'menu' && typeof level === 'string' && !been.has(level)) { const it = ask.items.find((i) => i.key && i.text.includes(level)); if (!it) throw new Error(`no ${level} in ${ask.items.map((i) => i.text).join(' | ')}`); been.add(level); return { picks: [{ index: it.index }] }; } if (/do you wish/i.test(q)) return { text: now.wish }; if (/want to (zap|eat|drink)/i.test(q)) return { key: letter }; if (/direction/i.test(q)) return { key: '.' };
    if (/^Die\?/.test(q)) return { key: 'y' }; if (/bones/i.test(q)) return { key: take };
    if (ask.kind === 'extended') return { name: now.ext || 'quit' }; if (ask.kind === 'position') return now.at ? { ...now.at } : { key: '\x1b' }; if (ask.kind === 'menu') return { picks: null }; if (ask.kind === 'line') return { text: null }; return { key: ask.kind === 'key' && /quit|eat/i.test(q) ? 'y' : ask.choices ? 'n' : '\x1b' };
  }, { options: { playmode: 'debug', role: 'Samurai', name }, choices, files, seed, number, ghosts: on, onPost });
  expect(log.crash).toBeNull(); expect(said.filter((t) => /impossible|program in disorder|unusable/i.test(t))).toEqual([]);
  return { met, said, log, keep: log.over?.keep };
}
const quit = () => ({ key: '#' }), all = (met) => Object.values(met).flatMap((m) => Object.values(m));

describe('whoever died', () => {
  it('is in the next dungeon, as deep as they fell, and in no other after that', async () => {
    for (const level of [1, 2, 3]) {
      const first = await game({ to: level > 1 ? [level] : [], ends: DEATH }); expect(ghosts(first.keep)).toEqual([`/ghost0.${level}`]);
      const next = await game({ to: [2, 3, 4], files: first.keep, seed: 5, then: quit }); expect(all(next.met).length, `level ${level}`).toBe(1); expect(Object.keys(next.met)).toEqual([String(level)]); expect(ghosts(next.keep)).toEqual([]);
    }
  }, 60000);
  it('is on one of the first levels if they fell further down, wherever that was', async () => {
    for (const place of [4, 12, 'minetn', 'soko', 'valley', 'Sam-strt']) {
      const { keep } = await game({ to: [place], ends: DEATH }); expect(ghosts(keep), place).toEqual([expect.stringMatching(/^\/ghost0\.[23]$/)]);
      const next = await game({ to: [2, 3], files: keep, seed: 5, then: quit }); expect(all(next.met).length, place).toBe(1); expect(ghosts(next.keep), place).toEqual([]);
    }
  }, 60000);
  // Down a hole, or off into the mines, which are somewhere between the second level and the fifth.
  it('is not missed by whoever goes another way', async () => {
    const first = await game({ to: [2], ends: DEATH }); for (const way of [7, 'minetn']) { const next = await game({ to: [way], files: first.keep, seed: 6, then: quit }); expect(all(next.met).length, way).toBe(1); expect(ghosts(next.keep), way).toEqual([]); }
  }, 60000);
  it('waits for as long as nobody comes there', async () => {
    const first = await game({ to: [3], ends: DEATH }), second = await game({ ends: DEATH, files: first.keep, seed: 3 }); expect(ghosts(second.keep).sort()).toEqual(['/ghost0.1', '/ghost0.3']);
    const third = await game({ to: [2, 3], files: second.keep, seed: 4, then: quit }); expect(Object.keys(third.met).sort()).toEqual(['1', '3']); expect(ghosts(third.keep)).toEqual([]);
  }, 60000);
  it('has their name, their things under them, and the feeling of having been there', async () => {
    const first = await game({ to: [3], ends: DEATH }), read = []; let n = 0, at = null;
    // Looks at the ghost, sends it away, goes to where it was, and looks at the floor.
    const next = await game({ to: [3], files: first.keep, seed: 7, onTurn: (m, ask) => { if (ask.kind === 'text') read.push(...ask.lines); }, then: ({ met }) => { at ||= all(met)[0]; return [{ x: at.x, y: at.y, look: true }, { key: '#', ext: 'wizkill', at }, { key: '\x14', at }, { key: ':' }][n++] || null; } });
    expect(next.said.join('\n')).toMatch(/wizard's ghost/); for (const thing of [/katana/, /short sword|wakizashi/, /yumi/, /\bya\b/, /splint mail/, /wand/]) expect(read.join('\n')).toMatch(thing);
  }, 60000);
  // Holes lead a long way down, so it may have to be any of them. NetHack has ghosts of its own on some.
  it('has room on every level there is, and is never in the way', async () => {
    const first = await game({ to: [3], ends: DEATH }); await Promise.all([[2, 3, 4, 5, 6, 7, 8, 9], [10, 11, 12, 13, 14, 15, 16], [17, 18, 19, 20, 21, 22, 23]].map(async (levels, i) => { for (const n of levels) { const went = async (file) => game({ to: [n], files: file ? { '/ghost0.2': file } : {}, seed: 20 + i, then: quit }), without = all((await went()).met).length, next = await went(first.keep['/ghost0.3']); expect(all(next.met).length, `level ${n}`).toBe(without + 1); expect(ghosts(next.keep)).toEqual([]); } }));
  }, 120000);
  it('is not on their old level as well, nor are their things, if NetHack brings it', async () => {
    const first = await game({ to: [6], ends: DEATH, take: 'y' }); expect(bones(first.keep).length).toBe(1); const [old] = bones(first.keep), only = { [old]: first.keep[old] };
    const next = await game({ to: [2, 3, 6], files: first.keep, seed: 2, take: 'y', then: quit }); expect(all(next.met).length).toBe(1); expect(next.met[6]).toBeUndefined(); expect([...ghosts(next.keep), ...bones(next.keep)]).toEqual([]);
    // With everything on the level in sight. The same hero, had ghosts been switched off, is there with all of it.
    const plain = await game({ to: [6], ends: DEATH, take: 'y', on: false }), things = async (files, at) => new Set((await game({ to: [6], files, seed: 2, take: 'y', detect: 'object', then: quit })).log.events.flatMap((e) => (e.t === 'cell' && e.thing?.kind === 'object' && e.x === at.x && e.y === at.y ? [e.thing.name] : [])));
    const at = all((await game({ to: [6], files: plain.keep, seed: 2, take: 'y', on: false })).met)[0]; expect((await things(plain.keep, at)).size).toBeGreaterThan(0); expect([...await things(only, at)]).toEqual([]);
  }, 60000);
  it('is a ghost even if they turned to stone', async () => {
    const first = await game({ to: [6], ends: STONE, take: 'y' }); expect(first.log.over.how).toBe('ended'); expect(bones(first.keep).length).toBe(1); expect(all((await game({ to: [2, 3, 6], files: first.keep, seed: 2, take: 'y' })).met).length).toBe(1);
  }, 60000);
  it('can be switched off, and then all is as in NetHack', async () => {
    const first = await game({ to: [6], ends: DEATH, take: 'y', on: false }); expect(ghosts(first.keep)).toEqual([]); expect(bones(first.keep).length).toBe(1);
    const next = await game({ to: [2, 3, 6], files: first.keep, seed: 2, take: 'y', on: false }); expect(Object.keys(next.met)).toEqual(['6']); expect(all(next.met).length).toBe(1);
    // Whoever waited before it was switched off still waits.
    const waits = (await game({ to: [2], ends: DEATH })).keep, off = await game({ to: [2, 3], files: waits, seed: 3, on: false, then: quit }); expect(all(off.met)).toEqual([]); expect(ghosts(off.keep)).toEqual(['/ghost0.2']);
  }, 60000);
  it('can be switched at any moment of a game', async () => {
    for (const on of [true, false]) { let told = false; const { keep } = await game({ to: [2], ends: DEATH, on: !on, onPost: () => (told ? null : ((told = true), { type: 'ghosts', on })) }); expect(ghosts(keep).length, `${on}`).toBe(on ? 1 : 0); }
  }, 60000);
  it('is left by nobody who did not die', async () => { const { keep, log } = await game({ to: [4], files: {}, then: quit }); expect(log.over.how).toBe('ended'); expect(ghosts(keep)).toEqual([]); }, 60000);
  it('changes nothing about the dungeon, so a link still has all of it', async () => {
    const first = await game({ to: [3], ends: DEATH }), atlas = new Atlas({ seed: 77 }), d = new Director(new State(), atlas); let n = 0;
    const next = await game({ to: [2, 3], files: first.keep, number: 77, onTurn: (m, ask) => { d.take(m.events); if (ask.kind === 'command') atlas.note(d.state); }, then: () => ({ key: n++ < 1 ? '\x06' : '#' }) }); expect(all(next.met).length).toBe(1);
    const run = { m: next.log.over, atlas, who: { ...d.state.hero, kind: 'floor', wears: d.state.gear?.worn } }, { code, left } = await seal(run, MOST, engine); expect(left).toEqual([]); expect(compare(run, await open(code, engine))).toEqual({ odd: [], glaze: true, edge: true, land: true, spots: true, firsts: true, floor: true, yellow: true });
  }, 60000);
});
describe('what is kept between games', () => {
  it('has no ghosts and bones in it that somebody has met, and loses nothing else', () => {
    const old = { '/record': 1, '/.nethackrc': 2, '/ghost0.3': 3, '/bonD0.6': 4, '/ghost0.9': 5 };
    expect(carry(old, { '/record': 7, '/ghost0.9': 5 })).toEqual({ '/record': 7, '/.nethackrc': 2, '/ghost0.9': 5 });
  });
});
