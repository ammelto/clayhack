// The world the sculptors build on the slab while the hero walks about below it. No browser is needed: the rules are plain numbers.
import { describe, expect, it } from 'vitest';
import { COLS, ROWS } from '../src/protocol.js';
import { readFileSync } from 'node:fs';
import { Atlas, KINDS, kindOf } from '../src/game/atlas.js';
import { decorNamed, sceneryNamed } from '../src/models/registry.js';
import { BITS, LOTS, NEAR, STYLES, WILD, WORLDS, bareOf, clear, emptyWorld, finish, found, handsFor, inTheWay, isTrim, isWild, lieOf, liftAt, modelsOf, moveTimes, moving, nextTask, placeFor, planOf, progress, rise, roadClear, setAt, sitesOf, spotsOf, stepClear, strokes, styleOf, survey, towns, trimsLeft, wide, wildRoom, workOf } from '../src/view/diorama.js';
import { EDGE, TOP, heightAt, rawAt } from '../src/view/dig.js';
import { worldOf } from '../src/view/sculpture/world.js';
import { seen } from '../src/view/tablet.js';
import { themeFor } from '../src/view/themes.js';
import { MAPS, explore } from './levels.js';

// Two rooms and a hallway between them, as the player gets to know them: the first, then the hallway, then the second.
const PLACES = [['main', 'Dlvl:3'], ['main', 'Dlvl:14'], ['main', 'Dlvl:22'], ['mines', 'Dlvl:4'], ['sokoban', 'Dlvl:6'], ['knox', 'Fort Ludios'], ['gehennom', 'Dlvl:35'], ['quest', 'Home 1'], ['main', 'Astral Plane'], ['main', 'Fire'], ['main', 'Earth']];
const room = (x0, y0, x1, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y, y === y0 || y === y1 ? 'S_hwall' : x === x0 || x === x1 ? 'S_vwall' : 'S_room']); return out; };
const FIRST = room(20, 6, 30, 12), HALL = Array.from({ length: 18 }, (_, i) => [[31 + i, 8, 'S_stone'], [31 + i, 9, 'S_corr'], [31 + i, 10, 'S_stone']]).flat(), SECOND = room(49, 4, 58, 11), LEVEL = [...FIRST, ...HALL, ...SECOND];
const mapOf = (list) => { const m = new Map(list.map(([x, y, sym, more]) => [y * COLS + x, { terrain: { sym }, thing: null, ...more }])); return (x, y) => (x < 0 || x >= COLS ? undefined : m.get(y * COLS + x)); };
const theme = themeFor('main', 'Dlvl:3'), inside = (w, x, y, more = 0) => Math.hypot(Math.max(0, Math.abs(x - w.x) - 0.5), Math.max(0, Math.abs(y - w.z) - 0.5)) < w.r + more;

// Builds a world the way crew.js does, with nobody in the way: a job at a time, until the towns have come as far as they may, and with `wild` until the land round it is full too.
const kept = (w) => JSON.parse(JSON.stringify([[...w.plots.values()], [...w.roads.values()]]));
function grow(at, t = theme, game = 0, { world = emptyWorld(), land = survey(at), paid = land.floors, each = () => {}, wild = false } = {}) {
  for (let i = 0; i < 600; i++) {
    const task = nextTask(world, land, t, game, { paid }); if (!task || (!wild && task.road && isWild(task.road))) break; if (task.kind === 'grow') { const p = world.plots.get(task.id); p.n = workOf(p, t, game).parts.length; continue; }
    if (!task.road || !isWild(task.road)) for (const r of world.roads.values()) if (isWild(r) && r.a !== 'rails') { const no = new Set(inTheWay(r, spotsOf(task))); r.steps = r.steps.filter((_, i) => !no.has(i)); }
    if (task.kind === 'road') { world.next++; if (task.yard) world.plots.get(task.yard).yard = true; if (task.road.steps.length || task.road.at) world.roads.set(task.road.id, task.road); } else { world.next++; world.plots.set(task.plot.id, task.plot); task.plot.n = workOf(task.plot, t, game).parts.length; } each(task, world);
  }
  return world;
}
const built = (world, t = theme, game = 0) => [...world.plots.values()].map((p) => workOf(p, t, game)), steps = (world) => [...world.roads.values()].flatMap((r) => r.steps);

