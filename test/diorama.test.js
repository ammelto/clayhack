// The world the sculptors build on the slab while the hero walks about below it. No browser is needed: the rules are plain numbers.
import { describe, expect, it } from 'vitest';
import { COLS, ROWS } from '../src/protocol.js';
import { readFileSync } from 'node:fs';
import { Atlas, KINDS, kindOf } from '../src/game/atlas.js';
import { decorNamed, sceneryNamed } from '../src/models/registry.js';
import { BITS, LOTS, NEAR, STYLES, WILD, WORLDS, clear, emptyWorld, finish, found, growing, isSmall, isTrim, isWild, lieOf, liftAt, modelsOf, nearer, nextTask, placeFor, planOf, rise, roadClear, sharesOf, sitesOf, stepClear, styleOf, survey, towns, wide, workOf } from '../src/view/diorama.js';
import { isCenter } from '../src/view/centers.js';
import { EDGE, TOP, heightAt, rawAt } from '../src/view/dig.js';
import { worldOf } from '../src/view/sculpture/world.js';
import { unseen } from '../src/view/unseen.js';
import { seen } from '../src/view/tablet.js';
import { hash, themeFor } from '../src/view/themes.js';
import { MAPS, explore } from './levels.js';

// Two rooms and a hallway between them, as the player gets to know them: the first, then the hallway, then the second.
const PLACES = [['main', 'Dlvl:3'], ['main', 'Dlvl:14'], ['main', 'Dlvl:22'], ['mines', 'Dlvl:4'], ['sokoban', 'Dlvl:6'], ['knox', 'Fort Ludios'], ['gehennom', 'Dlvl:35'], ['quest', 'Home 1'], ['main', 'Astral Plane'], ['main', 'Fire'], ['main', 'Earth']];
const room = (x0, y0, x1, y1) => { const out = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.push([x, y, y === y0 || y === y1 ? 'S_hwall' : x === x0 || x === x1 ? 'S_vwall' : 'S_room']); return out; };
const FIRST = room(20, 6, 30, 12), HALL = Array.from({ length: 18 }, (_, i) => [[31 + i, 8, 'S_stone'], [31 + i, 9, 'S_corr'], [31 + i, 10, 'S_stone']]).flat(), SECOND = room(49, 4, 58, 11), LEVEL = [...FIRST, ...HALL, ...SECOND];
const mapOf = (list) => { const m = new Map(list.map(([x, y, sym, more]) => [y * COLS + x, { terrain: { sym }, thing: null, ...more }])); return (x, y) => (x < 0 || x >= COLS ? undefined : m.get(y * COLS + x)); };
const theme = themeFor('main', 'Dlvl:3'), inside = (w, x, y, more = 0) => Math.hypot(Math.max(0, Math.abs(x - w.x) - 0.5), Math.max(0, Math.abs(y - w.z) - 0.5)) < w.r + more;

