// The columns, the stair and the tower of a level: on the slab while it is played, and in the sculpture afterwards. No browser is needed.
import * as K from 'claymation/kit';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { COLS } from '../src/protocol.js';
import { dungeonOf } from '../src/game/whole.js';
import { landmark } from '../src/models/form/landmark.js';
import { sceneryNamed } from '../src/models/registry.js';
import { BEGUN, CENTERS, DONE, SPREAD, centersOf, isCenter, partsBy, postsBy, stageOf } from '../src/view/centers.js';
import { theirs } from '../src/view/claim.js';
import { LOTS, STYLES, WORLDS, centersAt, cityOf, clear, dueOn, emptyWorld, finish, found, growing, modelsOf, planOf, sitesOf, styleOf, survey, workOf } from '../src/view/diorama.js';
import { HIGH, SQUARE } from '../src/view/sculpture/measures.js';
import { layoutOf } from '../src/view/sculpture/layout.js';
import { jobOf } from '../src/view/sculpture/storey.js';
import { worldOf } from '../src/view/sculpture/world.js';
import { seenWith } from '../src/view/tablet.js';
import { themeFor } from '../src/view/themes.js';
import { GAMES, dungeon } from './dungeon.js';
import { MAPS, explore } from './levels.js';

const KIND = Object.keys(WORLDS), theme = themeFor('main', 'Dlvl:5'), walk = (name) => [...explore(MAPS[name], { cols: COLS })], walked = (name, n) => { let last; for (const s of explore(MAPS[name], { cols: COLS })) { last = s; if (!--n) break; } return last; }, g = dungeon(GAMES.middle), laid = layoutOf(dungeonOf(g), g.atlas, 991), rooms = laid.storeys.filter((s) => !s.raw && s.world);
const boxOf = (model) => { const o = sceneryNamed(model).make(K), v = new THREE.Vector3(), b = { far: 0, low: 9, high: -9 }; o.updateMatrixWorld(true); o.traverse((m) => { const a = m.isMesh && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); b.far = Math.max(b.far, Math.hypot(v.x, v.z)); b.low = Math.min(b.low, v.y); b.high = Math.max(b.high, v.y); } }); return b; };

describe('the models', () => {
  it('are there for every kind of place, in each way it is built, and are all asked for before they are needed', () => {
    for (const kind of KIND) for (const [style] of STYLES[kind].entries()) { const asked = new Set(modelsOf({ kind }, style, 7)); for (const name of Object.keys(CENTERS)) for (const { model } of partsBy(name, kind, style, 7)) { expect(landmark(model), model).toBeTruthy(); expect(sceneryNamed(model)).toBe(landmark(model)); expect(asked.has(model), model).toBe(true); } }
    expect(landmark('center:column:mines:0:4')).toBe(undefined); expect(landmark('center:column:nowhere:0:0')).toBe(undefined); expect(landmark('hut-red')).toBe(undefined);
  });
  it.each(KIND)('of the %s stand in the room that is kept for them, and every part rests on the one below', (kind) => {
    for (const [name, style] of [['column', 0], ['column', 1], ['column', 2], ['winding', 0], ['bastion', 0]]) {
      const { r, tall } = CENTERS[name]; let on = null; for (const { model, y, big } of partsBy(name, kind, style, 31)) { const b = boxOf(model); expect(b.far * big, model).toBeLessThanOrEqual(r + 0.011); expect(y + b.high * big, model).toBeLessThanOrEqual(tall + 0.011); if (on !== null) { expect(y + b.low * big, `${model} is in the air`).toBeLessThan(on + 0.05); } on = y + b.high * big; }
    }
  }, 60000);
});

