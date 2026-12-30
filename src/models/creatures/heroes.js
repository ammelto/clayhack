// The heroes, but for the Tourist (tourist.js). All of them are one body (bodies/person.js), and each has one thing nobody else in the class would have thought of, from their first level to their last.
// At each of NetHack's rank titles they are a little slimmer, and there is one more thing on them that was made with care: [from which rank, what]. Nothing is ever taken away again.
//   kit    is worn over whatever they have on, armour too
//   own    belongs to their own clothes, so armour covers it
// What the player chose besides the role is in bodies/kin.js.
import { beads, boss, ends, fur, hem, laces, pouch, ruff, shoulder, stick, stole, strap, teeth, tube, wrap } from '../bodies/kit.js';
import { kin } from '../bodies/kin.js';
import { person } from '../bodies/person.js';
import { TAU, cos, join, press, pull, sin } from '../form/shapes.js';
import { RANKS, lateOf, lateOfHero } from '../late.js';

const FAIR = 0xf0c096, TAN = 0xdc9f6e, BROWN = 0xa86f48, DEEP = 0x7a4c32, PALE = 0xf0d5bd, STEEL = 0xc4ccd6, GOLD = 0xe0ac3a, INK = 0x35303d, LEATHER = 0x85552f, DARK = 0x573a28, WHITE = 0xf6eedd, BONE = 0xf0e2c0, RED = 0xc23a2e, FUR = 0xb08a62;

const hero = (name, look, { kit = [], own = [] }) => ({ name, grows: true, make: (K, spec) => {
  const late = spec.level === undefined ? lateOf(name) : lateOfHero(spec.level), rank = Math.round(late * (RANKS - 1)), wear = (list) => (P, B) => { for (const [from, f] of list) if (rank >= from) f(P, B, rank, spec.kin); };
  return person(K, { hero: true, ...kin(name, look(rank), spec.kin), kit: wear(kit), more: wear(own) }, { late, play: spec.play });
} });
// Pellets pressed on the clothes, here and there: [how far round, how high, how big].
const spots = (P, B, color, list, t = 0.017) => P.add(color, [-0.36 * B.W, 0, -0.33 * B.W, 0.36 * B.W, 0.48, 0.36 * B.W], join(0.002, list.map(([a, y, r]) => B.print(a, y, r, t))), { detail: 54, melt: 0.014 });
const star = (at, way, r, t = 0.018) => { const s = [cos(Math.atan2(way[0], way[2])), 0, -sin(Math.atan2(way[0], way[2]))]; return join(0.006, press(at, way, r * 0.62, t), [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * TAU, d = s.map((v, k) => v * sin(a) + (k === 1 ? cos(a) : 0)); return press(at.map((v, k) => v + d[k] * r * 0.62), way, r * 0.38, t * 0.9, { long: 1.5, up: d }); })); };
const stars = (P, B, color, list) => P.add(color, [-0.36 * B.W, 0, -0.33 * B.W, 0.36 * B.W, 0.48, 0.36 * B.W], join(0.001, list.map(([a, y, r]) => star(B.on(a, y, 0.004), [sin(a), 0.2, cos(a)], r))), { detail: 56, melt: 0.014 });

