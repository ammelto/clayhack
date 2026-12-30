// What is overhead in first person (view/rigs.js). The underside of each piece is at y = 0, a square wide, so that they join.
import { abs, cos, floor, hypot, limb, line, max, noise3, sin, smax } from '../form/shapes.js';
import { box, one } from '../form/ornament.js';
// low(x, z): how far down the underside comes. At the sides of a square it is the same for each, so that any two join.
const roof = (name, low, detail = 18) => one(name, (P) => P.add(0xf0e8e4, [-0.51, -0.16, -0.51, 0.51, 0.2, 0.51], (x, y, z) => 0.7 * max(-y - low(x, z), y - 0.18), { detail, melt: 0, ao: 0.5 }), { tint: true, overhead: true }), calm = (x, z) => cos(x * Math.PI) ** 2 * cos(z * Math.PI) ** 2;
export default [
  // A slab patted flat on a table, and turned over.
  roof('roof-slab', (x, z) => 0.008 - 0.03 * max(0, 1 - (0.5 - max(abs(x), abs(z))) / 0.07) ** 2),
  // Dug, not built: scooped out by hand, and a drip has set.
  roof('roof-rock', (x, z) => 0.025 * cos(x * 6.283) * cos(z * 6.283) + 0.1 * max(0, 1 - hypot(x - 0.12, z + 0.08) / 0.17) ** 1.6 + 0.03 * calm(x, z) * sin(x * 9 + z * 5)),
  // Coils laid side by side.
  roof('roof-coil', (x) => 0.045 * Math.sqrt(max(0, 1 - (2 * (x * 4 - floor(x * 4)) - 1) ** 2)) - 0.03, 22),
  // The inside of something with ribs.
  roof('roof-rib', (x, z) => 0.09 * line(abs(x) - 0.25, 0.1) + 0.012 * cos(z * 6.283 * 4) - 0.02, 24),
  one('roof-beam', (P) => { const f = (x, y, z) => box(0, 0, 0, 0.105, 0.09, 0.7, 0.04)(x, y, z); P.add(0x8a5a36, [-0.13, -0.11, -0.52, 0.13, 0.11, 0.52], f, { fine: () => (x, y, z) => 0.01 * line(cos(x * 40 + 1.2 * sin(z * 6.283)) * 0.5 + 0.5, 0.55), detail: 28, melt: 0 }); }, { overhead: true }),
];