describe('on the slab', () => {
  it('there is one of each at the most, off every floor and in front of none, and always the same ones', () => {
    for (const name of ['town', '3', '5'].filter((n) => MAPS[n])) for (const game of [0, 7, 991]) {
      const s = walk(name).at(-1), t = themeFor(name === 'town' ? 'mines' : 'main', `Dlvl:${+name || 7}`), list = centersAt(s.at, t, game), real = found(s.at); expect(list).toEqual(centersAt(s.at, t, game));
      expect(list.filter((c) => /winding/.test(c.name)).length).toBeLessThanOrEqual(1); expect(list.filter((c) => /bastion/.test(c.name)).length).toBeLessThanOrEqual(1); expect(list.filter((c) => /column/.test(c.name)).length).toBeLessThanOrEqual(5); for (const a of list) for (const b of list) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(SPREAD); for (const c of list) expect(clear(c.x, c.z, LOTS[c.name].r, LOTS[c.name].tall, real), `${name} ${c.name}`).toBe(true);
    }
  });
  it('nearly every level has some of them, and most have all three sorts', () => {
    const has = [...new Map(rooms.map((s) => [s.level, s])).values()].map((s) => new Set(centersAt(seenWith(s.whole || s.squares, s.items), s.world, 991).map((c) => CENTERS[c.name].what)));
    expect(has.filter((h) => h.size).length / has.length).toBeGreaterThan(0.9); expect(has.filter((h) => h.size === 3).length / has.length).toBeGreaterThan(0.5);
  }, 60000);
  it('they come up part by part as what lies round them is explored, and are whole only once all of that is known', () => {
    for (const name of Object.keys(CENTERS)) { const all = partsBy(name, 'mines', 0).length - 1, steps = new Set(); let was = -1; for (let n = 0; n <= 100; n++) { const s = stageOf({ name }, n / 100); expect(s).toBeGreaterThanOrEqual(was); was = s; steps.add(s); } expect([...steps]).toEqual(Array.from({ length: all + 2 }, (_, i) => i - 1)); expect(stageOf({ name }, BEGUN - 0.01)).toBe(-1); expect(stageOf({ name }, BEGUN)).toBe(0); expect(stageOf({ name }, DONE - 0.02)).toBeLessThan(all); expect(stageOf({ name }, 1)).toBe(all); }
  });
  it('one goes on when more is known round it, never loses a part, and there is never a second one of it', () => {
    let stood = 0; for (const name of ['8', '6']) { const t = themeFor('main', `Dlvl:${name}`), world = emptyWorld(), had = new Map(); let n = 0; for (const s of walk(name)) {
      if (n++ % 6) continue; const land = survey(s.at), real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, t); if (!clear(p.x, p.z, w.r, w.tall, real)) { world.plots.delete(p.id); had.delete(p.id); } } for (const _ of growing(world, land, t));
      const all = [...world.plots.values()].filter((p) => isCenter(p.name)); for (const p of all) { expect(p.n).toBeGreaterThanOrEqual(had.get(p.id) ?? 0); had.set(p.id, p.n); expect(p.n).toBeGreaterThanOrEqual(dueOn(p, t, 0, land)); } stood = Math.max(stood, all.length); for (const what of ['stair', 'tower']) expect(all.filter((p) => CENTERS[p.name].what === what).length).toBeLessThanOrEqual(1); expect(all.filter((p) => CENTERS[p.name].what === 'column').length).toBeLessThanOrEqual(5);
      if (n % 5 === 0 && all.length) { all[0].n = 0; for (const _ of growing(world, land, t)); expect(all[0].n).toBe(had.get(all[0].id)); }      // one that was only begun goes on
    } } expect(stood).toBeGreaterThan(3);
  }, 60000);
  it('there is a great one, as large as a room, on most levels by the time most of it is explored, and it begins long before all of it is', () => {
    let levels = 0, early = 0, late = 0; for (const name of Object.keys(MAPS).filter((n) => n !== 'town')) for (const game of [101, 303]) {
      const t = themeFor('main', `Dlvl:${name}`), all = walk(name), world = emptyWorld(), great = () => [...world.plots.values()].some((p) => /great/.test(p.name)); levels++; let sooner = false;
      for (const part of [0.3, 0.45, 0.6, 0.75, 1]) { const s = walked(name, Math.max(1, Math.floor(all.length * part))), real = found(s.at); for (const p of [...world.plots.values()]) { const w = workOf(p, t, game); if (!clear(p.x, p.z, w.r, w.tall, real)) world.plots.delete(p.id); } for (const _ of growing(world, survey(s.at, false, s), t, game)); if (part <= 0.75) sooner ||= great(); }
      if (sooner) early++; if (great()) late++;
    } expect(LOTS['bastion-great'].r * 2).toBeGreaterThan(4.5); expect(early / levels).toBeGreaterThan(0.25); expect(late / levels).toBeGreaterThan(0.6);
  }, 60000);
  it('they stay whatever class has come, and there are seven places for them on every slab', () => {
    for (const name of Object.keys(CENTERS)) { expect(isCenter(name)).toBe(true); expect(theirs(name, 'mines', 'wizard', 0.5)).toBe(null); } expect(isCenter('hut-red')).toBe(false);
    for (const t of [theme, themeFor('mines', 'Dlvl:4')]) { const list = centersOf(t.seed, cityOf(t, 7)), slots = (l) => [...new Set(l.map((c) => c.slot))].sort(); expect(slots(list)).toHaveLength(7); expect(slots(list)).toEqual(expect.arrayContaining(['stair', 'tower'])); expect(slots(sitesOf(t, 7).filter((c) => c.slot))).toHaveLength(7); }
  });
});

