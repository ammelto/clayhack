// What a sculptor keeps of the games that are over: a small diorama of each, as it came out of the kiln. What is on one is decided here, and where they stand by whoever has shelves for them (shed.js, classroom.js); what
// is made of it is in pieces.js. It is no copy of the big one (sculpture/): there is a piece of their own land, what their class builds (holds.js), and whoever it was. The longer the game, the more there is on it.
// This is needed before anything else is there (start.js), so there is no three.js here.
import { ROLES } from '../game/roles.js';
import { HOLDS, SIZES } from './holds.js';
import { specOf } from './specs.js';

// The land of each class, as their great building has it in the finished sculpture (sculpture/halls): [the clay below, what lies on it].
export const LANDS = {
  archeologist: [0xb48a58, 0xc2a866], barbarian: [0x8f7355, 0xa8924e], 'cave dweller': [0x9a7c5c, 0xb39a5c], cleric: [0xb8ac98, 0x9aaf74], healer: [0xcfc7b6, 0x9ab87a], knight: [0x98917f, 0x86a656], monk: [0x8a7f78, 0x9aa078],
  ranger: [0x7f6a4e, 0x6f9048], rogue: [0x7f756d, 0x8a8468], samurai: [0x8f887c, 0x97ab6a], tourist: [0x98918a, 0xaaa496], valkyrie: [0x8c949a, 0xe6edf0], wizard: [0x77738c, 0x7f719c],
};
export const LAND = { w: 2, d: 1.36, high: 0.17, shapes: 2 };      // how big a piece of land is as it is modelled (models/props/land.js), and how many shapes of it there are
const HIGH = 0.58;      // how high somebody stands on it who is still whole

// Piece { who, kin, xl, fate, step, floors }      see game/venue.js. Those from before floors were counted go by how far the hero had got.
export const known = (pieces) => (pieces || []).filter((p) => ROLES.some((r) => r.model === p.who));
// The newest of those who did not get out, and of those who did, each the newest first.
export const sorted = (pieces, lost, won) => { const all = known(pieces).reverse(), out = (p) => p.fate === 'glazed'; return { lost: all.filter((p) => !out(p)).slice(0, lost), won: all.filter(out).slice(0, won) }; };
// How long it went on, from 0 to 3: what a class lives in, more of that, what they are proud of, and the great building itself.
export const longOf = ({ xl = 1, floors }) => { const [n, steps] = Number.isFinite(floors) ? [floors, [5, 13, 26]] : [xl, [5, 10, 18]]; return steps.filter((s) => n >= s).length; };
// A number of its own for each, so that it always looks the same, and two games of one class do not look alike.
export const seedOf = ({ who, xl = 1, floors = 0, step = 1, kin }) => { let n = 7; for (const c of `${who} ${xl} ${floors} ${step} ${kin?.race} ${kin?.align}`) n = (n * 31 + c.charCodeAt(0)) % 9973; return n; };
// They look as they did at the level they got to. Of whoever burst there is so little left that it is the one from the shelf with the heroes that is broken, who is there already.
export const specOfPiece = ({ who, kin, xl, fate }) => (fate === 'burst' ? specOf({ creature: who, level: 1 }) : { kind: 'creature', name: who, letter: '@', color: 15, level: xl || 1, ...(kin && { kin }) });

// Where everything is on it, in the sizes of the workshop: { w, d: how big the land is, land: its model, back: whether it is turned round, built: [{ name, x, z, size, turn }], hero: { x, z, high, turn } }. The buildings stand at the back, and the hero is in front
// of them, where there is room for whatever has broken off. Half of them have it the other way round.
export function plotOf(p) {
  const long = longOf(p), seed = seedOf(p), w = [1.7, 1.8, 1.95, 2.1][long], d = [1.2, 1.24, 1.32, 1.4][long], own = HOLDS[p.who], side = seed % 2 ? 1 : -1, pick = (list, n) => list[Math.floor(seed / n) % list.length], built = [];
  const put = (name, most, high, left, turn) => { const [r, h] = SIZES[name] || [0.5, 1], size = Math.min(0.95, most / r, high / h), far = r * size; built.push({ name, size, x: side * (left ? -w / 2 + far + 0.07 : w / 2 - far - 0.1), z: -d / 2 + far * 0.86 + 0.08, turn }); };
  const home = pick(own.homes, 2); put([home, home, own.great, own.wonder][long], [0.42, 0.45, 0.53, 0.6][long], [0.88, 0.95, 1.05, 1.24][long], true, side * 0.16); if (long) put(long === 1 ? own.more : own.wild[0], 0.22, 0.62, false, -side * 0.3);
  return { w, d, land: `land-${p.who}-${1 + (Math.floor(seed / 4) % LAND.shapes)}`, back: Math.floor(seed / 8) % 2 === 1, built, hero: { x: side * (w / 2 - 0.5), z: d / 2 - 0.42, high: HIGH, turn: -side * 0.18 } };
}
// What there is to sculpt for one: the land, the buildings, and at last the hero.
export const partsOf = (p) => { const { land, built } = plotOf(p); return [{ kind: 'prop', name: land }, ...built.map(({ name }) => ({ kind: 'scenery', name })), specOfPiece(p)]; };
