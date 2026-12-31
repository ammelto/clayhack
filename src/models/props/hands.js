// The hands of the sculptor, who puts the slab of each level on the table (src/view/journey.js) and puts all of it together when it is over (ending.js). Whose they are goes by who the hero is
// (view/sculptor.js). Each is a left hand whose arm comes in
// from the left, or from the front; the right one is the same, mirrored. Sizes are the map's: a level is 8 wide.
// Those at the table when the hero takes some stairs belong to somebody who is standing there (view/person.js). They end at the wrist, and the arm is two pieces with an elbow between them.
import { sized } from '../form/prop.js';
const RAW = 0xa8644a, SLIP = 0xc9a27c, GOLD = 0xe9b83c, WHITE = 0xf8f3e6;

// ---- whose hands they are ----
// Each hero there is to be was made by somebody else (game/roles.js), and it is that sculptor who builds the world while that hero is played. Nobody ever sees more of them than an arm.
//   hand: the colour of the glove, or of the skin, tips: that of the fingertips, which have clay on them, or are bare, seam: what is sewn on the back of a glove
//   bare: from how far behind the wrist there is a sleeve, sleeve: its colour, or paint(along, round) => colour, where along is how far it is from its hem, cuff: that of the hem
//   thick: how wide the sleeve is, bell: how wide it is at the hem, cloth: how it lies, see below, on(W): what else is worn there, tool: what they like to work with (view/title.js)
const wave = (v, n) => ((v / n) % 1 + 1) % 1, PLAITS = 6;      // round goes from 0 to PLAITS, once about the arm
const dots = (a, ...b) => (s, r) => { const n = Math.floor(s / 0.42), u = r + (n % 2) / 2, k = Math.floor(u); return Math.hypot((wave(u, 1) - 0.5) * 0.4, wave(s, 0.42) * 0.42 - 0.21) < 0.12 ? b[(((n * 2 + k) % b.length) + b.length) % b.length] : a; };
const finger = (v) => { const t = 2 * wave(v, 1) - 1; return 1 - t * t; };
// What the sleeves are made of, as pressed into the clay: how deep, so far from the hem and so far round. Cloth falls in folds, wool is knitted in rings, mail is one dent beside the other, and fur is drawn out with the fingers.
const CLOTH = { folds: (s, r) => 0.055 * finger(s * 0.8 + 0.28 * Math.sin(r * 1.047) + 0.1 * Math.sin(r * 2.094 + 1)) * Math.min(1, Math.max(0, s) * 2), wool: (s) => 0.04 * finger(s / 0.3), mail: (s, r) => 0.045 * finger(s / 0.26) * finger(r + (Math.floor(s / 0.26) % 2) / 2), fur: (s, r) => 0.07 * finger(r * 1.5 + 0.22 * Math.sin(s * 3)) };
export const SCULPTORS = {
  archeologist: { hand: 0xc98a5c, tips: 0xe0c496, bare: 2.1, sleeve: 0xb59a62, cuff: 0x94793f, bell: 1.45, on: (W) => W.watch(0.15, 0x5e3a28), tool: 'brush', finish: 'coiled' },
  barbarian: { hand: 0xdc9a74, tips: RAW, bare: 99, arm: (s) => (s > 0.15 && s < 1.05 ? (wave(s, 0.3) < 0.3 ? 0x4a2a1c : 0x74482c) : null), ink: (s, r) => ((s > 1.7 && s < 2.6 && Math.abs(s - 2.15 - (Math.abs(wave(r, 2) - 0.5) - 0.25) * 1.3) < 0.13) || (s > 2.95 && s < 3.15) ? 0x3a4a6a : null), thick: 1.15, tool: 'fork', finish: 'hacked' },
  'cave dweller': { hand: 0x8a5636, tips: SLIP, sleeve: (s, r) => (Math.sin(s * 3.1 + r * 1.3) + Math.sin(r * 2.09 - s * 2.3) > 0.75 ? 0x59381f : 0xa67746), cuff: 0x59381f, thick: 1.14, cloth: 'fur', tool: 'smooth', finish: 'dragged' },
  healer: { hand: 0x62b4d8, seam: 0x4a98bc, bare: 0.95, sleeve: (s) => (s < 0.3 ? 0x5cb8a6 : WHITE), cuff: 0x5cb8a6, tool: 'brush', finish: 'sponged' },
  knight: { hand: 0xe8dcc0, tips: 0xc8443a, seam: 0xc8443a, sleeve: (s, r) => (wave(r + (Math.floor(s / 0.26) % 2) / 2, 1) < 0.5 ? 0xa4aebf : 0x76819a), cuff: 0x3560a8, cloth: 'mail', tool: 'rib', finish: 'paddled' },
  monk: { hand: 0x9c6844, tips: SLIP, bare: 1.25, sleeve: (s) => (s < 0.22 ? 0xb85a1c : 0xee9434), cuff: 0xb85a1c, bell: 1.75, on: (W) => W.beads(0.2, 0x6a3420, GOLD), tool: 'smooth', finish: 'burnished' },
  cleric: { hand: 0xfbf7ee, seam: GOLD, sleeve: (s) => ((s > 0.3 && s < 0.5) || (s > 0.75 && s < 1.15) ? GOLD : 0xf4ead2), cuff: GOLD, bell: 1.4, tool: 'brush', finish: 'brushed' },
  rogue: { hand: 0x37313f, tips: 0xf0c09a, seam: 0x6a5f7a, sleeve: 0x57467a, cuff: 0x2c2734, cloth: 'wool', tool: 'pinch', finish: 'pinched' },
  ranger: { hand: 0xcf9a50, seam: 0x7a5228, sleeve: (s, r) => { const a = wave(s, 0.9) < 0.42, b = wave(r, 2) < 0.45; return a && b ? 0x1f3f2a : a || b ? 0x3a7048 : 0x79a860; }, cuff: 0x3a7048, tool: 'rib', finish: 'fletched' },
  samurai: { hand: 0xf0c8a4, tips: RAW, bare: 0.95, sleeve: dots(0x2b3a72, WHITE), cuff: 0xc8382e, on: (W) => W.cord(0.2, 0xc8382e), tool: 'brush', finish: 'combed' },
  tourist: { hand: 0xf0a288, tips: SLIP, bare: 2.3, sleeve: dots(0x1fa5a0, 0xffd23c, 0xff6f61, WHITE), cuff: 0x1fa5a0, bell: 1.55, on: (W) => W.watch(0.2, 0xffd23c), tool: 'pinch', finish: 'thumbed' },
  valkyrie: { hand: 0xfff1da, seam: 0xe6cfae, sleeve: (s, r) => (s > 0.3 && s < 1.5 ? (Math.abs(s - 0.9 - (Math.abs(wave(r, 1.5) - 0.5) - 0.25) * 1.5) < 0.15 ? WHITE : s < 0.45 || s > 1.35 ? 0xc8443a : 0x2f63a4) : wave(s + 0.3, 1.4) < 0.12 ? WHITE : 0x4583c4), cuff: 0xc8443a, cloth: 'wool', tool: 'fork', finish: 'scored' },
  wizard: { hand: 0xf0d2bc, tips: SLIP, bare: 1.1, sleeve: (s, r) => (s < 0.24 ? GOLD : dots(0x5a3aa4, GOLD, 0x8a6ad0, 0x8a6ad0)(s, r)), cuff: GOLD, bell: 1.8, on: (W) => W.cord(0.15, GOLD), tool: 'smooth', finish: 'swirled' },
};
// Those of a game of which nobody knows any more who it was played as.
const STRANGER = { hand: 0xfff1da, seam: 0xe6cfae, sleeve: (s) => (Math.sin((s + 1.1) * 7) > 0.35 ? 0xf3cd4b : 0xd8604c), cuff: 0xd8604c, cloth: 'wool' };

