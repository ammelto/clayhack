// Anything that walks on two legs, from a hobbit to a demon prince. Every part is optional:
//
//   skin, coat, legs, boots, belt     colours; coat is also the sleeves
//   head: 0.66, big: 0.19, wide: 1    height of the head's middle, its size, and how broad they are
//   robe, fat, bare, float            a skirt to the floor; a belly; coat is skin; no legs, just a tail of mist
//   face: { nose, ears, eyes, white, pupil, brow, mouth }
//   hair: [style, colour], beard: [length, colour], hat: [kind, colour, second colour]
//   hold, off                         what is in each hand: ['sword', blade, hilt]; off is the left hand
//   wings: [kind, colour], horns: [kind, colour], tail: [kind, colour], cape, collar, armor, sash, paint, arms
//   real                              what of this is only on while it is really worn (outfit.js)
import { dressed, drape, folds, girth } from './outfit.js';
import { bench } from './tools.js';

const STEEL = 0xc4ccd6, WOOD = 0x8a5a36, GOLD = 0xf2c23c, BONE = 0xf6ecd6;

// Things to hold. The grip is at the origin and they point up.
// A long handle stops at the floor, `low` below the grip.
export function tool(F, [kind, a, b], into, low = 0.3) {
  const { rod, box, ball, cone, coil, sheet, at, ring, disc, put } = F, o = { into }, shiny = { into, shine: 0.9 };
  switch (kind) {
    case 'sword': put(a ?? STEEL, [box(0, 0.25, 0, 0.034, 0.2, 0.016, 0.014)], shiny); put(b ?? GOLD, [rod([-0.075, 0.045, 0], [0.075, 0.045, 0], 0.024), rod([0, 0.03, 0], [0, -0.08, 0], 0.027)], o); break;
    case 'big sword': put(a ?? STEEL, [box(0, 0.34, 0, 0.05, 0.29, 0.02, 0.018)], shiny); put(b ?? WOOD, [rod([-0.11, 0.05, 0], [0.11, 0.05, 0], 0.028), rod([0, 0.03, 0], [0, -0.13, 0], 0.029)], o); break;
    case 'saber': put(a ?? STEEL, [coil([[0, 0.03, 0], [0.015, 0.18, 0], [0.06, 0.33, 0], [0.13, 0.43, 0]], 0.026, 0.014)], shiny); put(b ?? 0x3a3a48, [disc(0, 0.03, 0, 0.055, 0.014), rod([0, 0.02, 0], [0, -0.1, 0], 0.026)], o); break;
    case 'dagger': put(a ?? STEEL, [cone(0, 0.04, 0, 0.032, 0.006, 0.2, 0.01)], shiny); put(b ?? WOOD, [rod([-0.05, 0.035, 0], [0.05, 0.035, 0], 0.02), rod([0, 0.02, 0], [0, -0.07, 0], 0.024)], o); break;
    case 'spear': put(b ?? WOOD, [rod([0, -low, 0], [0, 0.42, 0], 0.024)], o); put(a ?? STEEL, [cone(0, 0.4, 0, 0.05, 0.006, 0.17, 0.012)], shiny); break;
    case 'trident': put(a ?? GOLD, [rod([0, -low, 0], [0, 0.4, 0], 0.024), rod([-0.12, 0.39, 0], [0.12, 0.39, 0], 0.024), ...[-0.12, 0, 0.12].map((x) => rod([x, 0.39, 0], [x, 0.58 + (x ? 0 : 0.05), 0], 0.026, 0.016))], { ...shiny, k: 0.008, d: 56 }); break;
    case 'staff': put(b ?? WOOD, [rod([0, -low, 0], [0, 0.42, 0], 0.028)], o); put(a ?? 0x7fd0f0, [ball(0, 0.48, 0, 0.065)], shiny); break;
    case 'crook': put(a ?? GOLD, [coil([[0, -low, 0], [0, 0.4, 0], [0.04, 0.51, 0], [0.13, 0.52, 0], [0.16, 0.43, 0], [0.1, 0.38, 0]], 0.026)], shiny); break;
    case 'club': put(a ?? WOOD, [rod([0, -0.08, 0], [0, 0.32, 0], 0.03, 0.082), ball(0.06, 0.22, 0.02, 0.03), ball(-0.05, 0.31, 0.04, 0.03)], o); break;
    case 'mace': put(b ?? WOOD, [rod([0, -0.1, 0], [0, 0.25, 0], 0.026)], o); put(a ?? STEEL, [ball(0, 0.31, 0, 0.075), ...F.round(6, (c, s) => ball(c * 0.075, 0.31, s * 0.075, 0.022))], shiny); break;
    case 'axe': put(b ?? WOOD, [rod([0, -0.12, 0], [0, 0.4, 0], 0.026)], o); put(a ?? STEEL, [at(sheet([[0, -0.05], [0.13, -0.12], [0.17, 0], [0.13, 0.12], [0, 0.05]]), [0.01, 0.31, 0]), at(sheet([[0, -0.05], [-0.13, -0.12], [-0.17, 0], [-0.13, 0.12], [0, 0.05]]), [-0.01, 0.31, 0])], shiny); break;
    case 'hatchet': put(b ?? WOOD, [rod([0, -0.1, 0], [0, 0.32, 0], 0.024)], o); put(a ?? STEEL, [at(sheet([[0, -0.04], [0.12, -0.09], [0.15, 0], [0.12, 0.09], [0, 0.04]]), [0.01, 0.26, 0])], shiny); break;
    case 'pick': put(b ?? WOOD, [rod([0, -0.14, 0], [0, 0.32, 0], 0.026)], o); put(a ?? STEEL, [coil([[-0.18, 0.24, 0], [-0.08, 0.31, 0], [0.08, 0.31, 0], [0.18, 0.24, 0]], 0.034)], shiny); break;
    case 'scythe': put(b ?? 0x6a4a38, [rod([0, -low, 0], [0, 0.5, 0], 0.024)], o); put(a ?? STEEL, [coil([[0, 0.48, 0], [-0.13, 0.52, 0], [-0.27, 0.45, 0], [-0.34, 0.33, 0]], 0.036, 0.008)], shiny); break;
    case 'bow': put(a ?? WOOD, [coil([[-0.06, 0.32, 0], [0.04, 0.22, 0], [0.08, 0, 0], [0.04, -0.22, 0], [-0.06, -0.32, 0]], 0.022)], o); put(BONE, [rod([-0.06, 0.31, 0], [-0.06, -0.31, 0], 0.008)], o); break;
    case 'whip': put(a ?? 0x5a3a2a, [rod([0, -0.06, 0], [0, 0.08, 0], 0.026), coil([[0, 0.08, 0], [0.08, 0.22, 0.02], [0.2, 0.18, 0.04], [0.2, 0.04, 0.06], [0.1, -0.02, 0.08], [0.12, -0.14, 0.08]], 0.018, 0.008)], o); break;
    case 'wand': put(a ?? WOOD, [rod([0, -0.06, 0], [0, 0.2, 0], 0.02, 0.014)], o); put(b ?? GOLD, [ball(0, 0.23, 0, 0.035)], shiny); break;
    case 'torch': put(b ?? WOOD, [rod([0, -0.12, 0], [0, 0.16, 0], 0.024, 0.034)], o); put(a ?? 0xff9a3c, [cone(0, 0.15, 0, 0.055, 0.01, 0.17, 0.02)], shiny); break;
    case 'book': put(a ?? 0x7a4fb0, [box(0, 0.06, 0.02, 0.09, 0.11, 0.032, 0.015)], o); put(BONE, [box(0.008, 0.06, 0.02, 0.088, 0.095, 0.02, 0.01)], o); break;
    case 'camera': put(a ?? 0x3a3a44, [box(0, 0.03, 0.03, 0.095, 0.065, 0.045, 0.02), ball(0.05, 0.1, 0.02, 0.025)], o); put(b ?? 0x9fd6f0, [at(disc(0, 0, 0, 0.045, 0.035, 0.015), [0, 0.03, 0.09], { x: Math.PI / 2 })], shiny); break;
    case 'orb': put(a ?? 0xb58cf0, [ball(0, 0.06, 0.02, 0.075)], shiny); break;
    case 'potion': put(a ?? 0xe0508a, [ball(0, 0.04, 0.02, 0.06), rod([0, 0.08, 0.02], [0, 0.13, 0.02], 0.026)], shiny); break;
    case 'shield': put(a ?? 0xd1483f, [at(disc(0, 0, 0, 0.17, 0.028), [0, 0, 0.02], { x: Math.PI / 2 })], o); put(b ?? STEEL, [ball(0, 0, 0.05, 0.05, 0.05, 0.035)], shiny); break;
    case 'kite': put(a ?? 0x4b6fc4, [at(sheet([[-0.14, 0.17], [0, 0.2], [0.14, 0.17], [0.13, -0.02], [0, -0.22], [-0.13, -0.02]], 0.016), [0, 0, 0.02])], o); put(b ?? GOLD, [at(sheet([[-0.025, 0.12], [0.025, 0.12], [0.025, -0.12], [-0.025, -0.12]], 0.01, 0.008), [0, 0, 0.05]), at(sheet([[-0.08, 0.06], [0.08, 0.06], [0.08, 0.015], [-0.08, 0.015]], 0.01, 0.008), [0, 0, 0.05])], shiny); break;
    default: throw new Error(`nothing called ${kind} to hold`);
  }
}

