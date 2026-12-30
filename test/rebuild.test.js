// A level is made of the game's number, its place in the dungeon and a few facts about the hero who first came to it (clay_arrive in winshim.c),
// so it can be built again long after the game. These games jump about the whole dungeon in every order, as heroes who have done all sorts of things.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { seedOf } from '../src/engine/host.js';
import { Atlas, KINDS } from '../src/game/atlas.js';
import { Director } from '../src/game/director.js';
import { Builder } from '../src/game/rebuild.js';
import { State } from '../src/game/state.js';
import { engine, hunter, play } from './player.mjs';

const ROLES = ['Archeologist', 'Barbarian', 'Caveman', 'Healer', 'Knight', 'Monk', 'Priest', 'Rogue', 'Ranger', 'Samurai', 'Tourist', 'Valkyrie', 'Wizard'], RECORD = '5.0.1 1000 0 1 1 10 10 0 20260101 20260101 501 Val Hum Fem Neu Zed,killed by a newt\n';
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]), dice = (r) => (n) => { r = (r * 16807) % 2147483647; return r % n; };
// Does odd things between the levels: other levels of experience, other shapes, genocide, artifacts, luck, seeing invisible, annoying everybody.
async function tour(g) {
  const rnd = dice(g * 7919), options = { role: ROLES[g % 13], race: 'human', playmode: 'debug', pettype: 'none' }; let todo = [], now = [], places = null, last = null;
  const WISH = ['blessed scroll of genocide', 'Excalibur', 'Grayswandir', 'Mjollnir', 'potion of see invisible', 'blessed luckstone', 'cursed luckstone', 'ring of aggravate monster', 'ring of protection from shape changers'], use = { scroll: 'r', potion: 'q', ring: 'P' };
  const SHAPES = ['red dragon', 'newt', 'vampire', 'xorn', 'new man'], odd = () => { const k = rnd(11); if (k > 8) return [['#', 'polyself', SHAPES[rnd(SHAPES.length)]]]; if (k < 3) return [['#', 'levelchange', String(1 + rnd(30))]]; if (k < 6) { const w = WISH[rnd(WISH.length)], how = Object.keys(use).find((u) => w.includes(u)); return [['\x17', w], ...(how ? [[use[how], w]] : [])]; } return [['hjkls'[rnd(5)]]]; };
  const log = await play((ask) => {
    if (ask.kind === 'command') { if (!todo.length) { if (places && !places.length) return null; last = places?.shift(); todo = [...odd(), ['\x16', typeof last === 'string' ? last : '?']]; } now = todo.shift(); return { key: now[0] }; }
    if (ask.kind === 'extended') return { name: now[1] }; if (ask.kind === 'position') return { key: '\x1b' };
    if (ask.kind === 'line') return { text: /genocide/i.test(ask.query || '') ? 'abcdefghijklmnopqrstuvwxyz'[rnd(26)] : now.at(-1) };
    if (ask.kind === 'menu') {
      if (now[0] !== '\x16') return { picks: null };
      if (!places) {      // the main dungeon by number, the branches by their special levels, and last the planes, which nobody comes back from
        let part = ''; const branch = [], planes = [], deep = Math.max(...ask.items.map((i) => +/^Gehennom: levels \d+ to (\d+)/.exec(i.text)?.[1] || 0));
        for (const i of ask.items) { if (!i.pick) part = i.text; else if (/Planes/.test(part)) planes.push(i.index); else if (!/^(The Dungeons|Gehennom|The Tutorial)/.test(part)) branch.push(i.index); }
        const list = [...Array.from({ length: deep - 1 }, (_, i) => String(i + 2)), ...branch]; if (g % 2) for (let i = list.length - 1; i > 0; i--) { const j = rnd(i + 1); [list[i], list[j]] = [list[j], list[i]]; } places = [...list, ...planes.reverse()]; return { picks: null };
      }
      return { picks: [{ index: last }] };
    }
    return { key: /^Die/.test(ask.query || '') ? 'n' : ask.choices ? (/[a-zA-Z]/.test(ask.choices) && !/y/.test(ask.choices) ? ask.choices.match(/[a-zA-Z]+/)[0].at(-1) : 'y') : ' ' };
  }, { options, seed: g, number: g * 1000003, watch: true, files: { '/record': new TextEncoder().encode(g % 3 ? '' : RECORD) } });
  return { log, facts: log.events.filter((e) => e.t === 'built'), begun: log.events.find((e) => e.t === 'begun'), options };
}
const again = ({ begun, facts }) => play((ask) => (ask.kind === 'command' ? { type: 'rebuild', levels: facts, born: begun.born, rules: 1 } : { key: ' ', picks: null, text: null, name: null }), { number: begun.number, options: { ...Object.fromEntries(['role', 'race', 'gender', 'align'].map((k) => [k, begun[k]])), ...(begun.debug && { playmode: 'debug' }), legacy: false, pettype: 'none' } });

