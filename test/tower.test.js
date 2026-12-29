import { describe, expect, it } from 'vitest';
import { find } from '../src/game/atlas.js';
import { build, nameOf, read, widens } from '../src/game/tower.js';
import { visit } from './visitor.mjs';

const look = { tower: () => null };
// The menu as NetHack writes it, for a game that took every branch by its own stairs.
const menu = (text) => text.split('\n').map((l, index) => { const m = /^\[(\d+)\] (.*)/.exec(l); return m ? { index, pick: true, level: +m[1], text: m[2] } : { index, heading: !/^ /.test(l), pick: false, text: l }; });
const LONG = menu(`The Dungeons of Doom: levels 1 to 29
[1] Level 1:
[3] Level 3: "home sweet home"
      Some fountains.
      Stairs down to The Gnomish Mines.
[7] Level 7:
      Oracle of Delphi.
[8] Level 8:
      Stairs up to Sokoban, level 7.
[13] Level 13: <- You are here.
      Portal to The Quest.
[21] Level 21:
      Portal to Fort Ludios.
[29] Level 29:
      The castle.
      Connection to Gehennom.
Gehennom: levels 30 to 39
[30] Level 30:
      Valley of the Dead.
[39] Level 39:
      Stairs up to Vlad's Tower, level 38.
The Gnomish Mines: levels 4 to 6
[54] Level 4:
[56] Level 6:
The Quest: levels 1 to 2
[60] Level 1:
      Home.
[61] Level 2:
Sokoban: levels 7 up to 6
[70] Level 6:
      Unsolved.
[71] Level 7:
      Solved.
Fort Ludios:
[72] Level 1:
      Fort Ludios.
Vlad's Tower:
[75] Level 38:`);

