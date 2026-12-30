// Swords, daggers and teeth, lying flat with the point at +z. The maker makes the blade (form/item.js); the guard and the length say which of theirs it is.
// Elven broadswords and Runesword are both a 'runed broadsword' until someone knows better, so they share a model.
import { at, ball, disc, hoop, less, many, outline, pair, point, put, rod, sheet, string, wound } from '../form/bits.js';
import { BONE, GOLD, INK, METAL, RED, SILVER, STEEL, WHITE, blade, cord, grip, hilt, lay } from '../form/item.js';

const Y = 0.065, dagger = (name, who, o = {}) => lay(name, (P, { color }) => { blade(P, who, -0.06, 0.25, 0.052, o); hilt(P, who, color, { z: -0.07, wide: 0.082, long: 0.12 }); }), short = (name, who) => lay(name, (P, { color }) => { blade(P, who, -0.09, who === 'dwarf' ? 0.33 : 0.38, 0.062); hilt(P, who, color, { wide: 0.1, long: 0.13 }); });
// One edge, and bent: `wide` says how wide it is along its length.
const curve = (P, from, to, bend, wide, color = STEEL) => put(P, color, sheet(outline((t) => [bend * t * t, from + t * (to - from), Math.max(0.004, wide(t))], 14), { y: Y, t: 0.027, rim: 0.012, bevel: 0.055 }), METAL);
// A samurai's: a round guard, and a hilt wound crosswise so that what is under it shows in a row of lozenges.
const wrapped = (P, dark, light, end, guard = 0.075) => { put(P, GOLD, at(disc(0, 0, 0, guard, 0.02, 0.014), [0, Y, -0.12], { x: Math.PI / 2 }), METAL); put(P, dark, wound(rod([0, Y, -0.14], [0, Y, end], 0.037), (x, y, z) => z + 0.6 * Math.abs(x), 0.066, 0.012, 0.24), { detail: 56, paint: (x, y, z) => (Math.abs((((z + 0.6 * Math.abs(x)) / 0.066) % 1 + 1) % 1 - 0.5) < 0.2 ? light : dark) }); put(P, GOLD, ball(0, Y, end - 0.012, 0.038, 0.036, 0.024), METAL); };

