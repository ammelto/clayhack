// Hats, in the new shapes. The skull fills each of them: the brim is pressed on to the head with thumbs, and nothing floats.
import { ring, round, strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { TAU, abs, atan2, ball, both, cos, hypot, join, keep, limb, max, minus, mix, moved, press, pull, roll, rows, sd, side, sin, turned } from '../form/shapes.js';

const BACK = -0.3;      // how far a straw hat is pushed back
const GOLD = 0xe0ac3a, BONE = 0xf0e2c0, STEEL = 0xc4ccd6, RED = 0xc23a2e;
// Hair stops where the hat begins, so far above the middle of the head. A hood goes over all of it.
const BRIM = { straw: 0.1, fedora: 0.1, cone: 0.095, pot: 0.095, lamp: 0.095, helm: 0.095, horned: 0.095, robin: 0.095, crown: 0.115, hood: 0.4, band: 9, great: 0.095, mitre: 0.095, kabuto: 0.095, winged: 0.095, wizard: 0.1 };
export const hatted = (kind) => { const y = BRIM[kind]; if (y === undefined) throw new Error(`no hat called ${kind} in the new shapes`); return y; };

export function hat(P, [kind, a, b, more], { H, R, late }) {
  const { stroke, depth, thumb } = rules(late), y = H + BRIM[kind], wide = mix(1.06, 1, late), box = (r, lo, hi, z = r) => [-r, lo, -z, r, hi, z];
  // A bowl over the top of the head, with its edge rolled over.
  const bowl = (r, up, edge = 0.024) => join(0.018, keep(0.016, ball(0, H + 0.03, -0.008, r, up, r), side([0, y, 0], [0, -1, 0])), sd.torus(0, y + 0.012, -0.008, r * 0.955, edge));
  const beaten = (f) => () => strokes(f, Array.from({ length: 8 }, (_, i) => round([[(i / 8) * TAU + 0.3, y + 0.05], [(i / 8) * TAU + 0.3, y + 0.085], [(i / 8) * TAU + 0.3, y + 0.115]], 0, -0.008)), stroke, depth);
  const flat = (r, t, curl = 0) => (x, u, z) => { const q = hypot(x, z), d = max(abs(u - y - 0.012 + curl * max(0, (q - 0.18) / 0.1) ** 2) - 0.003, q - r + t); return (hypot(max(d, 0), 0) + Math.min(d, 0) - t) * 0.86; }, belt = (r, up, h = 0.012) => (x, u, z) => (hypot(max(abs(hypot(x, z) - r) - 0.004, 0), max(abs(u - y - up) - h, 0)) - 0.0125) * 0.9, clothy = { detail: 56, melt: 0.02 };
  let on = (f) => f;
  switch (kind) {
    case 'straw': {      // wound from a coil of straw, and pushed back, so that there is a face under it
      on = (f) => moved(f, [0, y + 0.012, -0.018], { x: BACK }); const far = 0.262 * wide, disc = (x, u, z) => { const r = hypot(x, z), d = max(abs(u + 0.022 * max(0, (r - 0.18) / 0.1) ** 2) - 0.003, r - far + 0.024); return (hypot(max(d, 0), 0) + Math.min(d, 0) - 0.022) * 0.88; };
      const top = turned([[-0.03, 0.196], [0.03, 0.187], [0.085, 0.166], [0.125, 0.122], [0.145, 0.05]], { k: 0.03 }), f = on(join(0.032, disc, top)), seat = ring(top, 9, 0.034, thumb * 0.75, { deep: 0.5 }), wound = Math.round(mix(1, 3, late));
      P.add(a ?? 0xe3c172, box(0.31, y - 0.12, y + 0.24, 0.33), f, { detail: 54, fine: () => on2((x, u, z) => { const r = hypot(x, z); return max(b ? 0 : seat(x, u, z), u > 0.06 ? 0.007 * rows((r / 0.16) * wound, 0.24) : 0); }, [0, y + 0.012, -0.018]) });
      if (b) P.add(b, box(0.24, y - 0.06, y + 0.14), on((x, u, z) => (hypot(max(abs(hypot(x, z) - 0.19) - 0.004, 0), max(abs(u - 0.043) - 0.012, 0)) - 0.0125) * 0.9), { detail: 58, melt: 0.02 });
      break;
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
      const f = join(0.03, turned([[y - 0.005, 0.2], [y + 0.04, 0.195], [y + 0.11, 0.15], [y + 0.18, 0.075], [y + 0.21, 0.03]], { k: 0.025, z: -0.005 }), pull([0, y + 0.02, 0.15], [0, y + 0.03, 0.29], 0.085, { side: [1, 0, 0], flat: 0.35, tip: 0.3 }), both(press([0.185, y + 0.035, -0.02], [1, 0.1, 0], 0.045, 0.024, { long: 2.2, up: [0, 0, 1] }))); P.add(a ?? 0x3f8a4a, box(0.27, y - 0.02, y + 0.24, 0.34), f, { detail: 48 });
      P.add(b ?? RED, [0.13, y, -0.2, 0.32, y + 0.31, 0.06], pull([0.19, y + 0.05, -0.02], [0.25, y + 0.25, -0.12], 0.042, { flat: 0.62, tip: 0.5 }), { detail: 56 }); break;
    }
    case 'crown': {      // pinched up into points all the way round
      const at = (i, h, r) => [sin((i / 7) * TAU) * r, y + h, cos((i / 7) * TAU) * r - 0.005]; P.add(a ?? GOLD, box(0.25, y - 0.04, y + 0.16), join(0.012, sd.torus(0, y + 0.005, -0.005, R * 0.9, 0.031), Array.from({ length: 7 }, (_, i) => pull(at(i, 0.012, R * 0.91), at(i, 0.115, R * 1.02), 0.045, { side: [cos((i / 7) * TAU), 0, -sin((i / 7) * TAU)], flat: 0.6, tip: 0.3 }))), { detail: 54, melt: 0.02 });
      P.add(b ?? RED, [-0.06, y - 0.05, 0.08, 0.06, y + 0.06, 0.24], press([0, y + 0.005, R * 0.9 + 0.026], [0, 0.1, 1], 0.029, 0.022), { detail: 62, melt: 0.01 }); break;
    }
    case 'hood': {
      const f = minus(0.026, join(0.04, ball(0, H + 0.012, -0.02, R * 1.24, R * 1.25, R * 1.22), limb([[0, H + 0.16, -0.08, 0.09], [0, H + 0.2, -0.17, 0.05]]), limb([[0, 0.48, -0.015, 0.15], [0, 0.56, -0.02, 0.17]])), ball(0, H - 0.005, 0.215, 0.152, 0.16, 0.18)); P.add(a, box(0.26, 0.44, H + 0.29, 0.28), f, { detail: 48, fine: () => strokes(f, both2((s) => round([[s * 1.1, H + 0.12], [s * 1.35, H], [s * 1.5, H - 0.12]])), stroke, depth) }); break;
    }
    case 'band': {      // tied round the head, over the hair, with the two ends of it behind
      const up = H + 0.082, r = R * 1.05; P.add(a, [-0.25, up - 0.17, -0.33, 0.25, up + 0.06, 0.25], join(0.012, (x, u, z) => (hypot(max(abs(hypot(x, z + 0.006) - r) - 0.005, 0), max(abs(u - up - z * 0.03) - 0.014, 0)) - 0.014) * 0.88, ball(0, up, -0.215, 0.034), pull([0.01, up, -0.21], [0.075, up - 0.13, -0.27], 0.034, { flat: 0.6, tip: 0.6 }), pull([-0.01, up, -0.21], [-0.055, up - 0.15, -0.265], 0.034, { flat: 0.6, tip: 0.6 })), { detail: 52, melt: 0.02 });
      if (b) P.add(b, [-0.08, up - 0.07, 0.12, 0.08, up + 0.08, 0.28], press([0, up + 0.004, r + 0.012], [0, 0.1, 1], 0.045, 0.03), { detail: 58, melt: 0.014, shine: 0.5 }); break;
    }
    case 'great': {      // open in front, with the visor pushed up and a plume from the top of it
      const f = join(0.022, bowl(0.206, 0.205), both(roll([[0.188, y, 0.03, 0.036], [0.195, H - 0.01, 0.045, 0.045], [0.165, H - 0.1, 0.085, 0.036]], { uneven: 0 })), keep(0.016, ball(0, H - 0.01, -0.03, 0.212, 0.15, 0.2), side([0, 0, -0.02], [0, 0, 1])));
      P.add(a ?? STEEL, [-0.27, H - 0.17, -0.27, 0.27, H + 0.27, 0.25], f, { shine: 0.5, detail: 48, fine: beaten(f) });
      P.add(b ?? GOLD, [-0.25, y - 0.02, 0, 0.25, y + 0.11, 0.29], join(0.01, limb([-1.25, -0.75, -0.25, 0.25, 0.75, 1.25].map((t) => [sin(t) * 0.212, y + 0.045 + 0.02 * cos(t), cos(t) * 0.212, 0.026]))), { ...clothy, shine: 0.5 });
      const plume = roll([[0, H + 0.225, -0.01, 0.04], [0, H + 0.34, -0.05, 0.062], [0, H + 0.33, -0.17, 0.066], [0, H + 0.2, -0.27, 0.045], [0, H + 0.08, -0.3, 0.02]], { uneven: 0.12, seed: 5 }); P.add(RED, [-0.1, H + 0.04, -0.37, 0.1, H + 0.43, 0.07], plume, { detail: 50, fine: () => strokes(plume, [-0.02, 0.02].map((q) => [[[q, H + 0.6, 0.02], [0, -1, 0]], [[q, H + 0.6, -0.1], [0, -1, 0]], [[q, H + 0.45, -0.5], [0, -0.5, 0.86]], [[q, H + 0.2, -0.6], [0, 0, 1]]]), stroke, depth) }); break;
    }
    case 'mitre': {      // two flat leaves, one in front and one behind, pressed together at the sides
      const w = (u) => (u < 0.12 ? mix(0.196, 0.205, u / 0.12) : 0.205 * Math.sqrt(max(0.004, 1 - ((u - 0.12) / 0.225) ** 1.5))), d = (u) => mix(0.196, 0.07, Math.min(1, max(0, u) / 0.3)), f = keep(0.02, (x, u, z) => { const h = u - y, p = w(max(0, Math.min(0.34, h))), q = d(h); return max((hypot(x / p, z / q) - 1) * Math.min(p, q) * 0.8, y - 0.005 - u, h - 0.345); }, side([0, y - 0.005, 0], [0, -1, 0])), cleft = roll([[-0.24, y + 0.2, 0, 0.03], [0, y + 0.32, 0, 0.034], [0.24, y + 0.2, 0, 0.03]], { uneven: 0 });
      P.add(a ?? 0xf6eedd, box(0.25, y - 0.02, y + 0.38), minus(0.025, f, cleft), { detail: 48 }); const front = (x, h) => d(h) * Math.sqrt(max(0, 1 - (x / w(h)) ** 2));
      P.add(b ?? GOLD, box(0.25, y - 0.02, y + 0.3), join(0.008, belt(0.199, 0.012), limb([0.03, 0.1, 0.17, 0.25].map((h) => [0, y + h, front(0, h) + 0.004, 0.021])), limb([-0.075, 0, 0.075].map((x) => [x, y + 0.165, front(x, 0.165) + 0.004, 0.021]))), { ...clothy, shine: 0.45 }); break;
    }
    case 'kabuto': {      // a bowl, three rows of plates that hang down round the neck, and a crest like a new moon
      const rows3 = keep(0.014, turned([[H - 0.115, 0.268], [H - 0.066, 0.238], [H - 0.056, 0.252], [H - 0.011, 0.222], [H - 0.001, 0.234], [H + 0.075, 0.19]], { z: -0.012, k: 0.01 }), (x, u, z) => (z - 0.02 - 0.1 * max(0, abs(x) - 0.17)) * 0.9), f = join(0.02, bowl(0.206, 0.205), rows3, pull([0, y + 0.02, 0.15], [0, y + 0.034, 0.24], 0.12, { flat: 0.26, tip: 0.75 }));
      P.add(a ?? 0x4a4458, [-0.31, H - 0.14, -0.31, 0.31, H + 0.27, 0.29], f, { shine: 0.45, detail: 48, fine: beaten(f) });
      P.add(b ?? GOLD, [-0.24, y - 0.01, 0.13, 0.24, y + 0.31, 0.29], join(0.012, both(limb([[0, y + 0.055, 0.226, 0.034], [0.085, y + 0.085, 0.225, 0.031], [0.155, y + 0.17, 0.205, 0.026], [0.17, y + 0.265, 0.185, 0.0175]]))), { ...clothy, shine: 0.5 }); break;
    }
    case 'winged': {      // three feathers a side, each pulled out by itself
      const f = bowl(0.206, 0.205); P.add(a ?? STEEL, box(0.26, y - 0.03, H + 0.29), join(0.012, f, ball(0, H + 0.238, -0.008, 0.034)), { shine: 0.5, detail: 48, fine: beaten(f) });
      const feather = (up, out, r) => pull([0.19, y + 0.03 + up * 0.03, -0.015], [out, y + 0.09 + up * 0.1, -0.075], r, { side: [0, 0, 1], flat: 0.45, tip: 0.55 }); P.add(b ?? 0xf6eedd, [-0.38, y - 0.03, -0.17, 0.38, y + 0.36, 0.07], join(0.004, both(feather(2.1, 0.315, 0.05)), both(feather(1, 0.33, 0.046)), both(feather(0, 0.3, 0.041))), { detail: 50, melt: 0.02 }); break;
    }
    case 'wizard': {      // a tall one that has been sat on now and then
      const f = join(0.03, flat(0.285 * wide, 0.021, 0.02), turned([[y - 0.01, 0.2], [y + 0.05, 0.182], [y + 0.16, 0.128], [y + 0.25, 0.08]], { k: 0.03 }), limb([[0, y + 0.22, 0, 0.082], [0.015, y + 0.32, -0.02, 0.056], [0.07, y + 0.4, -0.055, 0.037], [0.135, y + 0.405, -0.075, 0.02]])), back = (g) => moved((x, u, z) => g(x, u + y, z), [0, y + 0.004, -0.012], { x: -0.2 }); on = back;
      P.add(a ?? 0x5b4bb8, [-0.33, y - 0.1, -0.36, 0.33, y + 0.46, 0.33], back(f), { detail: 46, fine: () => back(strokes(f, [-0.9, 0.5, 2, 3.4].map((t) => round([[t, y + 0.09], [t + 0.25, y + 0.17], [t + 0.5, y + 0.25]])), stroke, depth)) }); if (b) P.add(b, box(0.24, y - 0.04, y + 0.14), back(belt(0.186, 0.05)), { ...clothy, shine: 0.4 }); break;
    }
    default: hatted(kind);
  }
  more?.(P, { late, y, H, R, on, bowl });
}
const on2 = (f, at) => moved(f, at, { x: BACK });
const both2 = (f) => [f(-1), f(1)];