export function wings(F, [kind, color, size = 1], y, z = -0.1, into) {
  const { sheet, at, rod, put, both } = F, n = size;
  if (kind === 'bat') put(color, both((s) => at(sheet([[0, -0.03], [0.1, 0.17], [0.33, 0.3], [0.43, 0.02], [0.32, 0.09], [0.27, -0.07], [0.17, 0.05], [0.11, -0.1]].map(([a, b]) => [a * n * s, b * n]), 0.01), [s * 0.07, y, z], { y: s * 0.42 })), { k: 0.02, d: 46, into });
  else if (kind === 'bug') put(color, both((s) => [at(sheet([[0, 0], [0.1, 0.13], [0.27, 0.17], [0.36, 0.08], [0.24, 0]].map(([a, b]) => [a * n * s, b * n]), 0.007, 0.01), [s * 0.03, y, z], { x: -0.75, y: s * 0.35 })]), { k: 0.01, d: 54, shine: 1, into });
  else put(color, both((s) => F.many(5, (i) => rod([s * 0.09, y - 0.01 * i, z], [s * (0.44 - i * 0.055) * n, y + (0.27 - i * 0.115) * n, z - 0.09], 0.05, 0.028))), { k: 0.025, d: 42, into });
}

export function horns(F, [kind, color = BONE], H, R, into) {
  const { coil, cone, at, put, both } = F, r = R / 0.19;
  const make = { small: (s) => at(cone(0, 0, 0, 0.034 * r, 0.006, 0.11 * r, 0.012), [s * 0.1 * r, H + 0.12 * r, 0.03], { z: -s * 0.35 }), up: (s) => coil([[s * 0.13 * r, H + 0.1 * r, 0], [s * 0.21 * r, H + 0.2 * r, 0], [s * 0.18 * r, H + 0.34 * r, 0.01]], 0.044 * r, 0.01), side: (s) => coil([[s * 0.16 * r, H + 0.08 * r, 0], [s * 0.3 * r, H + 0.1 * r, 0], [s * 0.36 * r, H + 0.24 * r, 0.02]], 0.05 * r, 0.012), ram: (s) => coil([[s * 0.12 * r, H + 0.12 * r, 0], [s * 0.24 * r, H + 0.14 * r, -0.04], [s * 0.29 * r, H + 0.02 * r, -0.03], [s * 0.24 * r, H - 0.06 * r, 0.05], [s * 0.19 * r, H, 0.1]], 0.052 * r, 0.018), long: (s) => coil([[s * 0.09 * r, H + 0.13 * r, 0], [s * 0.15 * r, H + 0.27 * r, -0.05], [s * 0.13 * r, H + 0.42 * r, -0.12]], 0.036 * r, 0.008) }[kind];
  put(color, both(make), { k: 0.01, into });
}

