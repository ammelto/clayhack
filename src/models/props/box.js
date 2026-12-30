// Open containers, as ui/box.js shows them: looking down into a chest whose lid swings back on its hinge, or into a bag with its
// neck pulled open. One unit is one square of what is inside. The top edge is y = 0 and the bottom of the box is z = 0. Each has
// a part of its own that moves (NAME-lid), with its hinge or the middle of its neck at the origin. Sizes follow game/loot.js.
import { boxShape } from '../../game/loot.js';
import { sized } from '../form/prop.js';
import { pocket, seams, stitches } from './sack.js';
const { PI, abs, cos, floor, hypot, max, min, sin } = Math, WOOD = 0xa4683a, DARK = 0x8d5530, GOLD = 0xe9b040, CRATE = 0xcb9a61, CRATE2 = 0xbb8850, IRON = 0x8b8e9a, ICE = 0xd3ecf6, ICE2 = 0xb4dcee, SNOW = 0xffffff, ROPE = 0xf3e2b8, INK = 0x3a2a30;
const HOLE = 0.14, Z = -0.45, PLANK = 1.35, METAL = { shine: 0.5 }, made = sized(2.6), one = (name, make) => made(name, make, { hung: true });
const nails = (F, color, places) => F.copies(color, F.ball(0, 0, 0, 0.13, 0.13, 0.09), places, METAL);

// A box with a hole for the squares, laid of planks, and what makes it look like itself.
const box = (name, kind, { a, b, lining, round, trim, shine = 0.2, extra }) => one(name, (F, { cols, rows }) => {
  const s = boxShape(kind, cols, rows), W = s.width / 2, H = s.height, mid = -s.grid - rows / 2, hole = F.box(0, mid, 1, cols / 2 + HOLE, rows / 2 + HOLE, 1.02, 0.1), in_ = (x, y) => abs(x) < cols / 2 + HOLE + 0.03 && abs(y - mid) < rows / 2 + HOLE + 0.03;
  const planked = trim ? F.scored(F.box(0, -H / 2, Z, W, H / 2, 0.85, round), (x, y) => y - 0.2, PLANK, 0.07, 0.07) : F.box(0, -H / 2, Z, W, H / 2, 0.85, round);
  F.put(a, F.cut(planked, hole, 0.08), { d: 11, shine, paint: (x, y, z) => (z < 0.2 && in_(x, y) ? lining : trim && floor((-y + 0.2) / PLANK) % 2 ? b : a) });
  // Corners folded round it out of a sheet, with a nail in each.
  if (trim) { const near = F.form((x, y) => max(abs(abs(x) - W) - 0.62, abs(abs(y + H / 2) - H / 2) - 0.62), -W - 0.2, -H - 0.2, -1.5, W + 0.2, 0.2, 0.65); F.put(trim, F.cut(F.keep(F.box(0, -H / 2, Z, W + 0.07, H / 2 + 0.07, 0.94, round), near, 0.1), hole, 0.05), { d: 13, ...METAL }); nails(F, trim, [-1, 1].flatMap((x) => [-0.3, -H + 0.3].map((y) => [x * (W - 0.3), y, 0.5]))); }
  extra?.(F, s, W, H);
});

