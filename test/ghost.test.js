// Whoever dies is a ghost in the next dungeon: always, where they fell, with what they had, and only once.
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
async function game({ to = [], ends, take = 'n', files, seed = 2, name = 'Clay', number, onTurn, then } = {}) {
  const todo = to.map((l) => () => ({ key: '\x16', level: l })), said = [], met = {}; const been = new Set(); let level = 1, asks = 0, letter = '', over = false;
  const wish = (text) => () => ({ key: '\x17', wish: text }); let now = {};
  const plan = [...(files ? [wish('blessed potion of monster detection'), () => ({ key: 'q' })] : []), ...todo, ...(ends ? [wish(ends.wish), () => ({ key: ends.key })] : [])];
  const log = await play((ask, m) => {
    if (++asks > 1500) throw new Error(`goes round in circles: ${ask.query || ask.kind}`); onTurn?.(m, ask);
    for (const e of m.events) { if (e.t === 'message') { said.push(e.text); letter = /^(\w) - /.exec(e.text)?.[1] || letter; } if (e.t === 'cell' && e.who?.name === 'ghost') (met[level] ||= {})[e.who.id] = { x: e.x, y: e.y }; }
    const q = ask.query || ask.title || '';
    if (ask.kind === 'command') { if (!plan.length) { if (over || !then) return null; const a = then({ met, said, level }); if (!a) over = true; else now = a; return a; } now = plan.shift()(); if (now.level) level = now.level; return { key: now.key }; }
    if (/level do you want/i.test(q)) return { text: typeof level === 'number' ? String(level) : '?' }; if (ask.kind === 'menu' && typeof level === 'string' && !been.has(level)) { const it = ask.items.find((i) => i.key && i.text.includes(level)); if (!it) throw new Error(`no ${level} in ${ask.items.map((i) => i.text).join(' | ')}`); been.add(level); return { picks: [{ index: it.index }] }; } if (/do you wish/i.test(q)) return { text: now.wish }; if (/want to (zap|eat|drink)/i.test(q)) return { key: letter }; if (/direction/i.test(q)) return { key: '.' };
    if (/^Die\?/.test(q)) return { key: 'y' }; if (/bones/i.test(q)) return { key: take };
    if (ask.kind === 'extended') return { name: now.ext || 'quit' }; if (ask.kind === 'position') return now.at ? { ...now.at } : { key: '\x1b' }; if (ask.kind === 'menu') return { picks: null }; if (ask.kind === 'line') return { text: null }; return { key: ask.kind === 'key' && /quit|eat/i.test(q) ? 'y' : ask.choices ? 'n' : '\x1b' };
  }, { options: { playmode: 'debug', role: 'Samurai', name }, choices, files, seed, number });
  expect(log.crash).toBeNull(); expect(said.filter((t) => /impossible|program in disorder|unusable/i.test(t))).toEqual([]);
  return { met, said, log, keep: log.over?.keep };
}
const quit = () => ({ key: '#' }), all = (met) => Object.values(met).flatMap((m) => Object.values(m));