function hat(F, [kind, a, b], H, R) {
  const { ball, box, cone, ring, rod, disc, coil, sheet, at, keep, cut, melt, put, both, round } = F, r = R / 0.19, y = H + R * 0.6, shiny = { shine: 0.9 };
  const dome = (up = 1, grow = 1.13) => keep(ball(0, H + 0.035 * r, 0, R * grow, R * grow * up, R * grow), box(0, H + 0.395 * r, 0, 0.6, 0.3 * r, 0.6, 0.02));
  switch (kind) {
    case 'helm': put(a ?? STEEL, [dome(), ring(0, y - 0.02 * r, 0, R * 1.05, 0.026 * r)], { ...shiny, k: 0.02 }); if (b) put(b, [ball(0, H + R * 1.17, 0, 0.034 * r)]); break;
    case 'horned': put(a ?? STEEL, [dome(), ring(0, y - 0.02 * r, 0, R * 1.05, 0.026 * r)], { ...shiny, k: 0.02 }); put(b ?? BONE, both((s) => coil([[s * R * 1.0, y + 0.05 * r, 0], [s * R * 1.5, y + 0.08 * r, 0], [s * R * 1.7, y + 0.21 * r, 0]], 0.042 * r, 0.012))); break;
    case 'winged': put(a ?? STEEL, [dome(), ring(0, y - 0.0 * r, 0, R * 1.04, 0.026 * r), ball(0, H + R * 1.47, 0, 0.035 * r)], { ...shiny, k: 0.02 }); put(b ?? 0xfdf6e8, both((s) => [[0.35, 0.37, -0.03, 0.042, 0.018, 0.17], [0.37, 0.28, -0.04, 0.038, 0.016, 0.16], [0.35, 0.2, -0.04, 0.034, 0.014, 0.15]].map(([x, up, z, r0, r1, from]) => rod([s * 0.21 * r, H + from * r, -0.01], [s * x * r, H + up * r, z], r0 * r, r1 * r))), { k: 0.02, d: 52 }); break;
    case 'cone': put(a, [cone(0, y - 0.05 * r, 0, R * 1.12, 0.02, 0.44 * r, 0.02)]); put(b ?? GOLD, [ring(0, y - 0.03 * r, 0, R * 1.08, 0.03 * r), ...[[0, 0.1, 0.15], [0.09, 0.17, 0.085], [-0.08, 0.18, 0.09], [0.02, 0.27, 0.075]].map(([x, up, z]) => ball(x * r, y + up * r, z * r, 0.024 * r))], { ...shiny, k: 0.002 }); break;
    case 'pot': put(a, [cut(cone(0, y - 0.05 * r, 0, R * 1.18, R * 1.0, 0.24 * r, 0.04), ball(0.13 * r, y + 0.19 * r, 0.17 * r, 0.09 * r))], shiny); put(b ?? 0x3a3a46, [rod([R * 1.05, y, 0], [R * 2.1, y + 0.01, 0], 0.032 * r), ring(0, y - 0.03 * r, 0, R * 1.16, 0.026 * r)]); break;
    case 'great': put(a ?? STEEL, [cut(F.melt(0.03, F.disc(0, H, 0, R * 1.12, R * 0.98, 0.06)), box(0, H + 0.04 * r, R * 1.1, R * 0.72, 0.026 * r, 0.09, 0.012)), box(0, H - 0.02 * r, R * 1.1, 0.02 * r, R * 0.75, 0.02, 0.012)], shiny); put(0x2a2230, [box(0, H + 0.04 * r, R * 0.92, R * 0.7, 0.03 * r, 0.04, 0.012)]); if (b) put(b, [coil([[0, H + R, 0.02], [0, H + R * 1.55, -0.02], [0, H + R * 1.6, -0.14], [0, H + R * 1.15, -0.25]], 0.055 * r, 0.03)]); break;
    case 'wizard': put(a ?? 0x5b4bb8, [disc(0, y, 0, R * 1.75, 0.02, 0.018), cone(0, y - 0.01, 0, R * 1.02, 0.05, 0.24 * r, 0.03), rod([0, y + 0.2 * r, 0], [0.08 * r, y + 0.37 * r, -0.05], 0.055 * r, 0.02)], { k: 0.04 }); put(b ?? GOLD, [ring(0, y + 0.03, 0, R * 0.98, 0.022)]); break;
    case 'point': put(a ?? 0xd1483f, [cone(0, H + 0.08 * r, -0.01, 0.2 * r, 0.05, 0.22 * r, 0.03), rod([0, H + 0.26 * r, -0.01], [0.09 * r, H + 0.42 * r, -0.05], 0.06 * r, 0.028)], { k: 0.03 }); break;
    case 'crown': put(a ?? GOLD, [ring(0, y + 0.03 * r, 0, R * 0.92, 0.03 * r), ...round(7, (c, s) => cone(c * R * 0.92, y + 0.04 * r, s * R * 0.92, 0.034 * r, 0.006, 0.12 * r, 0.01), Math.PI / 2)], { ...shiny, k: 0.02 }); put(b ?? 0xd6374a, [ball(0, y + 0.035 * r, R * 1.05, 0.028 * r)], shiny); break;
    case 'hood': put(a, [cut(ball(0, H + 0.01, -0.02, R * 1.24, R * 1.26, R * 1.2), ball(0, H - 0.01, R * 1.05, R * 0.86, R * 0.95, R * 0.95), 0.03), rod([0, H + R * 0.95, -0.08], [0, H + R * 1.2, -0.2], 0.075 * r, 0.03)], { k: 0.05 }); break;
    case 'cap': put(a, [dome(0.95, 1.1), at(disc(0, 0, 0, R * 0.95, 0.016, 0.014), [0, y - 0.01, R * 0.62], { x: 0.15 })], { k: 0.02 }); if (b) put(b, [ball(0, y + 0.06 * r, R * 1.02, 0.03 * r)], shiny); break;
    case 'bobby': put(a ?? 0x2f4f9c, [ball(0, y + 0.06 * r, 0, R * 1.05, R * 1.15, R * 1.05), disc(0, y - 0.03, 0.01, R * 1.32, 0.02, 0.018)].map((s, i) => (i ? s : keep(s, box(0, y + 0.3, 0, 0.6, 0.33, 0.6, 0.02)))), { k: 0.03 }); put(b ?? GOLD, [ball(0, y + 0.1 * r, R * 1.0, 0.04 * r), ball(0, y + R * 1.5, 0, 0.026 * r)], shiny); break;
    case 'fedora': put(a ?? 0x8a5a3a, [cone(0, y - 0.03, 0, R * 1.0, R * 0.72, 0.17 * r, 0.04), at(disc(0, 0, 0, R * 1.75, 0.018, 0.016), [0, y - 0.02, 0], { x: 0.05 })], { k: 0.04 }); put(b ?? 0x4a3024, [ring(0, y + 0.02, 0, R * 0.96, 0.022)]); break;
    case 'straw': put(a ?? 0xe8c878, [cone(0, y - 0.05, 0, R * 1.9, 0.03, 0.2 * r, 0.02)]); break;
    case 'mitre': put(a ?? 0xfdf6e8, [at(sheet([[-0.15 * r, -0.03], [-0.16 * r, 0.14 * r], [0, 0.33 * r], [0.16 * r, 0.14 * r], [0.15 * r, -0.03]], 0.07, 0.03), [0, y, 0])]); put(b ?? GOLD, [at(sheet([[-0.022, 0.02], [-0.022, 0.24 * r], [0.022, 0.24 * r], [0.022, 0.02]], 0.01, 0.008), [0, y, 0.105]), at(sheet([[-0.08, 0.11 * r], [-0.08, 0.15 * r], [0.08, 0.15 * r], [0.08, 0.11 * r]], 0.01, 0.008), [0, y, 0.105])], shiny); break;
    case 'halo': put(a ?? 0xffe27a, [ring(0, H + R * 1.65, -0.02, R * 0.78, 0.026 * r)], { shine: 1 }); break;
    case 'band': put(a ?? 0xd1483f, [ring(0, H + 0.07 * r, 0, R * 0.98, 0.03 * r), rod([0.03, H + 0.06, -R], [0.12, H - 0.06, -R * 1.3], 0.026, 0.018), rod([-0.02, H + 0.06, -R], [0.03, H - 0.1, -R * 1.35], 0.026, 0.018)], { k: 0.02 }); break;
    case 'kabuto': put(a ?? 0x4a4458, [dome(), ring(0, y - 0.04, 0, R * 1.12, 0.03 * r), ...[-2, -1, 0, 1, 2].map((i) => ball(Math.sin(i * 0.62) * R * 1.2, H - 0.06 * r, -Math.cos(i * 0.62) * R * 1.12, 0.085 * r, 0.075 * r, 0.05))], { ...shiny, k: 0.03 }); put(b ?? GOLD, [coil([[-0.17 * r, y + 0.22 * r, R * 0.95], [-0.09 * r, y + 0.08 * r, R * 1.08], [0, y + 0.04 * r, R * 1.12], [0.09 * r, y + 0.08 * r, R * 1.08], [0.17 * r, y + 0.22 * r, R * 0.95]], 0.024)], shiny); break;
    case 'robin': put(a ?? 0x3f8a4a, [cone(0, y - 0.03, -0.01, R * 1.06, 0.05, 0.17 * r, 0.03), rod([0, y + 0.01, R * 0.8], [0, y - 0.01, R * 1.45], 0.045, 0.02)], { k: 0.05 }); put(b ?? 0xd1483f, [rod([R * 0.85, y + 0.03, -0.02], [R * 1.15, y + 0.24, -0.14], 0.03, 0.01)]); break;
    case 'turban': put(a ?? 0xfdf6e8, [ball(0, y + 0.05 * r, -0.01, R * 1.12, R * 0.72, R * 1.08), at(ring(0, 0, 0, R * 0.95, 0.045 * r), [0, y, 0], { x: 0.2 }), at(ring(0, 0, 0, R * 0.85, 0.045 * r), [0, y + 0.06 * r, 0], { z: 0.35 })], { k: 0.015 }); put(b ?? 0x3aa0d0, [ball(0, y + 0.06 * r, R * 1.05, 0.036 * r)], shiny); break;
    case 'laurel': put(a ?? 0x5fae52, round(12, (c, s) => ball(c * R * 1.0, y - 0.01, s * R * 1.0, 0.042, 0.03, 0.042)), { k: 0.01 }); break;
    case 'lamp': put(a ?? 0xf2b63c, [dome(), ring(0, y - 0.02, 0, R * 1.05, 0.024)], { k: 0.02 }); put(b ?? 0xfff3b0, [ball(0, y + 0.05, R * 1.06, 0.045)], shiny); break;
    case 'snakes': { const c = round(9, (cs, s, i) => coil([[cs * R * 0.6, H + R * 0.6, s * R * 0.6], [cs * R * 1.15, H + R * (1.05 + 0.15 * (i % 2)), s * R * 1.0], [cs * R * 1.5, H + R * (0.95 + 0.25 * (i % 3)), s * R * 1.25], [cs * R * 1.62, H + R * (1.2 + 0.2 * (i % 2)), s * R * 1.3]], 0.034 * r, 0.026 * r)); put(a ?? 0x5fae52, [keep(ball(0, H + 0.02, -0.02, R * 1.08), box(0, H + 0.23, -0.04, 0.4, 0.2, 0.4, 0.02)), ...c], { k: 0.02, d: 44 }); break; }
    default: throw new Error(`no hat called ${kind}`);
  }
}

