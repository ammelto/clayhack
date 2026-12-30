// The building of each class (view/sculpture/halls): that it can be made at every stage, that whatever is to stand on it has clay under it and air above, and that no two are alike; and how far its land spreads.
import { describe, expect, it } from 'vitest';
import { ROLES } from '../src/game/roles.js';
import { COURT, HALLS, SIGN, buildingOf } from '../src/view/sculpture/halls/index.js';
import { insideOf, placesOf } from '../src/view/sculpture/halls/places.js';
import { faceOf, gapOf, topOf } from '../src/view/sculpture/halls/raise.js';
import { claimOf, offOf, talesAt } from '../src/view/sculpture/scenes.js';

const ALL = ROLES.map((r) => [r.model]), STAGES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
describe('the buildings', () => {
  it('are one for every class NetHack has', () => { expect(Object.keys(HALLS).sort()).toEqual(ROLES.map((r) => r.model).sort()); expect(new Set(Object.values(HALLS).map((h) => h.title)).size).toBe(13); });
  it.each(ALL)('of the %s has clay under every place, and air above it', (who) => {
    for (const n of STAGES) { const b = buildingOf(who, n), said = `${who} ${n}`; expect(b.box.every(Number.isFinite), said).toBe(true); expect(b.courts.length, said).toBeGreaterThan(0); expect(b.sign, said).toBeTruthy(); expect(insideOf(b.courts[0])(...b.hero), said).toBeGreaterThan(0.6);
      for (const [x, y, z] of placesOf(b.all, b.ledges, { step: 0.35, high: 0.32 }).flat()) { const top = topOf(b.all, x, z, y + 0.12, y - 0.4); expect(top, said).not.toBeNull(); expect(Math.abs(top - y), said).toBeLessThan(0.12); expect(gapOf(b.all, x, y + 0.2, z), said).toBeGreaterThan(0); } }
  }, 60000);
  it.each(ALL)('of the %s has nothing before the name', (who) => { for (const n of [0, 1, 4, 8]) { const { all, sign: s } = buildingOf(who, n); for (let x = s.x - s.wide / 2; x <= s.x + s.wide / 2; x += 0.15) for (let y = 0.08; y < SIGN; y += 0.08) expect(faceOf(all, x, y, 9, 2) ?? 0, `${who} ${n}`).toBeLessThan(s.z + 0.012); } });
  it.each(ALL)('of the %s begins as a ruin and is highest when everything was won', (who) => { const high = STAGES.map((n) => buildingOf(who, n).box[4]); expect(high[0]).toBeLessThan(high[8] * 0.62); expect(high[1]).toBeLessThan(high[8]); expect(Math.max(...high)).toBeCloseTo(high[8], 5); });
  it('have thirteen outlines, no two of them alike', () => {
    const grid = ROLES.map(({ model }) => { const { all } = buildingOf(model, 6), out = []; for (let y = 0.3; y < 14; y += 0.5) for (let x = -7; x <= 7; x += 0.5) out.push(faceOf(all, x, y, 7, -9) !== null ? 1 : 0); return out; });
    for (let i = 0; i < 13; i++) for (let j = 0; j < i; j++) { let both = 0, any = 0; grid[i].forEach((v, k) => { both += v & grid[j][k]; any += v | grid[j][k]; }); expect(both / any, `${ROLES[i].model} and ${ROLES[j].model}`).toBeLessThan(0.85); }
  }, 60000);
  it('stand on a floor of one height', () => { for (const [who] of ALL) expect(buildingOf(who, 4).courts[0].y).toBe(COURT); });
});
describe('the land of a class', () => {
  const boxes = [{ x: -14, z: -8, w: 5, d: 4 }, { x: 13, z: -12, w: 5, d: 4 }, { x: 2, z: -20, w: 5, d: 4 }], room = { land: HALLS.wizard.land, wide: 5, front: 6, back: -5 }, claims = [1, 2, 3, 4, 5, 6, 7, 8].map((deeds) => claimOf({ ...room, deeds }, boxes));
  const much = (c) => { let n = 0, all = 0; for (let x = -24; x <= 23; x += 1) for (let z = -29; z <= 11; z += 1) { all++; if (offOf(c.from[0], x, z) < 0) n++; } return n / all; };
  it('spreads by an eighth of it for every great deed, and never draws back', () => { const had = claims.map(much); had.forEach((v, i) => { expect(v).toBeGreaterThan((i + 1) / 8 - 0.05); if (i < 7) expect(v).toBeLessThan((i + 1) / 8 + 0.05); if (i) expect(v).toBeGreaterThan(had[i - 1]); }); });
  it('leaves nothing out when everything was won', () => { for (let x = -24; x <= 23; x += 3) for (let z = -29; z <= 11; z += 3) { const list = talesAt([claims[7]], x, z); expect(list[0]?.[1] ?? 0).toBeGreaterThan(0.99); } });
});
