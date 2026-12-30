// Dragons, snakes, nagas, worms, and the longer sort of lizard.
import { Color } from 'three';
import { beast } from '../bodies/beast.js';
import { drake } from '../bodies/drake.js';
import { dragon, paint, serpent, worm } from '../bodies/scales.js';
import { lateOf } from '../late.js';

const DRAGONS = { gray: [0x9a9aa8, 0xd8d8e0], gold: [0xdca024, 0xffe08a, 0.95], silver: [0xc8d0dc, 0xf4f6fa, 1], red: [0xd1402f, 0xf6b05a], white: [0xf6f4f0, 0xcfe4f4], orange: [0xe8702a, 0xffdc8a], black: [0x3a3446, 0x8a7ab0], blue: [0x3f74d8, 0xa8d4f6], green: [0x4fa84a, 0xd4ec94], yellow: [0xf2e04a, 0xfdf8d0] };
// The wings let a little more light through than the rest of it.
const between = (a, b) => new Color(a).lerp(new Color(b), 0.22).getHex();
const drakes = Object.entries(DRAGONS).flatMap(([c, [coat, belly, shine]]) => [{ name: `${c} dragon`, make: (K, spec) => drake({ coat, belly, wing: between(coat, belly), shine, late: lateOf(`${c} dragon`) }, spec) }, { name: `baby ${c} dragon`, make: (K) => dragon(K, { coat, belly, shine, young: true }) }]);
const rainbow = [0xd1402f, 0xf0822c, 0xf2e04a, 0x4fa84a, 0x3f74d8, 0x8a4fc0], bow = (x, y, z) => rainbow[Math.floor(Math.abs((y * 2.2 + z * 1.4 + 9) * 4)) % 6];

const snake = (name, o) => ({ name, make: (K) => serpent(K, o) }), naga = (name, coat, belly, skin, hair, o = {}) => ({ name, make: (K) => serpent(K, { coat, belly, thin: 1.25, high: 0.52, person: { skin, hair }, head: 1.05, ...o }) });
const hatch = (name, coat, belly, skin, hair) => ({ name, make: (K) => serpent(K, { coat, belly, thin: 0.9, high: 0.34, person: { skin, hair }, head: 1.1, eye: { size: 0.68 } }) });
const lizard = (name, coat, belly, o) => ({ name, make: (K) => beast(K, { coat, belly, leg: 0.06, low: true, plump: 0.85, long: 1.1, neck: 0.05, reach: 0.06, head: 1.1, muzzle: 0.09, snout: 0.065, ears: 'none', tail: 'thick', nostrils: true, shine: 0.7, eye: { white: 0xfff0a8 }, ...o }) });