// Hats that sit down over the hair, and how far the brim is above (or below) where a hat sits. Hair stops there, or it would come out through the top.
const BRIM = { helm: -0.02, horned: -0.02, winged: 0, lamp: -0.02, cone: -0.03, pot: -0.03, wizard: 0, fedora: -0.02, straw: -0.05, kabuto: -0.04, robin: -0.015, bobby: -0.03, cap: 0 };

function hairdo(F, [style, color], H, R, tuck) {
  const { ball, box, rod, coil, cut, put, both } = F, r = R / 0.19;
  const shell = (low = 0) => cut(ball(0, H + 0.02 * r, -0.03 * r, R * 1.15, R * 1.09, R * 1.08), box(0, H - 0.07 * r - low, 0.17 * r, 0.155 * r, 0.17 * r, 0.12 * r, 0.07 * r), 0.03);
  const parts = {
    short: () => [shell()],
    long: () => [shell(), rod([0, H - 0.02, -0.12 * r], [0, H - 0.27 * r, -0.14 * r], 0.15 * r, 0.11 * r), ...both((s) => rod([s * 0.17 * r, H, -0.02], [s * 0.18 * r, H - 0.22 * r, 0.01], 0.055 * r, 0.04 * r))],
    bun: () => [shell(), ball(0, H + 0.19 * r, -0.08 * r, 0.075 * r)],
    tail: () => [shell(), coil([[0, H + 0.15 * r, -0.14 * r], [0, H + 0.17 * r, -0.26 * r], [0.02, H - 0.02, -0.31 * r], [0.04, H - 0.17 * r, -0.27 * r]], 0.06 * r, 0.025)],
    braids: () => [shell(), ...both((s) => [0, 1, 2, 3].map((i) => ball(s * (0.2 + i * 0.004) * r, H - 0.07 - i * 0.085, 0.04 + i * 0.012, 0.062 - i * 0.007)))],
    mohawk: () => [0, 1, 2, 3, 4].map((i) => { const a = -0.6 + i * 0.55; return ball(0, H + Math.cos(a) * R * 1.12, -Math.sin(a) * R * 1.05 + 0.02, 0.04 * r, 0.075 * r, 0.06 * r); }),
    wild: () => [shell(), ...F.round(9, (c, s, i) => rod([c * R * 0.7, H + 0.07, s * R * 0.6 - 0.03], [c * R * 1.4, H + R * (0.7 + 0.35 * (i % 3)), s * R * 1.1 - 0.06], 0.06 * r, 0.018))],
    fringe: () => [...both((s) => ball(s * R * 0.95, H - 0.01, -0.03, 0.05 * r, 0.07 * r, 0.1 * r)), ball(0, H - 0.01, -R * 0.92, 0.13 * r, 0.075 * r, 0.05 * r)],
    curls: () => [shell(), ...F.round(8, (c, s, i) => ball(c * R * 0.98, H + R * (s > 0.5 ? 0.78 : 0.55) + 0.02 * (i % 2), s * R * (s > 0.5 ? 0.72 : 0.9) - 0.02, 0.06 * r)), ...both((s) => ball(s * R * 1.08, H - 0.04, 0, 0.066 * r)), ball(0, H + R, 0, 0.075 * r)],
    flame: () => [shell(), ...F.many(5, (i) => rod([(i - 2) * 0.055 * r, H + 0.13 * r, 0], [(i - 2) * 0.09 * r, H + (0.32 - Math.abs(i - 2) * 0.05) * r, -0.05], 0.06 * r, 0.014))],
  }[style];
  const k = style === 'curls' || style === 'braids' ? 0.02 : 0.035; put(color, tuck ? [tuck(F.melt(k, ...parts().flat()))] : parts(), { k });
}

