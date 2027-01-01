// What somebody has who makes miniatures: fine brushes, a lens on a stand with two clips that hold things still ("helping hands", though there are none), a reading glass, little pots of paint, a knife, picks, and a small kiln on the bench. They are the same
// things wherever one sees any of the real world: on the table in play and on the map (view/table.js), beside the finished piece (view/plinth.js), at the kiln (view/ending.js) and on the title. Sizes are those of the workshop, where a hand is 1.2 long, and
// nothing is ever shown at another (view/size.js): a hero is not as high as the handle of a brush is thick. So they are seen from very close by, and are made finer than a stool. All of them stand or lie on y = 0.
import { sized } from '../form/prop.js';

const make = sized(2.4), one = (name, f) => make(`mini-${name}`, f), { PI, abs, atan2, cos, hypot, max, sin } = Math, METAL = { shine: 0.65 }, STEEL = 0xa7acb8, BRASS = 0xd9a441, DARK = 0x4a4250, CREAM = 0xf6e8d0, CORK = 0xc99a62, GLASS = 0xbfe0e4, HAIR = 0x7a4a2c, BRICK = 0xf0dcb8;
// A brush from the end of its handle, at a, to the tip of its hair, at b. wide: how thick it is at the most. All brushes are made this way, so that one knows them anywhere.
const brush = (F, a, b, { colour, tip, wide = 0.042, d = 70 }) => {
  const at = (t, r) => [...a.map((v, i) => v + (b[i] - v) * t), r * wide];
  F.put(colour, F.string([at(0, 0.34), at(0.06, 0.5), at(0.3, 0.72), at(0.56, 1), at(0.68, 0.84)], 26), { d, shine: 0.6, paint: (x, y, z) => { const t = hypot(x - a[0], y - a[1], z - a[2]) / hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return t < 0.09 ? DARK : t > 0.6 && t < 0.625 ? CREAM : colour; } });
  F.put(BRASS, [F.string([at(0.67, 0.84), at(0.72, 0.8), at(0.84, 0.56)], 8), ...[0.7, 0.73].map((t) => F.string([at(t, 0.93), at(t + 0.008, 0.93)], 2))], { k: 0.003, d: d * 1.15, ...METAL }); F.put(HAIR, F.string([at(0.83, 0.5), at(0.89, 0.62), at(0.95, 0.4), at(1, 0.07)], 12), { d: d * 1.3, shine: 0.3, paint: (x, y, z) => (hypot(x - b[0], y - b[1], z - b[2]) < 0.11 ? tip : HAIR) });
};
// A lens in its ring, which faces us. Its middle is at c.
const lens = (F, c, R, { turn = {}, d = 34 } = {}) => { F.put(STEEL, F.at(F.hoop(0, 0, 0, R, 0.034), c, turn), { d: d * 1.3, ...METAL }); F.put(GLASS, F.at(F.form((x, y, z) => { const r = hypot(x, y); return max(r - R, abs(z) - 0.008 - 0.03 * max(0, 1 - (r / R) ** 2)); }, -R, -R, -0.05, R, R, 0.05), c, turn), { d, shine: 1 }); };
// A clip with teeth, its mouth at the end, along x from the joint it is on. s: which way.
const clip = (F, [x, y, z], s) => {
  const jaw = (up) => F.string([[x + s * 0.02, y + up * 0.035, z, 0.022], [x + s * 0.13, y + up * 0.045, z, 0.026], [x + s * 0.24, y + up * 0.028, z, 0.02], [x + s * 0.33, y + up * 0.01, z, 0.011]], 12);
  F.put(STEEL, [jaw(1), jaw(-1), F.coil([[x + s * 0.06, y + 0.055, z - 0.03], [x + s * 0.05, y + 0.1, z], [x - s * 0.04, y + 0.11, z + 0.01]], 0.016), F.at(F.disc(0, 0, 0, 0.032, 0.036, 0.008), [x + s * 0.12, y, z], { x: PI / 2 })], { k: 0.006, d: 74, ...METAL });
};
const POT = (F, x, z, c, open) => { F.put(CREAM, F.pot([[0, 0.125], [0.04, 0.135], [0.2, 0.135]], { x, z, wall: 0.03 }), { d: 44, shine: 0.75, paint: (_, y) => (y > 0.05 && y < 0.14 ? c : CREAM) }); if (open) F.put(c, F.disc(x, 0.145, z, 0.112, 0.022, 0.012), { d: 46, shine: 0.9 }); else F.put(c, F.drawn(F.disc(x, 0.232, z, 0.15, 0.046, 0.016), 22, 0.01, { x, z }), { d: 50, shine: 0.55 }); };

