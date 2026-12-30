// The building each class gets for its treasure (room/), which is the middle of the finished diorama, and the land that comes with it (scenes.js). No two have the same plan: a tower that is cut open,
// a city, a cliff with a cave in it. How much of it stands says how many of the eight great deeds were done: with none there is only a beginning, or what is left of one, and with all eight it is
// finished, in all the colours of the rainbow. Whatever was won or slain stands where the building has a place for it, and all of those can be seen from the front.
//
//   Hall { title, ruin, make(k), wall, trim, metal, statue, glow, floor: { ground, tones, metal }, land }
//     title: what it is called. ruin: what it is called when nothing was won. floor: what is laid on its court (room/types.js). land: what the ground becomes round it, as a tale in scenes.js
//   The ground is y = 0, and the front is where z grows. What make is told: { s: how many deeds, up(i): whether so many were done, hue(i, colour): that colour, or the i-th of the rainbow, full,
//     put(colour, form, o): a piece of it (raise.js), and where things go:
//     court({ x, z, r, flat } or { x0, x1, z0, z1, corner }, and y, wob, color, step): a floor for treasure, with the slab it lies on (places.js). The first is the one the hero stands on
//     hero(x, z), ledge(line): where the slain stand, [[x, y, z], ...], the best places first. shelf(line): where the prizes stand. sign(x, z, wide): the stone with their name
//     vine(line): what a vine would climb. lamp(x, y, z). fall(line): the way down from the top, for a river of glaze }
import { slab } from '../../../models/form/solid.js';
import { tint } from './bits.js';
import { padOf } from './places.js';
import { boxOf, pieces } from './raise.js';
import archeologist from './archeologist.js';
import barbarian from './barbarian.js';
import caveman from './caveman.js';
import cleric from './cleric.js';
import healer from './healer.js';
import knight from './knight.js';
import monk from './monk.js';
import ranger from './ranger.js';
import rogue from './rogue.js';
import samurai from './samurai.js';
import tourist from './tourist.js';
import valkyrie from './valkyrie.js';
import wizard from './wizard.js';

export const HALLS = { archeologist, barbarian, 'cave dweller': caveman, healer, knight, monk, cleric, rogue, ranger, samurai, tourist, valkyrie, wizard };
export const RAINBOW = [0xc8463e, 0xdc8036, 0xe2b843, 0x6da653, 0x3f9c90, 0x4582bf, 0x6a5cb0, 0xa8589f];
export const hallOf = (who) => HALLS[who] || HALLS.valkyrie, DEEDS = 8, COURT = 0.42, SIGN = 0.52;

// All of it: { hall, all: its pieces, box, courts, hero, ledges, shelves, sign, vines, lamps, falls }. The same for every game of that class with so many deeds.
const kept = new Map();
export function buildingOf(who, deeds) {
  const s = Math.max(0, Math.min(DEEDS, deeds || 0)), key = `${who} ${s}`; if (kept.has(key)) return kept.get(key); const hall = hallOf(who), full = s === DEEDS, out = { hall, courts: [], hero: [0, 0], ledges: [], shelves: [], sign: null, vines: [], lamps: [], falls: [] };
  out.all = pieces((k) => {
    const { put } = k; hall.make({ ...k,
      court(c) { const y = c.y ?? COURT; out.courts.push({ ...c, y }); const { step = 0.2, color = hall.trim } = c; put(color, padOf(c, -0.25, y - 0.012, 0.05), { soil: 0.15, rub: 0.05 }); if (step) put(hall.wall, padOf(c, -0.25, y * 0.5, 0.05 + step), { soil: 0.2, rub: 0.05 }); },
      sign(x, z, wide) { out.sign = { x, z, wide }; put(hall.wall, slab(x - wide / 2 - 0.14, x + wide / 2 + 0.14, -0.25, SIGN, z - 0.34, z, { r: 0.06 }), { soil: 0.12, rub: 0.05 }); } });
  }, { s, full, up: (i) => s >= i, hue: (i, color) => (full ? tint(RAINBOW[((i % 8) + 8) % 8], color, 0.12) : color), hero: (x, z) => { out.hero = [x, z]; }, ledge: (...lines) => { out.ledges.push(...lines); }, shelf: (...lines) => { out.shelves.push(...lines); }, vine: (line) => { out.vines.push(line); }, lamp: (...p) => { out.lamps.push(p); }, fall: (line) => { out.falls.push(line); } });
  out.box = boxOf(out.all); kept.set(key, out); return out;
}