export function biped(K, o) {
  if (K.wears) o = dressed(o, K.wears);
  const F = bench(K), { ball, box, rod, cone, coil, ring, disc, sheet, at, put, both, group } = F;
  const { head: H = 0.66, big: R = 0.19, wide: W = 1, skin = 0xf2bf94, robe, fat = 0, float, arms = 2, paint = null, shine } = o;
  const coat = o.bare ? skin : o.coat ?? 0x8a6a50, legs = o.legs ?? (o.bare ? skin : 0x6a4c3c), boots = o.boots ?? legs, top = H - R * 0.85, r = R / 0.19, mid = (0.16 + top) / 2, face = o.face || {}, look = { paint, shine }, cloth = o.cloth || look, shins = {};

  if (float) put(coat, [cone(0, 0.24, 0, 0.2 * W, 0.13 * W, top - 0.2, 0.05), coil([[0, 0.3, 0], [0.03, 0.17, -0.02], [-0.06, 0.09, -0.04], [0.04, 0.05, -0.08]], 0.15 * W, 0.03)], { k: 0.08, ...look });
  else if (robe) put(robe === true ? coat : robe, [cone(0, 0, 0, 0.27 * W, 0.12 * W, top + 0.03, 0.05), fat && ball(0, mid, 0.05, 0.19 * W * (1 + fat * 0.2), 0.17, 0.18 * (1 + fat * 0.2))], { k: 0.06, ...(!o.over?.vest && cloth) });
  else {
    // Each leg hangs from the hip and each foot from its ankle, so that a step can put it down where it belongs (view/feet.js).
    const name = (s) => (s > 0 ? 'right' : 'left'), leg = (s) => [rod([s * 0.1 * W, 0.05, 0.02], [s * 0.09 * W, 0.21, 0], 0.068 * Math.min(W, 1.25), 0.075 * Math.min(W, 1.25))];
    for (const s of [-1, 1]) {
      F.part(`foot-${name(s)}`, [s * 0.1 * W, 0.05, 0.02], () => { if (o.hoof) put(o.hoof, [cone(s * 0.1 * W, 0, 0.02, 0.075, 0.055, 0.09, 0.02)]); else put(boots, [ball(s * 0.1 * W, 0.045, 0.06, 0.08 * Math.min(W, 1.2), 0.05, 0.115)], boots === skin ? look : {}); });
      shins[s] = F.part(`leg-${name(s)}`, [s * 0.09 * W, 0.21, 0], () => put(legs, leg(s), { k: 0.03, ...(o.wrapped ? cloth : legs === skin && look) }));
    }
    put(coat, [cone(0, 0.15, 0, 0.205 * W, 0.13 * W, top - 0.11, 0.06), fat && ball(0, mid - 0.02, 0.05 * fat, 0.18 * W * (1 + fat * 0.2), 0.16 * (1 + fat * 0.12), 0.17 * (1 + fat * 0.25))], { k: 0.06, ...cloth });
  }
  // Arms, and hands where something can be held.
  const hands = {}, joints = {}, sleeve = robe && robe !== true ? o.coat ?? robe : coat, glove = o.gloves ?? skin;
  for (const s of [-1, 1]) joints[s] = F.part(s > 0 ? 'arm-right' : 'arm-left', [s * 0.13 * W, top - 0.03, 0], () => {
    const sleeves = [], fists = [];
    for (let i = 0; i < arms / 2; i++) {
      const pose = o.pose || 'down', y0 = top - 0.03 - i * 0.12, sh = [s * 0.13 * W, y0, 0];
      const h = pose === 'out' ? [s * 0.16 * W, y0 - 0.03, 0.31] : pose === 'up' ? [s * 0.34 * W, y0 + 0.13 - i * 0.17, 0.07] : pose === 'pray' ? [s * 0.035, y0 - 0.1, 0.23] : pose === 'fists' ? [s * (s > 0 ? 0.16 : 0.24) * W, y0 - 0.02, 0.25] : pose === 'low' ? [s * 0.3 * W, 0.19, 0.12] : [s * (0.3 + i * 0.05) * W, y0 - 0.14 + i * 0.02, 0.12];
      const elbow = [(sh[0] + h[0]) / 2 + s * 0.03, (sh[1] + h[1]) / 2 - 0.02, (sh[2] + h[2]) / 2 - (pose === 'out' ? 0 : 0.02)], thick = (o.arm ?? 0.056) * Math.min(1.25, W);
      sleeves.push(coil([sh, elbow, h], thick * 1.1, thick)); fists.push(ball(h[0] + s * 0.012, h[1] - 0.02, h[2] + 0.02, (o.hand ?? 0.056) * Math.min(W, 1.3))); if (!i) hands[s] = [h[0] + s * 0.02, h[1] - 0.01, h[2] + 0.04];
    }
    put(sleeve, sleeves, { k: 0.04, ...cloth }); put(glove, fists, { k: 0.02, ...(glove === skin && look) });
    if (o.claws) put(o.claws, [-1, 0, 1].map((i) => rod([hands[s][0] + i * 0.028, hands[s][1], hands[s][2] + 0.02], [hands[s][0] + i * 0.036, hands[s][1] - 0.03, hands[s][2] + 0.1], 0.014, 0.005)), { k: 0.004, d: 60 });
  });
  const waist = o.over ? girth(o, { top, mid, W }) : null, stout = waist && (fat || o.over.vest);      // a belt goes round whatever the hero has on
  if (o.belt) put(o.belt, [stout ? coil(F.many(25, (i) => { const a = (i / 24) * Math.PI * 2, c = Math.cos(a); return [[Math.sin(a) * waist.side, 0.29, c * (c > 0 ? waist.front : waist.back)]]; }), 0.03) : ring(0, 0.29, 0, 0.185 * W + fat * 0.02, 0.03)]);
  if (o.belt && o.buckle) put(o.buckle, [ball(0, 0.29, stout ? waist.front + 0.025 : 0.21 * W + fat * 0.03, 0.04)], { shine: 0.9 });
  if (o.sash) put(o.sash, [coil([[-0.14 * W, top, 0.07], [0, mid + 0.02, 0.18 * W], [0.17 * W, 0.22, 0.12]], 0.032)]);
  if (o.armor) { put(o.armor, [ball(0, mid + 0.03, 0.03, 0.17 * W, 0.15, 0.15 * W), ...both((s) => ball(s * 0.17 * W, top - 0.02, 0, 0.085, 0.07, 0.08))], { k: 0.02, shine: 0.9 }); }
  if (o.badge) put(o.badge, [ball(0.07 * W, mid + 0.07, 0.165 * W, 0.032)], { shine: 0.9 });
  if (o.cape && o.hero) put(o.cape, [F.keep(F.cut(cone(0, 0.04, -0.03, (robe ? 0.345 : 0.32) * W, 0.155 * W, top, 0.05), cone(0, -0.02, -0.03, (robe ? 0.3 : 0.275) * W, 0.13 * W, top - 0.07, 0.03), 0.01), box(0, 0.4, -0.55, 0.6, 0.6, 0.49, 0.02))], { k: 0.03, paint: folds(o.cape, top - 0.1) });      // it hangs round the back, not through it
  else if (o.cape) put(o.cape, [at(sheet([[-0.13 * W, top - 0.04], [0.13 * W, top - 0.04], [0.27 * W, 0.05], [0.09, 0.03], [0, 0.06], [-0.09, 0.03], [-0.27 * W, 0.05]], 0.016), [0, 0, -0.16], { x: 0.12 })]);
  if (o.collar) put(o.collar, both((s) => at(sheet([[0, 0], [s * 0.15, 0.03], [s * 0.22, 0.22], [s * 0.05, 0.13]], 0.012), [s * 0.04, top - 0.03, -0.07], { y: s * 0.5 })), { k: 0.02 });

  // The head.
  const nose = face.nose ?? 'button', hy = H - 0.02 * r, z = R * 0.93, extra = [], front = (x, y) => R * 0.93 * Math.sqrt(Math.max(0.05, 1 - (x / R) ** 2 - ((y - H) / (R * 0.93)) ** 2));
  if (nose === 'button') extra.push(ball(0, hy, z + 0.01, 0.036 * r)); else if (nose === 'big') extra.push(ball(0, hy, z + 0.015, 0.058 * r, 0.05 * r, 0.055 * r)); else if (nose === 'long') extra.push(rod([0, hy, z - 0.02], [0, hy - 0.05 * r, z + 0.12 * r], 0.045 * r, 0.026 * r));
  else if (nose === 'snout') extra.push(rod([0, hy - 0.02 * r, 0.12 * r], [0, hy - 0.045 * r, 0.26 * r], 0.085 * r, 0.06 * r)); else if (nose === 'muzzle') extra.push(ball(0, hy - 0.045 * r, z, 0.1 * r, 0.075 * r, 0.075 * r)); else if (nose === 'pig') extra.push(rod([0, hy - 0.01, z - 0.03], [0, hy - 0.01, z + 0.035 * r], 0.062 * r));
  const ears = face.ears ?? 'round';
  if (ears === 'round') extra.push(...both((s) => ball(s * R * 0.99, hy, 0, 0.034 * r, 0.05 * r, 0.04 * r))); else if (ears === 'point') extra.push(...both((s) => rod([s * R * 0.85, hy + 0.02, -0.01], [s * R * 1.45, hy + 0.11 * r, -0.05], 0.05 * r, 0.012))); else if (ears === 'big') extra.push(...both((s) => rod([s * R * 0.8, hy + 0.03, -0.01], [s * R * 1.75, hy + 0.09 * r, -0.05], 0.065 * r, 0.018))); else if (ears === 'up') extra.push(...both((s) => at(cone(0, 0, 0, 0.065 * r, 0.012, 0.15 * r, 0.02), [s * 0.12 * r, H + 0.09 * r, -0.01], { z: -s * 0.2 })));
  if (face.jaw) extra.push(ball(0, H - 0.09 * r, 0.05 * r, R * 0.92, 0.095 * r, R * 0.85));
  put(o.face?.color ?? skin, [ball(0, H, 0, R, R * 0.93, R * 0.93), ...extra, !float && !robe && rod([0, top - 0.02, 0], [0, H - 0.05, 0], 0.08 * r)], { k: 0.03, ...look, ...(face.blush && { paint: (x, y, z) => (Math.hypot(Math.abs(x) - 0.12 * r, y - H + 0.06 * r, z - 0.17 * r) < 0.045 * r ? face.blush : skin) }) });
  if (nose === 'beak') put(face.beak ?? 0xf0a03a, [rod([0, hy + 0.01, z - 0.03], [0, hy - 0.05 * r, z + 0.13 * r], 0.06 * r, 0.016)]);
  if (nose === 'pig') put(0x5a3030, both((s) => ball(s * 0.024 * r, hy - 0.01, z + 0.095 * r, 0.013 * r)), { k: 0.002, d: 70 });
  if (nose === 'tentacles') put(face.beak ?? skin, F.many(4, (i) => { const x = (i - 1.5) * 0.055 * r; return coil([[x, hy - 0.03, z - 0.02], [x * 1.2, hy - 0.12 * r, z + 0.05], [x * 1.5, hy - 0.22 * r, z + 0.02], [x * 1.7, hy - 0.27 * r, z + 0.07]], 0.034 * r, 0.014); }), { k: 0.02 });
  const E = { white: face.white, pupil: face.pupil, size: face.size ?? 0.6 }, ex = (face.x ?? 0.075) * r, ey = H + 0.035 * r, er = (face.eye ?? 0.047) * r, n = face.eyes ?? 2;
  if (n === 1) F.eye(0, ey + 0.01, z - 0.03, er * 1.75, E); else if (n === 2) { F.eyes(ex, ey, front(ex, ey) - er * 0.3, er, E); } else if (n === 3) { F.eyes(ex, ey - 0.02, front(ex, ey) - er * 0.3, er, E); F.eye(0, ey + 0.07 * r, front(0, ey + 0.07) - er * 0.3, er, E); }
  if (face.patch) put(0x2a2230, [ball(ex, ey, front(ex, ey) + er * 0.35, er * 1.05, er, er * 0.5), at(ring(0, 0, 0, R * 0.98, 0.012), [0, ey, 0], { z: -0.3 })], { k: 0.01 });
  // Glasses slide down the nose a little under a brim, and the hat is pushed back a little; they go over a headband.
  const brim = BRIM[o.hat?.[0]], push = face.glasses && brim !== undefined ? 0.035 * r : 0;
  if (face.glasses) put(face.glasses === true ? 0x3a3040 : face.glasses, both((s) => at(ring(0, 0, 0, er * (push ? 1.08 : 1.25), 0.011 * r), [s * ex, ey - push * 0.5, front(ex, ey) + er * 0.45 + (o.hat?.[0] === 'band' ? 0.034 : 0)], { x: Math.PI / 2 })), { k: 0.01, d: 66 });
  if (face.brow) put(typeof face.brow === 'number' ? face.brow : o.hair?.[1] ?? 0x3a2a26, both((s) => rod([s * 0.025 * r, ey + 0.05 * r, front(0, ey + 0.05) + 0.02], [s * 0.125 * r, ey + 0.085 * r, front(0.12 * r, ey + 0.07 * r) + 0.02], 0.019 * r, 0.013 * r)), { k: 0.005, d: 60 });
  const my = H - 0.092 * r, mz = nose === 'snout' ? 0.245 * r : front(0, my) + (face.jaw ? 0.075 * r : 0.004), mouth = face.mouth;
  if (mouth === 'smile' || mouth === 'fangs' || mouth === 'frown' || mouth === 'grin') put(0x5a2430, [coil([[-0.062 * r, my + (mouth === 'frown' ? -0.015 : 0.02) * r, mz - 0.018 * r], [0, my + (mouth === 'frown' ? 0.01 : 0) * r, mz], [0.062 * r, my + (mouth === 'frown' ? -0.015 : 0.02) * r, mz - 0.018 * r]], (mouth === 'grin' ? 0.022 : 0.012) * r)], { d: 66, lumps: 0.3 });
  if (mouth === 'fangs') put(BONE, both((s) => at(cone(0, 0, 0, 0.016 * r, 0.003, 0.055 * r, 0.004), [s * 0.036 * r, my + 0.012 * r, mz + 0.004], { x: Math.PI })), { k: 0.002, d: 72, lumps: 0.3 });
  if (mouth === 'tusks') put(BONE, both((s) => at(cone(0, 0, 0, 0.02 * r, 0.004, 0.085 * r, 0.006), [s * 0.066 * r, my - 0.01, mz - 0.006], { z: s * 0.12 })), { k: 0.002, d: 66, lumps: 0.3 });
  if (o.beard) { const [L, c] = o.beard, h = H; put(c, [ball(0, h - 0.13 * r, 0.12 * r, 0.155 * r, 0.095 * r, 0.075 * r), rod([0, h - 0.15 * r, 0.14 * r], [0, h - (0.17 + L * 0.14) * r, 0.17 * r], 0.095 * r, 0.03 * r), ...both((s) => rod([s * 0.03 * r, h - 0.072 * r, 0.185 * r], [s * 0.13 * r, h - 0.095 * r, 0.155 * r], 0.033 * r, 0.018 * r))]); }
  if (o.stache) put(o.stache, both((s) => rod([s * 0.02 * r, H - 0.068 * r, z + 0.02], [s * 0.12 * r, H - 0.1 * r, front(0.12 * r, H - 0.1 * r) + 0.02], 0.032 * r, 0.012)), { k: 0.01, d: 60 });
  const tuck = brim !== undefined ? (s) => F.cut(s, box(0, H + R * 0.6 + brim * r + push + 0.5, 0, 1, 0.5, 1, 0.01), 0.015) : o.over && o.hat?.[0] === 'hood' ? (s) => F.keep(s, ball(0, H + 0.01, -0.02, R * 1.17, R * 1.19, R * 1.13)) : null;
  if (o.hair) hairdo(F, o.hair, H, R, tuck); if (o.hat) hat(F, o.hat, H + push, R); if (o.hat2) hat(F, o.hat2, H, R); if (o.horns) horns(F, o.horns, H, R);

  if (o.wings) wings(F, o.wings, top - 0.03, -0.12);
  if (o.tail) { const [kind, c = skin] = o.tail, pts = [[0, 0.2, -0.13], [0.06, 0.1, -0.27], [0.19, 0.09, -0.34], [0.29, 0.17, -0.31]]; put(c, [coil(pts, kind === 'thick' ? 0.085 : 0.045, 0.018), kind === 'spade' && at(sheet([[0, -0.05], [0.07, 0], [0, 0.11], [-0.07, 0]], 0.012), [0.3, 0.2, -0.31], { z: -0.6 }), kind === 'tuft' && ball(0.3, 0.18, -0.31, 0.055)], { k: 0.02 }); }
  if (o.pack) { put(o.pack, [box(0, mid + 0.04, -0.2, 0.13, 0.13, 0.07, 0.05), rod([-0.14, mid + 0.19, -0.2], [0.14, mid + 0.19, -0.2], 0.05)], { k: 0.02 }); }
  if (o.quiver) { const b = o.cape && o.hero ? 0.05 : 0; put(o.quiver, [rod([-0.05, mid - 0.08, -0.17 - b * 2], [0.09, top + 0.02, -0.17 - b], 0.055)]); put(0xf6ecd6, F.many(3, (i) => rod([0.08 + i * 0.03, top + 0.02, -0.17 - b - 0.02 * (i % 2)], [0.13 + i * 0.03, top + 0.14, -0.18 - b], 0.014)), { k: 0.004 }); }
  if (o.chain) put(o.chain, [ring(0, top - 0.01, 0.01, 0.14 * W, 0.022), ball(0, top - 0.09, 0.15 * W, 0.045, 0.045, 0.025)], { shine: 0.9 });
  const give = (what, s, name) => { const h = group(...hands[s], joints[s]); h.name = name; if (s > 0) h.rotation.set(0.45, 0, -0.3); else if (['shield', 'kite'].includes(what[0])) { h.position.x -= 0.03; h.rotation.y = -0.45; } else h.rotation.set(0.4, 0, 0.3); tool(F, what, h, Math.min(0.3, (hands[s][1] - 0.03) / 0.88)); return h; };
  if (o.hold) give(o.hold, 1, 'weapon'); if (o.off) give(o.off, -1, ['shield', 'kite'].includes(o.off[0]) ? 'shield' : 'off');
  // A hero without a weapon still has hands, for the sack to put things in.
  if (o.hero) for (const [s, name] of [[1, 'weapon'], [-1, 'shield']]) if (!F.g.getObjectByName(name)) { const h = group(...hands[s], joints[s]); h.name = name; if (s > 0) h.rotation.set(0.45, 0, -0.3); else { h.position.x -= 0.03; h.rotation.y = -0.45; } }
  if (o.over) drape(F, o, { H, R, r, top, mid, W, hands, joints, shins, waist });
  if (o.more && !o.over?.covered) o.more(F, { H, R, r, top, mid, W, hands });
  return F.g;
}
