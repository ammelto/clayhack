// Things that are only there for a moment. Nobody will ever stand them on a shelf: they are what the sculptor imagines, so they are impossible clay. It floats, it runs, it glows from inside, and no
// thumb has been in it. NetHack gives the colour: orange for fire, white for cold, and so on.
//
// Magic is always made in the same way, so that it is known for what it is: a strand drawn out thin and wound round a light. What a blow leaves in the air (swipe, scratch, chomp, pow) is no magic. It is
// clay that was smeared, thin at one end, with no light of its own to speak of.
import { sized } from '../form/prop.js';

const { PI, cos, sin, max, min, hypot, atan2 } = Math, one = sized(1), TAU = PI * 2;
const light = (c, k = 0.55) => [16, 8, 0].reduce((n, s) => n | (Math.round(((c >> s) & 255) + (255 - ((c >> s) & 255)) * k) << s), 0), deep = (c, k = 0.3) => [16, 8, 0].reduce((n, s) => n | (Math.round(((c >> s) & 255) * (1 - k)) << s), 0);
const put = (name, make) => one(name, (F, { color = 0xffffff }) => make(F, color, light(color)), { hung: true });
// The two clays that are in it, streaked through each other as they are when they have only been twisted together: `along` runs down the strand. What glows is multiplied by it, so there it is white and grey.
const streaks = (a, b, along) => (x, y, z) => (sin(along(x, y, z)) > 0.15 ? b : a);
// A strand, wound round a line along z, once in every square: so the next square goes on where this one ends.
const wound = (from, R, r, y) => Array.from({ length: 17 }, (_, i) => { const z = -0.53 + (i * 1.06) / 16, a = from + z * TAU; return [cos(a) * R, y + sin(a) * R, z, r * (0.82 + 0.18 * cos(z * TAU * 2))]; });
// A tongue of it, drawn up from a spot and curled over at its end.
const tongue = (a, out, h, r, y = 0.06, curl = 1) => { const at = (d, up, turn = 0) => [cos(a + turn) * d, y + up, sin(a + turn) * d]; return [[...at(out * 0.35, 0), r], [...at(out * 0.8, h * 0.4, 0.1 * curl), r * 0.88], [...at(out, h * 0.8, 0.3 * curl), r * 0.58], [...at(out * 0.82, h, 0.6 * curl), r * 0.32], [...at(out * 0.62, h * 0.9, 0.8 * curl), r * 0.2]]; };
// Points on a star, flat and facing us: from its middle to each tip.
const star = (F, n, R, r, z = 0, from = PI / 2) => Array.from({ length: n }, (_, i) => { const a = from + (i * TAU) / n, l = i % 2 ? R * 0.78 : R; return F.rod([0, 0, z], [cos(a) * l, sin(a) * l, z], r, r * 0.16); });