// Lets a world grow the way crew.js does.
const kept = (w) => JSON.parse(JSON.stringify([[...w.plots.values()], [...w.roads.values()]]));
function grow(at, t = theme, game = 0, { world = emptyWorld(), land = survey(at) } = {}) { for (const _ of growing(world, land, t, game)); return world; }
const built = (world, t = theme, game = 0) => [...world.plots.values()].map((p) => workOf(p, t, game)), steps = (world) => [...world.roads.values()].flatMap((r) => r.steps), laid = (world) => [...world.roads.values()].filter((r) => !isWild(r)).flatMap((r) => r.steps);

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
      for (const step of laid(world)) { const [x, z] = step; r++; for (const [i, j] of list) expect(inside({ x, z, r: wide(step) }, i, j), `${step[3] || 'a path'} at ${x},${z}`).toBe(false); expect(heightAt(x, z, at)).toBeCloseTo(TOP, 1); } }
    expect(n).toBeGreaterThan(30); expect(r).toBeGreaterThan(60);
  });
  it('hides no floor behind it from the camera', () => { const at = mapOf(LEVEL), { floors } = found(at); for (let game = 0; game < 6; game++) for (const w of built(grow(at, theme, game), theme, game)) for (const [x, y] of floors) if (y < w.z && Math.abs(x - w.x) < w.r) expect((w.z - y - 0.5) * 1.02).toBeGreaterThanOrEqual(TOP + w.tall - 1e-6); });
  it('begins with homes, and has at most one wonder, once there is a town round it', () => {
    let wonders = 0, homes = 0, all = 0; for (let game = 0; game < 12; game++) { const mines = themeFor('mines', 'Dlvl:4'), plan = planOf(survey(mapOf(LEVEL), true), mines, game).sure, own = WORLDS.mines; expect(own.homes, `${game}`).toContain(plan.filter((c) => c.name !== own.wonder && !c.slot)[0].name); for (const c of plan) if (c.name === own.wonder) expect(c.need).toBeGreaterThanOrEqual(130);
      const w = [...finish(emptyWorld(), mapOf(LEVEL), mines, game).plots.values()], n = plan.filter((c) => c.name === own.wonder).length; expect(n).toBeLessThanOrEqual(1); wonders += n; all += w.length; homes += w.filter((p) => own.homes.includes(p.name)).length; } expect(wonders).toBeGreaterThan(5); expect(homes).toBeGreaterThan(all * 0.4);
  });
  it('is no plan of streets: buildings crowd together here and leave gaps there, and none of it is on a grid', () => {
    const near = []; for (let game = 0; game < 6; game++) { const all = built(finish(emptyWorld(), mapOf([...FIRST, ...HALL]), theme, game), theme, game); for (const w of all) { near.push(Math.min(...all.filter((o) => o !== w).map((o) => Math.hypot(o.x - w.x, o.z - w.z) - o.r - w.r))); expect(Math.abs(w.x * 2 - Math.round(w.x * 2)) + Math.abs(w.z * 2 - Math.round(w.z * 2))).toBeLessThan(1); } expect(new Set(all.map((w) => Math.round(w.z * 10))).size).toBeGreaterThan(all.length * 0.6); }
    expect(near.filter((d) => d < 1.2).length).toBeGreaterThan(near.length * 0.5); expect(near.filter((d) => d > 1.2).length).toBeGreaterThan(near.length * 0.03);
  });
  it('has a path from door to door, so that it is one world wherever there is clay enough for one', () => {
    let one = 0, all = 0; for (let game = 0; game < 8; game++) { const w = finish(emptyWorld(), mapOf([...FIRST, ...HALL]), theme, game), t = towns(w); expect(w.plots.size).toBeGreaterThan(3); one += Math.max(...t.map((l) => l.length)); all += w.plots.size; for (const r of w.roads.values()) { if (isWild(r)) continue; const path = r.steps.filter((p) => !p[3]), b = w.plots.get(r.b); if (path.length) expect(Math.hypot(path.at(-1)[0] - b.x, path.at(-1)[1] - b.z)).toBeLessThan(LOTS[b.name].r + 0.9); else expect(r.a).toBeNull(); } } expect(one).toBeGreaterThan(all * 0.4);
  });
  it('lays no path through a building, and puts nothing down on one', () => { for (let game = 0; game < 8; game++) { const w = grow(mapOf(LEVEL), theme, game), all = laid(w); for (const p of built(w)) for (const step of all) expect(Math.hypot(step[0] - p.x, step[1] - p.z), p.name).toBeGreaterThan(p.r + (step[3] ? wide(step) : 0) - 0.02); for (const a of all) if (a[3]) for (const b of all) if (a !== b) expect(Math.hypot(a[0] - b[0], a[1] - b[1]), `${a[3]} ${b[3]}`).toBeGreaterThan(wide(a)); } });
  it('is worked out from what is known and nothing else: the same whichever way it was found, and another in another game', () => {
    const late = kept(grow(mapOf(LEVEL), theme, 5)); expect(kept(grow(mapOf([...LEVEL].reverse()), theme, 5))).toEqual(late); expect(kept(grow(mapOf(LEVEL), theme, 6))).not.toEqual(late);
    const unseen = Array.from({ length: 30 }, (_, i) => [5 + i, 18, 'S_stone', { terrain: { sym: 'S_stone', unknown: true } }]); expect(kept(grow(mapOf([...LEVEL, ...unseen]), theme, 5))).toEqual(late);
  });
  it('begins nothing where the way seems to go on, nor far from anything that was found', () => {
    const end = [36, 9], list = [...FIRST, ...HALL.slice(0, 18)], at = mapOf(list); for (let game = 0; game < 12; game++) { const w = grow(at, theme, game); for (const p of built(w)) { expect(Math.hypot(p.x - end[0], p.z - end[1]), p.name).toBeGreaterThan(p.r + 1.9); expect(Math.min(...list.map(([x, y]) => Math.hypot(x - p.x, y - p.z)))).toBeLessThan(p.r + NEAR + 1); } for (const [x, z, , m] of steps(w)) if (!m) expect(Math.hypot(x - end[0], z - end[1])).toBeGreaterThan(1.4); }
  });
  it('leaves what is built already where it is, and goes on from there when more is found', () => {
    const all = [...explore(MAPS['11'], { cols: COLS })].length, world = emptyWorld(), t = themeFor('main', 'Dlvl:11'); let was = null, n = 0; for (const s of explore(MAPS['11'], { cols: COLS })) { if (++n === Math.floor(all * 0.7)) { grow(s.at, t, 5, { world }); was = new Map([...world.plots].map(([id, p]) => [id, { ...p }])); } else if (n === all) grow(s.at, t, 5, { world }); }
    expect(was.size).toBeGreaterThan(1); expect(world.plots.size).toBeGreaterThan(was.size); for (const [id, p] of was) expect(world.plots.get(id)).toMatchObject({ x: p.x, z: p.z, name: p.name });
  });
  it('leaves no clay bare once a level is known and the game is over, in any part of the dungeon', () => {
    const at = mapOf(LEVEL), land = survey(at, true); for (const [style, name] of [['main', 'Dlvl:3'], ['mines', 'Dlvl:4'], ['gehennom', 'Dlvl:35']]) {
      const t = themeFor(style, name), w = finish(emptyWorld(), at, t, 3), roads = [...w.roads.values()], { worn } = lieOf(w, land, t); expect(WILD[t.kind].length).toBeGreaterThan(3); 
      let bare = 0, all = 0; for (let k = 0; k < worn.length; k++) if (land.wild[k] > 0.3 && land.near[k] > 2) { const x = -2 + (k % 168) * 0.5, z = -1.6 + Math.floor(k / 168) * 0.5; all++; if (worn[k] < 0.3 && ![...w.plots.values()].some((p) => Math.hypot(p.x - x, p.z - z) < LOTS[p.name].r + 1) && !roads.some((r) => r.steps.some((s) => Math.hypot(s[0] - x, s[1] - z) < wide(s) + 0.8))) bare++; } expect(all).toBeGreaterThan(1000); expect(bare / all).toBeLessThan(0.03);
    }
  });
  it('keeps the wild land off every floor and out of the way of the camera', () => {
    const at = mapOf(LEVEL), { floors, walls } = found(at); let n = 0; for (const r of [...grow(at, theme, 2).roads.values()].filter(isWild)) for (const s of r.steps) { n++; expect(stepClear(r, s, { floors, walls }), s[3]).toBe(true); for (const [x, y] of floors) expect(inside({ x: s[0], z: s[1], r: wide(s) }, x, y, isTrim(r) ? 0.25 : 0.8), s[3]).toBe(false); } expect(n).toBeGreaterThan(50);
  });
  // A passage all round a piece of clay five wide and four deep, with a nook cut into it.
  const RING = []; for (let y = 5; y <= 12; y++) for (let x = 40; x <= 48; x++) { const way = x === 41 || x === 47 || y === 6 || y === 11, out = x < 41 || x > 47 || y < 6 || y > 11; RING.push([x, y, !out && (way || (x === 46 && y === 7)) ? 'S_corr' : 'S_stone']); }
  const within = (x, z) => x > 41.5 && x < 46.5 && z > 6.5 && z < 10.5;
  it('trims clay that is left over between what was found, up to its rim and hiding no floor', () => {
    const at = mapOf(RING), { floors, walls } = found(at); for (let game = 0; game < 6; game++) {
      const land = survey(at), world = grow(at, theme, game, { land }), things = [...world.roads.values()].filter(isTrim).flatMap((r) => r.steps).filter((t) => within(t[0], t[1])); expect(land.cuts.flatMap((c) => c.list).filter((q) => within(q % COLS, Math.floor(q / COLS)))).toHaveLength(19); expect(things.length, `${game}`).toBeGreaterThan(2);
      for (const t of things) { expect(stepClear({ a: 'trim', b: null }, t, { floors, walls }, at), t[3]).toBe(true); for (const [x, y] of floors) { expect(inside({ x: t[0], z: t[1], r: wide(t) }, x, y, 0.25), t[3]).toBe(false); if (y < t[1] && Math.abs(x - t[0]) < wide(t)) expect((t[1] - y - 0.5) * 1.02).toBeGreaterThanOrEqual(TOP + BITS[t[3]][2] * t[4] - 1e-6); } }
      const { worn } = lieOf(world, land, theme); for (let y = 7; y <= 10; y++) for (let x = 42; x <= 45; x++) expect(worn[Math.round((y + 1.6) / 0.5) * 168 + Math.round((x + 2) / 0.5)], `${x},${y}`).toBeGreaterThan(0.5);
    }
  });
  it('does not trim clay while something may still be hidden there, and frees the rim again if there is a way on after all', () => {
    const open = mapOf(RING.filter(([x, y]) => !(x === 44 && y === 9) && !(x === 43 && y === 10))); expect(survey(open).cuts.flatMap((c) => c.list).some((q) => [[44, 9], [43, 10]].some(([x, y]) => Math.abs(q % COLS - x) < 2 && Math.abs(Math.floor(q / COLS) - y) < 2))).toBe(false);
    const step = [43, 9.6, 0, 'scree', 0.62], r = { a: 'trim', b: null }, known = found(mapOf(RING)); expect(stepClear(r, step, known, mapOf(RING))).toBe(true); expect(stepClear(r, step, known, open)).toBe(false);
  });
  it('lets a town grow round what is there already: wild land and rails alike', () => {
    const mines = themeFor('mines', 'Dlvl:4'), w = finish(emptyWorld(), mapOf([...FIRST, ...HALL]), mines, 1), rails = [...w.roads.values()].filter((r) => r.a === 'rails'); expect(rails.length).toBeGreaterThan(0); for (const r of rails) { expect(r.steps.filter((s) => s[3] === 'cave')).toHaveLength(2); expect(r.steps.filter((s) => s[3] === 'track-cart')).toHaveLength(1); }
    finish(w, mapOf(LEVEL), mines, 1); for (const p of built(w, mines, 1)) for (const r of w.roads.values()) for (const s of r.steps) expect(Math.hypot(s[0] - p.x, s[1] - p.z), `${p.name} ${s[3]}`).toBeGreaterThan(p.r + (s[3] ? wide(s) : 0) - 0.05);
  });
  it('raises the ground gently: never by a floor, level under every building, and saying nothing about what is under it', () => {
    const at = mapOf(LEVEL), land = survey(at, true); for (const [style, name] of [['main', 'Dlvl:3'], ['mines', 'Dlvl:4']]) { const t = themeFor(style, name), w = finish(emptyWorld(), at, t, 3), { high } = lieOf(w, land, t); expect(Math.max(...high)).toBeGreaterThan(0.15); expect(Math.min(...high)).toBeLessThan(-0.05); expect(Math.max(...high)).toBeLessThan(0.7); expect(Math.min(...high)).toBeGreaterThan(-0.4);
      for (const [x, y, sym] of LEVEL) if (sym !== 'S_stone') for (const [a, b] of [[0, 0], [0.9, 0], [0, 0.9], [-0.9, -0.9]]) expect(Math.abs(liftAt(high, x + a, y + b))).toBeLessThan(0.02); for (const p of built(w, t, 3)) for (let a = 0; a < 6; a++) expect(Math.abs(liftAt(high, p.x + p.r * 0.9 * Math.cos(a), p.z + p.r * 0.9 * Math.sin(a)) - liftAt(high, p.x, p.z)), p.name).toBeLessThan(0.09); }
    expect(Math.max(...lieOf(emptyWorld(), land, theme).high)).toBe(0); expect(rise(12.3, 4.5, theme)).toBe(rise(12.3, 4.5, theme));
  });
  it('finds a clear place for a building that has to go, off the paths and away from the others', () => {
    const land = survey(mapOf(LEVEL)); let n = 0; for (let game = 0; game < 6; game++) { const world = grow(mapOf(FIRST), theme, game); for (const w of built(world, theme, game)) { const to = placeFor(w, land, world, { x: 25, z: 9 }, [{ x: w.x, z: w.z, r: w.r }]); if (!to) continue; n++; expect(clear(to.x, to.z, w.r, w.tall, land.known)).toBe(true); expect(Math.hypot(to.x - w.x, to.z - w.z)).toBeGreaterThan(2 * w.r); for (const o of built(world)) if (o.id !== w.id) expect(Math.hypot(to.x - o.x, to.z - o.z)).toBeGreaterThan(o.r + w.r + 0.4); for (const r of world.roads.values()) if (!isWild(r) && r.a !== w.id && r.b !== w.id) for (const s of r.steps) expect(Math.hypot(s[0] - to.x, s[1] - to.z)).toBeGreaterThan(w.r + wide(s)); } } expect(n).toBeGreaterThan(5); expect(roadClear(25, 9, land.known)).toBe(false);
  });
  it('builds each level in one of three styles, and all three turn up', () => { const all = new Set(); for (let n = 1; n < 30; n++) all.add(styleOf(themeFor('main', `Dlvl:${n}`), 7)); expect([...all].sort()).toEqual([0, 1, 2]); });
  it('is kept with the game, and a game from before there was one still loads', () => {
    const at = mapOf(LEVEL), world = grow(at, theme, 5), a = new Atlas(); Object.assign(a.builtOn(3), world); a.builtOn(5); const b = new Atlas(JSON.parse(JSON.stringify(a.save()))); expect(b.builtOn(3)).toEqual(world); expect(kept(grow(at, theme, 5, { world: b.builtOn(3) }))).toEqual(kept(grow(at, theme, 5, { world }))); expect(b.builtOn(5).plots.size).toBe(0); expect(a.save().built).toHaveLength(1);
    const { built: _, ...old } = a.save(); expect(new Atlas(old).builtOn(3).plots.size).toBe(0); expect(a.builtOn(undefined)).toBeNull();
  });
});