describe('the world on the clay', () => {
  it('is another for every part of the dungeon that is cut into a slab, with a wonder of its own, and there is a model for all of it', () => {
    const kinds = new Set(), wonders = new Set(); for (const [style, name] of PLACES) { const t = themeFor(style, name); if (t.slab === false) continue; kinds.add(t.kind); wonders.add(WORLDS[t.kind].wonder); expect(STYLES[t.kind], t.kind).toHaveLength(3); for (const s of [0, 1, 2]) for (const m of modelsOf(t, s)) expect(sceneryNamed(m) || decorNamed(m), m).toBeTruthy(); expect(nextTask(emptyWorld(), survey(mapOf(LEVEL)), t).kind, t.kind).toBe('plot'); }
    expect(kinds.size).toBeGreaterThan(6); expect(wonders.size).toBe(kinds.size); for (const w of Object.values(WORLDS)) { for (const n of [...w.homes, ...w.more, ...w.great, w.wonder]) expect(LOTS[n], n).toBeTruthy(); for (const b of w.bits) expect(BITS[b], b).toBeTruthy(); }
  });
  it('stands on the slab, on clay that is whole and flat, each building with room round it for its seam', () => {
    const at = mapOf(LEVEL); for (let game = 0; game < 6; game++) { const all = built(grow(at, theme, game), theme, game); for (const w of all) {
      expect(w.x - w.r).toBeGreaterThan(EDGE.x0); expect(w.x + w.r).toBeLessThan(EDGE.x1); expect(w.z - w.r).toBeGreaterThan(EDGE.z0); expect(w.z + w.r).toBeLessThan(EDGE.z1); for (const o of all) if (o !== w) expect(Math.hypot(o.x - w.x, o.z - w.z)).toBeGreaterThan(o.r + w.r + 0.4);
      for (let k = 0; k < 16; k++) expect(heightAt(w.x + Math.cos(k * 0.3927) * w.r, w.z + Math.sin(k * 0.3927) * w.r, at), w.name).toBeCloseTo(TOP, 1);
    } }
  });
  it('never covers a floor, a thing, or the raw rim that shows where to look, neither with a building nor with a path or a yard', () => {
    const list = [...LEVEL, [40, 15, 'S_stone', { thing: { kind: 'object', name: 'boulder' } }]], at = mapOf(list); let n = 0, r = 0;
    for (let game = 0; game < 6; game++) { const world = grow(at, theme, game); for (const w of built(world)) { n++; for (const [x, y] of list) expect(inside(w, x, y), `${w.name} at ${x},${y}`).toBe(false); for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (rawAt(x, y, at)) expect(Math.hypot(x - w.x, y - w.z), 'the rim').toBeGreaterThan(w.r); }
      for (const step of steps(world)) { const [x, z] = step; r++; for (const [i, j] of list) expect(inside({ x, z, r: wide(step) }, i, j), `${step[3] || 'a path'} at ${x},${z}`).toBe(false); expect(heightAt(x, z, at)).toBeCloseTo(TOP, 1); } }
    expect(n).toBeGreaterThan(30); expect(r).toBeGreaterThan(60);
  });
  it('hides no floor behind it from the camera', () => { const at = mapOf(LEVEL), { floors } = found(at); for (let game = 0; game < 6; game++) for (const w of built(grow(at, theme, game), theme, game)) for (const [x, y] of floors) if (y < w.z && Math.abs(x - w.x) < w.r) expect((w.z - y - 0.5) * 1.02).toBeGreaterThanOrEqual(TOP + w.tall - 1e-6); });
  it('grows only as far as exploring has come, and further with every room', () => {
    let was = 0, some = 0; for (let game = 0; game < 6; game++) { was = 0; for (const list of [FIRST, LEVEL]) { const at = mapOf(list), n = found(at).floors.length, w = grow(at, theme, game); for (const p of w.plots.values()) expect(sitesOf(theme, game).find((c) => c.x === p.x && c.z === p.z && c.name === p.name).need).toBeLessThanOrEqual(n); expect(w.plots.size).toBeGreaterThanOrEqual(was); was = w.plots.size; some += was; } } expect(some).toBeGreaterThan(30);
    expect(isWild(nextTask(emptyWorld(), survey(mapOf(LEVEL)), theme, 0, { paid: 0 }).road)).toBe(true); expect(nextTask(emptyWorld(), survey(mapOf([])), theme)).toBeNull();
  });
  it('brings more hands the further it is behind, and none when all is done', () => { let was = 0; for (let n = 0; n < 120; n++) { const k = handsFor(n); expect(k).toBeGreaterThanOrEqual(was); was = k; } expect(handsFor(2)).toBe(0); expect(handsFor(8)).toBe(1); expect(was).toBe(4); });
  it('begins with homes, and has at most one wonder, once there is a town round it', () => {
    let wonders = 0, homes = 0, all = 0; for (let game = 0; game < 12; game++) { const mines = themeFor('mines', 'Dlvl:4'), plan = planOf(survey(mapOf(LEVEL), true), mines, game, 400).sure, own = WORLDS.mines; expect(own.homes, `${game}`).toContain(plan.filter((c) => c.name !== own.wonder)[0].name); for (const c of plan) if (c.name === own.wonder) expect(c.need).toBeGreaterThanOrEqual(130);
      const w = [...finish(emptyWorld(), mapOf(LEVEL), mines, game).plots.values()], n = plan.filter((c) => c.name === own.wonder).length; expect(n).toBeLessThanOrEqual(1); wonders += n; all += w.length; homes += w.filter((p) => own.homes.includes(p.name)).length; } expect(wonders).toBeGreaterThan(5); expect(homes).toBeGreaterThan(all * 0.4);
  });
  it('is no plan of streets: buildings crowd together here and leave gaps there, and none of it is on a grid', () => {
    const near = []; for (let game = 0; game < 6; game++) { const all = built(grow(mapOf([...FIRST, ...HALL]), theme, game, { paid: 300 }), theme, game); for (const w of all) { near.push(Math.min(...all.filter((o) => o !== w).map((o) => Math.hypot(o.x - w.x, o.z - w.z) - o.r - w.r))); expect(Math.abs(w.x * 2 - Math.round(w.x * 2)) + Math.abs(w.z * 2 - Math.round(w.z * 2))).toBeLessThan(1); } expect(new Set(all.map((w) => Math.round(w.z * 10))).size).toBeGreaterThan(all.length * 0.6); }
    expect(near.filter((d) => d < 1.2).length).toBeGreaterThan(near.length * 0.5); expect(near.filter((d) => d > 1.2).length).toBeGreaterThan(near.length * 0.03);
  });
  it('has a path from door to door, so that it is one world wherever there is clay enough for one', () => {
    let one = 0, all = 0; for (let game = 0; game < 8; game++) { const w = grow(mapOf([...FIRST, ...HALL]), theme, game, { paid: 260 }), t = towns(w); expect(w.plots.size).toBeGreaterThan(3); one += t[0].length; all += w.plots.size; for (const r of w.roads.values()) { const path = r.steps.filter((p) => !p[3]), b = w.plots.get(r.b); if (path.length) expect(Math.hypot(path.at(-1)[0] - b.x, path.at(-1)[1] - b.z)).toBeLessThan(LOTS[b.name].r + 0.9); else expect(r.a).toBeNull(); } } expect(one).toBeGreaterThan(all * 0.7);
  });
  it('lays no path through a building, and puts nothing down on one', () => { for (let game = 0; game < 8; game++) { const w = grow(mapOf(LEVEL), theme, game, { paid: 380 }), all = steps(w); for (const p of built(w)) for (const step of all) expect(Math.hypot(step[0] - p.x, step[1] - p.z), p.name).toBeGreaterThan(p.r + (step[3] ? wide(step) : 0) - 0.02); for (const a of all) if (a[3]) for (const b of all) if (a !== b) expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${a[3]} ${b[3]}`).toBeGreaterThan(wide(a)); } });
  it('is worked out from what is known and nothing else: the same whichever way it was found, and another in another game', () => {
    const late = kept(grow(mapOf(LEVEL), theme, 5)); expect(kept(grow(mapOf([...LEVEL].reverse()), theme, 5))).toEqual(late); expect(kept(grow(mapOf(LEVEL), theme, 6))).not.toEqual(late);
    const unseen = Array.from({ length: 30 }, (_, i) => [5 + i, 18, 'S_stone', { terrain: { sym: 'S_stone', unknown: true } }]); expect(kept(grow(mapOf([...LEVEL, ...unseen]), theme, 5))).toEqual(late);
  });
  it('begins nothing where the way seems to go on, nor far from anything that was found', () => {
    const end = [36, 9], list = [...FIRST, ...HALL.slice(0, 18)], at = mapOf(list); for (let game = 0; game < 12; game++) { const w = grow(at, theme, game); for (const p of built(w)) { expect(Math.hypot(p.x - end[0], p.z - end[1]), p.name).toBeGreaterThan(p.r + 1.9); expect(Math.min(...list.map(([x, y]) => Math.hypot(x - p.x, y - p.z)))).toBeLessThan(p.r + NEAR + 1); } for (const [x, z, , m] of steps(w)) if (!m) expect(Math.hypot(x - end[0], z - end[1])).toBeGreaterThan(1.4); }
  });
  it('leaves what is built already where it is, and goes on from there when more is found', () => {
    const world = grow(mapOf(FIRST), theme, 5), was = new Map([...world.plots].map(([id, p]) => [id, { ...p }])); expect(was.size).toBeGreaterThan(1); grow(mapOf(LEVEL), theme, 5, { world }); expect(world.plots.size).toBeGreaterThan(was.size); for (const [id, p] of was) expect(world.plots.get(id)).toMatchObject({ x: p.x, z: p.z, name: p.name });
  });
  it('finishes what was left half done first, but not where somebody is at work, and goes nowhere that hands may not go', () => {
    const land = survey(mapOf(LEVEL)), world = grow(mapOf(LEVEL), theme, 5, { paid: 40 }), p = [...world.plots.values()].find((o) => workOf(o, theme, 5).parts.length); p.n = 0; expect(nextTask(world, land, theme, 5)).toEqual({ kind: 'grow', id: p.id }); expect(nextTask(world, land, theme, 5, { busy: new Set([p.id]) })?.id).not.toBe(p.id);
    expect(nextTask(world, land, theme, 5, { may: () => false })).toBeNull(); const other = nextTask(emptyWorld(), land, theme, 5, { quiet: () => false }); expect(!other || isTrim(other.road)).toBe(true);      // only clay that is left over does not wait until it is quiet
  });
  it('leaves no clay bare once a level is known and the game is over, in any part of the dungeon', () => {
    const at = mapOf(LEVEL), land = survey(at, true); for (const [style, name] of [['main', 'Dlvl:3'], ['mines', 'Dlvl:4'], ['gehennom', 'Dlvl:35']]) {
      const t = themeFor(style, name), w = finish(emptyWorld(), at, t, 3), roads = [...w.roads.values()], { worn } = lieOf(w, land, t); expect(WILD[t.kind].length).toBeGreaterThan(3); expect(bareOf(wildRoom(w, land, { done: true }))).toBeLessThan(80);
      let bare = 0, all = 0; for (let k = 0; k < worn.length; k++) if (land.wild[k] > 0.3 && land.near[k] > 2) { const x = -2 + (k % 168) * 0.5, z = -1.6 + Math.floor(k / 168) * 0.5; all++; if (worn[k] < 0.3 && ![...w.plots.values()].some((p) => Math.hypot(p.x - x, p.z - z) < LOTS[p.name].r + 1) && !roads.some((r) => r.steps.some((s) => Math.hypot(s[0] - x, s[1] - z) < wide(s) + 0.8))) bare++; } expect(all).toBeGreaterThan(1000); expect(bare / all).toBeLessThan(0.03);
    }
  });
  it('spreads the wild land no further than exploring has reached, and keeps it off every floor and out of the way of the camera', () => {
    const few = grow(mapOf(FIRST), theme, 2, { wild: true }), at = mapOf(LEVEL), { floors, walls } = found(at), many = finish(few, at, theme, 2), wild = [...many.roads.values()].filter(isWild).flatMap((r) => r.steps); expect(Math.max(...steps(grow(mapOf(FIRST), theme, 2, { wild: true })).map((s) => s[0]))).toBeLessThan(42); expect(wild.length).toBeGreaterThan(100);
    for (const r of [...grow(at, theme, 2, { wild: true }).roads.values()].filter(isWild)) for (const s of r.steps) { expect(stepClear(r, s, { floors, walls }), s[3]).toBe(true); for (const [x, y] of floors) expect(inside({ x: s[0], z: s[1], r: wide(s) }, x, y, isTrim(r) ? 0.25 : 0.8), s[3]).toBe(false); }
  });
  // A passage all round a piece of clay five wide and four deep, with a nook cut into it.
  const RING = []; for (let y = 5; y <= 12; y++) for (let x = 40; x <= 48; x++) { const way = x === 41 || x === 47 || y === 6 || y === 11, out = x < 41 || x > 47 || y < 6 || y > 11; RING.push([x, y, !out && (way || (x === 46 && y === 7)) ? 'S_corr' : 'S_stone']); }
  const within = (x, z) => x > 41.5 && x < 46.5 && z > 6.5 && z < 10.5;
  it('trims clay that is left over between what was found, before anything else if the player can see it, up to its rim and hiding no floor', () => {
    const at = mapOf(RING), { floors, walls } = found(at); for (let game = 0; game < 6; game++) {
      const world = emptyWorld(), land = survey(at); expect(land.cuts.flatMap((c) => c.list).filter((q) => within(q % COLS, Math.floor(q / COLS)))).toHaveLength(19); const seeing = { like: (x, z) => (within(x, z) ? 3 : 0) }; let n = 0;
      for (let first = true; ; first = false) { const task = nextTask(world, land, theme, game, seeing); if (!task?.road || !isTrim(task.road)) { expect(first).toBe(false); break; } expect(++n).toBeLessThan(9); world.roads.set(task.road.id, task.road); world.next++; }
      const things = steps(world); expect(things.length, `${game}`).toBeGreaterThan(2); expect(trimsLeft(world, land, theme, game).some((c) => within(c.x, c.z))).toBe(false);
      for (const t of things) { expect(stepClear({ a: 'trim', b: null }, t, { floors, walls }, at), t[3]).toBe(true); for (const [x, y] of floors) { expect(inside({ x: t[0], z: t[1], r: wide(t) }, x, y, 0.25), t[3]).toBe(false); if (y < t[1] && Math.abs(x - t[0]) < wide(t)) expect((t[1] - y - 0.5) * 1.02).toBeGreaterThanOrEqual(TOP + BITS[t[3]][2] * t[4] - 1e-6); } }
      const { worn } = lieOf(world, land, theme); for (let y = 7; y <= 10; y++) for (let x = 42; x <= 45; x++) expect(worn[Math.round((y + 1.6) / 0.5) * 168 + Math.round((x + 2) / 0.5)], `${x},${y}`).toBeGreaterThan(0.5);
    }
  });
  it('does not trim clay while something may still be hidden there, and frees the rim again if there is a way on after all', () => {
    const open = mapOf(RING.filter(([x, y]) => !(x === 44 && y === 9) && !(x === 43 && y === 10))); expect(survey(open).cuts.flatMap((c) => c.list).some((q) => within(q % COLS, Math.floor(q / COLS)))).toBe(false);
    const step = [43, 9.6, 0, 'scree', 0.62], r = { a: 'trim', b: null }, known = found(mapOf(RING)); expect(stepClear(r, step, known, mapOf(RING))).toBe(true); expect(stepClear(r, step, known, open)).toBe(false);
  });
  it('goes to clay that is to be trimmed only where hands may go, but as soon as it has been gone all round', () => {
    const land = survey(mapOf(RING)), like = (x, z) => (within(x, z) ? 3 : 0), there = (task) => !!task?.road?.cut?.some((q) => within(q % COLS, Math.floor(q / COLS))); const no = nextTask(emptyWorld(), land, theme, 0, { like, may: (x, z) => !within(x, z) }); expect(there(no)).toBe(false); expect(no?.road?.steps.some((t) => within(t[0], t[1])) || false).toBe(false);
    expect(there(nextTask(emptyWorld(), land, theme, 0, { like, quiet: () => false, only: true }))).toBe(true); expect(nextTask(emptyWorld(), land, theme, 0, { only: true })).toBeNull();
  });
  it('comes to it before anything that was left half done', () => {
    const at = mapOf([...LEVEL, ...RING.map(([x, y, sym]) => [x, y, sym])]), land = survey(at); if (!land.cuts.length) return; const world = grow(at, theme, 5, { paid: 40 }), p = [...world.plots.values()].find((o) => workOf(o, theme, 5).parts.length); p.n = 0; for (const r of [...world.roads.values()]) if (isTrim(r)) world.roads.delete(r.id);
    expect(nextTask(world, land, theme, 5)).toEqual({ kind: 'grow', id: p.id }); expect(isTrim(nextTask(world, land, theme, 5, { like: () => 3 }).road)).toBe(true);
  });
  it('knows what clay has been gone all round, and that it is not while there is a way on or it goes on to the edge', () => {
    const { shut } = survey(mapOf(RING)); for (let y = 7; y <= 10; y++) for (let x = 42; x <= 45; x++) expect(shut(x, y), `${x},${y}`).toBe(true); expect(shut(41, 8)).toBe(false); expect(shut(30, 8)).toBe(false); expect(shut(-1, 8)).toBe(false);
    expect(survey(mapOf(RING.filter(([x, y]) => !(x === 44 && y === 9) && !(x === 43 && y === 10) && !(x === 47 && y === 9)))).shut(43, 8)).toBe(false);
    // However wide it is.
    const big = []; for (let y = 3; y <= 17; y++) for (let x = 20; x <= 44; x++) { const way = (x === 21 || x === 43) && y > 3 && y < 17 || (y === 4 || y === 16) && x > 20 && x < 44; big.push([x, y, way ? 'S_corr' : 'S_stone']); } const wide0 = survey(mapOf(big)); expect(wide0.shut(32, 10)).toBe(true); expect(wide0.cuts.some((c) => c.list.includes(10 * COLS + 32))).toBe(false);
  });
  it('lets a town grow over wild land, but not over rails', () => {
    const mines = themeFor('mines', 'Dlvl:4'), at = mapOf(LEVEL), w = grow(at, mines, 1, { wild: true }), rails = [...w.roads.values()].filter((r) => r.a === 'rails'); expect(rails.length).toBeGreaterThan(0); for (const r of rails) { expect(r.steps.filter((s) => s[3] === 'cave')).toHaveLength(2); expect(r.steps.filter((s) => s[3] === 'track-cart')).toHaveLength(1); }
    const n = w.plots.size; grow(at, mines, 1, { world: w, paid: 600, wild: true }); expect(w.plots.size).toBeGreaterThan(n); for (const p of built(w, mines, 1)) for (const r of w.roads.values()) for (const s of r.steps) expect(Math.hypot(s[0] - p.x, s[1] - p.z), `${p.name} ${s[3]}`).toBeGreaterThan(p.r + (s[3] ? wide(s) : 0) - 0.05);
  });
  it('raises the ground gently: never by a floor, level under every building, and saying nothing about what is under it', () => {
    const at = mapOf(LEVEL), land = survey(at, true); for (const [style, name] of [['main', 'Dlvl:3'], ['mines', 'Dlvl:4']]) { const t = themeFor(style, name), w = finish(emptyWorld(), at, t, 3), { high } = lieOf(w, land, t); expect(Math.max(...high)).toBeGreaterThan(0.15); expect(Math.min(...high)).toBeLessThan(-0.05); expect(Math.max(...high)).toBeLessThan(0.7); expect(Math.min(...high)).toBeGreaterThan(-0.4);
      for (const [x, y, sym] of LEVEL) if (sym !== 'S_stone') for (const [a, b] of [[0, 0], [0.9, 0], [0, 0.9], [-0.9, -0.9]]) expect(Math.abs(liftAt(high, x + a, y + b))).toBeLessThan(0.02); for (const p of built(w, t, 3)) for (let a = 0; a < 6; a++) expect(Math.abs(liftAt(high, p.x + p.r * 0.9 * Math.cos(a), p.z + p.r * 0.9 * Math.sin(a)) - liftAt(high, p.x, p.z)), p.name).toBeLessThan(0.09); }
    expect(Math.max(...lieOf(emptyWorld(), land, theme).high)).toBe(0); expect(rise(12.3, 4.5, theme)).toBe(rise(12.3, 4.5, theme));
  });
  it('finds a clear place for a building that has to go, off the paths and away from the others', () => {
    const land = survey(mapOf(LEVEL)); let n = 0; for (let game = 0; game < 6; game++) { const world = grow(mapOf(FIRST), theme, game); for (const w of built(world, theme, game)) { const to = placeFor(w, land, world, { x: 25, z: 9 }, [{ x: w.x, z: w.z, r: w.r }]); if (!to) continue; n++; expect(clear(to.x, to.z, w.r, w.tall, land.known)).toBe(true); expect(Math.hypot(to.x - w.x, to.z - w.z)).toBeGreaterThan(2 * w.r); for (const o of built(world)) if (o.id !== w.id) expect(Math.hypot(to.x - o.x, to.z - o.z)).toBeGreaterThan(o.r + w.r + 0.4); for (const r of world.roads.values()) if (r.a !== w.id && r.b !== w.id) for (const s of r.steps) expect(Math.hypot(s[0] - to.x, s[1] - to.z)).toBeGreaterThan(w.r + wide(s)); } } expect(n).toBeGreaterThan(5); expect(roadClear(25, 9, land.known)).toBe(false);
  });
  it('is made as a potter would: scored, slipped, pressed down, the seam worked in, and then the parts', () => {
    const w = workOf({ id: 1, name: 'stairtower', x: 5, z: 5, turn: 0, n: -1 }, theme), seen = []; let clay = 0, on = 0; for (let t = 0; t <= setAt(w.parts.length) + 0.1; t += 1 / 24) { const s = progress(w, t); if (seen.at(-1) !== s.doing) seen.push(s.doing); expect(s.clay).toBeGreaterThanOrEqual(clay); expect(s.on).toBeGreaterThanOrEqual(on); if (s.doing === 'score') expect(s.on).toBe(0); clay = s.clay; on = s.on; }
    expect(seen).toEqual(['score', 'slip', 'press', 'seam', 'set', null]); expect(clay).toBe(3); expect(on).toBe(w.parts.length + 1);
  });
  it('is moved as a potter would: cut loose, lifted, the scar ribbed smooth, and joined on again', () => {
    const m = moveTimes(), seen = []; let was = moving(0, m); expect(was).toMatchObject({ cut: 0, up: 0, go: 0, smooth: 0, join: null }); for (let t = 0; t <= m.end; t += 1 / 24) { const s = moving(t, m); if (s.up) expect(s.cut).toBe(1); if (s.go) expect(s.up).toBe(1); if (s.smooth) expect(s.up).toBe(1); if (s.join) expect([s.smooth, s.go]).toEqual([1, 1]); for (const k of ['cut', 'up', 'go', 'smooth']) expect(s[k]).toBeGreaterThanOrEqual(was[k]); if (s.join && seen.at(-1) !== s.join.doing) seen.push(s.join.doing); was = s; } expect(seen).toEqual(['score', 'slip', 'press', 'seam']);
    const bare = moveTimes({ joined: false, to: false }); expect(moving(0.5, bare)).toMatchObject({ cut: 0, up: 0, go: 0, join: null }); expect(moving(bare.end, bare).smooth).toBe(1); expect(moveTimes({ wipe: false }).end).toBeLessThan(m.end);
  });
  it('smooths a scar all over, but not where the clay is gone', () => {
    const scar = { x: 10, z: 10, r: 1.6 }, all = strokes(scar, () => true); for (let i = 1; i < all.length; i++) expect(all[i][2]).toBeGreaterThanOrEqual(all[i - 1][2]); for (let a = 0; a < 6.28; a += 0.3) for (const q of [0, 0.8, 1.5]) expect(Math.min(...all.map(([x, z]) => Math.hypot(x - 10 - Math.cos(a) * q, z - 10 - Math.sin(a) * q)))).toBeLessThan(0.45);
    const half = strokes(scar, (x) => x < 10); expect(half.length).toBeGreaterThan(10); expect(half.every(([x]) => x < 10)).toBe(true); expect(strokes(scar, () => false)).toEqual([]);
  });
  it('goes on with the next part after it was moved half done', () => { const w = workOf({ id: 1, name: 'stairtower', x: 5, z: 5, turn: 0, n: -1 }, theme); for (const n of [0, 1]) expect(progress(w, setAt(n))).toMatchObject({ doing: 'set', on: n + 1 }); });
  it('builds each level in one of three styles, and all three turn up', () => { const all = new Set(); for (let n = 1; n < 30; n++) all.add(styleOf(themeFor('main', `Dlvl:${n}`), 7)); expect([...all].sort()).toEqual([0, 1, 2]); });
  it('is kept with the game, and a game from before there was one still loads', () => {
    const at = mapOf(LEVEL), world = grow(at, theme, 5), a = new Atlas(); Object.assign(a.builtOn(3), world); a.builtOn(5); const b = new Atlas(JSON.parse(JSON.stringify(a.save()))); expect(b.builtOn(3)).toEqual(world); expect(kept(grow(at, theme, 5, { world: b.builtOn(3), paid: 300 }))).toEqual(kept(grow(at, theme, 5, { world, paid: 300 }))); expect(b.builtOn(5).plots.size).toBe(0); expect(a.save().built).toHaveLength(1);
    const { built: _, ...old } = a.save(); expect(new Atlas(old).builtOn(3).plots.size).toBe(0); expect(a.builtOn(undefined)).toBeNull();
  });
});

// A link keeps which squares were seen, by kind, and the game's number. That is enough to have the same towns again (sculpture/world.js).
describe('the world built again from what a link has', () => {
  it('takes every kind of square for the same as the game does', () => {
    const syms = [...new Set([...readFileSync(new URL('../engine/include/defsym.h', import.meta.url), 'utf8').matchAll(/\bS_[a-z_0-9]+/g)].map((m) => m[0]))]; expect(syms.length).toBeGreaterThan(80);
    for (const sym of syms) { const squares = new Uint8Array(COLS * ROWS); squares[9 * COLS + 9] = KINDS.indexOf(kindOf(sym)); expect(found(seen(squares)), sym).toEqual(found((x, y) => (x === 9 && y === 9 ? { terrain: { sym } } : undefined))); }
  });
  it('has nearly every building the player saw, where they saw it, and is the same every time', () => {
    for (const name of ['town', '3']) {
      const t = themeFor(name === 'town' ? 'mines' : 'main', `Dlvl:${+name || 7}`), game = 777, world = emptyWorld(); let last, land = null, n = 0;
      for (const s of explore(MAPS[name], { cols: COLS })) {
        last = s; n++; if (s.fresh) { land = null; const real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, t, game); if (clear(p.x, p.z, w.r, w.tall, real)) continue; world.plots.delete(p.id); for (const r of [...world.roads.values()]) if (r.a === p.id || r.b === p.id) world.roads.delete(r.id); } }
        if (n % 6) continue; const task = nextTask(world, (land ||= survey(s.at)), t, game, { tame: true }); if (!task) continue; if (task.kind === 'grow') { const p = world.plots.get(task.id); p.n = workOf(p, t, game).parts.length; continue; }
        world.next++; if (task.kind === 'plot') world.plots.set(task.plot.id, { ...task.plot, n: workOf(task.plot, t, game).parts.length }); else { if (task.yard) world.plots.get(task.yard).yard = true; world.roads.set(task.road.id, task.road); }
      }
      const squares = Uint8Array.from({ length: COLS * ROWS }, (_, i) => { const c = last.at(i % COLS, Math.floor(i / COLS)); return c && !c.terrain.unknown ? KINDS.indexOf(kindOf(c.terrain.sym)) : 0; }), again = () => worldOf({ squares, items: null, world: { kind: t.kind, seed: t.seed, game } }), { plots } = again();
      const saw = [...world.plots.values()]; expect(saw.length, name).toBeGreaterThan(10); expect(saw.filter((p) => plots.some((q) => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) < 1)).length / saw.length, name).toBeGreaterThan(0.85); expect(again()).toEqual(again());
    }
  }, 60000);
});
