// The gnome, as early as anything in the game: its weight is low, and every piece of it is firm.
import { figure } from '../form/figure.js';
import { also, ring, round, strokes, sunk, thumbs } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { PI, TAU, abs, atan2, ball, both, cl, cos, hypot, join, keep, lap, limb, line, max, minus, mix, moved, press, roll, sd, sheet, side, sin, sm, turned } from '../form/shapes.js';
import { lateOf } from '../late.js';

const CAP = 0xc23a2e, COAT = 0x4d8a46, SKIN = 0xeab58c, BEARD = 0xf1ebdc, BOOT = 0x5e4030, BELT = 0x6d4527, GOLD = 0xe0ac3a, DARK = 0x2a1c18;
const RUB = 0.018;            // bits of one piece are rubbed together this far

const gnome = (how) => figure((P) => {
  const { stroke, depth, thumb } = rules(lateOf('gnome'));
  for (const s of [-1, 1]) P.part(`foot-${s > 0 ? 'right' : 'left'}`, [s * 0.118, 0.05, 0.02], () => P.add(BOOT, [s * 0.118 - 0.115, 0, -0.14, s * 0.118 + 0.115, 0.17, 0.25], join(0.012, keep(0.02, ball(s * 0.118, 0.04, 0.055, 0.095, 0.088, 0.15), side([0, 0, 0], [0, -1, 0])), sd.torus(s * 0.105, 0.115, -0.01, 0.058, 0.03)), { detail: 56 }));

  // A coat wrapped round, with its edge down the front and a hem that hangs lowest.
  const coat = turned([[0.1, 0.2], [0.14, 0.255], [0.22, 0.272], [0.31, 0.245], [0.4, 0.18], [0.47, 0.1]], { sz: 0.92, k: 0.04, swell: (a, y) => 0.018 * lap((a - 0.35) / TAU) * sm(0.46, 0.38, y) }), hem = turned([[0.075, 0.235], [0.11, 0.262], [0.15, 0.25]], { sz: 0.92, k: 0.03, swell: (a) => 0.012 * cos(a * 4 + 0.8) });
  // Fingers are drawn round the belly from the chest to the belt, which is what makes it round, and thumbs side by side gather the hem.
  P.add(COAT, [-0.3, 0.05, -0.28, 0.3, 0.5, 0.28], join(0.026, coat, hem), { fine: () => also(
    strokes(coat, [-1, 1].flatMap((s) => [0.42, 0.72, 1.02].map((a) => round([[s * a * 0.8, 0.385], [s * a, 0.33], [s * a * 1.04, 0.275], [s * a * 0.95, 0.225]]))).concat([PI - 0.4, PI, PI + 0.4].map((a) => round([[a, 0.4], [a, 0.33], [a, 0.24]]))), stroke, depth),
    ring(hem, 14, 0.11, 0.042, { deep: 1.1 })) });
  P.add(BELT, [-0.31, 0.13, -0.28, 0.31, 0.24, 0.29], (x, y, z) => { const a = atan2(x, z), r = 0.268 + 0.016 * lap((a - 0.35) / TAU); return (hypot(max(abs(hypot(x, z / 0.92) - r) - 0.006, 0), max(abs(y - 0.182 + 0.012 * max(0, cos(a))) - 0.022, 0)) - 0.016) * 0.85; }, { detail: 60 });
  P.add(GOLD, [-0.09, 0.1, 0.2, 0.09, 0.25, 0.32], moved(sd.box(0, 0, 0, 0.058, 0.048, 0.022, 0.02), [0, 0.178, 0.272], { x: 0.06 }), { melt: 0.014 });

  // One arm across the belly and one hanging, each a roll with one thumb where it was set in. A hand is a mitten: a ball, three fat fingers and a thumb.
  const fist = (o, w, r) => join(0.008, ball(...o, r, r * 0.9, r), ...[-1, 0, 1].map((i) => press([o[0] + w[0] * r * 0.72 + (w[2] ? 0 : i * r * 0.62), o[1] + (w[2] ? i * r * 0.6 : w[1] * r * 0.72), o[2] + (w[2] ? w[2] * r * 0.72 : r * 0.35)], w[2] ? [0, 0, 1] : [0, -1, 0.4], 0.029, 0.03, { long: 1.35, up: w[2] ? [1, 0, 0] : [0, 0, 1] })));
  const arm = (name, s, points, seed, bounds, hand, held) => P.part(name, [s * 0.16, 0.41, 0], () => {
    const f = roll(points, { seed }); P.add(COAT, bounds, f, { detail: 56, fine: () => thumbs(f, [[[s * 0.5, 0.62, 0.3], [-s * 0.33, -0.23, -0.27], thumb]]) }); P.add(SKIN, held, hand);
  });
  arm('arm-right', 1, [[0.14, 0.42, 0, 0.074], [0.255, 0.35, 0.01, 0.077], [0.285, 0.265, 0.075, 0.072], [0.215, 0.235, 0.18, 0.062]], 2, [0.05, 0.14, -0.1, 0.38, 0.51, 0.26], join(0.008, fist([0.165, 0.23, 0.235], [-0.6, 0, 0.8], 0.066), press([0.165, 0.292, 0.235], [0, 1, 0.3], 0.03, 0.024, { long: 1.4, up: [1, 0, 0] })), [0.05, 0.14, 0.14, 0.27, 0.32, 0.36]);
  arm('arm-left', -1, [[-0.14, 0.42, 0, 0.074], [-0.255, 0.355, 0, 0.077], [-0.305, 0.265, 0.04, 0.074], [-0.305, 0.19, 0.09, 0.064]], 6, [-0.41, 0.1, -0.1, -0.05, 0.51, 0.18], join(0.008, fist([-0.305, 0.135, 0.118], [0, -1, 0], 0.066), press([-0.245, 0.14, 0.15], [1, 0, 0.5], 0.027, 0.024, { long: 1.4 })), [-0.41, 0.04, 0.02, -0.2, 0.24, 0.23]);

  P.part('head', [0, 0.44, 0], () => {
    // A broad head sunk in the shoulders, one heavy brow, and a nose like a potato. The eyes are beads pushed into two thumb holes.
    const head = join(0.03, ball(0, 0.62, -0.005, 0.146, 0.1, 0.14), ball(0, 0.545, 0.015, 0.16, 0.115, 0.14), ball(0, 0.5, 0.02, 0.17, 0.08, 0.14)), nose = press([0, 0.515, 0.18], [0, 0, 1], 0.068, 0.064), face = join(RUB, head, both(press([0.168, 0.55, 0.01], [0.75, 0.05, 0.55], 0.046, 0.034, { long: 1.12 })));
    P.add(SKIN, [-0.24, 0.4, -0.17, 0.24, 0.74, 0.27], join(0.016, minus(0.024, face, both(ball(0.064, 0.565, 0.162, 0.04, 0.034, 0.03))), nose), { ao: 0.6 });
    P.eyes([0.064, 0.566, 0.137], [0.0205, 0.023, 0.0165], DARK);
    // The beard is one slab, drawn into four with a finger.
    const slab = (x, y, z) => { const t = cl((0.5 - y) / 0.2), w = mix(0.17, 0.1, t * t); return keep(0.03, (x, y, z) => (hypot(x / w, (z - 0.12 - 0.075 * sin(t * PI * 0.6)) / 0.062) - 1) * 0.06, (x, y) => max(y - 0.51, 0.285 + 0.018 * abs(sin(x * 45)) + x * x * 3 - y))(x, y, z); };
    P.add(BEARD, [-0.2, 0.25, 0, 0.2, 0.54, 0.29], (x, y, z) => slab(x, y, z) + (z > 0.08 ? 0.017 * max(line(x, 0.028), line(abs(x) - 0.07 - 0.1 * (y - 0.35), 0.028)) * sm(0.49, 0.44, y) : 0), { melt: 0.014 });
    P.add(BEARD, [-0.18, 0.42, 0.1, 0.18, 0.53, 0.28], both(roll([[0.022, 0.47, 0.21, 0.034], [0.075, 0.462, 0.2, 0.042], [0.135, 0.445, 0.15, 0.026]], { uneven: 0.04 })));
    P.add(BEARD, [-0.16, 0.56, 0.05, 0.16, 0.67, 0.22], join(0.008, ...[-1, 1].map((s) => roll([[s * 0.026, 0.612, 0.172, 0.022], [s * 0.072, 0.617, 0.17, 0.029], [s * 0.138, 0.584, 0.13, 0.018]], { seed: s + 2 }))), { detail: 70, melt: 0.026 });
    // A thick hat that has folded once and stays there. The skull fills it: thumbs press the brim on to the head, and from between them the felt is drawn up towards the fold.
    const cone = sheet(limb([[0, 0.665, -0.012, 0.168], [0, 0.73, -0.01, 0.142], [0.018, 0.82, -0.02, 0.108], [0.085, 0.885, -0.012, 0.08], [0.17, 0.865, 0.01, 0.062], [0.215, 0.79, 0.028, 0.05]]), 0.022, { off: 0.7, twist: 0.4, ends: 0.55 }), hat = join(0.026, keep(0.02, cone, side([0, 0.645, 0], [0, -1, 0])), moved(sd.torus(0, 0, 0, 0.162, 0.043), [0, 0.68, -0.012], { x: 0.15 }));
    P.add(CAP, [-0.24, 0.55, -0.24, 0.3, 0.98, 0.24], sunk(hat, 0.024), { fine: () => sunk(also(ring(hat, 10, 0.68, 0.052, { z: -0.012, give: 0.035 }), strokes(cone, [0, 1, 4, 5, 6, 7, 8, 9].map((i) => round([[(i / 10) * TAU, 0.745], [(i / 10) * TAU, 0.785], [(i / 10) * TAU + 0.05, 0.825]], 0.01, -0.012)), 0.026, 0.5), (x, y, z) => { if (y < 0.76) return 0; const w = cone.where(x, y, z); return 0.017 * (line(w.t - 0.6, 0.05) + line(w.t - 0.75, 0.045)); }), 0.024) });
  });
}, how);

export default { name: ['gnome', 'gnome leader'], make: (K, spec) => gnome(spec) };