describe('in the sculpture', () => {
  it("has them where they stood in the player's own game, wherever that was, and one of each all the same", () => {
    const s = rooms.find((r) => !r.half && centersAt(seenWith(r.squares, r.items), r.world, r.world.game).length > 3), at = seenWith(s.squares, s.items), usual = centersAt(at, s.world, s.world.game), land = found(at); let moved = null;
    for (const c of usual) for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2], [3, 0], [-3, 0]]) { const o = { ...c, x: c.x + dx, z: c.z + dz }; if (!moved && clear(o.x, o.z, LOTS[o.name].r, LOTS[o.name].tall, land)) moved = o; }
    expect(moved).toBeTruthy(); const world = { ...s.world, stood: [moved] }, has = worldOf({ squares: s.squares, items: s.items, world }).plots.filter((p) => isCenter(p.name)); expect(has.some((p) => p.x === moved.x && p.z === moved.z && p.name === moved.name)).toBe(true); expect(centersAt(at, s.world, s.world.game, [moved])).toContainEqual({ name: moved.name, x: moved.x, z: moved.z, turn: moved.turn });
    for (const what of ['stair', 'tower']) expect(has.filter((p) => CENTERS[p.name].what === what).length).toBeLessThanOrEqual(1); expect(has.filter((p) => CENTERS[p.name].what === 'column').length).toBeLessThanOrEqual(5);
    const off = found(at).floors[0], gone = worldOf({ squares: s.squares, items: s.items, world: { ...s.world, stood: [{ ...moved, x: off[0], z: off[1] }] } }).plots; expect(gone.some((p) => p.x === off[0] && p.z === off[1])).toBe(false);      // not on a floor that was found since
  }, 60000);
  it('a level has the very same ones, as far as they had come', () => {
    for (const s of rooms.filter((r) => !r.half).slice(0, 4)) {
      const at = seenWith(s.squares, s.items), world = finish(emptyWorld(), at, s.world, s.world.game), stood = centersAt(at, s.world, s.world.game), plots = [...world.plots.values()].filter((p) => isCenter(p.name)), land = survey(at, true); expect(plots.length).toBeGreaterThan(0); expect(plots.length).toBeLessThanOrEqual(stood.length);
      for (const p of plots) { expect(stood.some((c) => c.name === p.name && c.x === p.x && c.z === p.z), p.name).toBe(true); expect(p.n).toBe(dueOn(p, s.world, s.world.game, land)); } const job = jobOf(laid, s); expect(worldOf(job).plots.filter((p) => isCenter(p.name)).length).toBe(plots.length);
    }
  }, 60000);
  it('the roofs rest on the columns of play, which stand where they stood', () => {
    const posts = rooms.flatMap((s) => (s.posts || []).map((p) => [s, p])), own = posts.filter(([, p]) => p.own); expect(own.length / posts.length).toBeGreaterThan(0.6); for (const s of rooms) if (s.posts?.length) expect(s.posts.length).toBe(s.posts.filter((p) => p.own).length >= 2 ? s.posts.length : s.posts.some((p) => p.own) ? 2 : 3);
    for (const [s, p] of own) if (!s.half) { const c = centersAt(seenWith(s.squares, s.items), s.world, s.world.game).filter((o) => CENTERS[o.name].what === 'column'); expect(c.some((o) => Math.abs((o.x - 39.5) * SQUARE - p.x) < 1e-6)).toBe(true); expect(Math.abs(p.x)).toBeLessThan(s.wide); expect(p.free).toBeGreaterThan(0); }
    expect(CENTERS.column.tall * SQUARE).toBeLessThan(HIGH);
  }, 60000);
  it('a post takes the nearest column nobody has, and one that never stood in play is only put where there are fewer than two', () => {
    const [a, b, ...none] = postsBy([{ x: -1.5, z: 0 }, { x: 0, z: 0 }, { x: 3, z: 0 }], [{ x: -0.6, z: 0.2, free: 0.1 }, { x: -1.4, z: 0, free: 0.2 }]); expect(a).toMatchObject({ x: -1.4, own: true }); expect(b).toMatchObject({ x: -0.6, own: true }); expect(none).toEqual([]);
    const bare = [{ x: -1.5, z: 0 }, { x: 0, z: 0 }, { x: 1.5, z: 0 }]; expect(postsBy(bare, [])).toEqual(bare); expect(postsBy(bare, [{ x: -1.3, z: 0, free: 0.1 }])).toEqual([{ x: -1.3, z: 0, free: 0.1, own: true }, bare[2]]); expect(styleOf(theme, 7)).toBeLessThan(3);
  });
});