export default [
  lay('.weapon', (P, { color }) => { blade(P, 'plain', -0.1, 0.46, 0.06); hilt(P, 'plain', color, { wide: 0.13, long: 0.18 }); }),
  dagger(['dagger'], 'plain'), dagger('elven dagger', 'elf', { runes: 2 }), dagger('orcish dagger', 'orc'), dagger('silver dagger', 'silver'),
  // For a ritual: black, with a moon for a guard.
  lay('athame', (P) => { blade(P, 'silver', -0.06, 0.26, 0.06, { color: STEEL }); grip(P, INK, -0.08, -0.2, 0.038); put(P, 0x8a5fc0, [string([[-0.095, Y, 0.005, 0.014], [-0.062, Y, -0.052, 0.03], [0, Y, -0.075, 0.036], [0.062, Y, -0.052, 0.03], [0.095, Y, 0.005, 0.014]]), ball(0, Y, -0.22, 0.044)], METAL); }),
  // All of one piece, and hardly any blade.
  lay('scalpel', (P) => { put(P, STEEL, [wound(rod([0, Y, -0.24], [0, Y, 0.06], 0.036, 0.028), (x, y, z) => (z < -0.02 ? z : 0), 0.05, 0.012, 0.2, (x, y, z) => (z < -0.02 && z > -0.2 ? 1 : 0)), sheet([[-0.026, 0.05], [0.026, 0.05], [0.04, 0.12], [0.028, 0.19], [-0.024, 0.25]], { y: Y, t: 0.022, rim: 0.013 })], { ...METAL, k: 0.02 }); }),
  // From a kitchen.
  lay('knife', (P) => { put(P, STEEL, sheet([[-0.03, -0.07], [0.055, -0.07], [0.068, 0.02], [0.05, 0.15], [-0.03, 0.27]], { y: Y, t: 0.024, rim: 0.012 }), METAL); put(P, 0xa4693a, less(0.01, string([[0, Y, -0.06, 0.036], [0, Y, -0.15, 0.04], [0.008, Y, -0.24, 0.046]]), many(2, (i) => ball(0, Y + 0.045, -0.11 - i * 0.075, 0.016)))); }),
  lay('stiletto', (P, { color }) => { put(P, STEEL, rod([0, Y, -0.07], [0, Y, 0.3], 0.03, 0.007), METAL); grip(P, INK, -0.09, -0.2, 0.034); put(P, color, [at(disc(0, 0, 0, 0.062, 0.018, 0.012), [0, Y, -0.08], { x: Math.PI / 2 }), ball(0, Y, -0.225, 0.042)], METAL); }),
  short('short sword', 'plain'), short('elven short sword', 'elf'), short('orcish short sword', 'orc'), short('dwarvish short sword', 'dwarf'),
  lay('scimitar', (P, { color }) => { curve(P, -0.1, 0.42, 0.17, (t) => (t < 0.72 ? 0.05 + 0.045 * t : 0.082 * Math.sqrt(1 - ((t - 0.72) / 0.28) ** 1.4))); hilt(P, 'plain', color, { wide: 0.09, long: 0.14 }); }),
  // Its guard goes round the hand.
  lay('silver saber', (P) => { curve(P, -0.1, 0.45, 0.12, (t) => 0.047 * (t < 0.7 ? 1 : 1 - ((t - 0.7) / 0.3) ** 1.6), SILVER); grip(P, 0x4a68a8, -0.12, -0.28, 0.035); put(P, GOLD, [string([[-0.08, Y, -0.1, 0.026], [0, Y, -0.1, 0.03], [0.08, Y, -0.115, 0.028], [0.105, Y, -0.2, 0.024], [0.05, Y, -0.3, 0.026], [0, Y, -0.3, 0.034]])], METAL); }),
  lay('broadsword', (P, { color }) => { blade(P, 'plain', -0.1, 0.44, 0.088); hilt(P, 'plain', color, { wide: 0.12, long: 0.14 }); }), lay(['elven broadsword', 'runesword'], (P, { color }) => { blade(P, 'elf', -0.1, 0.48, 0.084); hilt(P, 'elf', color, { wide: 0.135, long: 0.14 }); }),
  lay('long sword', (P, { color }) => { blade(P, 'plain', -0.1, 0.48, 0.056); hilt(P, 'plain', color, { wide: 0.135, long: 0.15 }); put(P, GOLD, ball(0, Y + 0.018, -0.1, 0.036, 0.03, 0.036), METAL); }),
  // It takes both hands, and has a second, smaller guard further up.
  lay('two-handed sword', (P, { color }) => { blade(P, 'plain', -0.1, 0.54, 0.07); hilt(P, 'plain', color, { wide: 0.17, long: 0.25 }); put(P, color, pair((s) => point([s * 0.05, Y, 0.0], [s * 0.125, Y, 0.045], 0.032, { flat: 0.6, side: [0, 1, 0], tip: 0.4 })), METAL); }),
  lay('katana', (P) => { curve(P, -0.1, 0.5, 0.07, (t) => 0.043 * (t < 0.86 ? 1 : 1 - ((t - 0.86) / 0.14) ** 1.3)); wrapped(P, RED, WHITE, -0.34); }), lay('tsurugi', (P) => { curve(P, -0.1, 0.58, 0.02, (t) => 0.052 * (t < 0.84 ? 1 - 0.15 * t : 0.874 * (1 - ((t - 0.84) / 0.16) ** 1.4))); wrapped(P, 0x5a3a8a, GOLD, -0.38, 0.09); cord(P, RED, [[0, Y, -0.395], [0.05, 0.04, -0.43], [0.09, 0.03, -0.39]], 0.018); }),
  // A tooth as it was found, and one with a hilt on it.
  lay('worm tooth', (P) => { put(P, BONE, string([[-0.02, 0.085, -0.2, 0.085], [0, 0.085, -0.04, 0.07], [0.06, 0.075, 0.12, 0.045], [0.16, 0.055, 0.26, 0.009]]), { shine: 0.4 }); put(P, 0xb88a6a, less(0.02, ball(-0.03, 0.085, -0.22, 0.092, 0.084, 0.05), ball(-0.04, 0.1, -0.28, 0.045))); }),
  lay('crysknife', (P) => { put(P, SILVER, string([[0, Y, -0.08, 0.052], [0.005, Y + 0.006, 0.06, 0.05], [0.05, Y, 0.2, 0.034], [0.13, 0.055, 0.33, 0.008]]), { shine: 0.8 }); grip(P, 0x4a72c4, -0.1, -0.22, 0.037); put(P, GOLD, [at(hoop(0, 0, 0, 0.042, 0.018), [0, Y, -0.09], { x: Math.PI / 2 }), ball(0, Y, -0.24, 0.042)], METAL); }),
];
