// What is worn on the head, the hands, the feet and the shoulders. The hats are the very ones the heroes wear (bodies/hats.js), set down on their brims.
// What can't be told apart yet shares a model: the shining helmets, the four mystery cloaks, the gauntlets, the seven magic boots, and a conical hat until it is on your head.
import { hat, hatted } from '../bodies/hats.js';
import { as1, ball, bit, hoop, lathe, less, many, only, pair, point, put, rod, sheet, string, wound } from '../form/bits.js';
import { BONE, BRONZE, GOLD, HIDE, INK, METAL, STEEL, WHITE, flat, one } from '../form/item.js';
import { round, strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { hypot, limb, max, minus, side, turned } from '../form/shapes.js';

const LATE = 0.5, { stroke, depth } = rules(LATE), dark = (c, k = 0.72) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);
const head = (names, kind, colors) => one(names, (P, { color }) => hat(P, [kind, ...(colors ?? [color, color])], { H: 0.012 - hatted(kind), R: 0.185, late: LATE }));

// ---- boots, always two of them ----
const boots = (names, { top = 0.24, wide = 0.074, toe, cuff, sole = HIDE, color: own, more }) => one(names, (P, { color }) => {
  const c = own ?? color, one = (s) => { const x = s * 0.125; return [string([[x, 0.075, -0.05, wide * 1.02], [x, (top + 0.06) / 2, -0.06, wide * 0.94], [x, top - 0.02, -0.062, wide * 1.04]]), toe ? toe(x, s) : string([[x, 0.07, -0.03, wide], [x * 1.04, 0.062, 0.06, wide * 0.95], [x * 1.1, 0.058, 0.115, wide * 0.88]])]; };
  put(P, c, pair((s) => less(0.014, only(0.012, as1(0.034, one(s)), side([0, 0.022, 0], [0, -1, 0])), ball(s * 0.125, top + wide * 0.85, -0.062, wide * 0.72, wide * 0.85, wide * 0.72))), { k: 0.002, detail: 50 });
  put(P, sole, pair((s) => only(0.008, as1(0.03, string([[s * 0.125, 0.02, -0.055, wide * 1.04], [s * 0.13, 0.02, 0.05, wide * 1.02], [s * 0.137, 0.02, 0.12, wide * 0.92]])), (x, y) => Math.max(y - 0.034, 0.002 - y))), { k: 0.002, melt: 0 });
  if (cuff) put(P, cuff === true ? dark(c) : cuff, pair((s) => hoop(s * 0.125, top + 0.012, -0.062, wide * 0.92, 0.026)), { k: 0.002, detail: 52 }); more?.(P, c);
});

// ---- cloaks: hollow, open in front, with a pin where the two sides meet ----
const open = (x, y, z) => max((Math.abs(x) - 0.016 - 0.17 * max(0, 0.46 - y)) * 0.85, 0.02 - z);
export const cloak = (names, colors, { wide = 1, more } = {}) => one(names, (P, { color }) => {
  const [c, pin] = colors ?? [color, GOLD], points = [[0, 0.27], [0.1, 0.262], [0.24, 0.226], [0.36, 0.175], [0.44, 0.115], [0.5, 0.085]].map(([y, r]) => [y, r * wide]), swell = (a, y) => 0.011 * Math.cos(a * 7) * (1 - y * 1.6), out = turned(points, { sz: 0.95, k: 0.03, swell }), in_ = turned([[-0.05, 0.218], ...points.slice(1).map(([y, r]) => [y, r - 0.052])], { sz: 0.95, k: 0.03, swell });
  put(P, c, [bit(minus(0.014, minus(0.02, out, open), in_), -0.29 * wide, 0, -0.29 * wide, 0.29 * wide, 0.5, 0.28 * wide), hoop(0, 0.475, 0, 0.095, 0.032)], { k: 0.02, detail: 46, fine: () => strokes(out, [1.2, 1.75, 2.3, 2.85, -2.85, -2.3, -1.75, -1.2].map((a) => round([[a, 0.38], [a, 0.24], [a, 0.08]])), stroke, depth * 0.55) });
  if (more) more(P, c); else put(P, pin, ball(0, 0.445, 0.125, 0.042, 0.042, 0.034), METAL);
});