// The lid stands up from the hinge, hollow side to the front. Shut, it is turned right over and covers the box.
const lid = (name, kind, { a, b, lining, trim, deep, round, shine = 0.2, extra }) => one(name, (F, { cols, rows }) => {
  const s = boxShape(kind, cols, rows), W = s.width / 2 + 0.04, L = s.height, z = -deep, hollow = (more) => F.box(0, L / 2, 0.6, W - 0.32 + more, L / 2 - 0.32 + more, 0.6 + deep + more, 0.25), shell = (more) => F.cut(F.box(0, L / 2, z, W + more, L / 2 + more, deep + more, round), hollow(more * 2.5), 0.06), in_ = (x, y, q) => abs(x) < W - 0.28 && abs(y - L / 2) < L / 2 - 0.28 && q > z * 2 + 0.14;
  F.put(a, trim ? F.scored(shell(0), (x, y) => y + 0.4, PLANK, 0.07, 0.07) : shell(0), { d: 9.5, shine, paint: (x, y, q) => (in_(x, y, q) ? lining : trim && floor((y + 0.4) / PLANK) % 2 ? b : a) });
  if (trim) F.put(trim, F.keep(shell(0.08), F.form((x) => abs(abs(x) - 0.62 * W) - 0.26, -W - 0.2, -0.2, z - deep - 0.2, W + 0.2, L + 0.2, 0.2), 0.06), { d: 11, ...METAL });
  extra?.(F, L, W, z);
});
const lock = (F, L, W, z) => { F.put(GOLD, F.melt(0.06, F.box(0, L + 0.02, z * 0.7, 0.44, 0.5, 0.3, 0.16), F.box(0, L - 0.3, z * 2 - 0.02, 0.44, 0.5, 0.16, 0.12)), { d: 18, ...METAL }); F.put(INK, [F.ball(0, L + 0.5, z * 0.7, 0.13, 0.06, 0.13), F.box(0, L + 0.5, z * 0.7 + 0.16, 0.06, 0.05, 0.13, 0.03)], { d: 30 }); };
// Snow on the rim, some of it run down and frozen, each drop pulled out between two fingers.
const icicles = (F, s, W) => { const n = floor(W * 2.2); F.put(SNOW, F.melt(0.2, F.box(0, 0.02, 0.05, W - 0.1, 0.14, 0.5, 0.13), F.many(n, (i, t) => { const x = -W + 0.45 + t * (2 * W - 0.9); return F.rod([x, -0.02, 0.4], [x + 0.03, -0.36 - 0.34 * abs(sin(i * 2.3)), 0.47], 0.2, 0.055); })), { d: 15, shine: 0.5 }); };

