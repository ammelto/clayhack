// The names of the rooms, as the map has them on its flags: only what the player has been told or shown.
import { describe, expect, it } from 'vitest';
import { Atlas, KINDS, roomAt } from '../src/game/atlas.js';
import { Rooms, calledIn, namesOf } from '../src/game/rooms.js';
import { State } from '../src/game/state.js';
import { visit } from './visitor.mjs';

globalThis.Worker ||= class { postMessage() {} };
const { Flags, linesOf, paperOf } = await import('../src/view/flags.js');

const K = Object.fromEntries(KINDS.map((k, i) => [k, i])), SYM = { '.': 'S_room', '#': 'S_hwall', '+': 'S_vodoor', '~': 'S_corr', '<': 'S_upstair', '>': 'S_dnstair', B: 'S_brdnstair', '\\': 'S_throne', _: 'S_altar', O: 'S_magic_portal' };
const KIND = { '.': 'floor', '#': 'wall', '+': 'doorway', '~': 'hall', '<': 'up', '>': 'down', B: 'branch down', '\\': 'throne', _: 'altar', O: 'portal', b: 'branch up' };
const level = (rows) => { const squares = new Uint8Array(80 * 21); rows.forEach((r, y) => [...r].forEach((c, x) => { if (KIND[c]) squares[y * 80 + x] = K[KIND[c]]; })); return { level: 3, squares, items: new Uint8Array(80 * 21) }; };
const names = (rows, known = [], more = {}) => namesOf(level(rows), known, { roomAt, kinds: KINDS, ...more }).map((n) => n.name), hero = { id: 1, name: 'valkyrie', letter: '@', color: 7, hero: true };
function shown(rows, x, y, wares = []) { const s = new State(); rows.forEach((r, j) => [...r].forEach((c, i) => { if (SYM[c]) s.apply({ t: 'cell', x: i, y: j, terrain: { sym: SYM[c], color: 7 }, thing: wares.some(([a, b]) => a === i && b === j) ? { kind: 'object', name: 'apple', cls: 'food' } : null, who: null }); })); s.apply({ t: 'cell', x, y, terrain: null, thing: null, who: hero }); s.apply({ t: 'here', level: 3, hidden: false }); return s; }
const SHOP = ['######~~~', '#....+~~~', '#....#~~~', '######~~~'];

