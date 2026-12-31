// The clay of the building where the treasure stands, cut by the numbers in a worker (cutter.js) from its plan (plan.js): the floor of its court and what is laid in it, what the hero stands on, the bed
// the treasure lies on, and the building itself (halls/), which is so many pieces that several workers share it. `q` is how fine: 2 is the finest.
import { Color } from 'three';
import { lump } from '../../../models/bodies/lump.js';
import { Dough } from '../dough.js';
import { extent, insideOf } from '../halls/places.js';
import { CELL, raise } from '../halls/raise.js';
import { n3, sm } from '../relief.js';
import { groundAt } from '../scenes.js';
import { shapeOf } from './plan.js';
import { BOW, looksOf } from './types.js';

const { PI, atan2, cos, hypot, max, min, round, sin } = Math, WHITE = new Color(0xffffff), DUST = new Color(0xc9bcae), SHELLS = 4;
export const PARTS = ['floor', 'stand', 'hoard', ...Array.from({ length: SHELLS }, (_, i) => `shell ${i}`)];

export function cutRoom({ part, plan, land }, q = 0) {
  const clay = new Dough(), glaze = new Dough(), [what, i] = part.split(' ');
  // The colour of the land at a place, as it is written: what stands on it takes it on at the foot.
  const soil = land ? (x, z) => { const g = groundAt(land, x, z), t = min(1, 0.55 * g.cover); return g.rock.map((c, j) => c + (g.top[j] - c) * t); } : null;
  CUT[what](clay, { ...plan, ...shapeOf(plan), ...looksOf(plan), soil }, [0.3, 0.55, 1][q], q, +i, glaze); return { clay: clay.done(), ...(glaze.points && { glaze: glaze.done() }) };
}
const CUT = { floor: ground, stand, hoard, shell };

// The building, one share of it.
function shell(clay, { building, soil }, k, q, first, glaze) { raise(building.all, { cell: CELL[q], first, of: SHELLS, soil, low: -0.25 }, (g, { wet }) => (wet ? glaze : clay).geometry(g)); }

// What is laid on each of its courts, with a border of the stone they are cut from. Where nothing was won the floor has sunk, and is worn.
function ground(clay, { building, hx, hz, trim, tone, inlay, ground: laid, deeds }, k) {
  for (const c of building.courts) {
    const inside = insideOf(c), [x0, z0, x1, z1] = extent(c), g = 0.04 + (c.wob || 0), NU = round(((x1 - x0) / 0.0085) * k), NV = round(((z1 - z0) / 0.0085) * k), pale = new Color(c.color ?? trim), at = (i, j) => [x0 - g + ((x1 - x0 + 2 * g) * i) / NU, z1 + g - ((z1 - z0 + 2 * g) * j) / NV], on = (i, j) => { const [x, z] = at(i, j); return inside(x, z) > -0.03; };
    clay.grid(NU, NV, (i, j, p, col) => {
      const [x, z] = at(i, j), e = inside(x, z), D = hypot(x - hx, z - hz), q = laid(x, z, D, atan2(z - hz, x - hx) / (2 * PI) + 0.5); let h = q.h; col.copy(tone[q.t]).multiplyScalar(q.k); if (q.metal) col.set(inlay);
      if (e < 0.2) { col.copy(pale); h = e > 0.17 ? 0 : 0.014; if (e > 0.17) col.multiplyScalar(0.7); } if (!deeds) { const w = n3(x * 0.9, z * 0.9, 5, 3); h += 0.02 * w; col.lerp(DUST, 0.18 + 0.2 * max(0, w)); }
      p.set(x, c.y + h - 0.05 * sm(0.05, 0, e), z);
    }, (i, j) => on(i, j) || on(i + 1, j + 1));
  }
}

// What the hero stands on: a ring for every few levels they had, or the slab that somebody burst on.
function stand(clay, { F, kept, burst, R0, rings, hx, hz, metal, wall }, k, q) {
  if (burst) { const g = lump(-R0, R0, F - 0.02, F + 0.085, hz - R0 * 0.75, hz + R0 * 0.75, 0.03, { step: max(0.05, [0.3, 0.14, 0.07][q] * 0.6) }), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), z = p.getZ(j); p.setX(j, hx + x + 0.05 * n3(x * 3, z * 3, 1, 1)); p.setZ(j, z + 0.05 * n3(x * 3, z * 3, 4, 1)); } g.computeVertexNormals(); clay.geometry(g, { color: DUST }); g.dispose(); return; }
  const N = [40, 64, 96][q]; for (let i = 0; i < rings; i++) { const r = R0 - i * 0.085 + 0.04, turn = [[r, -0.01], [r + 0.012, 0.02], [r + 0.012, 0.065], [r + 0.004, 0.08], [r - 0.012, 0.085], [r * 0.5, 0.085], [0, 0.085]], color = kept.all ? new Color(i === rings - 1 ? 0xffffff : BOW[i]) : i % 2 ? new Color(metal) : wall.clone().lerp(WHITE, 0.3); clay.grid(N, turn.length - 1, (u, b, p, c) => { const t = -(u / N) * 2 * PI, [l, h] = turn[b]; p.set(hx + cos(t) * l, F + i * 0.085 + h, hz + sin(t) * l); c.copy(color); }); }
}

// The bed of the treasure. What lies on it is put there by the page (hoard.js).
function hoard(clay, { deeds, box: [x0, z0, x1, z1], F, field, lies, rainbow, kaleido }, k) {
  if (!deeds) return; const g = 0.08, NU = round(((x1 - x0) / 0.021) * k), NV = round(((z1 - z0) / 0.021) * k), N = NU + 1, deep = new Float32Array(N * (NV + 1)), at = (i, j) => [x0 - g + ((x1 - x0 + 2 * g) * i) / NU, z1 + g - ((z1 - z0 + 2 * g) * j) / NV]; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const [x, z] = at(i, j), on = i && j && i < NU && j < NV && lies(x, z) ? field(x, z).h : 0; deep[j * N + i] = on > 0.004 ? on : 0; }
  const gold = new Color(0xc99326), dim = new Color(0x6a4a78); clay.grid(NU, NV, (i, j, p, c) => { const [x, z] = at(i, j), h = deep[j * N + i]; p.set(x, h ? F + h - 0.012 : F - 0.05, z); if (rainbow) c.set(BOW[kaleido(x, z)]); else c.copy(h && field(x, z).kind === 'gem' ? dim : gold); c.multiplyScalar(0.8); }, (i, j) => deep[j * N + i] || deep[j * N + i + 1] || deep[(j + 1) * N + i] || deep[(j + 1) * N + i + 1]);
}