// The player makes it come up by exploring: the more of the land round a place they have explored, the more of what belongs there is to be seen.
describe('how much of it there is by now', () => {
  const cell = (x, y) => y * COLS + x, blankly = (v) => new Uint8Array(COLS * ROWS).fill(v);
  it('is all of it round what has been gone all round, however wide that is, and none where the way on may be', () => {
    const known = blankly(1); for (let x = 1; x < COLS; x++) known[cell(x, 5)] = 2; for (const v of sharesOf(known)) expect(v).toBe(1);
    known[cell(40, 15)] = 0; const share = sharesOf(known); expect(share[cell(40, 15)]).toBe(0); expect(share[cell(40, 5)]).toBe(1); expect(share[cell(40, 14)]).toBeLessThan(share[cell(40, 8)]); expect(share[cell(40, 2)]).toBe(1);
  });
  it('spreads out from where the player has been: clay nobody can get into has less of it with every step away', () => {
    const known = blankly(0); for (let y = 0; y < ROWS; y++) for (let x = 10; x <= 24; x++) known[cell(x, y)] = x === 10 ? 2 : 1; const share = sharesOf(known); for (let x = 11; x <= 25; x++) expect(share[cell(x, 10)], `${x}`).toBeLessThan(share[cell(x - 1, 10)]); expect(share[cell(11, 10)]).toBeGreaterThan(0.85); expect(share[cell(24, 10)]).toBeLessThan(0.15);
    // The same where something may still be hidden, but less of it.
    const loose = known.slice(), sure = known.slice(); for (let y = 0; y < ROWS; y++) for (let x = 11; x <= 24; x++) sure[cell(x, y)] = 0; const some = sharesOf(sure, loose); for (const x of [12, 16, 20]) { expect(some[cell(x, 10)]).toBeGreaterThan(0); expect(some[cell(x, 10)]).toBeLessThan(share[cell(x, 10)]); }
  });
  it('has more of it along the way the player walked, none where the way on may be, and is whole all the same where it was whole', () => {
    const share = new Float32Array(COLS * ROWS).fill(0.2); share[cell(41, 10)] = 0; share[cell(39, 10)] = 1; const by = nearer({ share }, [cell(40, 10)]).share; expect(by[cell(41, 10)]).toBe(0); expect(by[cell(39, 10)]).toBe(1); expect(by[cell(40, 12)]).toBeGreaterThan(0.6); expect(by[cell(40, 14)]).toBeLessThan(by[cell(40, 12)]); expect(by[cell(40, 14)]).toBeGreaterThan(0.2); expect(by[cell(60, 10)]).toBeCloseTo(0.2, 5); expect(share[cell(40, 12)]).toBeCloseTo(0.2, 5);
  });
  it('takes nothing away that came up while the player explored but what is pressed together: hardly ever for a floor, and never for a building', () => {
    const t = themeFor('main', 'Dlvl:3'), world = emptyWorld(), walked = new Set(); let gone = 0, pushed = 0, n = 0;
    const small = () => [...world.roads.values()].flatMap((r) => r.steps.filter((q) => isSmall(r, q)));
    for (const s of explore(MAPS['3'], { cols: COLS })) {
      if (n++ > 200) break; walked.add(cell(s.x, s.y)); const land = nearer(survey(s.at), walked), was = small().length; for (const r of world.roads.values()) r.steps = r.steps.filter((q) => stepClear(r, q, land.real, s.at)); for (const p of [...world.plots.values()]) { const w = workOf(p, t); if (!clear(p.x, p.z, w.r, w.tall, land.real)) world.plots.delete(p.id); }
      const left = small(); gone += was - left.length; grow(s.at, t, 0, { world, land }); const now = new Set([...small(), ...[...world.roads.values()].flatMap((r) => r.from || [])]); pushed += left.filter((q) => !now.has(q)).length;
    }
    expect(pushed).toBe(0); expect(small().length).toBeGreaterThan(60); expect(gone).toBeLessThan(small().length * 0.05); expect(world.plots.size).toBeGreaterThan(5);
  }, 30000);
  it('builds only where all that lies round it is known, or where hardly any way on ever goes: a good way from every place where nobody has looked', () => {
    let built_ = 0, early = 0; for (const name of ['8', '11']) { const t = themeFor('main', `Dlvl:${name}`), world = emptyWorld(), had = new Set(); let n = 0; for (const s of explore(MAPS[name], { cols: COLS })) {
      if (n++ % 9) continue; const land = survey(s.at); grow(s.at, t, 0, { world, land }); for (const p of world.plots.values()) { if (had.has(p.id)) continue; had.add(p.id); if (isCenter(p.name)) continue; built_++; const q = cell(Math.max(1, Math.round(p.x)), Math.max(0, Math.min(ROWS - 1, Math.round(p.z)))), { next } = unseen(s.at); if (land.own[q] < 0.9) { early++; expect(next[q], p.name).toBeGreaterThanOrEqual(14); expect(land.own[q], p.name).toBeGreaterThanOrEqual(0.2); } }
    } } expect(built_).toBeGreaterThan(20); expect(early).toBeGreaterThan(4);
  }, 30000);
  it('has the more to show at once the larger the room is that was found', () => {
    const t = themeFor('main', 'Dlvl:13'), world = emptyWorld(), had = new Set(), rooms = [], halls = []; for (const s of explore(MAPS['13'], { cols: COLS })) { grow(s.at, t, 0, { world, land: survey(s.at) }); let more = 0; for (const q of steps(world)) if (!had.has(q)) { had.add(q); if (q[3]) more++; } if (s.fresh > 30) rooms.push(more); else if (s.fresh && s.fresh < 3) halls.push(more); if (rooms.length && halls.length > 40) break; }
    expect(Math.max(...rooms)).toBeGreaterThan(8); expect(halls.reduce((a, b) => a + b, 0) / halls.length).toBeLessThan(3);
  }, 30000);
  it('does not come up all over the level from the start, even if there seems to be no way out of the first room', () => {
    const { share, open } = survey(mapOf(FIRST)); expect(open).toBe(true); expect(share[cell(32, 9)]).toBeGreaterThan(share[cell(36, 9)]); expect(share[cell(60, 9)]).toBe(0); for (const p of steps(grow(mapOf(FIRST), theme, 2))) expect(p[0]).toBeLessThan(45);
  });
  for (const [how, dark] of [['lit', () => false], ['dim', (x, y) => hash(Math.floor(x / 14), Math.floor(y / 7), 5) < 0.5]]) it(`grows with what has been explored and is whole in the end, on ${how} levels, and hardly any of it has to go again`, () => {
    for (const name of how === 'lit' ? ['3'] : ['8']) {
      const t = themeFor('main', `Dlvl:${name}`), world = emptyWorld(), all = [...explore(MAPS[name], { cols: COLS, dark })].length, curve = []; let n = 0, lost = 0, homes = 0, last;
      for (const s of explore(MAPS[name], { cols: COLS, dark })) { last = s; if (++n % 24 && n < all) continue; const real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, t); if (!clear(p.x, p.z, w.r, w.tall, real)) { homes++; world.plots.delete(p.id); } } for (const r of world.roads.values()) { const k = r.steps.length; r.steps = r.steps.filter((q) => stepClear(r, q, real, s.at)); lost += k - r.steps.length; } grow(s.at, t, 0, { world }); curve.push([n / all, steps(world).length]); }
      const whole = finish(emptyWorld(), last.at, t), by = (f) => curve.findLast((c) => c[0] <= f)[1] / steps(whole).length; expect(by(0.3), name).toBeGreaterThan(0.05); expect(by(0.3), name).toBeLessThan(0.6); expect(by(0.6), name).toBeGreaterThan(by(0.3)); expect(by(0.8), name).toBeGreaterThan(0.3); expect(by(0.8), name).toBeLessThan(0.97); expect(by(1), name).toBeGreaterThan(0.93);
      expect(world.plots.size, name).toBeGreaterThanOrEqual(whole.plots.size * 0.75);      // a few find no place any more, for nothing makes way for them
      expect(homes, name).toBeLessThanOrEqual(1); expect(lost, name).toBeLessThan(steps(whole).length * 0.1);
    }
  }, 30000);
});

