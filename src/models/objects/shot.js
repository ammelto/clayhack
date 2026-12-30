// What is shot or thrown, and what it is shot with. A bow's two ends say who made it, and so do the feathers of an arrow.
import { ball, curved, disc, less, many, pair, point, put, rod, round, sheet, slab, string, wound, at } from '../form/bits.js';
import { BONE, BRONZE, CRUDE, HIDE, INK, IRON, METAL, PALE, RED, RUNED, SILVER, STEEL, WHITE, WOOD, cord, grip, lay } from '../form/item.js';

const Y = 0.055, bend = (list) => string(list.map(([x, z, r]) => [x, Y, z, r])), strung = (P, x, a, b) => cord(P, WHITE, [[x, Y, a], [x, Y, (a + b) / 2], [x, Y, b]], 0.0135);
// Three of them, laid across each other. head(P, put it here): the point; feathers: [colour, how wide, how long].
const AT = [[-0.1, 0.13], [0.02, -0.12], [0.12, 0.08]];
const shafts = (name, { color: wood = WOOD, r = 0.019, from = -0.25, to = 0.2, metal = STEEL, head = [0.045, 0.12], barb, feathers = [null, 0.052, 0.07], joints, more }) => lay(name, (P, { color }) => {
  const place = (i, z, side = 0) => { const [x, t] = AT[i]; return [x + (z / 0.45) * t * 2 * 0.6 + side, 0.04 + i * 0.021, z - side * t * 1.2]; };
  put(P, wood, many(3, (i) => rod(place(i, from), place(i, to), r)), { k: 0.002, detail: 60, melt: 0.008, ...(joints && { paint: (x, y, z) => (Math.abs(((((z + 0.3) / 0.11) % 1) + 1) % 1 - 0.5) > 0.42 ? joints : wood) }) });
  put(P, metal, many(3, (i) => [point(place(i, to - 0.01), place(i, to + head[1]), head[0], { side: [1, 0, 0], flat: 0.55, tip: 0.2 }), barb && pair((s) => point(place(i, to + 0.02), place(i, to - 0.035, s * 0.05), 0.022, { flat: 0.8, tip: 0.4 }))]), { ...METAL, k: 0.004, detail: 60 });
  const [c, w, l] = feathers; put(P, c ?? color, many(3, (i) => { const [x, y, z] = place(i, from + l * 0.62), a = Math.atan2(AT[i][1] * 1.2 * 1.1, 0.45); return at(sheet([[-0.008, l * 0.75], [0.008, l * 0.75], [w, l * 0.1], [w, -l * 0.75], [0, -l * 0.42], [-w, -l * 0.75], [-w, l * 0.1]], { y: 0, t: 0.013, rim: 0.011 }), [x, y + 0.006, z], { y: a }); }), { k: 0.002, detail: 60, melt: 0.008 }); more?.(P, place);
});

