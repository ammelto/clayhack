// Dragons, snakes, nagas, worms, and whoever goes on its belly with four legs. What tells them apart is colour and one thing pressed on.
import { Color } from 'three';
import { drake, whelp } from '../bodies/drake.js';
import { lizard } from '../bodies/lizard.js';
import { BONE, crown } from '../bodies/parts.js';
import { snake, worm } from '../bodies/serpent.js';
import { lateOf } from '../late.js';

const DRAGONS = { gray: [0x9a9aa8, 0xd8d8e0], gold: [0xdca024, 0xffe08a, 0.95], silver: [0xc8d0dc, 0xf4f6fa, 1], red: [0xd1402f, 0xf6b05a], white: [0xf6f4f0, 0xcfe4f4], orange: [0xe8702a, 0xffdc8a], black: [0x3a3446, 0x8a7ab0], blue: [0x3f74d8, 0xa8d4f6], green: [0x4fa84a, 0xd4ec94], yellow: [0xf2e04a, 0xfdf8d0] };
// The wings let a little more light through than the rest of it.
const between = (a, b) => new Color(a).lerp(new Color(b), 0.22).getHex();
const drakes = Object.entries(DRAGONS).flatMap(([c, [coat, belly, shine]]) => [drake, whelp].map((body, i) => { const name = `${i ? 'baby ' : ''}${c} dragon`; return { name, make: (K, spec) => body({ coat, belly, wing: between(coat, belly), shine, late: lateOf(name) }, spec) }; }));
const naga = (name, coat, belly, skin, hair, crest) => snake(name, { coat, belly, thin: 1.12, high: 0.5, person: { skin, hair, crest }, cross: true }), hatchling = (name, coat, belly, skin, hair, crest) => snake(name, { coat, belly, thin: 0.86, high: 0.33, head: 0.98, person: { skin, hair, crest } });
const AMBER = 0xf2c04a, PINK = 0xd8607a;

export default [
  ...drakes,
  { name: 'Chromatic Dragon', make: (K, spec) => drake({ coat: 0x8a4fc0, belly: 0xf2c23c, wing: 0x3f74d8, heads: [0xd1402f, 0x4fa84a, 0x3f74d8], late: 1 }, spec) }, { name: 'Ixoth', make: (K, spec) => drake({ coat: 0xb02424, belly: 0xffb03a, wing: 0x7a1424, horn: 0x3a2028, eye: 0xffe27a, late: 1, wears: (P) => crown(P, [0, 0.8, 0.02], 0.062) }, spec) },
  snake('garter snake', { coat: 0x5fb04a, belly: 0xf2e88a, stripe: 0xf2e88a, thin: 0.76, high: 0.3, head: 0.9 }), snake('snake', { coat: 0x9a6a3c, belly: 0xe8cc9a, spots: 0x5f3c20, thin: 0.9, high: 0.35 }), snake('water moccasin', { coat: 0xb8482f, belly: 0xf0d2bc, bands: 0x5a2a24, high: 0.37, gape: 0xfaf4ee, fangs: 0.055, cross: true, tongue: 0xe08a90 }),
  snake('python', { coat: 0xc04fa0, belly: 0xf6d0e4, spots: 0x7a2f74, thin: 1.36, high: 0.42, head: 1.28 }), snake('pit viper', { coat: 0x4f74c8, belly: 0xd8e4f8, bands: 0x2f4488, rattle: 0xe8c878, high: 0.38, head: 1.08, eye: AMBER, cross: true, fangs: 0.045 }), snake('cobra', { coat: 0x3f5fd0, belly: 0xf2dc9a, hood: 0x5474dc, high: 0.46, eye: AMBER, cross: true, fangs: 0.04 }),
  snake('couatl', { coat: 0x4fb878, belly: 0xffe08a, high: 0.5, wings: ['feather', 0xf08a4a, 0.95], crest: 0xd1483f, spots: 0x3a8fd0, head: 1.08, eye: AMBER }),
  naga('red naga', 0xd1483f, 0xf6b89a, 0xf0a080, 0x8a2424), naga('black naga', 0x3a3446, 0x9a8ab8, 0x9a8aac, 0x241f30), naga('golden naga', 0xe8b430, 0xfff0b8, 0xf6d8a0, 0xc87a2c, 0xffe27a), naga('guardian naga', 0x4fa85a, 0xd8f0a8, 0xa8d09a, 0x2f6a3a, 0xd8f0a8),
  hatchling('red naga hatchling', 0xe0604f, 0xf6c8ac, 0xf4b090, 0x9a3030), hatchling('black naga hatchling', 0x5a5070, 0xb0a0d0, 0xb0a2c4, 0x3a3048), hatchling('golden naga hatchling', 0xf0c850, 0xfff4c8, 0xf8e0b0, 0xd88a3c), hatchling('guardian naga hatchling', 0x6fc07a, 0xe4f6bc, 0xb8dcaa, 0x3f7a4a),
  worm('baby long worm', { coat: 0xe0bc8c, size: 0.72, feelers: 0xa87848 }), worm('baby purple worm', { coat: 0xa85ad0, size: 0.74 }), worm('long worm', { coat: 0xd0a070, size: 1.1, feelers: 0x9a6a3c }), worm('purple worm', { coat: 0x9a3ac8, size: 1.2, mouth: 0x6a1f3a, eye: 0xffe27a }), worm('long worm tail', { coat: 0xd0a070, size: 1.1, tail: true }),
  // Newts and geckos: long, low, and pleased with themselves.
  lizard('newt', { coat: 0xf2c838, belly: 0xfdeeb0, crest: 0xe0782a, plump: 1.12, head: 1.12, tongue: 0xe8607a, wide: 1.15 }), lizard('gecko', { coat: 0x5cbcac, belly: 0xd8f3e2, spots: 0xf08a5a, head: 1.12, tongue: 0xe8607a, wide: 1.3 }),
  lizard('iguana', { size: 1.06, coat: 0x7fb84f, belly: 0xd8eca0, crest: 0xe8963e, tall: 1.2, muzzle: [0.07, 0.058], long: 1.05, eye: AMBER }), lizard('lizard', { coat: 0x4fa05a, belly: 0xd8f0a8, spots: 0x9ad070, plump: 0.88, long: 1.08, head: 0.95, muzzle: [0.065, 0.05], tongue: PINK }), lizard('chameleon', { coat: 0x9a7a4a, belly: 0xe8d8a8, spots: 0x5fb0a0, crest: 0xd8a04a, tall: 0.6, head: 1.15, muzzle: [0.045, 0.055], wide: 1.7, eye: 0x2a3a1c, tongue: PINK }),
  lizard('baby crocodile', { size: 0.86, coat: 0x8a9a5a, belly: 0xe0e0a8, scutes: 0x6a7a40, muzzle: [0.12, 0.048], fangs: 0.036, eye: AMBER }), lizard('crocodile', { size: 1.12, coat: 0x6a7a44, belly: 0xd0d098, scutes: 0x4a5a30, plump: 1.1, long: 1.12, muzzle: [0.17, 0.052], fangs: 0.042, eye: AMBER, cross: true, claws: BONE }),
  lizard('salamander', { size: 1.04, coat: 0xe8702c, belly: 0xffe08a, spots: 0xffc84a, flames: 0xffb030, eye: 0xffe27a, cross: true, muzzle: [0.06, 0.056], claws: 0x5a1f1a }),
];
