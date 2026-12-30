// Shields, lying on their backs. The outline and the sign on the front say whose; the plain round one is also two magic ones, and gives nothing away.
import { as1, ball, curved, hoop, less, many, only, pair, put, round, sheet, string, wound } from '../form/bits.js';
import { BONE, GOLD, HIDE, INK, METAL, RED, STEEL, WHITE, flat } from '../form/item.js';
import { sin, side } from '../form/shapes.js';

const up = side([0, 0.004, 0], [0, -1, 0]), dish = (R, h = 0.085, y = 0.022) => only(0.012, ball(0, y, 0, R, h, R), up), disc = (P, face, rim, R = 0.31, o) => { put(P, face, dish(R), { detail: 44, ...o }); put(P, rim, hoop(0, 0.046, 0, R - 0.012, 0.042), { detail: 46, ...(rim === HIDE ? {} : METAL) }); };
const tall = (P, color, pts, o) => put(P, color, sheet(pts, { y: 0.05, t: 0.05, rim: 0.03, bevel: 0.16, soft: 0.02 }), { detail: 46, ...o }), DROP = curved([[0, -0.35], [0.14, -0.2], [0.185, 0.02], [0.11, 0.22], [0, 0.35], [-0.11, 0.22], [-0.185, 0.02], [-0.14, -0.2]], 4);

export default [
  flat(['small shield', 'shield of drain resistance', 'shield of shock resistance'], (P, { color }) => { disc(P, color, HIDE); put(P, STEEL, [ball(0, 0.1, 0, 0.082, 0.06, 0.082), round(6, (c, s) => ball(c * 0.2, 0.088, s * 0.2, 0.034, 0.028, 0.034))], { ...METAL, k: 0.002 }); }),
  // A leaf, half of it blue and half green.
  flat('elven shield', (P) => { tall(P, 0x4a8ad0, DROP, { paint: (x) => (x > 0 ? 0x5fae5a : 0x4a8ad0) }); put(P, GOLD, [string([[0, 0.082, -0.31, 0.02], [0, 0.106, 0, 0.027], [0, 0.082, 0.31, 0.02]]), many(2, (i) => pair((s) => string([[0, 0.104, 0.12 - i * 0.17, 0.02], [s * 0.075, 0.098, 0.03 - i * 0.17, 0.0185], [s * 0.125, 0.082, -0.015 - i * 0.15, 0.016]])))], { ...METAL, k: 0.012 }); }),
  // A white hand on it.
  flat('Uruk-hai shield', (P) => { disc(P, 0x453d4c, 0x6a6474); put(P, WHITE, [ball(0, 0.102, 0.06, 0.088, 0.03, 0.078), many(4, (i) => string([[(i - 1.5) * 0.045, 0.106, 0.01, 0.0275], [(i - 1.5) * 0.066, 0.094, -0.15 + Math.abs(i - 1.5) * 0.028, 0.025]])), string([[0.06, 0.102, 0.075, 0.03], [0.155, 0.086, 0.015, 0.025]])], { k: 0.01 }); }),
  // And a red eye on this one, which has been hit a good deal.
  flat('orcish shield', (P) => { put(P, 0x7a5a3a, less(0.014, wound(dish(0.31), (x) => x, 0.125, 0.012, 0.12), ball(0.3, 0.05, -0.12, 0.05, 0.12, 0.045), ball(-0.27, 0.05, 0.18, 0.045, 0.12, 0.05)), { detail: 46 }); put(P, BONE, only(0.01, ball(0, 0.092, 0, 0.17, 0.05, 0.098), up), {}); put(P, RED, ball(0, 0.122, 0, 0.072, 0.034, 0.072), { shine: 0.6 }); put(P, INK, ball(0, 0.146, 0, 0.026, 0.02, 0.05)); }),
  flat('dwarvish roundshield', (P) => { disc(P, 0x9a5a34, STEEL, 0.35); put(P, STEEL, [ball(0, 0.1, 0, 0.098, 0.06, 0.098), round(4, (c, s) => string([[c * 0.08, 0.102, s * 0.08, 0.032], [c * 0.2, 0.094, s * 0.2, 0.029], [c * 0.325, 0.066, s * 0.325, 0.03]]), 0.785)], { ...METAL, k: 0.02 }); put(P, GOLD, round(4, (c, s) => ball(c * 0.21, 0.092, s * 0.21, 0.044, 0.032, 0.044)), { ...METAL, k: 0.002 }); }),
  flat('large shield', (P) => { tall(P, 0xb8402c, curved([[-0.25, -0.3], [0, -0.33], [0.25, -0.3], [0.245, 0.02], [0.14, 0.24], [0, 0.36], [-0.14, 0.24], [-0.245, 0.02]], 3)); put(P, GOLD, [string([[0, 0.088, -0.28, 0.027], [0, 0.104, 0, 0.03], [0, 0.088, 0.27, 0.025]]), string([[-0.21, 0.084, -0.1, 0.026], [0, 0.104, -0.1, 0.03], [0.21, 0.084, -0.1, 0.026]])], { ...METAL, k: 0.012 }); }),
  // Polished until the room can be seen in it.
  flat('shield of reflection', (P) => { const shiny = (x, y, z) => (sin((x + z) * 15 + 0.6) > 0.7 ? 0xffffff : 0xd6e4f8); put(P, 0xd6e4f8, as1(0.02, dish(0.31, 0.1)), { shine: 1, paint: shiny, detail: 46 }); put(P, 0xaebfda, [hoop(0, 0.046, 0, 0.3, 0.04), hoop(0, 0.098, 0, 0.15, 0.018)], { shine: 0.9, k: 0.002, detail: 50 }); }),
];