// The small kiln. MOUTH: how wide and high the way in is, and how far up it begins. DEEP: how far back it goes. FRONT: where its front is. SHELF: how high the top of the shelf in it is, and how far to the front that comes. HANDLE: the middle of the handle on its door, which an iron hook holds it by (hook.js).
// size: it is made larger than it is, so that it can be as fine as all that is seen from so close by, and has to be made so much smaller where it stands: then it is as big as a loaf of bread. y = 0 is what it stands on. SHUT: how high up and how far to the front the door is when it is on.
export const KILN = { size: 0.6, SHUT: [0.47, 1.105], w: 2.5, h: 2.5, FRONT: 1.1, MOUTH: { w: 1.36, h: 1.3, y: 0.62 }, DEEP: 1.55, SHELF: { y: 0.86, z: 1.0 }, DOOR: { w: 1.66, h: 1.6, t: 0.2 }, HANDLE: [0, 0.86, 0.5] };

export default [
  one('brush', (F) => brush(F, [-0.6, 0.02, 0], [0.6, 0.03, 0], { colour: 0xc8503c, tip: 0x4f7fc4, d: 90 })),
  one('brush-broad', (F) => brush(F, [-0.66, 0.03, 0], [0.64, 0.04, 0], { colour: 0x3f8f8a, tip: 0xf0b83a, wide: 0.062, d: 70 })),
  // A tin that had something else in it once, with all the brushes there are.
  one('brushes', (F) => {
    F.put(STEEL, F.pot([[0, 0.3], [0.03, 0.31], [0.6, 0.31], [0.66, 0.32]], { wall: 0.035 }), { d: 30, shine: 0.55, paint: (x, y, z) => (y > 0.1 && y < 0.54 ? (y > 0.29 && y < 0.36 ? CREAM : 0x3f7f9a) : STEEL) });
    for (const [a, lean, tall, colour, tip, wide] of [[0.3, 0.2, 1.5, 0xc8503c, 0x4f7fc4, 0.042], [1.5, 0.16, 1.62, 0x3f8f8a, 0xf0b83a, 0.055], [2.7, 0.22, 1.42, DARK, 0xd8d4e0, 0.036], [3.9, 0.17, 1.56, CORK, 0x8a4f9a, 0.045], [5.2, 0.23, 1.36, 0xf0b83a, 0x5f9a4a, 0.038]]) brush(F, [0.14 * cos(a + PI), 0.05, 0.14 * sin(a + PI)], [(0.2 + lean) * cos(a), tall, (0.2 + lean) * sin(a)], { colour, tip, wide, d: 54 });
  }),
  // Two clips on a bar that hold what one works on, and a lens over them to see it by.
  one('helper', (F) => {
    F.put(DARK, F.worn(F.disc(0, 0.055, 0, 0.36, 0.055, 0.03), (x, _, z) => 0.008 * max(0, 1 - ((hypot(x, z) - 0.27) / 0.02) ** 2)), { d: 34, shine: 0.45 }); const ball = (x, y, z) => F.ball(x, y, z, 0.055);
    F.put(STEEL, [F.rod([0, 0.08, 0], [0, 0.62, 0], 0.028), F.rod([-0.42, 0.62, 0], [0.42, 0.62, 0], 0.022), F.coil([[0, 0.62, -0.02], [0.03, 0.82, -0.14], [0.05, 1, -0.1]], 0.02)], { k: 0.005, d: 60, ...METAL }); F.put(BRASS, [ball(0, 0.62, 0), ball(-0.42, 0.62, 0), ball(0.42, 0.62, 0), ball(0.05, 1, -0.1)], { d: 52, ...METAL });
    F.put(BRASS, [[-0.42, 1], [0.42, 1], [0, -1]].map(([x, s]) => F.at(F.melt(0.01, F.ball(-0.04, 0, 0, 0.042, 0.026, 0.01), F.ball(0.04, 0, 0, 0.042, 0.026, 0.01)), [x, 0.62 + 0.02 * s, 0.07], { z: 0.5 * s })), { d: 70, ...METAL });
    clip(F, [-0.46, 0.62, 0], -1); clip(F, [0.46, 0.62, 0], 1); lens(F, [0.06, 1.36, -0.08], 0.33, { turn: { x: 0.14, y: -0.12 } });
  }),
  one('magnifier', (F) => { const flat = { x: -PI / 2 }; F.put(0x8a4f3a, F.worn(F.string([[-0.78, 0.055, 0, 0.04], [-0.7, 0.055, 0, 0.056], [-0.4, 0.055, 0, 0.046], [-0.2, 0.055, 0, 0.052]], 20), (x) => (x < -0.62 ? 0.006 * max(0, sin(x * 90)) : 0)), { d: 56, shine: 0.55 }); F.put(BRASS, F.string([[-0.22, 0.055, 0, 0.056], [-0.12, 0.05, 0, 0.04], [-0.04, 0.045, 0, 0.03]], 8), { d: 60, ...METAL }); lens(F, [0.31, 0.04, 0], 0.34, { turn: flat }); }),
  one('paints', (F) => { POT(F, -0.3, 0.05, 0xc8503c); POT(F, 0.06, -0.1, 0x4f7fc4); POT(F, 0.3, 0.19, 0xf0b83a, true); F.put(0xf0b83a, F.at(F.drawn(F.disc(0, 0, 0, 0.15, 0.046, 0.016), 22, 0.01), [0.62, 0.1, 0.1], { z: -0.95 }), { d: 50, shine: 0.55 }); }),
  // A plate with what has been mixed on it, in wells and dragged out of them.
  one('palette', (F) => {
    const at = [0, 1, 2, 3, 4].map((i) => [0.3 * cos(i * 0.4 * PI), 0.19 * sin(i * 0.4 * PI)]), P = [0xc8503c, 0xf0b83a, 0x5f9a4a, 0x4f7fc4, 0x8a4f9a]; F.put(0xf4efe6, F.thumbs(F.box(0, 0.035, 0, 0.47, 0.035, 0.33, 0.03), at.map(([x, z]) => [x, 0.075, z, 0.12, 0.035])), { d: 36, shine: 0.8 });
    at.forEach(([x, z], i) => F.put(P[i], F.melt(0.02, F.ball(x, 0.05, z, 0.075, 0.016, 0.066), F.ball(x * 0.62, 0.068, z * 0.6, 0.07, 0.009, 0.026)), { d: 54, shine: 0.9 }));
  }),
  one('knife', (F) => { const r = 0.036; F.put(STEEL, F.worn(F.string([[-0.48, r, 0, 0.03], [-0.44, r, 0, r], [0.1, r, 0, r], [0.14, r, 0, 0.028], [0.2, r, 0, 0.032], [0.24, r, 0, 0.02]], 30), (x, y, z) => (x > -0.1 && x < 0.09 ? 0.005 * max(0, sin(x * 160) * sin(atan2(y - r, z) * 12)) : 0)), { d: 84, ...METAL }); F.put(0xd4d8e2, F.flat([[0.22, -0.024], [0.36, -0.026], [0.5, 0.03], [0.22, 0.024]], { y: r, t: 0.006, rim: 0.002, bevel: 0.02, soft: 0.003 }), { d: 120, shine: 0.9 }); F.put(0xc8503c, F.string([[-0.4, r, 0, 0.0385], [-0.28, r, 0, 0.0385]], 3), { d: 80, shine: 0.5 }); }),
  // A ball on a wire for dents, a needle for hair and eyes, and a little spoon that smooths.
  one('picks', (F) => {
    [[-0.13, 0.03, 0xc8503c], [0, -0.05, CORK], [0.13, 0.06, 0x3f8f8a]].forEach(([z, x, c], i) => {
      const y = 0.036; F.put(c, F.string([[x - 0.42, y, z, 0.022], [x - 0.34, y, z, 0.035], [x - 0.1, y, z, 0.027], [x + 0.06, y, z, 0.033], [x + 0.1, y, z, 0.02]], 20), { d: 76, shine: 0.5 }); F.put(BRASS, F.string([[x + 0.08, y, z, 0.027], [x + 0.13, y, z, 0.02]], 3), { d: 84, ...METAL });
      F.put(STEEL, i === 0 ? [F.string([[x + 0.11, y, z, 0.011], [x + 0.4, y, z, 0.008]], 6), F.ball(x + 0.42, y, z, 0.026)] : i === 1 ? F.string([[x + 0.11, y, z, 0.012], [x + 0.44, y, z, 0.004]], 8) : [F.string([[x + 0.11, y, z, 0.011], [x + 0.32, y, z, 0.01]], 5), F.ball(x + 0.39, y, z, 0.085, 0.011, 0.036)], { k: 0.005, d: 110, ...METAL });
    });
  }),
  // A box of pale bricks in an iron jacket, on four feet. The bricks are laid, and one sees them in its front and inside. It has a dial that tells how hot it is.
  one('kiln', (F) => {
    const { w, h, FRONT, MOUTH: m, DEEP } = KILN, x = w / 2, mid = h / 2 + 0.14, back = -1.05, zm = (FRONT + back) / 2, zd = (FRONT - back) / 2, way = F.box(0, m.y + m.h / 2, FRONT - DEEP / 2 + 0.2, m.w / 2, m.h / 2, DEEP / 2 + 0.2, 0.04), row = 0.26;
    const joint = (v, step) => max(0, 1 - ((v / step - Math.round(v / step)) / 0.05) ** 2), seams = (a, y) => { const r = Math.floor(y / row); return 0.016 * max(joint(y, row), joint(a + (r & 1) * 0.27, 0.54)); };
    F.put(BRICK, F.worn(F.cut(F.box(0, mid, zm, x - 0.06, h / 2 - 0.1, zd, 0.05), way, 0.02), (px, y, z) => (z > FRONT - 0.03 ? seams(px, y) : abs(px) < m.w / 2 + 0.03 || z < FRONT - 0.05 ? seams(z, y) : 0)), { d: 22, shine: 0.08, paint: (px, y, z) => (abs(px) < m.w / 2 + 0.02 && z < FRONT - 0.02 ? 0xe6b48a : BRICK) });
    const shell = F.cut(F.box(0, mid, zm - 0.06, x, h / 2, zd, 0.09), F.box(0, mid, FRONT, x - 0.11, h / 2 - 0.11, 0.2, 0.05), 0.02); F.put(0x5f8f86, F.cut(shell, F.box(0, mid, zm + 0.02, x - 0.08, h / 2 - 0.08, zd, 0.04), 0.01), { d: 18, shine: 0.5 });
    F.put(DARK, [-1, 1].flatMap((s) => [-0.75, 0.72].map((z) => F.cone(s * (x - 0.22), 0, z, 0.09, 0.12, 0.18, 0.02))), { d: 26, shine: 0.4 }); F.put(STEEL, F.both((s) => [0.5, 2.3].map((y) => F.ball(s * (x - 0.055), y, FRONT - 0.05, 0.035))), { d: 44, ...METAL });
    F.put(DARK, F.box(0, 0.435, FRONT + 0.11, 0.84, 0.035, 0.13, 0.02), { d: 30, shine: 0.45 });      // the door stands on this
    // The fire is at the back of it, in two coils of wire, as it is in a small one.
    F.put(0xff9a3c, [0.22, 0.52, 0.82, 1.1].map((y) => F.coil([[-0.56, m.y + y, FRONT - DEEP + 0.06], [0, m.y + y + 0.02, FRONT - DEEP + 0.05], [0.56, m.y + y, FRONT - DEEP + 0.06]], 0.035)), { d: 30, glow: [0xe03c06, 0.85] });
    const g = [0.98, 2.22]; F.put(CREAM, F.coin(g[0], g[1], FRONT + 0.02, 0.15, 0.03, 0.015), { d: 44, shine: 0.7 }); F.put(DARK, F.hoop(g[0], g[1], FRONT + 0.045, 0.15, 0.022), { d: 52, shine: 0.5 }); F.put(0xc8503c, F.rod([g[0] - 0.02, g[1] - 0.02, FRONT + 0.06], [g[0] + 0.07, g[1] + 0.08, FRONT + 0.06], 0.012, 0.006), { d: 90 });
  }),
  // It is not on hinges: it is put before the mouth, on the ledge there. In it is a hole to look in by.
  one('kiln-door', (F) => {
    const { DOOR: { w, h, t }, HANDLE: [, y, z] } = KILN, eye = F.rod([0, 1.28, -1], [0, 1.28, 1], 0.07); F.put(BRICK, F.cut(F.box(0, h / 2, 0.07, w / 2 - 0.05, h / 2 - 0.04, 0.07, 0.03), eye, 0.01), { d: 26, shine: 0.08 }); F.put(0x5f8f86, F.cut(F.box(0, h / 2, t - 0.045, w / 2, h / 2, 0.055, 0.045), eye, 0.02), { d: 26, shine: 0.5 });
    F.put(STEEL, [[-1, 0.14], [1, 0.14], [-1, h - 0.14], [1, h - 0.14]].map(([s, q]) => F.ball(s * (w / 2 - 0.14), q, t + 0.01, 0.04, 0.04, 0.025)), { d: 50, ...METAL }); F.put(STEEL, F.hoop(0, 1.28, t + 0.012, 0.09, 0.022), { d: 56, ...METAL });
    F.put(DARK, F.both((s) => F.rod([s * 0.34, y, t - 0.02], [s * 0.34, y, z], 0.05)), { d: 40, shine: 0.5 }); F.put(0xb07a48, F.string([[-0.4, y, z, 0.1], [-0.3, y, z, 0.112], [0.3, y, z, 0.112], [0.4, y, z, 0.1]], 10), { d: 34, shine: 0.4 });
  }),
  // The shelf in it, with the wash on it that keeps the glaze from sticking, and where some of it has stuck all the same, on three props. y = 0 is its top and z = 0 its front.
  one('kiln-shelf', (F) => {
    const wash = (x, z) => sin(x * 9.1 + 2 * sin(z * 7.3)) + sin(z * 11.7 - 1.5 * sin(x * 8.1)), low = KILN.MOUTH.y - KILN.SHELF.y; F.put(CREAM, F.worn(F.box(0, -0.035, -0.6, 0.6, 0.035, 0.6, 0.012), (x, y, z) => (y > -0.015 ? 0.002 * max(0, wash(x, z)) : 0)), { d: 60, shine: 0.1, paint: (x, y, z) => (y < -0.025 ? 0xb89a80 : (x + 0.36) ** 2 + (z + 0.3) ** 2 < 0.0022 + 0.0007 * sin(9 * atan2(z + 0.3, x + 0.36)) ? 0x3f8f8a : wash(x, z) > 0.9 ? 0xd9c8ae : 0xefe2cc) });
    F.put(0xd8b894, [[-0.46, -0.12], [0.46, -0.12], [0, -1.05]].map(([x, z]) => F.cone(x, low, z, 0.07, 0.08, -low - 0.05, 0.02)), { d: 36, shine: 0.1 });
  }),
];