// How long an arm is from the wrist to the elbow, and from there to the shoulder: a hand is 1.2, and an arm is three of those. WRIST: where it is on a hand, which is turned about its own middle.
export const FORE = 1.75, UPPER = 1.85, WRIST = { 'hand-hold': [0, 0.22, 0.68], 'hand-carry': [0.28, 1.18, 0.52] };
// make(F, W): W has the look of whoever it is. W.glove(shapes, isTip, more) is the hand itself, W.seam(shapes) what is sewn on it, and W.arm(from, to, r, on) the arm that it is on, as far as out of the picture.
const studio = sized(2.2), one = (name, make) => studio(name, (F, { by }) => make(F, wearer(F, SCULPTORS[by] || STRANGER)), { hung: true });
// A finger: thicker where it bends, as it is with a knuckle, and rounder at its tip. r0 is at the first of the three places, r1 at the last.
const digit = (F, [a, b, c], r0, r1) => F.string([[...a, r0], [...a.map((v, i) => v + (b[i] - v) * 0.55), (r0 * 2 + r1) / 3 * 0.95], [...b, ((r0 + r1) / 2) * 1.1], [...c, r1]], 14);
function wearer(F, L) {
  const solid = (c) => (typeof c === 'function' ? c : () => c), lies = CLOTH[L.cloth || 'folds']; let palm = null; const W = {
    // The hand waits for its wrist, or its arm, so that all of it is one piece of clay.
    glove: (shapes, isTip) => { palm = { shapes, isTip }; },
    whole: (more, body, d) => F.put(L.hand, [palm.shapes, more], { k: 0.1, d, paint: (x, y, z) => (L.tips !== undefined && palm.isTip(x, y, z) ? L.tips : body ? body(x, y, z) : L.hand) }),
    seam: (shapes) => { if (L.seam !== undefined) F.put(L.seam, shapes, { d: 34 }); },
    // on: it goes on as far again, for a hand that is seen from further off as well (view/crew.js).
    arm(a, b, r = 0.36, on = false) {
      const long = Math.hypot(...b.map((v, i) => v - a[i])), D = b.map((v, i) => (v - a[i]) / long), flat = Math.hypot(D[0], D[2]), U = [D[2] / flat, 0, -D[0] / flat], V = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]], at = (s) => a.map((v, i) => v + D[i] * s), end = on ? long * 2.05 : long, wide = r * (L.thick || 1);
      const where = (x, y, z) => { const p = [x - a[0], y - a[1], z - a[2]], dot = (q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; return [dot(D), ((Math.atan2(dot(U), dot(V)) / Math.PI + 1) / 2) * PLAITS]; }, hoop = (s, R, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * 2 * Math.PI, c = at(s); return c.map((v, k) => v + R * (Math.cos(t) * V[k] + Math.sin(t) * U[k])); });
      const bare = L.bare ?? 0.75, none = bare > long, skin = none ? end : bare + 0.5, seen = Math.min(skin, 5), size = (s) => (none ? wide * Math.min(1.35, 0.92 + 0.13 * s) : r * (0.88 + 0.06 * s)), body = L.arm && ((x, y, z) => { const [s, t] = where(x, y, z); return L.arm(s, t) ?? L.ink?.(s, t) ?? L.hand; });
      W.whole(F.rod(at(-0.5), at(Math.min(1, seen)), r * 0.86, size(Math.min(1, seen))), body, 28); if (seen > 1) F.put(L.hand, F.rod(at(0.9), at(seen), size(1), size(seen)), { d: 20, paint: body || null }); if (none) F.put(L.hand, [F.rod(at(seen - 0.3), at(end), size(seen), size(seen) * 1.05)], { d: 8 });
      else {
        const own = solid(L.sleeve), paint = (x, y, z) => { const [s, t] = where(x, y, z); return own(s - bare, t); }, near = Math.min(long, bare + 4.4), full = wide * 1.12, hem = wide * (L.bell || 1.14), o = { paint }, laid = (...rods) => F.worn(F.melt(0.1, ...rods), (x, y, z) => { const [s, t] = where(x, y, z); return lies(s - bare, t); });
        F.put(L.cuff, [F.coil(hoop(bare + 0.08, hem), 0.09), F.rod(at(bare + 0.08), at(bare + 0.2), hem, hem)], { k: 0.05, d: 16 }); F.put(own(9, 0), laid(F.rod(at(bare + 0.22), at(bare + 1.5), hem, full), F.rod(at(bare + 1.4), at(near), full, wide * 1.24)), { d: 22, ...o });
        if (end > near) F.put(own(9, 0), [F.rod(at(near - 0.25), at(end), wide * 1.24, wide * 1.42)], { d: 9, ...o });
      }
      const back = (s, up) => { const c = at(s), side = [0, 0, 1].map((v, i) => v - D[i] * D[2]), n = Math.hypot(...side); return c.map((v, i) => v + (side[i] / n) * up); };      // the side of the arm that is towards us
      L.on?.({
        cord: (s, c) => F.put(c, [F.coil(hoop(s, r * 0.98), 0.055)], { k: 0.01, d: 26, shine: 0.5 }), beads: (s, c, one) => hoop(s, r * 1.02, 11).slice(1).forEach((p, i) => F.put(i === 3 ? one : c, [F.ball(...p, i === 3 ? 0.13 : 0.105)], { d: 22, shine: 0.5 })),
        watch: (s, c) => { F.put(c, [F.coil(hoop(s, r * 0.95), 0.085)], { k: 0.01, d: 24 }); F.put(GOLD, [F.ball(...back(s, r * 1.0), 0.2, 0.2, 0.13)], { d: 26, shine: 0.6 }); F.put(WHITE, [F.ball(...back(s, r * 1.12), 0.145, 0.145, 0.1)], { d: 30 }); },
      });
    },
    wrist: (at) => W.whole(F.ball(...at, 0.25), null, 28),
    // A piece of an arm that bends, from s0 to s1 behind the wrist. It stands on its end that is nearer to the hand, at y = 0, and its outside is towards +z. Both pieces are as thick as each other, and round, where they meet.
    limb(s0, s1, r = 0.29) {
      const wide = r * (L.thick || 1), bare = L.bare ?? 0.75, none = bare > FORE + UPPER, hem = wide * (L.bell || 1.14), at = (s) => [0, s - s0, 0], round = (x, z) => ((Math.atan2(x, z) / Math.PI + 1) / 2) * PLAITS;
      const skin = (s) => (none ? wide * Math.min(1.3, 0.92 + 0.13 * s) : r * (0.88 + 0.06 * s)), cloth = (s) => { const t = s - bare; return t < 1.3 ? hem + (wide * 1.12 - hem) * Math.max(0, t / 1.3) : wide * Math.min(1.24, 1.12 + 0.08 * (t - 1.3)); };
      const rods = (a, b, size) => F.many(3, (i) => F.rod(at(a + ((b - a) * i) / 3), at(a + ((b - a) * (i + 1)) / 3), size(a + ((b - a) * i) / 3), size(a + ((b - a) * (i + 1)) / 3)));
      const end = none ? s1 : Math.min(s1, bare + 0.3); if (end > s0) F.put(L.hand, rods(s0, end, skin), { d: 20, paint: L.arm ? (x, y, z) => L.arm(y + s0, round(x, z)) ?? L.ink?.(y + s0, round(x, z)) ?? L.hand : null });
      if (!none && s1 > bare) {
        const own = typeof L.sleeve === 'function' ? L.sleeve : () => L.sleeve, from = Math.max(s0, bare + 0.12); F.put(own(9, 0), F.worn(F.melt(0.1, ...rods(from, s1, cloth)), (x, y, z) => lies(y + s0 - bare, round(x, z))), { d: 26, paint: (x, y, z) => own(y + s0 - bare, round(x, z)) });
        if (bare >= s0) F.put(L.cuff, [F.coil(ring(bare + 0.08 - s0, hem), 0.09), F.rod(at(bare + 0.08), at(bare + 0.2), hem, hem)], { k: 0.05, d: 20 });
      }
      if (s0 === 0) L.on?.({
        cord: (s, c) => F.put(c, [F.coil(ring(s, r * 0.98), 0.055)], { k: 0.01, d: 26, shine: 0.5 }), beads: (s, c, one) => ring(s, r * 1.02, 11).slice(1).forEach((p, i) => F.put(i === 3 ? one : c, [F.ball(...p, i === 3 ? 0.13 : 0.105)], { d: 22, shine: 0.5 })),
        watch: (s, c) => { F.put(c, [F.coil(ring(s, r * 0.95), 0.085)], { k: 0.01, d: 24 }); F.put(GOLD, [F.ball(0, s, r, 0.2, 0.2, 0.13)], { d: 26, shine: 0.6 }); F.put(WHITE, [F.ball(0, s, r * 1.12 + 0.02, 0.145, 0.145, 0.1)], { d: 30 }); },
      });
    },
  }; return W;
}
const ring = (y, R, n = 12) => Array.from({ length: n + 1 }, (_, i) => [R * Math.cos((i / n) * 2 * Math.PI), y, R * Math.sin((i / n) * 2 * Math.PI)]);
// Finger and thumb, whose tips meet at the middle of everything.
const pinch = (F, W) => W.glove([digit(F, [[0.13, 0.02, -0.02], [0.3, 0.34, -0.12], [0.24, 0.78, 0.12]], 0.105, 0.16), digit(F, [[-0.13, 0.02, 0.04], [-0.24, 0.34, 0.16], [-0.06, 0.72, 0.4]], 0.115, 0.17), F.ball(0.2, 0.92, 0.42, 0.36, 0.34, 0.36), ...F.many(3, (i) => digit(F, [[0.4 + i * 0.13, 0.86, 0.14 + i * 0.1], [0.52 + i * 0.12, 0.54, 0.1 + i * 0.12], [0.38 + i * 0.1, 0.42, 0.34 + i * 0.1]], 0.135, 0.12))], (x, y) => y < 0.24);
export default [
  // Holding a small slab by its front edge, which is at z = 0 with the clay behind it: the thumb on top, at y = 0.125, and the fingers under it. It ends at the wrist.
  one('hand-hold', (F, W) => {
    W.glove([F.ball(0.02, 0.1, 0.4, 0.42, 0.24, 0.3), ...F.many(4, (i) => digit(F, [[-0.3 + i * 0.21, 0.06, 0.28], [-0.33 + i * 0.22, -0.2, 0.06], [-0.34 + i * 0.225, -0.23, -0.3 - Math.abs(i - 3) * 0.03]], 0.125, 0.11)), digit(F, [[0.3, 0.2, 0.42], [0.36, 0.34, 0.12], [0.24, 0.265, -0.3]], 0.16, 0.135)], (x, y, z) => z < 0, { k: 0.05, d: 26 });
    W.seam(F.many(3, (i) => F.rod([-0.2 + i * 0.16, 0.33, 0.28], [-0.17 + i * 0.14, 0.33, 0.54], 0.04))); W.wrist(WRIST['hand-hold']);
  }),
  // Holding something small between finger and thumb, whose tips meet at the middle of everything. The arm comes from above.
  one('hand-pinch', (F, W) => { pinch(F, W); W.arm([0.3, 1.24, 0.56], [2.4, 13, 4.4], 0.29, true); }),
  // The same, but it ends at the wrist: a right hand, for the hero.
  one('hand-carry', (F, W) => { pinch(F, W); W.wrist(WRIST['hand-carry']); }),
  // The arm that goes with those two that end at the wrist.
  one('arm-fore', (F, W) => W.limb(0, FORE)), one('arm-upper', (F, W) => W.limb(FORE, FORE + UPPER)),
  // At work on a slab, each with its tool, and an arm that goes up and out of the picture, past the camera. None of them is seen in the dungeon: there the clay does it by itself (view/crew.js).
  // On the left side of a piece that is being set down, which begins at x = 0: palm on its side, fingers away from us, the least of them at y = 0.
  one('hand-set', (F, W) => {
    W.glove([F.ball(-0.2, 0.42, 0.14, 0.17, 0.36, 0.32), ...F.many(4, (i) => digit(F, [[-0.19, 0.12 + i * 0.2, 0.02], [-0.14, 0.11 + i * 0.2, -0.3], [-0.02, 0.1 + i * 0.2, -0.56 + Math.abs(i - 2) * 0.05]], 0.115, 0.1)), digit(F, [[-0.16, 0.66, 0.28], [0.02, 0.6, 0.38], [0.13, 0.5, 0.3]], 0.12, 0.1)], (x, y, z) => z < -0.34);
    W.seam(F.many(3, (i) => F.rod([-0.36, 0.3 + i * 0.15, 0.02], [-0.35, 0.3 + i * 0.14, 0.26], 0.036))); W.arm([-0.26, 0.68, 0.42], [-3.2, 11, 6], 0.27, true);
  }),
  // One finger that goes round a seam: its tip is at the middle of everything, and it comes from above.
  one('hand-smooth', (F, W) => {
    W.glove([digit(F, [[0, 0.09, 0], [0.05, 0.42, 0.1], [0.2, 0.74, 0.24]], 0.105, 0.15), F.ball(0.32, 0.98, 0.42, 0.32, 0.3, 0.32), ...F.many(3, (i) => digit(F, [[0.34 + i * 0.14, 0.86, 0.14 + i * 0.1], [0.4 + i * 0.13, 0.62, 0.12 + i * 0.11], [0.34 + i * 0.12, 0.6, 0.34 + i * 0.09]], 0.125, 0.115)), digit(F, [[0.1, 0.92, 0.5], [0.02, 0.7, 0.4], [0.14, 0.58, 0.28]], 0.125, 0.11)], (x, y) => y < 0.28); W.arm([0.42, 1.28, 0.56], [2.6, 13, 4.6], 0.28, true);
  }),
  // The same hand with a tool in it, whose tip is at the middle of everything: a fork to score with, a brush for slip, a wooden rib to smooth with, and the toggle at one end of a cutting wire.
  ...['fork', 'brush', 'rib', 'wire'].map((tool) => one(`hand-${tool}`, (F, W) => {
    const grip = tool === 'rib' ? [0, 0.34, 0.1] : tool === 'wire' ? [0.03, 0.1, 0] : [0.1, 0.62, 0.12], up = (t, s = 0) => [grip[0] * t * 1.6 + s, 0.62 * t * 1.6, grip[2] * t * 1.6];
    if (tool === 'fork') F.put(0xc9ced8, [F.rod(up(0.34), up(1.25), 0.045, 0.06), F.ball(...up(0.3), 0.14, 0.07, 0.055), ...F.many(3, (i) => F.rod(up(0.24, -0.09 + i * 0.09), [-0.09 + i * 0.09, 0.01, 0], 0.036, 0.026))], { k: 0.015, d: 40, shine: 0.6 });
    else if (tool === 'rib') F.put(0xb9793f, [F.at(F.sheet([[-0.3, 0.04], [-0.17, 0], [0.17, 0], [0.3, 0.04], [0.33, 0.2], [0.2, 0.36], [0, 0.31], [-0.2, 0.36], [-0.33, 0.2]], { t: 0.045, rim: 0.025 }), [0, 0.01, 0], { x: 0.28 })], { d: 46, shine: 0.6 });
    else if (tool === 'wire') F.put(0x8a5a36, [F.rod([0.03, 0.1, -0.24], [0.03, 0.1, 0.24], 0.06)], { d: 46 });
    else { F.put(0x8a5a36, F.rod(up(0.4), up(1.35), 0.055, 0.04), { d: 34 }); F.put(0xc9ced8, F.rod(up(0.3), up(0.44), 0.075, 0.07), { d: 40, shine: 0.6 }); F.put(0xe8d3b0, F.string([[...up(0.3), 0.07], [...up(0.16), 0.095], [0, 0.03, 0, 0.025]]), { d: 40 }); }
    const at = (x, y, z) => [x + grip[0], y + grip[1], z + grip[2]];
    W.glove([digit(F, [at(0.1, 0.02, -0.02), at(0.28, 0.32, -0.1), at(0.24, 0.74, 0.12)], 0.105, 0.15), digit(F, [at(-0.1, 0.02, 0.04), at(-0.22, 0.32, 0.16), at(-0.05, 0.7, 0.38)], 0.115, 0.16), F.ball(...at(0.2, 0.88, 0.4), 0.34, 0.32, 0.34), ...F.many(3, (i) => digit(F, [at(0.4 + i * 0.12, 0.82, 0.14 + i * 0.1), at(0.5 + i * 0.12, 0.52, 0.1 + i * 0.12), at(0.36 + i * 0.1, 0.4, 0.32 + i * 0.1)], 0.13, 0.115))], (x, y) => y < grip[1] + 0.2); W.arm(at(0.3, 1.18, 0.54), [2.6, 13, 4.6], 0.28, true);
  })),
];