export default [
  hero('archeologist', (n) => ({      // the hat, and a pick for the ground
    skin: FAIR, coat: 0xc9a26a, legs: 0x8a6a48, boots: DARK, belt: DARK, buckle: GOLD, hair: ['short', 0x6a4028], hat: ['fedora', LEATHER], real: { helmet: { hat: undefined } }, hold: ['pick'], off: ['whip'], turnups: true, cuffs: n >= 5 ? 0xe6d3a8 : null,
  }), { kit: [
    [1, (P, B) => strap(P, B, DARK, 1)], [2, (P, B) => pouch(P, B, LEATHER, -1.2, 0.215)], [3, (P, B) => stick(P, B, BONE, [0.75, 0.24], [1.25, 0.335], 0.028)],
    [6, (P, B) => pouch(P, B, 0x9a6a3c, 1.9, 0.225, 0.85)], [7, (P, B) => boss(P, B, GOLD, 0.05, 0.4, 0.034, 0.026)],
  ], own: [[4, (P, B) => ruff(P, B, RED, 10, 0.036)]] }),

  hero('barbarian', (n) => ({      // a bare chest, a red band round the brow and a great sword
    skin: TAN, bare: true, wide: 1.2, legs: 0x7a5238, boots: DARK, belt: DARK, buckle: STEEL, face: { cross: true }, hair: ['long', 0x2f2630], hat: ['band', RED, n >= 8 ? GOLD : null], hold: ['big sword'], cuffs: n >= 4 ? LEATHER : null, kilt: n >= 2 ? [0x8a5f3c, 0.15] : null,
  }), { kit: [
    [1, (P, B) => strap(P, B, DARK, -1, 0.021)], [3, (P, B) => fur(P, B, FUR, 1)], [5, (P, B) => boss(P, B, STEEL, -0.02, 0.4, 0.042, 0.03)], [7, (P, B) => fur(P, B, FUR, -1)],
  ], own: [[0, (P, B, n, who) => who?.gender === 'female' && wrap(P, B, 0x8a5f3c)], [6, (P, B) => teeth(P, B, BONE, DARK, 5)]] }),

  hero('cave dweller', (n) => ({      // a spotted hide and a club
    skin: BROWN, coat: 0xd8943c, legs: BROWN, boots: BROWN, sleeves: false, face: { cross: true }, hair: ['wild', 0x4a3024], beard: [0.7, 0x4a3024], hold: ['club'], kilt: n >= 3 ? [0xc07f30, 0.14] : null, cuffs: n >= 5 ? FUR : null,
    tuck: n < 4 ? null : (P, { H }) => P.add(BONE, [-0.3, H + 0.05, -0.05, 0.3, H + 0.27, 0.12], ((f) => (x, y, z) => f(x, y + 0.036, z))(join(0.006, pull([-0.2, H + 0.17, 0.04], [0.21, H + 0.215, 0.04], 0.026, { flat: 1, tip: 0.8 }), [[-0.215, 0.185], [-0.215, 0.148], [0.225, 0.235], [0.225, 0.198]].map(([x, y]) => press([x, H + y, 0.04], [0, 0, 1], 0.029, 0.045)))), { detail: 54, melt: 0.014 }),
  }), { kit: [
    [1, (P, B) => fur(P, B, 0xb87a34, -1)], [6, (P, B) => pouch(P, B, LEATHER, 1.8, 0.215)], [7, (P, B) => fur(P, B, FUR, 1)],
  ], own: [
    [0, (P, B, n) => spots(P, B, 0x6a4428, [[-0.45, 0.24, 0.036], [0.4, 0.2, 0.042], [0.75, 0.34, 0.034], [-0.9, 0.35, 0.032], [2.3, 0.3, 0.042], [-2.4, 0.24, 0.036], [3.1, 0.37, 0.034], [1.5, 0.24, 0.036], [-1.6, 0.24, 0.034]].slice(0, 6 + Math.ceil(n / 3)))],
    [2, (P, B) => teeth(P, B, BONE, 0x4a3024, 5)], [8, (P, B) => spots(P, B, 0xf0c070, [[-0.45, 0.24, 0.0185], [0.4, 0.2, 0.021], [0.75, 0.34, 0.018], [-0.9, 0.35, 0.018], [2.3, 0.3, 0.021], [-2.4, 0.24, 0.018], [3.1, 0.37, 0.018]], 0.03)],
  ] }),

  hero('healer', (n) => ({      // what they listen to a heart with
    skin: DEEP, coat: 0x6fc0a8, robe: 0x6fc0a8, legs: 0x4f8f80, boots: 0x3a5a54, hair: ['curls', 0x2f2528], hat: ['band', WHITE, n >= 4 ? RED : null], hold: ['wand', BONE, 0x7fe0b0], belt: n >= 1 ? WHITE : null, cuffs: n >= 5 ? WHITE : null,
  }), { kit: [
    [0, (P, B) => { if (B.gem) return; const o = B.out + 0.012, [x, y, z] = B.on(0.42, 0.335, o + 0.008); P.add(0x46465a, [-0.24 * B.W, 0.29, -0.2 * B.W, 0.24 * B.W, 0.55, 0.33 * B.W], tube(B, o), { detail: 56, melt: 0.014 }); P.add(STEEL, [x - 0.07, y - 0.07, z - 0.06, x + 0.07, y + 0.07, z + 0.06], press([x, y, z], [sin(0.42), 0.1, cos(0.42)], 0.044, 0.034), { detail: 58, melt: 0.014, shine: 0.5 }); }],
    [2, (P, B) => pouch(P, B, WHITE, -1.05, 0.215)], [3, (P, B) => boss(P, B, RED, -1.05, 0.215, 0.022, 0.12)], [6, (P, B) => stick(P, B, 0xd8567a, [1.0, 0.215], [1.0, 0.3], 0.031, { shine: 0.5 })], [7, (P, B) => stick(P, B, 0x7fb8e8, [1.42, 0.215], [1.42, 0.3], 0.031, { shine: 0.5 })],
  ], own: [[8, (P, B) => hem(P, B, WHITE, 0.09)]] }),

  hero('knight', (n) => ({      // a plume on the helm, and a shield with a cross
    skin: FAIR, coat: STEEL, armor: STEEL, gloves: STEEL, legs: 0x9aa4b4, boots: 0x7a8494, belt: 0x4b6fc4, buckle: GOLD, cape: 0x4b6fc4, hat: ['great', STEEL], helm: 'helm of brilliance', hold: ['sword'], guard: ['kite', 0x4b6fc4], cuffs: n >= 4 ? GOLD : null, cloth: { shine: 0.8 },
    real: { helmet: { hat: undefined, hair: ['short', 0xc08a4c] }, body: { armor: undefined, cloth: undefined, coat: 0x4b6fc4, legs: 0x6a5a50, boots: LEATHER, belt: LEATHER }, gloves: { gloves: undefined } },
  }), { kit: [
    [1, (P, B, n) => boss(P, B, GOLD, 0, n >= 6 ? 0.374 : 0.4, 0.038, 0.026, { out: n >= 5 ? 0.03 : 0 })], [2, (P, B) => shoulder(P, B, STEEL, { r: 0.09, shine: 0.5 })], [3, (P, B) => pouch(P, B, LEATHER, 1.8, 0.215)], [5, (P, B) => strap(P, B, RED, 1, 0.022)], [6, (P, B) => beads(P, B, [GOLD], { n: 13, r: 0.034, drop: 0.07, over: 0.01 })], [7, (P, B) => boss(P, B, RED, 0, 0.374, 0.02, 0.05, { out: 0.03 })],
  ], own: [[8, (P, B) => spots(P, B, GOLD, Array.from({ length: 11 }, (_, i) => [(i / 11) * TAU, 0.165, 0.026]))]] }),

  hero('monk', (n) => ({      // nothing in their hands but fists
    skin: TAN, coat: 0xe8862c, robe: 0xe8862c, cloak: 'robe', sash: 0xb8402a, belt: 0xb8402a, legs: 0x8a4a28, boots: 0x6a4028, pose: 'fists', hair: ['tail', INK, 0xb8402a], hat: ['band', 0xb8402a, n >= 7 ? GOLD : null], cuffs: n >= 4 ? 0xf2c46a : null, real: { cloak: { robe: undefined } },
  }), { kit: [
    [1, (P, B, n) => beads(P, B, n >= 3 ? [0x7a4428, GOLD] : [0x7a4428], { n: 14, r: 0.032 })], [2, (P, B) => ends(P, B, 0xb8402a)], [5, (P, B) => stick(P, B, BONE, [-0.8, 0.235], [-1.3, 0.325], 0.027)], [8, (P, B) => boss(P, B, GOLD, 0, 0.29, 0.042, 0.032)],
  ], own: [[6, (P, B) => hem(P, B, 0xf2c46a, 0.085, { waves: 9 })]] }),

  hero('cleric', (n) => ({      // a tall white mitre
    skin: PALE, coat: WHITE, robe: WHITE, cloak: 'robe', belt: GOLD, legs: 0xcabf9f, boots: LEATHER, hair: ['short', 0x9a6a3a], hat: ['mitre', WHITE], hold: ['mace'], chain: GOLD, cuffs: n >= 4 ? GOLD : null, cape: n >= 7 ? 0xd9a93c : null, real: { cloak: { robe: undefined }, amulet: { chain: undefined } },
  }), { kit: [
    [1, (P, B) => stole(P, B, 0xb5443a)], [3, (P, B) => pouch(P, B, 0xd9c08a, -1.3, 0.215)], [5, (P, B) => boss(P, B, RED, 0, 0.385, 0.022, 0.07)], [6, (P, B) => stick(P, B, BONE, [1.0, 0.235], [1.5, 0.325], 0.027)],
  ], own: [[2, (P, B) => hem(P, B, GOLD, 0.075, { r: 0.024 })]] }),

  hero('ranger', (n) => ({      // a bow, and arrows over the shoulder
    skin: FAIR, coat: 0x4f8f4a, legs: 0x6a4c34, boots: 0x4a3424, cape: 0x3a6a3c, cloak: 'cloak of protection', pins: 0x9ab85a, hair: ['tail', 0xb8602c, 0x4a3424], hat: ['robin', 0x3f8a4a], quiver: 0x7a4c30, hold: ['dagger'], off: ['bow'], belt: n >= 1 ? DARK : null, cuffs: n >= 4 ? LEATHER : null, kilt: n >= 5 ? [0x3f7a40, 0.15] : null, real: { cloak: { cape: undefined } },
  }), { kit: [
    [0, (P, B) => strap(P, B, 0x7a4c30, 1)], [2, (P, B) => pouch(P, B, LEATHER, -1.15, 0.215)], [3, (P, B) => boss(P, B, GOLD, 0.05, 0.4, 0.032, 0.026)], [6, (P, B) => stick(P, B, BONE, [0.8, 0.225], [1.35, 0.31], 0.03)], [7, (P, B) => shoulder(P, B, LEATHER, { r: 0.078 })],
  ], own: [[8, (P, B) => ruff(P, B, 0x9ab85a, 11, 0.036)]] }),

  hero('rogue', (n) => ({      // a cloth over the nose, and a dagger in each hand
    skin: TAN, coat: 0x5a5070, legs: 0x3f394c, boots: INK, belt: LEATHER, buckle: STEEL, hat: ['hood', 0x443d55], mask: 0x9a3b46, face: { brow: 0x3a2a26, cross: true }, hold: ['dagger'], off: ['dagger'], cuffs: n >= 5 ? LEATHER : null,
  }), { kit: [
    [1, (P, B) => strap(P, B, LEATHER, 1, 0.021)], [2, (P, B) => pouch(P, B, 0x9a6a3c, 1.75, 0.215)], [3, (P, B) => P.add(STEEL, [-0.3 * B.W, 0.28, 0, 0.3 * B.W, 0.52, 0.36 * B.W], join(0.001, (B.gem ? [0.62, null, -0.5] : [0.5, 0.05, -0.42]).map((a, i) => a !== null && pull(B.on(a, 0.485 - i * 0.055, B.out + 0.03), B.on(a - 0.06, 0.405 - i * 0.055, B.out + 0.026), 0.024, { flat: 0.8, tip: 0.35 })).filter(Boolean)), { detail: 56, melt: 0.014, shine: 0.5 })],
    [4, (P, B) => shoulder(P, B, LEATHER, { r: 0.078 })], [6, (P, B) => pouch(P, B, 0x7a5236, -1.25, 0.215, 0.85)], [8, (P, B) => boss(P, B, GOLD, 1.75, 0.22, 0.022, 0.12)],
  ], own: [[7, (P, B) => hem(P, B, 0x9a3b46, 0.175, { r: 0.019 })]] }),

  hero('samurai', (n) => ({      // a new moon on the helmet
    skin: FAIR, coat: 0xb8342e, armor: 0xc83c34, legs: 0x3f3f55, boots: INK, belt: INK, face: { brow: INK, cross: true }, hair: ['topknot', INK, WHITE], hat: ['kabuto', 0x4a4458], hold: ['saber'], kilt: n >= 1 ? [0xc83c34, 0.145] : null, cuffs: n >= 4 ? INK : null, real: { body: { armor: undefined } },
  }), { kit: [
    [2, (P, B) => shoulder(P, B, 0x4a4458, { r: 0.092 })], [3, (P, B) => stick(P, B, INK, [0.55, 0.3], [1.45, 0.25], 0.024)], [5, (P, B) => boss(P, B, GOLD, 0, 0.405, 0.044, 0.026)], [6, (P, B) => shoulder(P, B, GOLD, { r: 0.04, t: 0.05 })], [7, (P, B) => P.add(WHITE, [-0.3 * B.W, 0.24, 0, 0.3 * B.W, 0.34, 0.36 * B.W], join(0.01, press(B.on(-0.1, 0.29, B.out + 0.024), [-0.1, 0, 1], 0.038, 0.034), press(B.on(0.14, 0.29, B.out + 0.02), [0.14, 0, 1], 0.03, 0.03, { long: 1.4, up: [1, 0.3, 0] })), { detail: 56, melt: 0.014 })],
  ], own: [[8, (P, B) => laces(P, B, GOLD, 0.195)]] }),

  hero('valkyrie', (n) => ({      // wings on the helmet, and two blond braids
    skin: FAIR, coat: 0x4f8fd0, legs: LEATHER, boots: LEATHER, belt: LEATHER, buckle: GOLD, hair: ['braids', 0xe8bb4a, RED], hat: ['winged', STEEL], hold: ['sword'], guard: ['shield', RED], kilt: n >= 2 ? [0x3f78b8, 0.15] : null, cuffs: n >= 4 ? GOLD : null, cape: n >= 6 ? 0xe9e2d3 : null, pins: GOLD,
  }), { kit: [
    [1, (P, B) => ruff(P, B, 0xe9e2d3, 11, 0.045)], [3, (P, B) => shoulder(P, B, STEEL, { r: 0.082, shine: 0.5 })], [5, (P, B) => pouch(P, B, 0x9a6a3c, 1.8, 0.215)], [8, (P, B) => strap(P, B, 0x6a4028, 1, 0.021)],
  ], own: [[7, (P, B) => hem(P, B, GOLD, 0.19, { waves: 8, out: 0.042, high: 0.018, r: 0.019 })]] }),

  hero('wizard', (n) => ({      // a tall hat, and a white beard down to the belt
    skin: PALE, coat: 0x5b4bb8, robe: 0x5b4bb8, cloak: 'cloak of protection', legs: 0x3a3070, boots: 0x3a3070, belt: GOLD, bell: true, beard: [1.3, WHITE], face: { brow: WHITE }, hold: ['staff'], cuffs: n >= 4 ? GOLD : null,
    hat: ['wizard', 0x4a3aa8, n >= 1 ? GOLD : null, n < 3 ? null : (P, { y, on }) => P.add(GOLD, [-0.27, y + 0.02, -0.3, 0.27, y + 0.32, 0.27], on(join(0.001, [[0.15, 0.125, 0.034], [1.3, 0.17, 0.03], [-1.2, 0.15, 0.032], [2.7, 0.14, 0.032]].map(([a, h, r]) => { const q = 0.202 - h * 0.44; return star([sin(a) * q, y + h, cos(a) * q], [sin(a), 0.45, cos(a)], r); }))), { detail: 56, melt: 0.014 })],
  }), { kit: [
    [5, (P, B) => stick(P, B, BONE, [0.95, 0.235], [1.45, 0.325], 0.028)], [6, (P, B) => pouch(P, B, 0x8a6ad0, -1.15, 0.215)], [7, (P, B) => shoulder(P, B, 0x7a68d8, { r: 0.09 })], [8, (P, B) => boss(P, B, 0x7fd0f0, 0, 0.29, 0.04, 0.032, { shine: 0.5, out: 0.02 })],
  ], own: [
    [0, (P, B, n) => stars(P, B, GOLD, [[-0.5, 0.17, 0.045], [0.55, 0.22, 0.04], [0.15, 0.08, 0.038], [2.5, 0.25, 0.045], [-2.4, 0.15, 0.045], [-1.35, 0.1, 0.038], [1.5, 0.11, 0.038], [3.1, 0.12, 0.038]].slice(0, 5 + Math.ceil(n / 3)))],
    [2, (P, B) => spots(P, B, 0x9fe0f4, [[-0.2, 0.24, 0.022], [0.85, 0.12, 0.024], [-0.85, 0.24, 0.022], [2.0, 0.17, 0.024], [-2.9, 0.28, 0.022], [-0.35, 0.06, 0.022]])],
  ] }),
];