// A bag, seen from the front with the cloth laid open. `patch` is a colour for mends.
const bag = (name, { cloth, lining, patch }) => one(name, (F, { cols, rows }) => {
  const s = boxShape('bag', cols, rows), W = s.width / 2, H = s.height, mid = -s.grid - rows / 2, hole = F.box(0, mid, 1, cols / 2 + HOLE, rows / 2 + HOLE, 1.02, 0.16), in_ = (x, y) => abs(x) < cols / 2 + HOLE + 0.02 && abs(y - mid) < rows / 2 + HOLE + 0.02;
  const body = F.melt(0.8, F.box(0, -H / 2, Z, W, H / 2, 0.8, 0.7), F.ball(0, -H + 1.5, Z, W + 0.35, 1.75, 0.95), F.lathe([[-0.6, W * 0.72], [0.5, 1.7]], { z: Z, sz: 0.42, k: 0.2 }));
  F.put(cloth, F.cut(F.worn(body, (x, y) => { const t = (((x / (1 + max(0, 0.4 - y) * 0.3)) * 1.6) % 1 + 1) % 1 * 2 - 1; return 0.08 * (1 - t * t) * max(0, 1 - ((y - 0.5) / 1.1) ** 2); }), hole, 0.12), { d: 9.5, shine: 0.12, paint: (x, y, z) => (z < 0.22 && in_(x, y) ? lining : cloth) });
  const all = seams(cols / 2 + 0.34, rows, s.grid);
  // A mend is a patch pressed on, with a stitch across each side of it.
  if (patch) for (const [x, y, turn] of [[-W + 0.75, -H + 1.15, 0.3], [W - 0.9, -H + 0.85, -0.25]]) { F.put(patch, F.at(F.sheet([[-0.46, -0.42], [0.46, -0.42], [0.46, 0.42], [-0.46, 0.42]], { t: 0.12, rim: 0.07, soft: 0.05 }), [x, y, 0.36], { z: turn }), { d: 20 }); for (const [dx, dy, t] of [[0, 0.42, PI / 2], [0, -0.42, PI / 2], [0.46, 0, 0], [-0.46, 0, 0]]) all.push([x + dx * cos(turn) - dy * sin(turn), y + dx * sin(turn) + dy * cos(turn), 0.47, turn + t, 0.85]); }
  stitches(F, all);
});
// Its neck: a wide frill round a dark mouth, and the cord that lets it go.
const neck = (name, { cloth, lining }) => one(name, (F, { cols }) => {
  const R = min(3, cols * 0.33), n = 18, frill = F.round(n, (c, k, i) => F.rod([c * R * 0.9, 0.7, Z + k * 0.6], [c * R * (1.12 + 0.05 * sin(i * 2.4)), 1.2 + 0.1 * cos(i * 2.6), Z + k * 0.8], 0.26, 0.3)), wide = (x, y, z) => hypot(x / (R * 0.94), (z - Z) / 0.6), mouth = F.form((x, y, z) => max((wide(x, y, z) - 1) * 0.55, 0.9 - y), -R, 0.9, Z - 0.65, R, 1.9, Z + 0.65);
  F.put(cloth, F.cut(F.melt(0.2, F.lathe([[0, R * 1.08], [0.95, R * 0.95]], { z: Z, sz: 0.75 / R, k: 0.15, safe: 1 }), frill), mouth, 0.1), { d: 11, shine: 0.12, paint: (x, y, z) => (y > 0.84 && wide(x, y, z) < 1.09 ? lining : cloth) });
  // The cord, slack round the neck, with its two ends hanging to one side.
  const ends = [[R * 0.7, 0.1], [R * 0.52, 0.2]], flat = 0.84 / R; F.put(ROPE, [F.coil(F.many(25, (i) => { const a = (i / 24) * 2 * PI; return [[cos(a) * R, 0.62, Z + sin(a) * R * flat]]; }), 0.12), F.ball(R * 0.62, 0.61, 0.36, 0.2, 0.17, 0.17), ends.map(([x, y]) => F.coil([[R * 0.62, 0.6, 0.34], [x, 0.5, 0.5], [x + 0.08, y, 0.5]], 0.09, 0.15))], { k: 0.04, d: 17 });
});

const CHEST = { a: WOOD, b: DARK, lining: 0x6b2f38, trim: GOLD, round: 0.24 }, PLAIN = { a: CRATE, b: CRATE2, lining: 0x7a5636, trim: IRON, round: 0.12 }, COLD = { a: ICE, b: ICE2, lining: 0x7eb4cf, trim: null, round: 0.4, shine: 0.5 };
const BAG = { cloth: 0x7a9f8f, lining: 0x47615a, patch: 0xe3a857 }, SACK = { cloth: 0xc48f55, lining: 0x744c40 }, POUCH = { cloth: 0x8a5a42, lining: 0x35231d };      // POUCH: the one on the belt, in its leather
export default [
  box('open-chest', 'chest', CHEST), lid('open-chest-lid', 'chest', { ...CHEST, deep: 0.62, round: 0.55, extra: lock }),
  box('open-box', 'box', PLAIN), lid('open-box-lid', 'box', { ...PLAIN, deep: 0.3 }),
  box('open-ice-box', 'ice-box', { ...COLD, extra: icicles }), lid('open-ice-box-lid', 'ice-box', { ...COLD, deep: 0.42 }),
  bag('open-bag', BAG), neck('open-bag-lid', BAG), bag('open-sack', SACK), neck('open-sack-lid', SACK), bag('open-pouch', POUCH), neck('open-pouch-lid', POUCH),
  // One square of the bottom, as in the sack, for what is not made of cloth.
  pocket('pocket-ice', 0x9fcde0), pocket('pocket-wood', 0x9c6a45),
];
