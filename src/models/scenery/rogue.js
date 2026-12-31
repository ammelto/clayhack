// The Rogue's back streets. Their one thing is that nothing is straight: every floor hangs further over the street than the one below, and somebody holds it up with a prop.
import { IRON, WOOD } from '../form/ornament.js';
import { as1, at, ball, bit, disc, hoop, lathe, less, many, pair, point, put, rock, rod, round, slab, string } from '../form/bits.js';
import { DARK, arch, door, footed, laid, luck, pane, square, worn } from '../form/house.js';
import { GOLD, LIT, gable, lights, own } from '../form/village.js';
import { PI, TAU, abs, atan2, cos, hypot, max, min, saw, sin, sm, smax } from '../form/shapes.js';

const PLASTER = 0xc9b99a, TIMBER = 0x5a4234, SLATE = 0x5c6470, BRICK = 0x8a5a4a, COBBLE = 0x837a74, SACK = 0xb8955c;
const brick = (x, y, z, w, h, d) => laid(slab(x, y, z, w, h, d, 0.02), (a, c) => square(w, d)(a - x, c - z), { h: 0.075, w: 0.15, edge: 0.024, deep: 0.014 });
// A floor of a house: plaster between beams. lean: how far it is turned over.
const floor = (x, y, z, w, h, d, lean, turn = 0) => { const to = (b) => at(b, [x, y, z], { z: lean, y: turn }); return { wall: to(slab(0, 0, 0, w, h, d, 0.02)), beams: [...pair((s) => rod([s * w * 0.94, -h, d], [s * w * 0.94, h, d], 0.024)), rod([-w, -h, d], [w, -h, d], 0.027), rod([-w, h * 0.96, d], [w, h * 0.96, d], 0.024), rod([w * 0.9, -h, d + 0.004], [w * 0.42, h * 0.9, d + 0.004], 0.018)].map(to), at: (px, py, more = 0) => [x + (px * cos(lean) - py * sin(lean)), y + px * sin(lean) + py * cos(lean), z + d + more] }; };
const crooked = (P, list, { detail = 40 } = {}) => { const all = list.map((f) => floor(...f)); put(P, PLASTER, all.map((f) => f.wall), { k: 0.01, detail, melt: 0.02 }); put(P, TIMBER, all.flatMap((f) => f.beams), { k: 0.008, detail: detail + 4 }); return all; };
export default [
  own('thief-house', (P) => {
    const [a, b, c] = crooked(P, [[0, 0.15, 0, 0.23, 0.16, 0.2, 0], [0.025, 0.42, 0.03, 0.27, 0.13, 0.23, -0.06], [-0.01, 0.66, 0.05, 0.29, 0.12, 0.255, 0.07]]); put(P, SLATE, at(gable(0.33, 0, 0.34, 0.31, { flip: true, t: 0.03 }), [-0.02, 0.78, 0.04], { z: 0.1 }), { detail: 42, melt: 0.02 });
    door(P, [-0.09, 0, 0.2], 0.068, 0.12, { color: 0x6a3a34, frame: TIMBER }); pane(P, [b.at(-0.09, 0.01), b.at(0.09, 0.01), c.at(0.0, 0.0)], 0.046, { frame: TIMBER }); P.trim(TIMBER, rod([0.42, 0, 0.12], [0.27, 0.42, 0.1], 0.026)); P.trim(BRICK, [slab(0.16, 1.0, -0.1, 0.05, 0.14, 0.05), slab(0.16, 1.14, -0.1, 0.062, 0.022, 0.062)]);
  }),
  // The tavern in the cellar: a door that nobody has a key for, and a barrel to say what it is.
  own('thief-den', (P) => {
    put(P, BRICK, brick(0, 0.17, 0, 0.42, 0.19, 0.28), { detail: 44, melt: 0.02 }); put(P, SLATE, at(gable(0.48, 0, 0.27, 0.36, { sag: 0.05, t: 0.03 }), [0, 0.37, 0], { z: -0.035 }), { detail: 40, melt: 0.03 }); door(P, [-0.18, 0, 0.28], 0.085, 0.13, { color: 0x6a3a34, frame: TIMBER }); pane(P, [[0.08, 0.2, 0.28], [0.26, 0.2, 0.28]], 0.052, { frame: TIMBER });
    P.trim(IRON, rod([-0.38, 0.33, 0.27], [-0.38, 0.33, 0.44], 0.02)); P.trim(WOOD, [at(lathe([[-0.075, 0.045], [0, 0.062], [0.075, 0.045]]), [-0.38, 0.23, 0.4], { z: PI / 2 }), lathe([[0, 0.066], [0.09, 0.085], [0.18, 0.066]], { x: 0.37, z: 0.37 })]); P.trim(IRON, [rod([-0.38, 0.33, 0.4], [-0.38, 0.27, 0.4], 0.013), hoop(0.37, 0.05, 0.37, 0.077, 0.014), hoop(0.37, 0.13, 0.37, 0.077, 0.014)]); P.trim(BRICK, slab(0.24, 0.66, -0.1, 0.055, 0.13, 0.055));
  }),
  // A cart with what fell off another cart.
  own('thief-cart', (P) => {
    put(P, WOOD, [slab(0, 0.2, 0, 0.25, 0.026, 0.16), ...pair((s) => slab(0, 0.26, s * 0.155, 0.25, 0.055, 0.02)), slab(-0.24, 0.26, 0, 0.02, 0.055, 0.16), ...pair((s) => rod([0.22, 0.2, s * 0.12], [0.44, 0.12, s * 0.1], 0.02)), rod([0.42, 0.13, -0.1], [0.42, 0.13, 0.1], 0.019), rod([0.4, 0.13, 0], [0.4, 0, 0], 0.022)], { k: 0.01, detail: 46 }); put(P, TIMBER, pair((s) => [at(hoop(0, 0, 0, 0.13, 0.025), [-0.03, 0.15, s * 0.2], { x: PI / 2 }), ...many(3, (i) => rod([-0.03 - 0.12 * cos(i * 1.05), 0.15 - 0.12 * sin(i * 1.05), s * 0.2], [-0.03 + 0.12 * cos(i * 1.05), 0.15 + 0.12 * sin(i * 1.05), s * 0.2], 0.016))]), { k: 0.008, detail: 48 }); P.trim(TIMBER, rod([-0.03, 0.17, -0.2], [-0.03, 0.17, 0.2], 0.024));
    put(P, SACK, [ball(-0.12, 0.32, 0.02, 0.105, 0.115, 0.1), ball(0.07, 0.3, -0.03, 0.09, 0.095, 0.085), rod([-0.12, 0.4, 0.02], [-0.11, 0.48, 0.02], 0.036, 0.045)], { k: 0.03, detail: 48 }); P.trim(GOLD, [ball(0.13, 0.3, 0.09, 0.05), lathe([[0.27, 0.035], [0.31, 0.018], [0.36, 0.05], [0.41, 0.056]], { x: 0.17, z: -0.02 })]);
  }),
  // The way down, left open. They were in a hurry, going by what lies round it.
  own('thief-hatch', (P) => {
    put(P, COBBLE, less(0.015, bit((x, y, z) => { const r = Math.floor((z + 2) / 0.115), p = saw(x / 0.15 + (r & 1) * 0.5) - 0.5, q = saw((z + 2) / 0.115) - 0.5, e = max(abs(p) * 0.15 - 0.05, abs(q) * 0.115 - 0.035, 0); return 0.6 * smax(hypot(x / 1.2, z) - 0.46 + 0.02 * sin(atan2(x, z) * 7), max(y - 0.07 + e * 1.1, -y), 0.02); }, -0.56, 0, -0.47, 0.56, 0.075, 0.47), slab(-0.06, 0.08, 0, 0.17, 0.05, 0.17)), { detail: 40, melt: 0.01 }); put(P, DARK, slab(-0.06, 0.018, 0, 0.18, 0.02, 0.18), { detail: 36 });
    put(P, WOOD, [at(slab(0, 0.17, 0, 0.17, 0.17, 0.022), [-0.06, 0.05, -0.2], { x: -0.28 }), ...many(2, (i) => rod([-0.14, 0.055 - i * 0.012, 0.02 + i * 0.09], [0.02, 0.055 - i * 0.012, 0.02 + i * 0.09], 0.018))], { detail: 44 }); P.trim(IRON, at(hoop(0, 0, 0, 0.034, 0.014), [-0.06, 0.24, -0.23], { x: PI / 2 - 0.28 })); P.trim(GOLD, [[0.24, 0.08, 0.12], [0.31, 0.08, 0.05], [0.2, 0.08, 0.24], [0.33, 0.08, 0.17], [0.05, 0.08, 0.3]].map(([x, y, z]) => disc(x, y, z, 0.042, 0.018))); put(P, SACK, [footed(ball(0.35, 0.12, -0.12, 0.11, 0.11, 0.1), 0.03), rod([0.35, 0.2, -0.12], [0.37, 0.27, -0.11], 0.034, 0.045)], { k: 0.03, detail: 48 });
  }),
  // Two houses that have leaned on each other for so long that neither could stand alone, with a way across under the roofs.
  own('thief-pair', (P) => {
    const all = crooked(P, [[-0.33, 0.17, 0, 0.19, 0.18, 0.22, 0], [-0.3, 0.47, 0.03, 0.21, 0.14, 0.25, -0.09], [-0.25, 0.73, 0.04, 0.21, 0.13, 0.26, -0.13], [0.33, 0.14, -0.02, 0.19, 0.15, 0.22, 0], [0.31, 0.4, 0, 0.21, 0.13, 0.25, 0.08], [0.27, 0.64, 0.02, 0.21, 0.12, 0.26, 0.12]], { detail: 35 });
    put(P, SLATE, [at(gable(0.32, 0, 0.32, 0.245, { flip: true, t: 0.03 }), [-0.22, 0.87, 0.03], { z: -0.13 }), at(gable(0.32, 0, 0.27, 0.245, { flip: true, t: 0.03 }), [0.255, 0.77, 0.02], { z: 0.12 })], { detail: 36, melt: 0.02 }); put(P, WOOD, [slab(0.0, 0.46, 0.05, 0.17, 0.022, 0.1), ...pair((s) => rod([-0.15, 0.55, 0.05 + s * 0.09], [0.15, 0.53, 0.05 + s * 0.09], 0.016)), ...many(3, (i) => rod([-0.09 + i * 0.09, 0.46, 0.14], [-0.09 + i * 0.09, 0.55, 0.14], 0.015))], { k: 0.008, detail: 42 });
    door(P, [-0.36, 0, 0.22], 0.068, 0.12, { color: 0x6a3a34, frame: TIMBER }); door(P, [0.34, 0, 0.2], 0.064, 0.1, { color: 0x4a5a4a, frame: TIMBER }); pane(P, [all[1].at(-0.06, 0), all[2].at(0.04, 0), all[4].at(0.06, 0), all[5].at(-0.03, 0)], 0.045, { frame: TIMBER }); P.trim(LIT, ball(0, 0.38, 0.05, 0.045)); P.trim(IRON, rod([0, 0.45, 0.05], [0, 0.4, 0.05], 0.014));
  }),
  // Room upon room, as they came by them. On top sits whoever sees everybody coming.
  own('thief-tower', (P) => {
    put(P, BRICK, brick(0, 0.2, 0, 0.35, 0.22, 0.31), { detail: 34, melt: 0.02 }); const all = crooked(P, [[0.04, 0.54, 0.02, 0.33, 0.13, 0.28, -0.05], [-0.05, 0.8, 0.04, 0.28, 0.13, 0.26, 0.09], [0.05, 1.05, 0.03, 0.23, 0.12, 0.22, -0.08]], { detail: 33 });
    put(P, SLATE, [at(gable(0.27, 0, 0.34, 0.28, { flip: true, t: 0.03 }), [0.06, 1.18, 0.02], { z: -0.13 }), at(gable(0.17, 0, 0.13, 0.13, { t: 0.02 }), [-0.41, 0.66, 0.05], { z: 0.12 })], { detail: 38, melt: 0.02 }); put(P, PLASTER, at(slab(0, 0, 0, 0.12, 0.1, 0.11, 0.02), [-0.4, 0.55, 0.05], { z: 0.08 }), { detail: 42 }); put(P, TIMBER, [rod([-0.52, 0, 0.12], [-0.42, 0.47, 0.08], 0.03), rod([-0.36, 0.28, 0], [-0.44, 0.47, 0], 0.03), rod([0.5, 0, 0.14], [0.36, 0.48, 0.14], 0.03), rod([0.33, 0.7, 0.1], [0.24, 0.97, 0.1], 0.024)], { detail: 42 });
    door(P, [-0.12, 0, 0.31], 0.085, 0.14, { color: 0x6a3a34, frame: TIMBER }); pane(P, [[0.17, 0.22, 0.31], all[0].at(-0.14, 0), all[0].at(0.12, 0), all[1].at(-0.09, 0), all[1].at(0.1, 0), all[2].at(0, 0), [-0.4, 0.56, 0.165]], 0.047, { frame: TIMBER }); P.trim(IRON, [rod([0.36, 0.6, 0.28], [0.46, 0.62, 0.32], 0.017)]); P.trim(LIT, ball(0.46, 0.56, 0.32, 0.045)); P.trim(BRICK, slab(-0.08, 1.38, -0.12, 0.05, 0.14, 0.05));
  }),
  // A street lamp that somebody has leaned on.
  own('thief-lamp', (P) => { put(P, IRON, [disc(0, 0.025, 0, 0.09, 0.03), string([[0, 0.02, 0, 0.034], [0.02, 0.3, 0, 0.026], [0.09, 0.6, 0, 0.026], [0.2, 0.68, 0, 0.022]], 12)], { k: 0.02, detail: 52 }); P.trim(LIT, ball(0.21, 0.58, 0, 0.066, 0.075, 0.066)); P.trim(IRON, [lathe([[0.63, 0.095], [0.68, 0.06], [0.72, 0.02]], { x: 0.21 }), disc(0.21, 0.505, 0, 0.055, 0.018)]); }),
  own('thief-loot', (P) => { put(P, WOOD, [slab(-0.07, 0.11, -0.03, 0.17, 0.115, 0.13, 0.02), at(slab(0, 0, 0, 0.095, 0.09, 0.095, 0.018), [0.19, 0.09, 0.07], { y: 0.4 })], { detail: 48 }); P.trim(TIMBER, [...pair((s) => slab(-0.07 + s * 0.13, 0.11, 0.1, 0.022, 0.115, 0.014, 0.008)), rod([-0.18, 0.02, 0.105], [0.04, 0.2, 0.105], 0.019)]); put(P, SACK, [ball(-0.04, 0.29, -0.03, 0.105, 0.09, 0.095), rod([-0.04, 0.35, -0.03], [-0.02, 0.44, -0.02], 0.034, 0.046)], { k: 0.03, detail: 50 }); P.trim(GOLD, [ball(0.19, 0.2, 0.07, 0.045), disc(0.05, 0.022, 0.19, 0.04, 0.018), disc(-0.05, 0.022, 0.22, 0.04, 0.018)]); }),
];