describe('whoever died', () => {
  it('is in the next dungeon, on the level where they fell, and in no other after that', async () => {
    for (const level of [1, 2, 3, 6]) {
      const first = await game({ to: level > 1 ? [level] : [], ends: DEATH }); expect(ghosts(first.keep)).toEqual([`/ghost0.${level}`]); expect(bones(first.keep)).toEqual([]);
      const next = await game({ to: [...(level > 1 ? [level] : []), level + 1], files: first.keep, seed: 5, then: quit }); expect(all(next.met).length, `level ${level}`).toBe(1); expect(Object.keys(next.met)).toEqual([String(level)]); expect(ghosts(next.keep)).toEqual([]);
    }
  }, 60000);
  it('waits for as long as nobody comes there', async () => {
    const first = await game({ to: [9], ends: DEATH }), second = await game({ to: [4], ends: DEATH, files: first.keep, seed: 3 }); expect(ghosts(second.keep).sort()).toEqual(['/ghost0.4', '/ghost0.9']);
    const third = await game({ to: [4, 9], files: second.keep, seed: 4, then: quit }); expect(Object.keys(third.met).sort()).toEqual(['4', '9']); expect(ghosts(third.keep)).toEqual([]);
  }, 60000);
  it('has their name, their things under them, and the feeling of having been there', async () => {
    const first = await game({ to: [5], ends: DEATH }), read = []; let n = 0, at = null;
    // Looks at the ghost, sends it away, goes to where it was, and looks at the floor.
    const next = await game({ to: [5], files: first.keep, seed: 7, onTurn: (m, ask) => { if (ask.kind === 'text') read.push(...ask.lines); }, then: ({ met }) => { at ||= all(met)[0]; return [{ x: at.x, y: at.y, look: true }, { key: '#', ext: 'wizkill', at }, { key: '\x14', at }, { key: ':' }][n++] || null; } });
    expect(next.said.join('\n')).toMatch(/wizard's ghost/); for (const thing of [/katana/, /short sword|wakizashi/, /yumi/, /\bya\b/, /splint mail/, /wand/]) expect(read.join('\n')).toMatch(thing);
  }, 60000);
  it('is somewhere on every level there is, however deep, and never in the way', async () => {
    const first = await game({ to: [3], ends: DEATH }), ghost = first.keep['/ghost0.3'], files = {}; for (let n = 1; n <= 29; n++) files[`/ghost0.${n}`] = ghost;
    await Promise.all([[1, 2, 3, 4, 5, 6, 7, 8], [1, 9, 10, 11, 12, 13, 14, 15], [1, 16, 17, 18, 19, 20, 21, 22]].map(async (to, i) => { const { met } = await game({ to: to.slice(1), files, seed: 20 + i }); expect(Object.keys(met).map(Number)).toEqual(to); }));
  }, 90000);
  // The quest is for the few, and so is Fort Ludios, which debug mode does not go to. Whoever fell there is as deep in the main dungeon, and the last level has those from further down.
  it('is found again in the side branches, and where everybody comes if they fell where few do', async () => {
    for (const place of ['minetn', 'soko', 'valley']) { const { keep } = await game({ to: [place], ends: DEATH }); expect(ghosts(keep).length, place).toBe(1); expect(ghosts(keep)[0], place).not.toMatch(/ghost0\./); expect(all((await game({ to: [place], files: keep, seed: 2 })).met).length, place).toBeGreaterThan(0); }
    for (const place of ['Sam-strt']) { const { keep } = await game({ to: [place], ends: DEATH }); expect(ghosts(keep)[0], place).toMatch(/^\/ghost0\.(1\d|2\d)$/); }
    const first = await game({ to: [3], ends: DEATH }), castle = await game({ to: ['castle'], files: { '/ghost0.32': first.keep['/ghost0.3'] }, then: quit }); expect(ghosts(castle.keep)).toEqual([]);
  }, 60000);
  it('is met once, whether NetHack brings their bones or not', async () => {
    const first = await game({ to: [6], ends: DEATH, take: 'y' }); expect(bones(first.keep).length).toBe(1); expect(ghosts(first.keep).length).toBe(1);
    for (const take of ['y', 'n']) { const next = await game({ to: [6], files: first.keep, seed: 2, take, then: quit }); expect(next.said.length).toBeGreaterThan(0); expect(all(next.met).length, take).toBe(1); expect([...ghosts(next.keep), ...bones(next.keep)], take).toEqual([]); }
  }, 60000);
  it('is a ghost even if they turned to stone', async () => {
    const first = await game({ to: [6], ends: STONE, take: 'y' }); expect(first.log.over.how).toBe('ended'); expect(bones(first.keep).length).toBe(1);
    for (const take of ['y', 'n']) expect(all((await game({ to: [6], files: first.keep, seed: 2, take })).met).length, take).toBe(1);
  }, 60000);
  it('is left by nobody who did not die', async () => { const { keep, log } = await game({ to: [4], files: {}, then: quit }); expect(log.over.how).toBe('ended'); expect(ghosts(keep)).toEqual([]); }, 60000);
  it('changes nothing about the dungeon, so a link still has all of it', async () => {
    const first = await game({ to: [4], ends: DEATH }), atlas = new Atlas({ seed: 77 }), d = new Director(new State(), atlas); let n = 0;
    const next = await game({ to: [4, 5], files: first.keep, number: 77, onTurn: (m, ask) => { d.take(m.events); if (ask.kind === 'command') atlas.note(d.state); }, then: () => ({ key: n++ < 1 ? '\x06' : '#' }) }); expect(all(next.met).length).toBe(1);
    const run = { m: next.log.over, atlas, who: { ...d.state.hero, kind: 'floor', wears: d.state.gear?.worn } }, { code, left } = await seal(run, MOST, engine); expect(left).toEqual([]); expect(compare(run, await open(code, engine))).toEqual({ odd: [], glaze: true, edge: true, land: true, spots: true, firsts: true, floor: true, yellow: true });
  }, 60000);
});
describe('what is kept between games', () => {
  it('has no ghosts and bones in it that somebody has met, and loses nothing else', () => {
    const old = { '/record': 1, '/.nethackrc': 2, '/ghost0.3': 3, '/bonD0.6': 4, '/ghost0.9': 5 };
    expect(carry(old, { '/record': 7, '/ghost0.9': 5 })).toEqual({ '/record': 7, '/.nethackrc': 2, '/ghost0.9': 5 });
  });
});
