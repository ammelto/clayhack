// What only one game has on the land of its sculpture (view/sculpture/lore.js), and the buildings nobody else has (models/form/bespoke.js).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { dungeonOf } from '../src/game/whole.js';
import { ITEMS } from '../src/game/atlas.js';
import { ROLES, bespoke, nameOf, reachOf, recipeOf } from '../src/models/form/bespoke.js';
import { build } from '../src/models/registry.js';
import { HOLDS } from '../src/view/holds.js';
import { ground } from '../src/view/sculpture/land.js';
import { HALLS } from '../src/view/sculpture/halls/index.js';
import { layoutOf } from '../src/view/sculpture/layout.js';
import { restOf } from '../src/view/sculpture/rest.js';
import { wildsOf } from '../src/view/sculpture/wilds.js';
import { GAMES, dungeon } from './dungeon.js';

const DEEDS = (l) => ({ glaze: [], scars: l % 3 ? [] : [{ x: 5, y: 5, how: l % 2 ? 'red' : 'yellow' }], firsts: Array.from({ length: l % 6 }, (_, i) => ({ x: 9 + i, y: 9, name: 'newt', letter: 'aDkZ'[i % 4], color: 3 })), taken: Array.from({ length: (l * 5) % 9 }, (_, i) => ({ x: 4 + i, y: 6, item: ITEMS.indexOf(['weapon', 'food', 'potion', 'coin'][i % 4]) })) });
const lay = (game, seed, { deeds = true, claim = 0 } = {}) => { const g = dungeon(GAMES[game]); g.atlas.deeds = { get: deeds ? DEEDS : () => null }; return layoutOf(dungeonOf(g), g.atlas, seed, claim ? { who: 'samurai', high: 8, front: 5.8, back: -6, wide: 5.6, deeds: claim, land: HALLS.samurai.land } : null); };
const one = lay('middle', 7), claimed = lay('middle', 7, { claim: 8 });

describe('the villages of a game', () => {
  it('are always the same for the same game, and others for another', () => { expect(lay('middle', 7).land.lore).toEqual(one.land.lore); expect(lay('middle', 8).land.lore).not.toEqual(one.land.lore); });
  it('change nothing about how the rest of it lies, so that an old link shows the land it always did', () => { const bare = lay('middle', 7, { deeds: false }), of = (l) => JSON.stringify([l.box, l.parts.map((p) => [p.x, p.y, p.z, p.turn, p.build]), l.land.ways, l.land.lakes, l.land.spots.map((s) => [s.x, s.z, s.w, s.d])]); expect(of(bare)).toBe(of(one)); });
  it('stand on dry ground, off the roads and the levels, and clear of each other', () => {
    for (const { land } of [one, claimed]) { const { things } = land.lore; expect(things.filter((o) => o.own).length).toBeGreaterThan(20); things.forEach((o, i) => { const g = ground(land, o.x, o.z); expect(g.wet, o.own || o.what).toBeFalsy(); expect(g.free).toBeGreaterThan(o.r - 0.05); if (g.road) expect(g.road.off).toBeGreaterThan(g.road.wide + o.r - 0.05); for (const q of things.slice(i + 1)) expect(Math.hypot(o.x - q.x, o.z - q.z), `${o.own || o.what || o.plot} ${q.own || q.what || q.plot}`).toBeGreaterThan(o.r + q.r); }); }
  });
  it('have a stone for each kind that was slain there first', () => { const none = lay('middle', 7, { deeds: false }).land.lore.things; expect(none.some((o) => o.plot === 'obelisk')).toBe(false); expect(one.land.lore.things.filter((o) => o.plot === 'obelisk').length).toBeGreaterThan(8); });
  it('are built as the class of the hero builds, where that has come to', () => { const own = claimed.land.lore.things.filter((o) => o.own); expect(own.every((o) => o.own.startsWith('own:samurai:') || o.own === HOLDS.samurai.great)).toBe(true); });
  it('are all set down, each once, on the ground it was planned for', () => { const all = restOf(one).filter((j) => j.what === 'hill').flatMap((j) => wildsOf(j)), own = all.filter((o) => o.plot?.as?.[0].startsWith('own:')); expect(own.length).toBe(one.land.lore.things.filter((o) => o.own).length); });
});
describe('a building that only one game has', () => {
  const KINDS = ['mines', 'cellar', 'garden', 'crypt', 'warren', 'deep', 'sokoban', 'ludios', 'gehennom', 'quest', ...Object.keys(HOLDS)];
  it('is said by its name alone', () => { for (const k of KINDS) for (const r of ROLES) { expect(recipeOf(nameOf(k, 7, r))).toEqual(recipeOf(nameOf(k, 7, r))); expect(bespoke(nameOf(k, 7, r)).tint).toBe(true); } expect(bespoke('hut-red')).toBeUndefined(); expect(bespoke('own:nowhere:7:a')).toBeUndefined(); });
  it('differs from game to game', () => { for (const k of KINDS) expect(new Set(Array.from({ length: 30 }, (_, g) => { const { walls, roof, hue, mark } = recipeOf(nameOf(k, g * 37 + 1, 'a')); return [walls, roof, hue, mark].join(); })).size, k).toBeGreaterThan(5); });
  it.each(KINDS.map((k, i) => [k, i]))('stands flat, and goes no farther out than is said: %s', (k, i) => { for (const role of ROLES.filter((_, n) => (n + i) % 2)) { const n = nameOf(k, 100 + i * 91, role), g = build({ kind: 'scenery', name: n }), v = new THREE.Vector3(); let r = 0, low = 9; g.updateMatrixWorld(true); g.traverse((o) => { const a = o.isMesh && o.geometry.attributes.position; if (a) for (let j = 0; j < a.count; j++) { v.fromBufferAttribute(a, j).applyMatrix4(o.matrixWorld); r = Math.max(r, Math.hypot(v.x, v.z)); low = Math.min(low, v.y); } }); expect(low, n).toBeGreaterThan(-0.08); expect(low, n).toBeLessThan(0.02); expect(r, `${n} ${JSON.stringify(recipeOf(n))}`).toBeLessThan(reachOf(n) + 0.03); } }, 60000);
});