describe('the tower', () => {
  it('reads what NetHack says of each level', () => {
    const [doom] = read(LONG), three = doom.floors[1]; expect(doom).toMatchObject({ name: 'The Dungeons of Doom', from: 1, to: 29 });
    expect(three).toMatchObject({ level: 3, n: 3, note: 'home sweet home', here: false, lines: ['Some fountains.', 'Stairs down to The Gnomish Mines.'] }); expect(doom.floors.find((f) => f.here).level).toBe(13);
  });
  it('gets wider with the first level of a wing, on the side where it stands, and only then', () => {
    const now = (text, level) => { const { floors } = build(menu(text)); return widens(floors, floors.findIndex((f) => f.level === level)); }, doom = 'The Dungeons of Doom: levels 1 to 8\n[1] Level 1:\n[3] Level 3:\n      Stairs down to The Gnomish Mines.\n[8] Level 8:\n      Stairs up to Sokoban, level 7.\n';
    expect(now(`${doom}The Gnomish Mines:\n[54] Level 4:`, 54)).toEqual({ side: 1, col: 1 }); expect(now(`${doom}Sokoban:\n[71] Level 7:`, 71)).toEqual({ side: -1, col: -1 }); expect(now(`${doom}The Gnomish Mines:\n[54] Level 4:\nSokoban:\n[71] Level 7:`, 71)).toEqual({ side: -1, col: -1 });
    expect(now(`${doom}The Gnomish Mines: levels 4 to 5\n[54] Level 4:\n[55] Level 5:`, 55)).toBeNull(); expect(now(doom.trim(), 8)).toBeNull(); const { floors } = build(LONG); expect(widens(floors, floors.findIndex((f) => f.level === 75))).toBeNull();      // Vlad's Tower stands under Sokoban
  });
  it('puts every branch beside the floor it leads from', () => {
    const { floors, joins } = build(LONG), at = (l) => floors.find((f) => f.level === l), of = (n) => floors.filter((f) => f.dungeon === n);
    for (const f of floors) if (/Doom|Gehennom/.test(f.dungeon)) expect([f.col, f.row]).toEqual([0, f.n]);
    expect(at(56)).toMatchObject({ row: 6, col: 1 }); expect(at(70)).toMatchObject({ row: 6, col: -1 }); expect(at(60).row).toBe(13); expect(at(61).row).toBe(14); expect(at(75).row).toBe(38); expect(at(72).row).toBe(21);
    const spots = floors.map((f) => `${f.col},${f.row}`); expect(new Set(spots).size).toBe(spots.length); expect(floors.filter((f) => f.level === null).every((f) => f.blank && f.index === null)).toBe(true); expect(of('The Gnomish Mines').map((f) => f.blank)).toEqual([false, true, false]);
    expect(joins.map((j) => [floors[j.from].level, floors[j.to].level, j.up, j.kind])).toEqual(expect.arrayContaining([[3, 54, false, 'stairs'], [8, 71, true, 'stairs'], [13, 60, false, 'portal'], [21, 72, false, 'portal'], [39, 75, true, 'stairs']])); expect(joins.length).toBe(5);
    expect(nameOf(at(56))).toBe('Gnomish Mines, level 6'); expect(nameOf(at(3))).toBe('Level 3');
  });
  it('keeps the old tower standing under the Planes', () => {
    const before = build(LONG), up = build(menu('The Elemental Planes:\n[90] Plane of Air:\n[91] Plane of Earth: <- You are here.'), before), sky = up.floors.filter((f) => /Planes/.test(f.dungeon));
    expect(up.floors.length).toBe(before.floors.length + 2); expect(up.joins).toEqual(before.joins); expect(sky.map((f) => f.row)).toEqual([-1, 0]); expect(up.floors.filter((f) => f.old).every((f) => f.index === null && !f.here)).toBe(true);
    const twice = build(menu('The Elemental Planes:\n[90] Plane of Air: <- You are here.'), up); expect(twice.floors.length).toBe(before.floors.length + 1); expect(twice.joins).toEqual(before.joins);
  });
  it('knows NetHack’s own menu, in every part of the dungeon', async () => {
    const stops = ['oracle', 'minetn', 'soko4', 'soko3', 'Val-strt', 'valley', 'tower3', 'castle'], { towers, missing, log, atlas } = await visit([...stops, look, 'earth', look]);
    expect(log.crash).toBeNull(); expect(missing).toEqual([]); expect(towers.length).toBe(2);
    const { floors } = build(towers[0].items), real = floors.filter((f) => f.level !== null); expect(real.length).toBe(stops.length + 1); expect(real.filter((f) => f.here).length).toBe(1); expect(new Set(floors.map((f) => f.dungeon)).size).toBe(6);
    for (const f of real) expect(atlas.get(f.level), nameOf(f)).toBeTruthy(); expect(new Set(real.map((f) => f.level)).size).toBe(real.length); expect(new Set(floors.map((f) => `${f.col},${f.row}`)).size).toBe(floors.length);
    const sky = build(towers[1].items, build(towers[0].items)).floors.filter((f) => !f.old); expect(sky.map((f) => f.title)).toEqual(['Plane of Earth']);
  });
  it('joins a branch once its stairs have been used', async () => {
    let s = null; const there = {};
    const { towers, log, atlas } = await visit(['Stair to The Gnomish Mines', { keys: ['\x06'] }, { look: (now) => { s = find(now.atlas.get(now.state.here.level), 'down')[0]; there.from = now.state.here.level; } }, { keys: ['_'], at: () => ({ x: s.x, y: s.y }) }, { look: ({ state }) => { there.cursor = state.cursor; } }, { keys: ['>'] }, look], { seed: 8 });
    expect(log.crash).toBeNull(); expect(there.cursor).toEqual({ x: s.x, y: s.y });      // the walk to the stairs, as the tower asks for it
    const { floors, joins } = build(towers[0].items); expect(joins.length).toBe(1); expect(floors[joins[0].from].level).toBe(there.from); expect(floors[joins[0].to]).toMatchObject({ dungeon: 'The Gnomish Mines', here: true, col: 1 }); expect(atlas.levels.size).toBe(3);
  });
  it('writes a note on any floor, and takes no time over it', async () => {
    const t = []; const time = { look: ({ state }) => t.push(state.status.time) }, pick = (ask) => ({ picks: [{ index: ask.items.find((i) => i.level === 1).index, count: -1 }] });
    const { towers } = await visit(['oracle', { keys: ['s'] }, time, look, { tower: pick, text: 'left my "best" boots here' }, look, time]); expect(build(towers.at(-1).items).floors[0].note).toBe('left my "best" boots here'); expect(t[0]).toBe(t[1]);
  });
  it('opens with NetHack’s number pad on, too', async () => { const { towers } = await visit([look], { options: { number_pad: 1 } }); expect(towers.length).toBe(1); });
});