export default [
  ...drakes,
  { name: 'Chromatic Dragon', make: (K) => dragon(K, { coat: 0xd1402f, belly: 0xfff0d0, wing: 0x8a4fc0, crest: 0xf2c23c, heads: 3, paint: bow }) },
  { name: 'Ixoth', make: (K) => dragon(K, { coat: 0xb02424, belly: 0xffb03a, wing: 0x7a1424, crest: 0xffd24a, crown: true, eye: { white: 0xffe27a } }) },
  snake('garter snake', { coat: 0x5fb04a, belly: 0xf2e88a, thin: 0.75, high: 0.32, paint: (x, y, z) => (Math.sin(Math.hypot(x, z) * 70) > 0.5 ? 0xf2e88a : 0x5fb04a) }),
  snake('snake', { coat: 0x9a6a3c, belly: 0xe8cc9a, paint: paint.spots(0x9a6a3c, 0x6a4424, 22) }),
  snake('water moccasin', { coat: 0xb8482f, belly: 0xf6dcc8, paint: paint.spots(0xb8482f, 0x5a2a24, 18), more: (F, { H }) => F.put(0xfdf6f0, [F.ball(0, H - 0.075, 0.17, 0.06, 0.02, 0.05)]) }),
  snake('python', { coat: 0xc04fa0, belly: 0xf6d0e4, thin: 1.45, high: 0.44, head: 1.2, paint: paint.spots(0xc04fa0, 0x7a2f74, 15) }),
  snake('pit viper', { coat: 0x4f74c8, belly: 0xd8e4f8, paint: paint.stripes(0x4f74c8, 0x2f4488, 30), rattle: 0xe8c878, eye: { white: 0xffc88a } }),
  snake('cobra', { coat: 0x3f5fd0, belly: 0xf2dc9a, hood: 0x5f7fe8, high: 0.46, head: 1.05, more: (F, { high }) => F.put(0xf2dc9a, F.both((s) => F.ball(s * 0.075, high + 0.02, -0.075, 0.032, 0.036, 0.02))) }),
  { name: 'couatl', make: (K) => serpent(K, { coat: 0x4fb878, belly: 0xffe08a, high: 0.5, wings: ['feather', 0xf08a4a, 1], paint: paint.spots(0x4fb878, 0x3a8fd0, 16), more: (F, { H }) => F.put(0xd1483f, F.many(4, (i) => F.rod([0, H, 0.02], [(i - 1.5) * 0.06, H + 0.15, -0.07], 0.028, 0.01)), { k: 0.01 }) }) },
  naga('red naga', 0xd1483f, 0xf6b89a, 0xf0a080, 0x8a2424), naga('black naga', 0x3a3446, 0x9a8ab8, 0x8a7a9a, 0x241f30), naga('golden naga', 0xf2c23c, 0xfff0b8, 0xf6d8a0, 0xc87a2c, { crest: true }), naga('guardian naga', 0x4fa85a, 0xd8f0a8, 0xa8d09a, 0x2f6a3a, { crest: true }),
  hatch('red naga hatchling', 0xe0604f, 0xf6c8ac, 0xf4b090, 0x9a3030), hatch('black naga hatchling', 0x5a5070, 0xb0a0d0, 0xa090b0, 0x3a3048), hatch('golden naga hatchling', 0xf6d05a, 0xfff4c8, 0xf8e0b0, 0xd88a3c), hatch('guardian naga hatchling', 0x6fc07a, 0xe4f6bc, 0xb8dcaa, 0x3f7a4a),
  { name: 'baby long worm', make: (K) => worm(K, { coat: 0xe8c89a, band: 0xc89a6a }) }, { name: 'baby purple worm', make: (K) => worm(K, { coat: 0xa85ad0, band: 0x7a3aa0 }) },
  { name: 'long worm', make: (K) => worm(K, { coat: 0xd8a878, band: 0xa87848, big: true, mouth: 0x8a3a3a }) }, { name: 'purple worm', make: (K) => worm(K, { coat: 0x9a3ac8, band: 0x6a2494, big: true }) },
  { name: 'long worm tail', make: (K) => { const w = worm(K, { coat: 0xd8a878, band: 0xa87848 }); w.children.slice(1).forEach((c) => w.remove(c)); return w; } },
  lizard('iguana', 0x7fb84f, 0xd8ecA0, { spikes: 0xf0a04a, head: 1 }), lizard('lizard', 0x4fa05a, 0xd8f0a8, { head: 0.95, plump: 0.75, paint: paint.spots(0x4fa05a, 0x8fd06a, 20) }), lizard('chameleon', 0x9a7a4a, 0xe8d8a8, { eye: { r: 0.062, size: 0.36, x: 0.09, white: 0xb8e08a }, spikes: 0x5fb0a0, paint: (x, y, z) => [0x9a7a4a, 0x5fb0a0, 0xd8a04a, 0x8fb84f][Math.floor(Math.abs(z * 7 + y * 4 + 9)) % 4] }),
  lizard('baby crocodile', 0x8a9a5a, 0xe0e0a8, { muzzle: 0.15, teeth: true, head: 1.05 }), lizard('crocodile', 0x6a7a44, 0xd0d098, { muzzle: 0.2, snout: 0.075, teeth: true, spikes: 0x4a5a30, plump: 1, head: 1.1, reach: 0.02 }),
  lizard('salamander', 0xf08a3c, 0xffe08a, { spikes: 0xffd24a, paint: paint.spots(0xf0702c, 0xffc84a, 17), eye: { white: 0xfff0b0 }, more: (F, { by, zb }) => F.put(0xffd24a, F.many(5, (i) => F.rod([(i - 2) * 0.05, by + 0.1, -0.02 - i * 0.05], [(i - 2) * 0.06, by + 0.27 - Math.abs(i - 2) * 0.03, -0.06 - i * 0.05], 0.045, 0.008)), { k: 0.03, shine: 1 }) }),
];
