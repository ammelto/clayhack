// Who a hero was born as. A player chooses more than a role: a race, a gender and an alignment, and each is seen in another place, so that none of them hides the rest or the role.
//
//   race         the whole outline: how tall, how broad, how big a head, and the ears, nose and teeth that go with it
//   gender       the hair, on the head and on the chin, and the waist
//   alignment    a strip of cloth that hangs from the belt, over whatever they wear. It has the colour of the altars of their god, and an end and a badge of its own
//
// The clothes, the colours and the signature of a role are never touched: a gnome who is a Healer is a Healer first. Whoever nothing is said of looks as they do on the shelf of the title.
import { GOLD, INK } from './parts.js';

const WHITE = 0xf6eedd, FLAX = 0xf0d890, RUST = 0xc8622c, BLACK = 0x2c2830, SKIN = 0x7f9660;      // SKIN: an orc's
// What a race changes. Everything they wear is made round the body, so it fits. `hair`: the colour of it, unless they are old and white.
export const RACES = {
  dwarf: { size: 0.88, tall: 0.88, big: 1.16, wide: 1.2, arm: 1.06, nose: 'big', hair: RUST },
  gnome: { size: 0.78, tall: 0.94, big: 1.26, wide: 1.05, nose: 'button', ears: 'cup' },
  elf: { size: 1.02, tall: 1.09, big: 0.96, wide: 0.86, arm: 0.88, ears: 'leaf', hair: FLAX },
  orc: { size: 1, tall: 0.95, big: 1.06, wide: 1.14, hand: 1.2, nose: 'pig', ears: 'point', teeth: 'tusks', jaw: true, cross: true, skin: SKIN, hair: BLACK },
};
// And a gender, role by role: 13 people had their hair done, not two.
const HAIR = {
  archeologist: { male: { hair: ['short', 0x6a4028], stache: 0x6a4028 }, female: { hair: ['plait', 0x8a4a28, GOLD] } },
  barbarian: { male: { hair: ['long', 0x2f2630], stache: 0x2f2630 }, female: { hair: ['braids', 0x9a3f22, GOLD] } },
  'cave dweller': { male: {}, female: { hair: ['bun', 0x4a3024], beard: undefined } },
  healer: { male: { hair: ['short', 0x2f2528], beard: [0.3, 0x2f2528] }, female: { hair: ['curls', 0x2f2528] } },
  knight: { male: { hair: ['short', 0xc08a4c], stache: 0xc08a4c }, female: { hair: ['plait', 0xc08a4c, 0x4b6fc4] } },
  monk: { male: { hair: undefined, beard: [0.55, INK] }, female: { hair: ['bun', INK] } },
  cleric: { male: { hair: ['short', 0x9a6a3a], beard: [0.75, 0x9a6a3a] }, female: { hair: ['long', 0x9a6a3a] } },
  ranger: { male: { hair: ['short', 0xb8602c], beard: [0.3, 0xb8602c] }, female: { hair: ['plait', 0xb8602c, 0x4a3424] } },
  rogue: { male: { hair: undefined }, female: { hair: ['plait', 0x7a3a2a, 0x9a3b46] } },
  samurai: { male: { hair: ['topknot', INK, WHITE], stache: INK }, female: { hair: ['long', INK] } },
  tourist: { male: { hair: ['short', 0xb8762f], stache: 0xb8762f }, female: { hair: ['bob', 0xb8762f] } },
  valkyrie: {},
  wizard: { male: {}, female: { hair: ['long', WHITE], beard: undefined } },
};
// Some have something to say about both.
const BOTH = {
  dwarf: { male: (o, c) => ({ beard: [1.15, c], stache: undefined }) },
  elf: { male: (o, c) => ({ hair: ['long', c], beard: undefined, stache: undefined }), female: (o, c) => (/^(long|bun)$/.test(o.hair?.[0]) ? { hair: ['braids', c, GOLD] } : {}) },
  orc: { male: (o, c, old) => ({ stache: undefined, ...(!old && { beard: undefined }) }) },
};

export function kin(name, look, who) {
  if (!who) return look; const { race, gender, align } = who, R = RACES[race] || {}, o = { ...look, ...HAIR[name]?.[gender], creed: align };
  for (const k of ['size', 'tall', 'big', 'wide', 'arm', 'hand']) if (R[k]) o[k] = (look[k] || 1) * R[k];
  if (gender === 'female') { o.wide = (o.wide || 1) * 0.95; o.waist = 1; }
  if (R.skin) { for (const k of ['legs', 'boots']) if (look[k] === look.skin) o[k] = R.skin; o.skin = R.skin; }
  // White hair stays white: it comes with age, not with birth. But elves do not get old.
  const own = o.hair?.[1] ?? o.beard?.[1] ?? 0x5a4030, old = own === WHITE && race !== 'elf', c = old ? WHITE : R.hair ?? own, dye = (v) => (v === undefined || (v === WHITE && race !== 'elf') ? v : R.hair ?? v);
  if (o.hair) o.hair = [o.hair[0], dye(o.hair[1]), o.hair[2]]; if (o.beard) o.beard = [o.beard[0], dye(o.beard[1])]; o.stache = dye(o.stache); Object.assign(o, BOTH[race]?.[gender]?.(o, c, old));
  o.face = { ...look.face, ...Object.fromEntries(['nose', 'ears', 'teeth', 'jaw', 'cross'].filter((k) => R[k]).map((k) => [k, R[k]])), ...(look.face?.brow === undefined ? {} : { brow: dye(look.face.brow) }) };
  if (o.mask) { delete o.face.nose; delete o.face.teeth; }      // they are under the cloth
  if (look.real?.helmet?.hair) o.real = { ...look.real, helmet: { ...look.real.helmet, hair: o.hair } };
  return o;
}
// The part of a model's key that says so. Whoever looks the same has the same.
export const kinKey = (who) => (who ? [who.race === 'human' ? '' : who.race, who.gender, who.align].map((v) => v || '').join('/') : '');
