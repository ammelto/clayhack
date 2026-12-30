// Body armour and shirts, standing up like a little headless guard. What is pressed into each is what is pressed into it on whoever wears it (bodies/outfit.js).
import { BELT, CUT, HIDE, PRINTS, SHIRTS, SUITS, dark } from '../bodies/outfit.js';
import { as1, ball, bit, curved, lathe, less, many, only, pair, point, put, sheet, string } from '../form/bits.js';
import { BONE, GOLD, METAL, STEEL, flat, one } from '../form/item.js';
import { WEAVE, round, strokes } from '../form/marks.js';
import { rules } from '../form/rules.js';
import { hypot, press, sm, turned } from '../form/shapes.js';

const DEEP = 0.86, SHAPE = [[0.002, 0.182], [0.05, 0.194], [0.15, 0.196], [0.25, 0.176], [0.34, 0.138], [0.41, 0.082]], LONG = [[0.002, 0.226], [0.06, 0.222], [0.16, 0.2], [0.27, 0.18], [0.36, 0.14], [0.43, 0.084]], { stroke, depth } = rules(0.5), { atan2, sin, cos } = Math;
// Something laid on the front of it, at angle a and height y.
const torso = (shape = SHAPE, arm = 0.062, reach = [0.285, 0.13]) => {
  const top = shape.at(-1)[0], f = turned(shape, { sz: DEEP, k: 0.03 }), on = (a, y, out = 0) => { const r = f.r(y) + out; return [sin(a) * r, y, cos(a) * r * DEEP]; }, disc = (a, y, r, t, out = 0) => { const at = on(a, y, out); return bit(press(at, [sin(a), 0.12, cos(a)], r, t), at[0] - r, at[1] - r, at[2] - r, at[0] + r, at[1] + r, at[2] + r); };
  const sleeve = (s) => string([[s * 0.115, top - 0.055, 0, arm * 1.1], [s * (reach[0] * 0.75), (top + reach[1]) / 2 + 0.01, 0.015, arm * 1.02], [s * reach[0], reach[1] + 0.03, 0.045, arm * 1.06]]), cuff = (s) => ball(s * (reach[0] + 0.03), reach[1] - 0.03, 0.06, arm * 0.66);
  return { f, on, disc, top, form: less(0.014, less(0.02, as1(0.026, lathe(shape, { sz: DEEP, k: 0.03 }), pair(sleeve)), ball(0, top + 0.035, 0.012, 0.07, 0.075, 0.064)), pair(cuff)) };
};
const pressed = (cut) => { const w = WEAVE[cut]; return w && { fine: () => (x, y, z) => w(atan2(x, z / DEEP) * 0.19, y) * sm(0.4, 0.34, y), detail: 54 }; };
const belt = (P, t, color, y = 0.1, gem) => { const r = t.f.r(y) + 0.006; put(P, color, bit((x, h, z) => hypot(hypot(x, z / DEEP) - r, (h - y) * 0.8) - 0.022, -r - 0.03, y - 0.032, -r, r + 0.03, y + 0.032, r)); if (gem) put(P, gem, t.disc(0, y, 0.042, 0.03, 0.022), METAL); };
const drawn = (t) => ({ fine: () => strokes(t.f, [0.9, 2.1, 3.14, -2.1, -0.9].map((a) => round([[a, 0.33], [a, 0.22], [a, 0.06]])), stroke, depth) });

const suit = (name, { mark, shine, plates, coat, belt: own, gem, long }) => one(name, (P, { color }) => {
  const c = coat ?? color, cut = CUT.get(mark), t = torso(long ? LONG : SHAPE), gloss = shine ? { shine: 0.2 + shine * 0.45 } : {}; put(P, c, t.form, { ...gloss, detail: 46, ...(pressed(cut) ?? drawn(t)) });
  // Plate is beaten in two halves for the chest, with a cap on each shoulder.
  if (plates) put(P, plates === true ? c : plates, [only(0.016, lathe(SHAPE.map(([y, r]) => [y, r + 0.02]), { sz: DEEP, k: 0.03 }), (x, y, z) => Math.max(0.15 - y, y - 0.345, 0.03 - z)), pair((s) => ball(s * 0.165, 0.335, 0, 0.09, 0.062, 0.088))], { ...gloss, k: 0.01, detail: 50 });
  if (cut === 'studs' || cut === 'rings') put(P, STEEL, [0.045, 0.17, 0.25, 0.325].flatMap((y, i) => many(i === 3 ? 7 : 9, (n) => { const a = ((n + (i % 2) / 2) / (i === 3 ? 7 : 9)) * 6.283; return cut === 'rings' ? less(0.006, t.disc(a, y, 0.034, 0.018, 0.004), t.disc(a, y, 0.014, 0.03, 0.022)) : t.disc(a, y, 0.022, 0.02, 0.004); })), { ...METAL, k: 0.001, melt: 0.01 });
  belt(P, t, own ?? BELT, 0.105, gem);
});