export default [
  // ---- bows ----
  lay('bow', (P) => { put(P, WOOD, bend([[-0.09, -0.43, 0.02], [0.03, -0.31, 0.03], [0.13, -0.13, 0.036], [0.15, 0, 0.038], [0.13, 0.13, 0.036], [0.03, 0.31, 0.03], [-0.09, 0.43, 0.02]])); grip(P, HIDE, -0.07, 0.07, 0.045, Y, 0.148); strung(P, -0.088, -0.42, 0.42); }),
  // Its ends curl away again, like two leaves.
  lay('elven bow', (P) => { put(P, PALE, bend([[0.02, -0.47, 0.012], [-0.075, -0.42, 0.024], [-0.04, -0.31, 0.03], [0.08, -0.17, 0.034], [0.11, 0, 0.034], [0.08, 0.17, 0.034], [-0.04, 0.31, 0.03], [-0.075, 0.42, 0.024], [0.02, 0.47, 0.012]])); put(P, 0x5fae7a, pair((s) => sheet(curved([[-0.07, s * 0.4], [-0.005, s * 0.41], [0.075, s * 0.47], [0, s * 0.485]], 3), { y: Y + 0.004, t: 0.026, rim: 0.014 })), { k: 0.002 }); grip(P, 0x4f8a62, -0.06, 0.06, 0.042, Y, 0.108); strung(P, -0.082, -0.4, 0.4); }),
  // Short and thick, with horn at the ends.
  lay('orcish bow', (P) => { put(P, 0x6f4d38, [bend([[-0.07, -0.33, 0.034], [0.06, -0.24, 0.042], [0.12, -0.08, 0.046], [0.12, 0.08, 0.046], [0.06, 0.24, 0.042], [-0.07, 0.33, 0.034]])]); put(P, BONE, pair((s) => string([[-0.055, Y, s * 0.325, 0.036], [-0.1, Y, s * 0.385, 0.03], [-0.08, Y, s * 0.45, 0.01]]))); grip(P, 0xb8946a, -0.08, 0.08, 0.053, Y, 0.124); strung(P, -0.1, -0.37, 0.37); }),
  // Taller than whoever holds it, and it is not held in the middle.
  lay('yumi', (P) => { put(P, 0x4a2c30, bend([[-0.05, -0.47, 0.018], [0.03, -0.36, 0.028], [0.105, -0.19, 0.032], [0.09, 0, 0.032], [0.085, 0.18, 0.03], [0.05, 0.36, 0.026], [-0.05, 0.47, 0.016]]), { paint: (x, y, z) => ([-0.36, -0.25, 0.06, 0.18, 0.3].some((b) => Math.abs(z - b) < 0.018) ? RED : 0x4a2c30), detail: 52 }); grip(P, WHITE, -0.17, -0.07, 0.04, Y, 0.103); strung(P, -0.05, -0.46, 0.46); }),
  lay('crossbow', (P) => {
    put(P, WOOD, [slab(0, 0.065, -0.05, 0.044, 0.046, 0.31, 0.024), string([[0, 0.06, -0.3, 0.048], [0, 0.05, -0.4, 0.062]])], { k: 0.04 }); put(P, STEEL, string([[-0.29, 0.075, 0.07, 0.02], [-0.18, 0.08, 0.19, 0.034], [0, 0.085, 0.24, 0.042], [0.18, 0.08, 0.19, 0.034], [0.29, 0.075, 0.07, 0.02]]), METAL);
    cord(P, WHITE, [[-0.285, 0.08, 0.07], [-0.14, 0.105, -0.03], [0, 0.125, -0.1], [0.14, 0.105, -0.03], [0.285, 0.08, 0.07]], 0.0145); put(P, BRONZE, [slab(0, 0.115, -0.13, 0.034, 0.02, 0.036, 0.012)], METAL);
  }),
  // ---- what goes with them ----
  shafts('arrow', {}), shafts('elven arrow', { color: PALE, metal: RUNED, head: [0.036, 0.15], feathers: [0x5fae7a, 0.044, 0.095], r: 0.0175 }), shafts('orcish arrow', { color: 0x6f4d38, metal: CRUDE, head: [0.054, 0.11], barb: true, feathers: [INK, 0.058, 0.062], r: 0.023 }),
  shafts('silver arrow', { color: 0x6d7690, metal: SILVER, head: [0.044, 0.14], feathers: [WHITE, 0.05, 0.072] }), shafts('ya', { color: 0xdcc27c, joints: 0x9a7a3c, metal: STEEL, head: [0.03, 0.13], feathers: [WHITE, 0.05, 0.1], more: (P, place) => put(P, RED, many(3, (i) => rod(place(i, -0.09), place(i, -0.06), 0.027)), { k: 0.002, detail: 60, melt: 0.008 }) }),
  shafts('crossbow bolt', { from: -0.15, to: 0.1, r: 0.03, metal: IRON, head: [0.046, 0.1], feathers: [HIDE, 0.052, 0.055] }), shafts('dart', { from: -0.13, to: 0.05, r: 0.026, head: [0.028, 0.16], feathers: [RED, 0.062, 0.062] }),
  // ---- by hand ----
  lay('shuriken', (P) => put(P, STEEL, less(0.01, sheet(round(4, (c, s, i, a) => [[Math.cos(a) * 0.235, Math.sin(a) * 0.235], [Math.cos(a + 0.62) * 0.075, Math.sin(a + 0.62) * 0.075]], 0.3), { y: 0.045, t: 0.034, rim: 0.012, bevel: 0.06 }), disc(0, 0.045, 0, 0.034, 0.08)), METAL)),
  lay('boomerang', (P) => put(P, 0xc8863c, sheet(curved([[-0.32, -0.16], [-0.26, -0.21], [-0.1, -0.03], [0, 0.05], [0.1, -0.03], [0.26, -0.21], [0.32, -0.16], [0.17, 0.09], [0, 0.18], [-0.17, 0.09]], 3), { y: 0.045, t: 0.032, rim: 0.014, bevel: 0.05 }), { paint: (x) => (Math.abs(Math.abs(x) - 0.24) < 0.022 || Math.abs(Math.abs(x) - 0.17) < 0.018 ? RED : 0xc8863c), detail: 54 })),
  lay('sling', (P) => { put(P, 0xb08a5a, [pair((s) => string([[s * 0.09, 0.04, 0.12, 0.022], [s * 0.15, 0.03, 0, 0.018], [s * 0.05, 0.03, -0.14, 0.017], [s * -0.03, 0.045 - s * 0.012, -0.26, 0.017], [s * 0.05, 0.03, -0.36, 0.018]]))]); put(P, HIDE, less(0.016, ball(0, 0.045, 0.15, 0.125, 0.045, 0.085), ball(0, 0.1, 0.15, 0.085, 0.05, 0.052))); }),
  // Green, and hollow all the way through.
  lay('rubber hose', (P) => { put(P, 0x4f9a5a, less(0.008, string(many(18, (i, t) => [[Math.cos(i * 0.62) * (0.24 - t * 0.09), 0.05 + 0.05 * t, Math.sin(i * 0.62) * (0.24 - t * 0.09), 0.04]]), 40), ball(0.25, 0.05, -0.03, 0.026)), { shine: 0.5 }); put(P, BRONZE, rod([0.24, 0.05, -0.035], [0.24, 0.05, -0.115], 0.05), METAL); }),
  lay('bullwhip', (P) => { put(P, HIDE, wound(string([[-0.02, 0.05, -0.13, 0.036], [0.15, 0.05, -0.12, 0.034], [0.2, 0.05, 0.06, 0.032], [0.04, 0.05, 0.18, 0.03], [-0.13, 0.055, 0.1, 0.029], [-0.13, 0.065, -0.06, 0.027], [0.02, 0.085, -0.07, 0.025], [0.1, 0.09, 0.04, 0.022], [0, 0.09, 0.09, 0.018], [-0.05, 0.095, 0.02, 0.012]], 48), (x, y, z) => Math.atan2(x, z) * 0.12 + y, 0.05, 0.007, 0.3)); put(P, 0xa4693a, wound(rod([-0.02, 0.055, -0.13], [-0.2, 0.055, -0.33], 0.046), (x, y, z) => z - x * 0.3, 0.045, 0.011, 0.28)); put(P, BRONZE, ball(-0.215, 0.055, -0.345, 0.052), METAL); }),
];