// A link keeps which squares were seen, by kind, and the game's number. That is enough to have the same towns again (sculpture/world.js).
describe('the world built again from what a link has', () => {
  it('takes every kind of square for the same as the game does', () => {
    const syms = [...new Set([...readFileSync(new URL('../engine/include/defsym.h', import.meta.url), 'utf8').matchAll(/\bS_[a-z_0-9]+/g)].map((m) => m[0]))]; expect(syms.length).toBeGreaterThan(80);
    for (const sym of syms) { const squares = new Uint8Array(COLS * ROWS); squares[9 * COLS + 9] = KINDS.indexOf(kindOf(sym)); expect(found(seen(squares)), sym).toEqual(found((x, y) => (x === 9 && y === 9 ? { terrain: { sym } } : undefined))); }
  });
  it('has nearly every building the player saw, where they saw it, and is the same every time', () => {
    for (const name of ['town', '3']) {
      const t = themeFor(name === 'town' ? 'mines' : 'main', `Dlvl:${+name || 7}`), game = 777, world = emptyWorld(); let last, n = 0;
      for (const s of explore(MAPS[name], { cols: COLS })) {
        last = s; n++; if (n % 12) continue; const real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, t, game); if (clear(p.x, p.z, w.r, w.tall, real)) continue; world.plots.delete(p.id); for (const r of [...world.roads.values()]) if (r.a === p.id || r.b === p.id) world.roads.delete(r.id); }
        grow(s.at, t, game, { world });
      }
      const squares = Uint8Array.from({ length: COLS * ROWS }, (_, i) => { const c = last.at(i % COLS, Math.floor(i / COLS)); return c && !c.terrain.unknown ? KINDS.indexOf(kindOf(c.terrain.sym)) : 0; }), again = () => worldOf({ squares, items: null, world: { kind: t.kind, seed: t.seed, game } }), { plots } = again();
      const saw = [...world.plots.values()]; expect(saw.length, name).toBeGreaterThan(10); expect(saw.filter((p) => plots.some((q) => q.name === p.name && Math.hypot(q.x - p.x, q.z - p.z) < 1)).length / saw.length, name).toBeGreaterThan(0.85); expect(again()).toEqual(again());
    }
  }, 60000);
});
