// Hats, in the new shapes. The skull fills each of them: the brim is pressed on to the head with thumbs, and nothing floats.
import { ring, round, strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { TAU, abs, atan2, ball, both, cos, hypot, join, keep, limb, max, minus, mix, moved, press, pull, roll, rows, sd, side, sin, turned } from '../form/shapes.js';

const BACK = -0.3;      // how far a straw hat is pushed back
const GOLD = 0xe0ac3a, BONE = 0xf0e2c0, STEEL = 0xc4ccd6, RED = 0xc23a2e;
// Hair stops where the hat begins, so far above the middle of the head. A hood goes over all of it.
const BRIM = { straw: 0.1, fedora: 0.1, cone: 0.095, pot: 0.095, lamp: 0.095, helm: 0.095, horned: 0.095, robin: 0.095, crown: 0.115, hood: 0.4 };
export const hatted = (kind) => { const y = BRIM[kind]; if (y === undefined) throw new Error(`no hat called ${kind} in the new shapes`); return y; };

export function hat(P, [kind, a, b, more], { H, R, late }) {
  const { stroke, depth, thumb } = rules(late), y = H + BRIM[kind], wide = mix(1.06, 1, late), box = (r, lo, hi, z = r) => [-r, lo, -z, r, hi, z];
  // A bowl over the top of the head, with its edge rolled over.
  const bowl = (r, up, edge = 0.024) => join(0.018, keep(0.016, ball(0, H + 0.03, -0.008, r, up, r), side([0, y, 0], [0, -1, 0])), sd.torus(0, y + 0.012, -0.008, r * 0.955, edge));
  const beaten = (f) => () => strokes(f, Array.from({ length: 8 }, (_, i) => round([[(i / 8) * TAU + 0.3, y + 0.05], [(i / 8) * TAU + 0.3, y + 0.085], [(i / 8) * TAU + 0.3, y + 0.115]], 0, -0.008)), stroke, depth);
  switch (kind) {
    case 'straw': {      // wound from a coil of straw, and pushed back, so that there is a face under it
      const far = 0.262 * wide, on = (f) => moved(f, [0, y + 0.012, -0.018], { x: BACK }), disc = (x, u, z) => { const r = hypot(x, z), d = max(abs(u + 0.022 * max(0, (r - 0.18) / 0.1) ** 2) - 0.003, r - far + 0.024); return (hypot(max(d, 0), 0) + Math.min(d, 0) - 0.022) * 0.88; };
      const top = turned([[-0.03, 0.196], [0.03, 0.187], [0.085, 0.166], [0.125, 0.122], [0.145, 0.05]], { k: 0.03 }), f = on(join(0.032, disc, top)), seat = ring(top, 9, 0.034, thumb * 0.75, { deep: 0.5 }), wound = Math.round(mix(1, 3, late));
      P.add(a ?? 0xe3c172, box(0.31, y - 0.12, y + 0.24, 0.33), f, { detail: 54, fine: () => on2((x, u, z) => { const r = hypot(x, z); return max(b ? 0 : seat(x, u, z), u > 0.06 ? 0.007 * rows((r / 0.16) * wound, 0.24) : 0); }, [0, y + 0.012, -0.018]) });
      if (b) P.add(b, box(0.24, y - 0.06, y + 0.14), on((x, u, z) => (hypot(max(abs(hypot(x, z) - 0.19) - 0.004, 0), max(abs(u - 0.043) - 0.012, 0)) - 0.0125) * 0.9), { detail: 58, melt: 0.02 });
      if (more) more(P, { late, on }); break;
    }
    case 'fedora': {
      const disc = (x, u, z) => { const r = hypot(x, z), d = max(abs(u - y - 0.02 - 0.05 * max(0, abs(x) - 0.17)) - 0.004, r - 0.27); return (hypot(max(d, 0), 0) + Math.min(d, 0) - 0.016) * 0.8; }, top = keep(0.03, turned([[y, 0.19], [y + 0.06, 0.178], [y + 0.13, 0.15], [y + 0.165, 0.1]], { k: 0.03 }), side([0, y + 0.18, 0], [0, 1, 0]));
      P.add(a ?? 0x8a5a3a, box(0.31, y - 0.02, y + 0.2), join(0.028, disc, minus(0.03, top, ball(0, y + 0.185, 0, 0.035, 0.035, 0.12), both(ball(0.15, y + 0.15, 0.11, 0.05, 0.05, 0.05)))), { detail: 48 });
      P.add(b ?? 0x4a3024, box(0.22, y + 0.02, y + 0.1), (x, u, z) => (hypot(max(abs(hypot(x, z) - 0.184) - 0.004, 0), max(abs(u - y - 0.057) - 0.012, 0)) - 0.0115) * 0.9, { detail: 56, melt: 0.02 }); break;
    }
    case 'cone': {
      const f = turned([[y - 0.005, 0.202], [y + 0.04, 0.19], [y + 0.2, 0.11], [y + 0.36, 0.045], [y + 0.41, 0.02]], { k: 0.02 }); P.add(a, box(0.25, y - 0.02, y + 0.44), join(0.02, f, sd.torus(0, y + 0.015, 0, 0.19, 0.024)), { detail: 46, fine: () => ring(f, 9, y + 0.045, thumb * 0.8, { deep: 0.7 }) });
      const star = (t, h, r) => { const q = f.r(y + h) + 0.004; return press([sin(t) * q, y + h, cos(t) * q], [sin(t), 0.45, cos(t)], r, 0.017); }; P.add(b ?? GOLD, box(0.22, y + 0.06, y + 0.32), join(0.001, star(0.1, 0.12, 0.034), star(0.9, 0.2, 0.027), star(-0.75, 0.19, 0.03), star(-0.05, 0.27, 0.022), star(2.4, 0.14, 0.03), star(-2.3, 0.2, 0.027)), { detail: 58, melt: 0.014 }); break;
    }
    case 'pot': {
      const f = keep(0.03, turned([[y - 0.005, 0.2], [y + 0.05, 0.206], [y + 0.13, 0.2], [y + 0.18, 0.175]], { k: 0.035 }), side([0, y + 0.2, 0], [0, 1, 0])); P.add(a, box(0.26, y - 0.02, y + 0.22), join(0.014, minus(0.03, f, ball(0.14, y + 0.17, 0.17, 0.085)), sd.torus(0, y + 0.012, 0, 0.202, 0.022)), { detail: 48 });
      P.add(b ?? 0x3a3a46, [0.15, y - 0.02, -0.06, 0.45, y + 0.11, 0.06], roll([[0.19, y + 0.045, 0, 0.03], [0.29, y + 0.05, 0, 0.025], [0.4, y + 0.058, 0, 0.031]]), { detail: 52 }); break;
    }
    case 'lamp': { const f = bowl(0.203, 0.2); P.add(a ?? GOLD, box(0.26, y - 0.03, H + 0.26), f, { shine: 0.5, detail: 48, fine: beaten(f) }); P.add(b ?? 0xfff3b0, [-0.07, y, 0.13, 0.07, y + 0.13, 0.28], press([0, y + 0.062, 0.196], [0, 0.35, 1], 0.047, 0.036), { detail: 58, melt: 0.014 }); break; }
    case 'helm': case 'horned': {
      const f = bowl(0.203, 0.2); P.add(a ?? STEEL, box(0.26, y - 0.03, H + 0.26), f, { shine: 0.5, detail: 48, fine: beaten(f) });
      if (kind === 'horned') P.add(b ?? BONE, box(0.4, y - 0.01, y + 0.3, 0.09), both(roll([[0.185, y + 0.05, 0, 0.045], [0.28, y + 0.06, 0, 0.038], [0.33, y + 0.13, 0, 0.026], [0.325, y + 0.215, 0, 0.013]])), { detail: 50 }); else if (b) P.add(b, box(0.07, H + 0.19, H + 0.3), ball(0, H + 0.238, -0.008, 0.036), { detail: 58 }); break;
    }
    case 'robin': {
      const f = join(0.03, turned([[y - 0.005, 0.2], [y + 0.04, 0.195], [y + 0.11, 0.15], [y + 0.18, 0.075], [y + 0.21, 0.03]], { k: 0.025, z: -0.005 }), pull([0, y + 0.02, 0.15], [0, y + 0.012, 0.3], 0.085, { side: [1, 0, 0], flat: 0.35, tip: 0.3 }), both(press([0.185, y + 0.035, -0.02], [1, 0.1, 0], 0.045, 0.024, { long: 2.2, up: [0, 0, 1] }))); P.add(a ?? 0x3f8a4a, box(0.27, y - 0.02, y + 0.24, 0.34), f, { detail: 48 });
      P.add(b ?? RED, [0.13, y, -0.2, 0.32, y + 0.31, 0.06], pull([0.19, y + 0.05, -0.02], [0.25, y + 0.27, -0.13], 0.036, { flat: 0.5, tip: 0.35 }), { detail: 56 }); break;
    }
    case 'crown': {      // pinched up into points all the way round
      const at = (i, h, r) => [sin((i / 7) * TAU) * r, y + h, cos((i / 7) * TAU) * r - 0.005]; P.add(a ?? GOLD, box(0.25, y - 0.04, y + 0.16), join(0.012, sd.torus(0, y + 0.005, -0.005, R * 0.9, 0.031), Array.from({ length: 7 }, (_, i) => pull(at(i, 0.012, R * 0.91), at(i, 0.115, R * 1.02), 0.045, { side: [cos((i / 7) * TAU), 0, -sin((i / 7) * TAU)], flat: 0.6, tip: 0.3 }))), { detail: 54, melt: 0.02 });
      P.add(b ?? RED, [-0.06, y - 0.05, 0.08, 0.06, y + 0.06, 0.24], press([0, y + 0.005, R * 0.9 + 0.026], [0, 0.1, 1], 0.029, 0.022), { detail: 62, melt: 0.01 }); break;
    }
    case 'hood': {
      const f = minus(0.026, join(0.04, ball(0, H + 0.012, -0.02, R * 1.24, R * 1.25, R * 1.22), limb([[0, H + 0.16, -0.08, 0.09], [0, H + 0.2, -0.17, 0.05]]), limb([[0, 0.48, -0.015, 0.15], [0, 0.56, -0.02, 0.17]])), ball(0, H - 0.005, 0.215, 0.152, 0.16, 0.18)); P.add(a, box(0.26, 0.44, H + 0.29, 0.28), f, { detail: 48, fine: () => strokes(f, both2((s) => round([[s * 1.1, H + 0.12], [s * 1.35, H], [s * 1.5, H - 0.12]])), stroke, depth) }); break;
    }
    default: hatted(kind);
  }
}
const on2 = (f, at) => moved(f, at, { x: BACK });
const both2 = (f) => [f(-1), f(1)];