describe('the names of the rooms', () => {
  it('are what NetHack calls them on the way in', () => {
    for (const [text, name] of [['"Hello, Clay!  Welcome to Asidonhopo\'s general store!"', 'General store'], ['"Hello, Clay!  Welcome again to Izchak\'s lighting store!"', 'Lamp shop'], ["You enter Papar's delicatessen!", 'Food shop'], ['"So, Clay, you dare return to Kesh\'s rare books?!"', 'Book shop'], ["The atmosphere at Kesh's jewelers seems unwelcoming.", 'Ring shop'],
      ['This shop seems to be deserted.', 'Shop'], ['"Pilgrim, you enter a sacred place!"', 'Temple'], ['You have a strange forbidding feeling...', 'Temple'], ["Welcome to David's treasure zoo!", 'Zoo'], ['You enter an opulent throne room!', 'Throne room'], ['You enter a giant beehive!', 'Beehive'], ['You enter an abandoned barracks.', 'Barracks'], ['"Hello, Clay, welcome to Delphi!"', 'Oracle'], ['It looks rather muddy down here.', 'Swamp']]) expect(calledIn(text), text).toBe(name);
    for (const text of ['Hello Clay, welcome to ClayHack!  You are a neutral human Valkyrie.', 'You see here an apple.', 'You enter the water.', 'You read: "general store".', 'The door opens.']) expect(calledIn(text), text).toBeNull();
  });
  it('belong to the room behind the door that the hero is greeted in', () => { const r = new Rooms(), s = shown(SHOP, 5, 1); r.hear({ t: 'message', text: 'You enter Papar\'s delicatessen!' }); r.settle(3, s); expect(r.get(3)).toEqual([{ name: 'Food shop', x: 4, y: 1 }]); });
  it('are known too once a shopkeeper has been seen among the wares, but not one who is only sensed or imagined', () => {
    const wares = [[1, 1], [2, 1], [3, 1], [1, 2]], see = (more = {}, on = () => {}) => { const s = shown(SHOP, 7, 1, wares), r = new Rooms(); s.apply({ t: 'cell', x: 4, y: 1, terrain: null, thing: null, who: { id: 9, name: 'shopkeeper', letter: '@', color: 7, ...more } }); on(s); r.settle(3, s); r.settle(3, s); return r.get(3).map((x) => x.name); };
    expect(see()).toEqual(['Shop']); expect(see({ detected: true })).toEqual([]); expect(see({}, (s) => { s.conditions = ['hallu']; })).toEqual([]);
  });
  it('say the way in and the way out, the other way round where one climbs', () => {
    const rows = ['######', '#<..>#', '######']; expect(names(rows)).toEqual(['Entrance', 'Exit']); expect(namesOf(level(rows), [], { roomAt, kinds: KINDS, floor: { dungeon: 'Sokoban' } }).map((n) => [n.name, n.x])).toEqual([['Entrance', 4], ['Exit', 1]]);
    const side = ['######', '#B..O#', '######']; expect(names(side)).toEqual(['Side stairs']); expect(names(side, [], { ways: [{ kind: 'stairs', name: 'The Gnomish Mines' }, { kind: 'portal', name: 'The Quest' }] })).toEqual(['Mines', 'Quest']); expect(names(side, [], { ways: [{ kind: 'stairs', name: 'The Dungeons of Doom', home: true }] })).toEqual(['Entrance']);
  });
  it('call the way out of the dungeon the entrance, on the first level', () => { const rows = ['#####', '#b.>#', '#####'], doom = 'The Dungeons of Doom'; expect(names(rows, [], { floor: { dungeon: doom, n: 1 } })).toEqual(['Entrance', 'Exit']); expect(names(rows, [], { floor: { dungeon: doom, n: 6 }, ways: [{ kind: 'stairs', name: 'Sokoban' }] })).toEqual(['Exit', 'Sokoban']); });
  it('are one for each room, and the one that says most', () => {
    const rows = ['######', '#....#', '#.\\..#', '######']; expect(names(rows)).toEqual(['Throne room']); expect(names(rows, [{ name: 'Throne room', x: 1, y: 1 }])).toEqual(['Throne room']);
    expect(names(['######', '#....#', '######'], [{ name: 'Shop', x: 1, y: 1 }, { name: 'Tool shop', x: 3, y: 1 }, { name: 'Shop', x: 2, y: 1 }])).toEqual(['Tool shop']);
  });
  it('are kept with the game, and a game from before has none', () => { const a = new Atlas(); a.rooms.add(3, 'Zoo', { x: 4, y: 5 }); expect(new Atlas(structuredClone(a.save())).rooms.get(3)).toEqual([{ name: 'Zoo', x: 4, y: 5 }]); expect(new Atlas({ levels: [] }).rooms.get(3)).toEqual([]); });
  for (const seed of [7, 9]) it(`are right for every shop of a real town (${seed})`, async () => {
    const told = [], spots = []; let lev, n = 0; const into = { keys: ['\x14'], at: () => spots[n] || { key: '\x1b' } };
    const { atlas, log } = await visit(['minetn', { keys: ['\x06'] }, { look: ({ state, atlas: a }) => { lev = state.here.level; const l = a.get(lev), done = new Set(); l.squares.forEach((k, i) => { const x = i % 80, y = (i - x) / 80, r = KINDS[k] === 'floor' && roomAt(l, x, y), key = r && Math.min(...r); if (r && r.size <= 70 && !done.has(key)) { done.add(key); spots.push({ x, y }); } }); expect(a.rooms.get(lev)).toEqual([]); } },
      ...Array.from({ length: 16 }).flatMap(() => [into, { look: () => { n++; } }])], { seed, onOther: () => {} });
    const l = atlas.get(lev), all = namesOf(l, atlas.rooms.get(lev), { roomAt, kinds: KINDS }); expect(log.crash).toBeNull(); told.push(...all.map((r) => r.name)); expect(told.slice(0, 2)).toEqual(['Entrance', 'Exit']); expect(told.filter((x) => /shop|store/.test(x)).length).toBeGreaterThan(3); expect(told).toContain('Lamp shop'); expect(told).not.toContain('Shop'); expect(new Set(told).size).toBe(told.length);
  });
});

describe('the flags on the map', () => {
  const flags = (list) => { const f = new Flags(() => {}); f.show(list, () => 0); return f; }, desk = { unit: 144, yaw: 0, tilt: 1.22, ends: [-4.2, 4.2] }, phone = { ...desk, unit: 46 };
  it('have a long name on two lines', () => { expect(linesOf('Throne room')).toEqual(['Throne', 'room']); expect(linesOf('Entrance')).toEqual(['Entrance']); expect(linesOf('Exit')).toEqual(['Exit']); expect(paperOf('Throne room').h).toBeGreaterThan(paperOf('Exit').h); });
  it('are larger from far off, and never hide one another', () => {
    const f = flags([{ name: 'Entrance', x: 20, y: 10 }, { name: 'Shop', x: 21, y: 10 }, { name: 'Zoo', x: 21, y: 11 }, { name: 'Exit', x: 60, y: 10 }]); f.lay(desk); const near = f.all[0].g.scale.x; expect(f.all.map((a) => a.g.visible)).toEqual([true, expect.any(Boolean), expect.any(Boolean), true]); expect(f.all.every((a) => a.g.visible)).toBe(false); f.lay(phone); expect(f.all[0].g.scale.x).toBeGreaterThan(near); f.lay({ ...desk, unit: 900 }); expect(f.all[0].g.visible).toBe(true);
  });
  it('turn one round to make room for another', () => { const f = flags([{ name: 'Food shop', x: 26, y: 10 }, { name: 'Temple', x: 30, y: 10 }]); f.lay(desk); expect(f.all.map((a) => a.g.visible)).toEqual([true, true]); });
  it('stand beside the hero, not over them', () => { const f = flags([{ name: 'Entrance', x: 13, y: 17 }]), at = f.all[0].at.clone(); at.x -= 0.085; at.z += 0.045; f.lay({ ...desk, hero: at }); expect(f.all[0].g.visible).toBe(true); });
  it('turn with whoever goes round the slab', () => { const f = flags([{ name: 'Exit', x: 40, y: 10 }]); f.lay({ ...desk, yaw: 1.2 }); expect(f.all[0].g.rotation.y).toBeCloseTo(1.2); });
});
