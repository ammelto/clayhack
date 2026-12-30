import { describe, expect, it } from 'vitest';
import { FLOORS, TOP, floorOf } from '../src/models/form/floor.js';
import { COPIES, WALLS, joined, wall } from '../src/models/form/wall.js';
import { build } from '../src/models/registry.js';
import { SCULPTORS } from '../src/models/props/hands.js';
import { Terrain } from '../src/view/terrain.js';
import { CREST, FACE, THEME_NAMES, markFor, themeFor } from '../src/view/themes.js';
import { TOOLS } from '../src/view/worked.js';

const SIDES = { o: '', e: 'E', s: 'EW', l: 'ES', t: 'EWS', x: 'EWSN' }, PARTS = ['head', 'foot'];
const down = (f, x, z, from = 1.2) => { let y = from; while (y > 0 && f(x, y, z) > 0) y -= 0.004; return y; };      // where a finger coming down there first touches it
const out = (f, y, x = 0) => { let z = 0.7; while (z > 0 && f(x, y, z) > 0) z -= 0.004; return z; };
const spin = (sides, turn) => [...sides].map((s) => 'ENWS'['ENWS'.indexOf(s) + turn] || 'ENWS'[('ENWS'.indexOf(s) + turn) % 4]).sort().join('');

describe('walls', () => {
  it('are built in another way in every part of the dungeon, and all of those there are', () => {
    const main = ['cellar', 'garden', 'crypt', 'warren', 'deep', 'mines', 'sokoban', 'ludios', 'gehennom', 'quest'].map((n) => themeFor(n, n).walls); for (const n of THEME_NAMES) { const t = themeFor(n, n); expect(WALLS, n).toContain(t.walls); expect(FLOORS, n).toContain(t.floors); expect(t.late, n).toBeGreaterThanOrEqual(0); expect(t.late, n).toBeLessThanOrEqual(1); }
    expect(WALLS.filter((w) => !THEME_NAMES.some((n) => themeFor(n, n).walls === w))).toEqual([]); expect(new Set(main).size).toBeGreaterThan(8);
  });
  it('turn to face whatever they go on into', () => { for (let n = 0; n < 16; n++) { const sides = { E: !!(n & 1), S: !!(n & 2), W: !!(n & 4), N: !!(n & 8) }, { join, turn } = joined(sides); expect(spin(SIDES[join], turn)).toBe(['E', 'N', 'S', 'W'].filter((s) => sides[s]).join('')); } });
  it('go on into each other without a step, whichever copies meet', () => {
    for (const name of WALLS) for (const part of PARTS) { const all = [0, 1, 2].map((v) => wall(name, { join: 's', part, v }).f); let worst = 0;
      for (const a of all) for (const b of all) for (const y of [0.3, 0.45, 0.55]) worst = Math.max(worst, Math.abs(out(a, y, 0.5) - out(b, y, -0.5))); expect(worst, `${name} ${part}`).toBeLessThan(0.06); }
  });
  it('are sound in every shape they take', () => {
    for (const name of WALLS) for (const join of ['s', 'l', 'x', 'o']) { let n = 0; build({ kind: 'terrain', sym: 'S_hwall', form: `${name}/${join}/head`, variant: 0 }).traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; n += p.count; for (const v of p.array) if (!Number.isFinite(v)) throw new Error(name); }); expect(n, `${name} ${join}`).toBeGreaterThan(500); expect(n, `${name} ${join}`).toBeLessThan(7500); }
    expect(COPIES.s).toBeGreaterThan(1);
  }, 30000);
  it('have what stands or hangs on them where their clay is', () => {
    for (const name of WALLS) { let low = 9, high = 0, near = 9, far = 0; for (let v = 0; v < COPIES.s; v++) { const { f } = wall(name, { join: 's', part: 'head', v }), at = [-0.12, 0, 0.12].flatMap((x) => [-0.12, 0, 0.12].map((z) => down(f, x, z))); low = Math.min(low, Math.max(...at)); high = Math.max(high, ...at); for (const x of [-0.1, 0, 0.1]) { const z = out(wall(name, { join: 's', part: 'foot', v }).f, 0.5, x); near = Math.min(near, z); far = Math.max(far, z); } }
      expect(low - CREST[name], `${name} top`).toBeGreaterThan(-0.02); expect(high - CREST[name], `${name} top`).toBeLessThan(name === 'basalt' ? 0.2 : 0.1); expect(FACE[name] - far, `${name} face`).toBeLessThan(0.08); expect(near - FACE[name], `${name} face`).toBeLessThan(0.06); }
  });
  it('say nothing of what lies behind them: rock and squares nobody has seen are the same to them', () => {
    const at = (rest) => (x, y) => (y === 5 && x > 2 && x < 8 ? { terrain: { sym: 'S_hwall' } } : y === 6 ? { terrain: { sym: 'S_room' } } : rest), joins = (rest, x) => Terrain.prototype.joins.call({ cell: at(rest) }, x, 5);
    for (let x = 3; x < 8; x++) { expect(joins(undefined, x)).toEqual(joins({ terrain: { sym: 'S_stone' } }, x)); expect(joins(null, x).join).toBe(x === 3 || x === 7 ? 'e' : 's'); }
  });
});

describe('floors', () => {
  it('are as high as each other, so that nothing sinks or stands on air', () => { for (const name of FLOORS) for (const v of [0, 1, 2]) { const { f } = floorOf(name, v), at = []; for (let x = -0.3; x <= 0.31; x += 0.15) for (let z = -0.3; z <= 0.31; z += 0.15) at.push(down(f, x, z, 0.5)); expect(Math.max(...at), `${name} ${v}`).toBeLessThan(TOP + 0.02); expect(Math.max(...at), `${name} ${v}`).toBeGreaterThan(TOP - 0.03); } });
  it('have what a hand pressed into them laid out in rows, the same on every level', () => {
    for (const motif of ['inlaid', 'corners', 'flower', 'checker', 'thumbs', 'combed', 'cord', 'chatter', 'coils']) for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) { expect(markFor(x, y, { motif, seed: 5 })).toBe(markFor(x, y, { motif, seed: 91 })); expect(markFor(x + 420, y, { motif, seed: 5 }), motif).toBe(markFor(x, y, { motif, seed: 5 })); }
  });
});

describe('the marks along the foot of a wall', () => {
  it('are those of the sculptor\'s own tool, and not of the place', () => { for (const [who, s] of Object.entries(SCULPTORS)) expect(TOOLS, who).toContain(s.tool); for (const n of THEME_NAMES) expect(themeFor(n, n).tool, n).toBeUndefined(); });
});