const dragons = Object.entries(HIDE).flatMap(([c, hide]) => [
  // Points stand up out of the shoulders, as they do out of a dragon.
  one(`${c} dragon scale mail`, (P) => { const t = torso(); put(P, hide, t.form, { shine: 0.6, ...pressed('scales') }); put(P, BONE, pair((s) => [0, 1].map((i) => point([s * (0.14 + i * 0.065), 0.355 - i * 0.035, -0.01], [s * (0.19 + i * 0.1), 0.5 - i * 0.07, -0.035], 0.036, { flat: 0.8, tip: 0.3 }))), { k: 0.002, detail: 54 }); belt(P, t, GOLD, 0.105, GOLD); }),
  // The hide by itself, spread out, with the spines still down the back of it.
  flat(`${c} dragon scales`, (P) => { put(P, hide, sheet(curved([[0, -0.32], [0.1, -0.23], [0.29, -0.25], [0.2, -0.06], [0.22, 0.1], [0.3, 0.26], [0.1, 0.22], [0, 0.36], [-0.1, 0.22], [-0.3, 0.26], [-0.22, 0.1], [-0.2, -0.06], [-0.29, -0.25], [-0.1, -0.23]], 3), { y: 0.045, t: 0.045, rim: 0.026, bevel: 0.13, soft: 0.034 }), { shine: 0.6, detail: 54, fine: () => (x, y, z) => WEAVE.scales(x, z) }); put(P, dark(hide, hide === HIDE.black ? 1.7 : 0.72), many(5, (i) => ball(0, 0.092, -0.22 + i * 0.11, 0.026, 0.04 - Math.abs(i - 1.5) * 0.004, 0.044)), { k: 0.002 }); }),
]);

const SHORT = [0.225, 0.2], shirt = (name) => one(name, (P) => {
  const [coat] = SHIRTS[name], t = torso(SHAPE.map(([y, r]) => [y * 0.94, r]), 0.068, SHORT); put(P, coat, t.form, { detail: 46, ...drawn(t) });
  // The same print, in the same places, as on whoever wears it (there the hem is at .13, and not on the floor).
  for (const c of new Set(PRINTS[name].map((d) => d[0]))) put(P, c, PRINTS[name].filter((d) => d[0] === c).map(([, x, y]) => t.disc(Math.asin(Math.max(-1, Math.min(1, x / 0.18))), (y - 0.13) * 0.94, 0.04, 0.02, 0.006)), { k: 0.01, detail: 56, melt: 0.012 });
});

export default [
  ...dragons, ...Object.entries(SUITS).map(([name, o]) => suit(name, o)),
  // Turned-down collar, and a zip.
  one('leather jacket', (P) => { const t = torso(SHAPE.map(([y, r]) => [y * 0.94, r]), 0.06); put(P, 0x7a4c2e, t.form, { shine: 0.45, detail: 46, ...drawn(t) }); put(P, STEEL, string([0.03, 0.12, 0.2, 0.28].map((y) => [...t.on(0, y, 0.004), 0.018])), METAL); put(P, 0x93643c, pair((s) => string([[...t.on(s * 0.16, 0.25, 0.012), 0.022], [...t.on(s * 0.5, 0.31, 0.012), 0.032], [...t.on(s * 1.1, 0.35, 0.01), 0.026]])), { k: 0.002 }); }),
  shirt('Hawaiian shirt'), shirt('T-shirt'),
];
