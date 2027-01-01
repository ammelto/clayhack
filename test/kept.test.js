// The small dioramas of the games that are over: whoever it was, on a piece of their own land, with what their class builds. All of it stands on something, it fits on a board, and it is the same each time.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ROLES } from '../src/game/roles.js';
import { build, propNamed, sceneryNamed } from '../src/models/registry.js';
import { HALLS } from '../src/view/sculpture/halls/index.js';
import { HOLDS, SIZES } from '../src/view/holds.js';
import { LAND, LANDS, known, longOf, partsOf, plotOf, seedOf, sorted } from '../src/view/kept.js';
import { dioramaOf, pieceOf } from '../src/view/pieces.js';
import { isWet } from '../src/view/sculpture/glaze.js';

const game = (who, fate, xl, floors, more) => ({ who, fate, xl, step: 1, kin: { race: 'human', gender: 'female', align: 'neutral' }, ...(floors !== undefined && { floors }), ...more }), LENGTHS = [1, 7, 16, 30];
const all = ROLES.flatMap((r, i) => LENGTHS.map((floors, n) => game(r.model, ['burst', 'cracked', 'glazed'][(i + n) % 3], [1, 6, 12, 20][n], floors)));
const radius = ({ name, size }) => (SIZES[name]?.[0] ?? 0.5) * size;

describe('the small dioramas', () => {
  it('have the land of their class, as the finished sculpture has it', () => { for (const r of ROLES) { const { rock, top } = HALLS[r.model].land; expect(LANDS[r.model], r.model).toEqual([rock, top]); for (let n = 1; n <= LAND.shapes; n++) expect(propNamed(`land-${r.model}-${n}`)).toBeTruthy(); } });
  it('have more on them the longer the game was, up to the great building, and are no wider than a board has room for', () => {
    expect(LENGTHS.map((floors) => longOf({ floors, xl: 1 }))).toEqual([0, 1, 2, 3]); expect([1, 6, 12, 20].map((xl) => longOf({ xl }))).toEqual([0, 1, 2, 3]); expect(longOf({})).toBe(0);
    for (const r of ROLES) { const own = HOLDS[r.model], plots = LENGTHS.map((floors) => plotOf(game(r.model, 'burst', 1, floors))); plots.forEach((p, n) => { expect(p.w).toBeLessThanOrEqual(2.1); expect(p.d).toBeLessThanOrEqual(1.4); if (n) expect(p.w).toBeGreaterThan(plots[n - 1].w); expect(p.built.length).toBe(n ? 2 : 1); for (const b of p.built) expect(sceneryNamed(b.name), b.name).toBeTruthy(); }); expect(own.homes).toContain(plots[0].built[0].name); expect([plots[2].built[0].name, plots[3].built[0].name]).toEqual([own.great, own.wonder]); }
  });
  it('leave room round whoever stands on them, and nothing hangs over the edge', () => {
    for (const g of all) { const { w, d, built, hero } = plotOf(g), what = `${g.who} ${g.floors}`, near = (x, z, r) => { expect(Math.abs(x) + r, what).toBeLessThan(w / 2 + 0.03); expect(Math.abs(z) + r * 0.9, what).toBeLessThan(d / 2 + 0.05); }; for (const b of built) near(b.x, b.z, radius(b)); near(hero.x, hero.z, 0.27); }
  });
  it('still work for a game from before floors were counted, or one of which hardly anything is known, and leave out a class there never was', () => { const old = { who: 'samurai', kin: {}, xl: 7, fate: 'burst', step: 2 }; expect(longOf(old)).toBe(1); expect(partsOf(old).length).toBe(4); expect(partsOf({ who: 'rogue', fate: 'cracked' }).length).toBe(3); expect(known([old, { who: 'nobody', fate: 'burst' }])).toEqual([old]); expect(known()).toEqual([]); });
  it('are the same each time, and not all alike', () => { for (const g of all) expect(plotOf({ ...g })).toEqual(plotOf(g)); const one = Array.from({ length: 30 }, (_, i) => game('knight', 'burst', 1 + (i % 4), 1 + (i % 7), { step: 1 + (i % 5) })); expect(new Set(one.map((g) => JSON.stringify([plotOf(g).land, plotOf(g).back, plotOf(g).built[0].name, plotOf(g).hero.x > 0]))).size).toBeGreaterThan(6); expect(seedOf(one[0])).not.toBe(seedOf(one[1])); });
  it('are set out with the newest first, the lost apart from the others, and no more than there is room for', () => { const list = [game('knight', 'burst', 1), game('monk', 'glazed', 9), game('rogue', 'cracked', 8), game('wizard', 'burst', 2)]; expect(sorted(list, 2, 1)).toEqual({ lost: [list[3], list[2]], won: [list[1]] }); expect(sorted([], 6, 3)).toEqual({ lost: [], won: [] }); });
  it('stand on the board and hold together, with the hero as the kiln left them, and only whoever got out alive is glazed', () => {
    for (const g of [game('valkyrie', 'burst', 2, 3), game('wizard', 'cracked', 8, 30), game('knight', 'glazed', 20, 30), game('ranger', 'cracked', 9, 7)]) {
      const o = dioramaOf(partsOf(g).map(build), g); o.updateMatrixWorld(true); const box = (p) => new THREE.Box3().setFromObject(p, true), b = box(o), { w, d } = plotOf(g), what = `${g.who} ${g.fate}`; expect(Math.abs(b.min.y), what).toBeLessThan(0.03); expect(b.max.y, what).toBeLessThan(1.5); expect(b.max.x - b.min.x, what).toBeLessThan(w + 0.15); expect(b.max.z - b.min.z, what).toBeLessThan(d + 0.15);
      for (const p of o.children.slice(1)) expect(Math.abs(box(p).min.y - LAND.high), what).toBeLessThan(0.05); let wet = 0; o.children.at(-1).traverse((m) => { if (m.isMesh && isWet(m.material)) wet++; }); expect(wet > 0, what).toBe(g.fate === 'glazed'); o.traverse((m) => { if (m.isMesh && m.material.emissiveIntensity && !isWet(m.material)) expect(m.material.emissiveIntensity, what).toBe(0); });
    }
  }, 60000);
  it('throw away only what was made for them', () => {
    for (const fate of ['burst', 'cracked', 'glazed']) { const g = game('healer', fate, 9), model = build(partsOf(g).at(-1)), had = new Set(); model.traverse((o) => { if (o.isMesh) had.add(o.geometry); }); const o = pieceOf(model, g, 1, 5), b = new THREE.Box3().setFromObject(o, true); expect(Math.abs(b.min.y), fate).toBeLessThan(0.03); if (fate === 'burst') expect(b.max.y).toBeLessThan(0.75); else expect(b.max.y).toBeCloseTo(1, 0); expect(o.userData.made.some((m) => had.has(m)), fate).toBe(false); expect(o.userData.made.length > 0, fate).toBe(fate !== 'glazed'); }
  }, 60000);
});