export default [
  // One square of a ray: two strands wound round a thread of light.
  put('beam', (F, c, l) => {
    F.put(l, [F.string([[0, 0.45, -0.53, 0.036], [0, 0.45, 0, 0.044], [0, 0.45, 0.53, 0.036]], 12)], { k: 0.01, glow: [l, 0.9] });
    F.put(c, [F.string(wound(0, 0.085, 0.052, 0.45), 64), F.string(wound(PI, 0.085, 0.052, 0.45), 64)], { k: 0.012, d: 56, glow: [c, 0.42] });
    F.put(l, [F.ball(0.17, 0.52, -0.2, 0.026), F.ball(-0.18, 0.41, 0.14, 0.032), F.ball(0.12, 0.33, 0.33, 0.021)], { k: 0.002, glow: [l, 0.7] });
  }),
  // What bursts: it is torn open from inside, and its edges are drawn out into tongues.
  put('burst', (F, c, l) => {
    const hot = light(c, 0.3); F.put(hot, [F.ball(0, 0.24, 0, 0.17, 0.17, 0.17)], { glow: [hot, 0.7] });
    F.put(c, [...F.many(7, (i) => F.string(tongue((i * TAU) / 7, 0.4 + 0.06 * (i % 2), 0.4 + 0.14 * ((i * 3) % 4) / 3, 0.115), 22)), F.disc(0, 0.02, 0, 0.27, 0.12, 0.05)], { k: 0.05, glow: [c, 0.4], paint: streaks(0xffffff, 0xd2d2d2, (x, y, z) => hypot(x, z) * 24 + y * 26 + atan2(z, x) * 3), d: 36 });
    F.put(l, F.many(5, (i) => { const a = i * 2.4, d = 0.3 + 0.05 * (i % 3); return F.ball(cos(a) * d, 0.58 + 0.07 * (i % 3), sin(a) * d, 0.03 + 0.008 * (i % 2)); }), { k: 0.002, glow: [l, 0.7] });
  }),
  // One of the nine squares of an explosion: rolls of clay turning over each other, with the light between them.
  put('blast', (F, c, l) => {
    const hot = light(c, 0.3); F.put(hot, [F.ball(0, 0.15, 0, 0.27, 0.13, 0.27)], { glow: [hot, 0.62] });
    F.put(c, [...F.many(5, (i) => F.string(tongue((i * TAU) / 5 + 0.3, 0.38 + 0.05 * (i % 2), 0.32 + 0.12 * ((i * 2) % 3) / 2, 0.135, 0.08, i % 2 ? -1 : 1), 22)), ...F.many(3, (i) => F.string(tongue((i * TAU) / 3 + 1, 0.17, 0.5 + 0.07 * i, 0.1, 0.12, i % 2 ? 1.4 : -1.4), 20))], { k: 0.045, glow: [c, 0.4], paint: streaks(0xffffff, 0xd2d2d2, (x, y, z) => y * 30 + hypot(x, z) * 18), d: 36 });
  }),
  // Smoke, gas, breath: rolled up like the clay on a rolling pin.
  put('cloud', (F, c) => {
    const pale = light(c, 0.25), roll = (x, y, z, r, s) => F.scored(F.ball(x, y, z, r, r * 0.84, r), (a, b, d) => hypot(a - x, d - z) + (r * 0.36 * (s * atan2(d - z, a - x) + PI)) / TAU, r * 0.36, r * 0.12, 0.3, (a, b) => max(0, min(1, (b - y) / (r * 0.4))));
    F.put(pale, [roll(-0.16, 0.36, 0.08, 0.25, 1), roll(0.2, 0.31, 0.13, 0.21, -1), roll(0.05, 0.42, -0.17, 0.23, 1), F.ball(-0.2, 0.24, -0.2, 0.15), F.ball(0.26, 0.24, -0.12, 0.15)], { k: 0.05, glow: [pale, 0.12] });
  }),
  // Digging: a shaving that comes off the bit, and the crumbs of the rock.
  put('dust', (F) => {
    F.put(0xc8a070, F.many(8, (i) => { const a = i * 2.4, d = 0.24 + 0.05 * (i % 2); return F.ball(cos(a) * d, 0.12 + (i % 4) * 0.15, sin(a) * d, 0.052 + (i % 3) * 0.018, 0.042 + (i % 3) * 0.014, 0.05); }), { k: 0.004 });
    F.put(0xf3cd4b, [F.string(F.many(15, (i) => { const a = i * 0.95, t = i / 14; return [[cos(a) * (0.06 + 0.1 * t), 0.08 + 0.62 * t, sin(a) * (0.06 + 0.1 * t), 0.05 - 0.032 * t]]; }), 60)], { k: 0.008, glow: [0xf3cd4b, 0.45] });
  }),
  // The light of a camera or a lamp.
  put('flash', (F) => { F.put(0xfff6c8, star(F, 8, 0.42, 0.085).map((s) => F.at(s, [0, 0.5, 0], { x: -0.6 })), { k: 0.03, glow: [0xfff0b0, 0.8] }); F.put(0xf3cd4b, [F.ball(0, 0.53, 0.03, 0.12)], { glow: [0xf3cd4b, 0.7] }); }),
  // The shield that magic glances off, and what lies round whoever is turned into something else: two strands wound round each other and closed to a ring, and four sparks drawn up out of it.
  put('spark', (F) => {
    const strand = (from) => F.string(F.many(49, (i) => { const a = (i * TAU) / 48, w = a * 7 + from, d = 0.4 + 0.03 * cos(w); return [[cos(a) * d, 0.07 + 0.03 * sin(w), sin(a) * d, 0.02 + 0.004 * sin(a * 3)]]; }), 144);
    F.put(0x74a9ec, [strand(0)], { k: 0.004, d: 60, glow: [0x74a9ec, 0.6] }); F.put(0xd8ccff, [strand(PI)], { k: 0.004, d: 60, glow: [0xd8ccff, 0.6] });
    F.put(0xf6f0ff, F.many(4, (i) => { const a = (i * TAU) / 4 + 0.4, y = 0.26 + (i % 2) * 0.3; return [F.string([[cos(a) * 0.4, y - 0.13, sin(a) * 0.4, 0.008], [cos(a + 0.12) * 0.39, y, sin(a + 0.12) * 0.39, 0.05], [cos(a + 0.05) * 0.36, y + 0.15, sin(a + 0.05) * 0.36, 0.008]], 14)]; }), { k: 0.004, glow: [0xd8ccff, 0.75] });
  }),
  put('spot', (F) => F.put(0x9ccb4f, [F.ring(0, 0.05, 0, 0.17, 0.034)], { glow: [0x9ccb4f, 0.3] })),
  // One of the eight walls around someone who has been swallowed. It stands to the north and faces the hero: folds of flesh, pressed in where they meet, and what runs down them.
  put('gullet', (F, c, l) => {
    F.put(c, [F.box(0, 0.42, -0.13, 0.52, 0.45, 0.2, 0.14), ...F.many(4, (i) => { const x = (i - 1.5) * 0.27; return F.string([[x, 0.0, 0.1, 0.13], [x + 0.04, 0.32, 0.15, 0.15], [x - 0.03, 0.62, 0.11, 0.14], [x + 0.02, 0.88, 0.0, 0.11]], 18); })], { k: 0.035, d: 34, shine: 0.7, paint: streaks(c, deep(c, 0.14), (x, y) => y * 16 + sin(x * 12) * 1.4) });
    F.put(l, [F.string([[-0.27, 0.74, 0.24, 0.022], [-0.28, 0.6, 0.27, 0.03], [-0.28, 0.48, 0.29, 0.046]], 12), F.string([[0.14, 0.8, 0.2, 0.02], [0.13, 0.7, 0.25, 0.026], [0.13, 0.62, 0.27, 0.04]], 12), F.ball(0.42, 0.34, 0.27, 0.036)], { k: 0.01, shine: 0.9 });
  }),
  // Whoever has one of these over them is on the hero's side. Two bits of clay, pinched together below.
  put('heart', (F) => F.put(0xf0708a, [F.string([[0, -0.085, 0, 0.018], [0.038, -0.02, 0, 0.042], [0.052, 0.035, 0, 0.056]], 14), F.string([[0, -0.085, 0, 0.018], [-0.038, -0.02, 0, 0.042], [-0.052, 0.035, 0, 0.056]], 14)], { k: 0.022, d: 90, glow: [0xf0708a, 0.25] })),

  // For fights: the sweep of a blade, three scratches, a snap of teeth and the star where a blow lands. They face +z.
  put('swipe', (F) => F.put(0xfff6e2, [F.string(F.many(13, (i) => { const a = -1.2 + i * 0.2, t = i / 12; return [[sin(a) * 0.4, 0, cos(a) * 0.4 - 0.28, 0.006 + 0.046 * t ** 1.5 * (i > 11 ? 0.7 : 1)]]; }), 52)], { k: 0.004, d: 60, glow: [0xfff6e2, 0.2] })),
  put('scratch', (F) => F.put(0xfff6e2, F.many(3, (i) => { const x = (i - 1) * 0.13; return F.string([[x + 0.07, 0.18, 0, 0.009], [x + 0.045, 0.08, 0.06, 0.028], [x, -0.02, 0.08, 0.026], [x - 0.05, -0.17, 0.02, 0.006]], 20); }), { k: 0.002, d: 60, glow: [0xfff6e2, 0.2] })),
  put('chomp', (F) => { for (const [name, s] of [['upper', 1], ['lower', -1]]) F.part(name, [0, 0, 0], () => F.put(0xfffaf0, [F.string(F.many(7, (i) => { const x = (i - 3) * 0.085; return [[x, s * 0.115, 0.045 - x * x, 0.034]]; }), 24), ...F.many(5, (i) => { const x = (i - 2) * 0.1; return F.rod([x, s * 0.1, 0.05 - x * x], [x, s * 0.012, 0.06 - x * x], 0.046, 0.01); })], { k: 0.01, d: 60, glow: [0xfffaf0, 0.15] })); }),
  put('pow', (F) => { F.put(0xf0893a, star(F, 8, 0.29, 0.075), { k: 0.028, d: 60, glow: [0xf0893a, 0.3] }); F.put(0xffe27a, star(F, 8, 0.18, 0.06, 0.055), { k: 0.028, d: 60, glow: [0xffe27a, 0.45] }); }),
];
