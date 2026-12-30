import { figure } from '../form/figure.js';
import { BONE } from '../form/ornament.js';
import { TAU, ball, hypot, join, limb } from '../form/shapes.js';
const round = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return f(Math.cos(a), Math.sin(a), i); });
export default [
  // Any trap that has no model of its own: a tinted ring of teeth.
  { sym: ['trap'], tint: true, make: (K, { color }) => figure((P) => {
    P.add(color, [-0.35, 0, -0.35, 0.35, 0.12, 0.35], (x, y, z) => hypot(hypot(x, z) - 0.28, y - 0.045) - 0.055, { detail: 40 }); P.add(BONE, [-0.35, 0.04, -0.35, 0.35, 0.25, 0.35], join(0.004, ...round(8, (c, s) => limb([[c * 0.28, 0.06, s * 0.28, 0.05], [c * 0.27, 0.14, s * 0.27, 0.036], [c * 0.25, 0.23, s * 0.25, 0.008]], 4))), { detail: 48, melt: 0.012 });
    P.add(0x43364a, [-0.26, 0, -0.26, 0.26, 0.05, 0.26], ball(0, 0, 0, 0.25, 0.035, 0.25), { detail: 40, melt: 0 });
  }) },
  // Threads from side to side, that sag between where they are fastened. Now and then something pulls at one.
  { sym: ['S_web'], make: () => figure((P) => {
    const N = 7, at = (i) => (i / N) * TAU + 0.2, high = (r) => 0.045 + 0.5 * r * r, ring = (r, t) => round(N, (c, s, i) => { const a = at(i), b = at(i + 1), m = (a + b) / 2, q = r * 0.8; return limb([[Math.cos(a) * r, high(r), Math.sin(a) * r, t], [Math.cos(m) * q, high(q) - 0.012, Math.sin(m) * q, t], [Math.cos(b) * r, high(r), Math.sin(b) * r, t]], 5); });
    P.part('web', [0, 0.05, 0], () => P.add(0xf6f0e4, [-0.49, 0, -0.49, 0.49, 0.2, 0.49], join(0.012, ...round(N, (c, s, i) => { const a = at(i), r = 0.46; return limb([[0, 0.045, 0, 0.024], [Math.cos(a) * r * 0.55, high(r * 0.55), Math.sin(a) * r * 0.55, 0.022], [Math.cos(a) * r, high(r), Math.sin(a) * r, 0.026]], 5); }), ...ring(0.17, 0.02), ...ring(0.33, 0.02)), { detail: 50, melt: 0 }));
  }), move(part, t, go) { const o = part('web'), q = (t % 3.7) / 0.7, k = (q < 1 ? 0.05 * Math.sin(q * 22) * (1 - q) : 0) + 0.16 * Math.sin(go * Math.PI) * Math.sin(go * 30); o.rotation.set(k, 0, k * 0.7); o.scale.set(1, 1 + 2 * k, 1); } },
  // Anything without a model of its own is a plain question mark until someone makes one.
  { sym: ['symbol'], tint: true, make({ THREE, piece, letter }, { color }) { const g = new THREE.Group(), { f, bounds } = letter('?', 0.6, 0.08); const m = piece(f, bounds, color, { detail: 30 }); m.position.x = -(bounds[0] + bounds[3]) / 2; g.add(m); return g; } },
];