describe('levels that are built again', () => {
  it('come out just as they were, in every part of the dungeon', async () => {
    const games = Array.from({ length: 24 }, (_, i) => i + 1), names = new Set(), off = []; let levels = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let g; (g = games.shift()); ) {
        const t = await tour(g); expect(t.log.crash).toBeNull(); const back = await again(t); expect(back.crash).toBeNull(); expect(back.rebuilt.length).toBe(t.log.watched.length);
        back.rebuilt.forEach((b, i) => { const a = t.log.watched[i], land = same(a.squares, b.squares) && a.style === b.style && a.name === b.name; levels++; names.add(b.name.replace(/\d+/, '')); const rest = same(a.items, b.items) && JSON.stringify(a.traps) === JSON.stringify(b.traps); if (!land || !rest) off.push([g, b.level, b.name, JSON.stringify(t.facts[i])]); });
      }
    }));
    expect(off).toEqual([]); expect(levels).toBeGreaterThan(900); for (const n of ['Dlvl:', 'Home ', 'Earth']) expect([...names]).toContain(n);
  }, 120000);
  // The one above asks the engine twice. This one asks the hero.
  it('look as they did to the hero, walls and all', async () => {
    const wall = KINDS.indexOf('wall'); let all = 0, off = 0, walls = 0;
    await Promise.all(['Valkyrie', 'Samurai', 'Priest', 'Archeologist'].map(async (role, i) => {
      const atlas = new Atlas({ seed: 71 + i }), d = new Director(new State(), atlas), bot = hunter(900, ((r) => () => r(1000) / 1000)(dice(9 + i))); const log = await play((ask, m) => { d.take(m.events); if (ask.kind === 'command') atlas.note(d.state); return bot(ask, m); }, { seed: 3 + i, number: atlas.seed, options: { role } }); expect(log.crash).toBeNull();
      const b = new Builder(atlas.begun, engine), built = await b.build(atlas.order.map((l) => atlas.born.get(l))); b.close(); built.forEach((l) => { const seen = atlas.get(l.level); expect([l.name, l.style]).toEqual([seen.name, seen.style]); seen.squares.forEach((k, at) => { if (!k) return; all++; if (k === wall) walls++; if (k !== l.squares[at]) off++; }); });
    }));
    expect(all).toBeGreaterThan(300); expect(walls).toBeGreaterThan(100); expect(off / all).toBeLessThan(0.03);      // a door that was opened, a trap that was found
  }, 30000);
  it('do not change the game by being told of', async () => {
    const run = (watch) => play(hunter(400, ((r) => () => r(1000) / 1000)(dice(5))), { seed: 11, watch }), [a, b] = await Promise.all([run(true), run(false)]), born = (e) => (e.t === 'begun' ? { ...e, born: 0 } : e);
    expect(a.events.map(born)).toEqual(b.events.map(born)); expect(a.watched.length).toBeGreaterThan(0); expect(b.watched).toEqual([]);
  });
  it('come from the number of the game alone, and what happens on them does not', async () => {
    const start = () => play((ask) => (ask.kind === 'command' ? null : { key: ' ', picks: null, text: null }), { number: 42, watch: true }), [a, b] = await Promise.all([start(), start()]); expect(a.watched[0].squares).toEqual(b.watched[0].squares);
    const fight = () => play(hunter(200, ((r) => () => r(1000) / 1000)(dice(5))), { number: 42 }), [c, d] = await Promise.all([fight(), fight()]); expect(JSON.stringify(c.events)).not.toBe(JSON.stringify(d.events));
  });
  // Links hold the number of a game. If this ever fails, put the old way back: every link would show another dungeon.
  it('are told of in letters that mean nothing else', () => {
    const host = readFileSync('src/engine/host.js', 'utf8'), part = host.slice(host.indexOf("if (kind === 'c')"), host.indexOf("else if (kind === 'v')")), letters = [...part.matchAll(/kind === '(\w)'/g)].map((m) => m[1]); expect(letters.length).toBeGreaterThan(15); expect(new Set(letters).size).toBe(letters.length);
  });
  it('have the seeds they always had', () => { expect([seedOf(1, 0, 0), seedOf(1, 0, 1), seedOf(123456789, 27, 0), seedOf(999999999, 79, 1)]).toEqual([-397090373, -2127682683, -1886979478, 695823849]); });
});
