// Glaze in the finished diorama: only on what was a liquid, and on the hero who got away. Everything else there is matt.
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { dungeon } from './dungeon.js';
import { earned } from '../src/game/earned.js';
import { KINDS } from '../src/game/atlas.js';
import { COLS, ROWS } from '../src/protocol.js';
import { glazed, fired } from '../src/view/sculpture/cave.js';
import { WHY, bisque, dip, isWet, kiln } from '../src/view/sculpture/glaze.js';
import { FINE, floor } from '../src/view/sculpture/storey.js';
import { Dough } from '../src/view/sculpture/dough.js';
import { lighter } from '../src/view/sculpture/town.js';
import { furnish, modelsOf } from '../src/view/sculpture/room/furnish.js';
import { planOf, shapeOf } from '../src/view/sculpture/room/plan.js';
import { Bench } from '../src/view/sculpture/room/tools.js';
import { looksOf } from '../src/view/sculpture/room/types.js';
import { themeFor } from '../src/view/themes.js';

const kept = vi.hoisted(() => new Map());
vi.mock('../src/models/shelf.js', async () => { const { build, modelKey } = await import('../src/models/registry.js'), get = (spec) => { const k = modelKey(spec); if (!kept.has(k)) kept.set(k, build(spec)); return kept.get(k); }; return { get, want: async (spec) => get(spec), busy: () => 0, keyOf: modelKey }; });
vi.mock('../src/view/plaque.js', () => ({ plaque: (_, w, h) => new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.02), new THREE.MeshBasicMaterial()) }));
const { want } = await import('../src/models/shelf.js'), { build } = await import('../src/models/registry.js');

const page = (...lines) => ({ lines }), item = (text, cls, name = cls) => ({ key: 'a', text, thing: { kind: 'object', name, cls, color: 7 } });
async function room(how, foes = ['red dragon', 'blue dragon', 'newt', 'floating eye'], more = {}) {
  const g = dungeon({ main: 6, seed: 7 }), m = { text: ['Goodbye Clay the Samurai...', '', 'You went with 91234 points,', 'and 4000 pieces of gold, after 4321 moves.', `You were level 9 with a maximum of 61 hit points when you ${how}.`], events: [], pages: [...g.m.pages, { items: [item('a blessed long sword (weapon in right hand)', 'weapon', 'long sword'), item('3 rubies', 'gem', 'ruby')] }, page('Voluntary challenges:', '', 'Achievements:', ' You completed Sokoban.', ' You completed the Gnomish Mines.'), page('Vanquished creatures:', '', ...foes.map((f, i) => `  ${i + 2} ${f}s`))] };
  const won = earned({ m, atlas: g.atlas, who: { name: 'samurai', letter: '@', color: 15 }, ...more }), plan = planOf(won), shape = shapeOf(plan), looks = looksOf(plan), specs = modelsOf(won, plan), models = {}; for (const [k, s] of specs) models[k] = await want(s); const b = new Bench(new THREE.Group(), models); b.specs = specs; furnish(b, { won, plan, shape, looks }); b.bake();
  const shines = [], matt = []; b.root.traverse((o) => { if (o.isMesh) for (const q of [o.material].flat()) (isWet(q) || q.roughness < 0.6 ? shines : matt).push(q); }); return { shines, matt };
}

describe('glaze', () => {
  it('is for a liquid or the survivor, and for nothing else', () => { const m = new THREE.MeshPhysicalMaterial(); for (const why of WHY) expect(isWet(dip(m.clone(), why))).toBe(true); for (const why of ['gold', 'pretty', undefined]) expect(() => dip(m, why)).toThrow(/liquid or the survivor/); });
  it('comes off everything else in the kiln, and with it whatever glowed', () => { const m = bisque(new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 1, emissive: 0xff0000, emissiveIntensity: 2 })); expect([m.clearcoat, m.emissiveIntensity]).toEqual([0, 0]); expect(m.roughness).toBeGreaterThan(0.7); expect(isWet(fired())).toBe(false); expect(glazed().userData.glaze).toBe('liquid'); });
  it('stays on what was wet in the game', () => { const pond = build({ kind: 'scenery', name: 'pond-blue' }), l = []; pond.traverse((o) => { if (o.isMesh) l.push(kiln(o.material)); }); expect(l.filter(isWet).length).toBe(1); expect(l.length).toBeGreaterThan(1); });
  it('is on the hero who got away, and on nobody who did not', async () => {
    const away = await room('escaped'), dead = await room('died'); expect(away.shines.some((m) => m.userData.glaze === 'survivor')).toBe(true); expect(dead.shines.some((m) => m.userData.glaze === 'survivor')).toBe(false);
    for (const { shines, matt } of [away, dead]) { for (const m of shines) expect(WHY).toContain(m.userData.glaze); expect(matt.length).toBeGreaterThan(5); }
  }, 60000);
  it('is on all the water there is in the towns, and only there', () => {
    for (const name of ['well', 'cure-spring', 'dojo-pond', 'grace-cloister', 'pond-square', 'pond-blue', 'lava', 'volcano']) { const g = lighter(build({ kind: 'scenery', name }), 17, false); expect(g.groups.map((q) => q.materialIndex), name).toEqual([0, 1]); expect(g.groups[1].count, name).toBeGreaterThan(20); }
    for (const name of ['mound', 'hut-red', 'great-hive', 'boulders']) expect(lighter(build({ kind: 'scenery', name }), 17, false).groups.length, name).toBe(0);
  }, 60000);
  it('fills the squares of a slab that were under water, and leaves its clay alone', () => {
    const squares = new Uint8Array(COLS * ROWS), put = (kind, x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) squares[y * COLS + x] = KINDS.indexOf(kind); }; put('floor', 20, 5, 12, 8); const cut = () => { const out = new Dough(), wet = new Dough(); floor(out, wet, { squares, theme: themeFor('main', 'Dlvl:2'), F: 0, wide: 4.1, near: new Float32Array(COLS * ROWS).fill(0), doors: [], lanes: [], i: 0, posts: [] }, FINE[1]); return [out.done([]), wet.done([])]; };
    expect(cut()[1].index.length).toBe(0); put('water', 24, 7, 4, 3); const [clay, water] = cut(); expect(water.index.length).toBeGreaterThan(20); expect(clay.index.length).toBeGreaterThan(1000);
    const n = COLS / 2, box = [1e9, -1e9]; for (let i = 0; i < water.position.length; i += 3) { box[0] = Math.min(box[0], water.position[i]); box[1] = Math.max(box[1], water.position[i]); } expect(box[0]).toBeGreaterThan((23.4 - n) * 0.1); expect(box[1]).toBeLessThan((28.6 - n) * 0.1);
  });
});