export default [
  // A coat with nobody in it, for whatever has no model of its own.
  one('.armor', (P, { color }) => { put(P, color, less(0.02, as1(0.03, lathe([[0.004, 0.17], [0.13, 0.19], [0.24, 0.17], [0.33, 0.13], [0.39, 0.085]], { sz: 0.8, k: 0.03 }), pair((s) => string([[s * 0.11, 0.32, 0, 0.066], [s * 0.21, 0.24, 0.02, 0.062], [s * 0.265, 0.15, 0.04, 0.064]]))), ball(0, 0.42, 0.01, 0.072, 0.07, 0.066)), { detail: 46 }); put(P, HIDE, bit((x, y, z) => hypot(hypot(x, z / 0.8) - 0.186, y - 0.12) - 0.026, -0.215, 0.09, -0.18, 0.215, 0.15, 0.18)); put(P, BRONZE, ball(0, 0.12, 0.165, 0.04, 0.036, 0.024), METAL); }),

  // ---- hats ----
  head(['helm of brilliance', 'helmet', 'helm of caution', 'helm of opposite alignment', 'helm of telepathy'], 'helm'), head(['cornuthaum', 'dunce cap'], 'cone', [0x4a72c4, GOLD]), head('fedora', 'fedora', [0x8a5a3a, 0x3a2a24]), head('dented pot', 'pot', [0x5a5a68]),
  head('dwarvish iron helm', 'lamp', [0xe8b03a, 0xfff4c0]), head('elven leather helm', 'robin', [0x6a8a4a, 0xd1483f]), head('orcish helm', 'horned', [0x6a6870, BONE]),

  // ---- hands and feet ----
  flat(['leather gloves', 'gauntlets of fumbling', 'gauntlets of power', 'gauntlets of dexterity'], (P, { color }) => {
    const glove = (s) => as1(0.014, ball(s * 0.15, 0.062, 0, 0.088, 0.056, 0.096), many(3, (i) => string([[s * 0.15 + (i - 1) * 0.052, 0.062, 0.05, 0.036], [s * 0.15 + (i - 1) * 0.062, 0.058, 0.15 + (i === 1 ? 0.03 : 0), 0.034]])), string([[s * 0.09, 0.062, -0.01, 0.038], [s * 0.045, 0.056, 0.075, 0.034]]));
    put(P, color, pair(glove), { k: 0.002, detail: 52 }); put(P, dark(color), pair((s) => wound(rod([s * 0.15, 0.062, -0.075], [s * 0.15, 0.062, -0.165], 0.062, 0.074), (x, y, z) => z, 0.05, 0.01, 0.28)), { k: 0.002 });
  }),
  boots('low boots', { top: 0.15 }),
  // Iron all over, with a cap on the toe and a rivet at each side.
  boots('iron shoes', { top: 0.14, wide: 0.082, color: 0x9ea4b0, sole: INK, cuff: STEEL, more: (P) => put(P, 0x9ea4b0, pair((s) => [ball(s * 0.138, 0.075, 0.115, 0.088, 0.066, 0.074), ball(s * 0.052, 0.09, -0.02, 0.022), ball(s * 0.205, 0.09, -0.02, 0.022)]), { ...METAL, k: 0.002 }) }),
  boots('high boots', { top: 0.38, cuff: true }),
  // All seven of the magic ones turn up at the toe and have a white cuff.
  boots(['speed boots', 'water walking boots', 'jumping boots', 'elven boots', 'kicking boots', 'fumble boots', 'levitation boots'], { top: 0.27, cuff: WHITE, toe: (x, s) => string([[x, 0.07, -0.03, 0.076], [x + s * 0.006, 0.062, 0.08, 0.07], [x + s * 0.014, 0.075, 0.165, 0.044], [x + s * 0.016, 0.125, 0.2, 0.026]]) }),

  // ---- cloaks ----
  cloak(['cloak of protection', 'cloak of invisibility', 'cloak of magic resistance', 'cloak of displacement']),
  cloak('elven cloak', [0x6a7a6a], { more: (P) => put(P, 0x5fae5a, pair((s) => point([0, 0.44, 0.125], [s * 0.085, 0.475, 0.115], 0.036, { flat: 0.7, tip: 0.25 })), { k: 0.008, shine: 0.4 }) }), cloak('orcish cloak', [0x5a4a44], { wide: 0.92, more: (P) => put(P, BONE, string([[-0.085, 0.45, 0.115, 0.03], [0, 0.44, 0.13, 0.026], [0.09, 0.425, 0.115, 0.01]])) }),
  // The hood hangs down behind.
  cloak('dwarvish cloak', [0x8a6a4a], { wide: 0.95, more: (P, c) => { put(P, c, less(0.02, ball(0, 0.5, -0.07, 0.145, 0.1, 0.11), ball(0, 0.56, -0.05, 0.1, 0.075, 0.075))); put(P, 0x3a2a24, ball(0, 0.44, 0.125, 0.042, 0.042, 0.034)); } }),
  cloak('oilskin cloak', [0xf0c03a], { more: (P) => put(P, INK, [0.42, 0.33, 0.24].map((y, i) => pair((s) => ball(s * (0.075 + i * 0.022), y, 0.125 + i * 0.03, 0.027))), { k: 0.002, detail: 56 }) }), cloak('leather cloak', [0x7a4a2c], { more: (P) => put(P, STEEL, [pair((s) => ball(s * 0.078, 0.44, 0.1, 0.036)), string([[-0.078, 0.44, 0.105, 0.015], [0, 0.42, 0.135, 0.015], [0.078, 0.44, 0.105, 0.015]])], METAL) }),
  // It has sleeves, and is closed down the front with gold.
  one('robe', (P, { color }) => {
    const f = turned([[0, 0.25], [0.05, 0.242], [0.18, 0.2], [0.32, 0.165], [0.42, 0.125], [0.48, 0.08]], { sz: 0.9, k: 0.03, swell: (a, y) => 0.011 * Math.cos(a * 6 + 0.5) * max(0, 1 - y * 3) });
    put(P, color, less(0.018, as1(0.026, bit(f, -0.27, 0, -0.25, 0.27, 0.48, 0.25), pair((s) => string([[s * 0.12, 0.41, 0, 0.056], [s * 0.21, 0.32, 0.02, 0.06], [s * 0.285, 0.21, 0.05, 0.082]]))), ball(0, 0.5, 0.012, 0.06, 0.055, 0.056)), { detail: 46, fine: () => strokes(f, [0.7, 1.6, 2.5, -2.5, -1.6, -0.7].map((a) => round([[a, 0.24], [a, 0.14], [a, 0.04]])), stroke, depth) });
    put(P, GOLD, [string([0.045, 0.13, 0.21, 0.29, 0.37, 0.44].map((y) => [0, y, f.r(y) * 0.9 + 0.01, 0.021])), bit((x, y, z) => hypot(hypot(x, z / 0.9) - 0.188, y - 0.25) - 0.02, -0.215, 0.22, -0.2, 0.215, 0.28, 0.2)], { k: 0.01, detail: 52 });
  }),
  // Wound up loosely, with an end left over.
  one('mummy wrapping', (P) => put(P, 0xf0e6cc, [many(3, (i) => bit(limb(many(17, (n, t) => [[Math.cos(t * 6.283) * (0.185 - i * 0.035), 0.06 + i * 0.075 + 0.012 * Math.sin(t * 6.283 + i * 2), Math.sin(t * 6.283) * (0.185 - i * 0.035), 0.05]]), 32), -0.25, 0, -0.25, 0.25, 0.29, 0.25)), ball(0, 0.1, 0, 0.16, 0.1, 0.16), string([[0.17, 0.06, 0.06, 0.04], [0.27, 0.036, 0.13, 0.032], [0.36, 0.034, 0.08, 0.03], [0.4, 0.034, -0.02, 0.028]])], { k: 0.004, detail: 50 })),
  // A white one, lying on its back, with a pocket and what has been spilled on it.
  flat('alchemy smock', (P) => { put(P, 0xf6f4f0, sheet([[-0.2, 0.33], [0.2, 0.33], [0.19, 0.02], [0.1, -0.08], [0.095, -0.17], [-0.095, -0.17], [-0.1, -0.08], [-0.19, 0.02]], { y: 0.034, t: 0.03, rim: 0.024, soft: 0.02 })); put(P, 0xe4ddd2, [string([[-0.085, 0.04, -0.17, 0.02], [-0.075, 0.04, -0.29, 0.02], [0.075, 0.04, -0.29, 0.02], [0.085, 0.04, -0.17, 0.02]]), sheet([[-0.09, 0.13], [0.09, 0.13], [0.08, 0.25], [-0.08, 0.25]], { y: 0.066, t: 0.018, soft: 0.014 })], { k: 0.002 }); put(P, 0x9ccb4f, [ball(-0.075, 0.066, 0.02, 0.058, 0.018, 0.048), ball(0.12, 0.066, 0.075, 0.038, 0.018, 0.038), ball(0.13, 0.066, 0.29, 0.034, 0.018, 0.03)], { k: 0.002, shine: 0.5 }); }),
];
