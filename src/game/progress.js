// What a finished game does for the sculptor (venue.js): what it was worth, and whether they get a step further by it. No three.js and no page in here, so the tests can run it.
import { earned, SEASONED } from './earned.js';
import { kinOf, roleOf } from './roles.js';
import { DOORS, LAST, NEEDS, SHELF, mended } from './venue.js';
import { dungeonOf } from './whole.js';

const PIECE = 10, FLOOR = 5, FIRST = 20;
// The small firsts, which count once for every player, and the great deeds, which count in every game. By what NetHack says of them at the end (insight.c), and the great ones also by their number (feats.js), as a player can have NetHack say less.
const FIRSTS = [['mines', /entered the Gnomish Mines/], ['minetown', /entered Minetown/], ['shop', /entered a shop/], ['temple', /entered a temple/], ['oracle', /consulted the Oracle/], ['sokoban', /entered Sokoban/]];
const DEEDS = [['puzzle', 150, 11, /completed Sokoban/], ['mine', 150, 10, /completed the Gnomish Mines/], ['medusa', 300, 12, /defeated Medusa/], ['bell', 500, 1, /the Bell of Opening/], ['gehennom', 500, 2, /entered Gehennom/],
  ['candelabrum', 800, 3, /the Candelabrum of Invocation/], ['book', 800, 4, /the Book of the Dead/], ['amulet', 1500, 6, /the Amulet of Yendor/], ['ascended', 5000, 9, /You ascended/]];
const WORTH = new Map(DEEDS.map(([name, worth]) => [name, worth]));
// Practice mode, in NetHack's words: among the attributes, and where the list of scores would be. Either of them will do.
const PRACTICE = /^\s*You were running in explore mode\b|^Since you were in discover mode\b/;

// Game { how, practice, xl, floors, deeds, piece }      piece: { who, kin, xl, fate, floors, name, points, end } as it came out of the kiln, or null. floors: how many of them were seen, which says how much there is on it
// m: what the engine gave when the game was over. atlas: its maps.
export function gameOf({ m, atlas }) {
  const won = earned({ m, atlas }), said = [[m.text || []].flat(), ...(m.pages || []).map((p) => p.lines || []), (m.events || []).filter((e) => e.t === 'message').map((e) => e.text)].flat();
  const { floors, sky } = dungeonOf({ m, atlas }), seen = [...floors, ...sky].filter((f) => !f.blank && !/^(The )?Tutorial/.test(f.dungeon) && !/^Tutorial/.test(f.title));
  const fate = won.end || (won.posed ? 'glazed' : null), who = won.role || (atlas.begun?.role && roleOf(atlas.begun.role).model) || null, did = (re) => won.cups.some((c) => re.test(c));
  return {
    how: won.how, piece: fate && who && { who, kin: atlas.begun ? kinOf({ status: {} }, atlas.begun) : {}, xl: won.xl, fate, floors: seen.length, ...(won.name && { name: won.name }), ...(won.points && { points: won.points }), end: won.fate }, practice: said.some((l) => PRACTICE.test(l)), xl: won.xl, floors: seen.length,
    deeds: [...FIRSTS.filter(([, re]) => did(re)), ...DEEDS.filter(([, , id, re]) => atlas.won?.has(id) || did(re))].map(([name]) => name),
  };
}

const opens = { seasoned: (g) => g.xl >= SEASONED, branch: (g) => g.deeds.includes('puzzle') || g.deeds.includes('mine'), gehennom: (g) => g.deeds.includes('gehennom'), ascended: (g) => g.how === 'ascended' || g.deeds.includes('ascended') };
// The place after a game: the same one, or a step further, and never more than one. What is left over counts for the next step.
// A hero whose player gave them up is no finished piece: what they did for the first time counts, and their great deeds, but the sculptor does not get anywhere by it.
export function grown(place, game) {
  const now = mended(place); if (!game || game.practice || game.how === 'going') return now;
  const firsts = FIRSTS.map(([name]) => name).filter((n) => game.deeds.includes(n) && !now.firsts.includes(n)), quit = game.how === 'quit';
  now.firsts = [...now.firsts, ...firsts]; now.entries = [...now.entries, ...Object.keys(opens).filter((k) => opens[k](game) && !now.entries.includes(k))];
  now.score += (quit ? 0 : PIECE + FLOOR * game.floors) + FIRST * firsts.length + game.deeds.reduce((sum, d) => sum + (WORTH.get(d) || 0), 0);
  if (game.piece) now.pieces = [...now.pieces, { ...game.piece, step: now.step }].slice(-SHELF);
  const need = NEEDS[now.step - 1], door = DOORS[now.step + 1]; if (quit || now.step >= LAST || now.score < need || (door && !now.entries.includes(door))) return now;
  now.score -= need; now.step++; return now;
}
