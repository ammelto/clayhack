// Buildings that no other game has. What one looks like is in its name, own:<whose place>:<the game's number>:<which>, so a link always gives the same ones and there is nothing to keep.
// Everybody in a village builds the same way: how the walls are laid, what roof goes on them, in what colour, and one thing that all of them have. What differs from house to house is the plan, how many
// storeys there are and what is built on at the side. They are made of the same parts as all the others (house.js, village.js): a flat foot at y = 0, and the first clay is that of the land.
import { WOOD } from './ornament.js';
import { ball, hoop, lathe, many, pair, put, rod, slab } from './bits.js';
import { PALE, SHADE, at, coiled, door, drawn, footed, hat, laid, one, pane, round, spire, square } from './house.js';
import { gable, hip, pennant, pillar, ringed, teeth } from './village.js';
import { PI, floor, max, min } from './shapes.js';

const RED = 0xc8503c, BLUE = 0x4a78b8, YELLOW = 0xe0a83a, GREEN = 0x5f8f42, PLUM = 0x8a5a86, SLATE = 0x66758a, RUST = 0xa8583a, TEAL = 0x3f8a86, ASH = 0x5a4a4c, STRAW = 0xcfa055, ROSE = 0xc97a86, SNOW = 0xe6ecee;
// What there is to choose from in each place. round: how often a house is round. walls, roofs, hues, marks: see WALLS, ROOFS and MARKS.
export const OF = {
  mines: { round: 0.5, walls: ['loaf', 'drawn', 'stone'], roofs: ['hat', 'gable', 'spire'], hues: [RED, BLUE, YELLOW, GREEN, RUST], marks: ['chimney', 'lean', 'beams'] },
  cellar: { round: 0.35, walls: ['brick', 'stone'], roofs: ['gable', 'spire', 'teeth'], hues: [RUST, SLATE, STRAW, PLUM], marks: ['chimney', 'buttress', 'lean'] },
  garden: { round: 0.85, walls: ['drawn', 'coil'], roofs: ['dome', 'hat'], hues: [RED, ROSE, YELLOW, TEAL], marks: ['chimney', 'balls', 'lean'] },
  crypt: { round: 0.15, walls: ['stone', 'brick'], roofs: ['gable', 'hip'], hues: [SLATE, PLUM, ASH, TEAL], marks: ['porch', 'buttress', 'balls'] },
  warren: { round: 1, walls: ['coil', 'drawn'], roofs: ['dome', 'spire'], hues: [RUST, STRAW, ROSE], marks: ['balls', 'lean', 'chimney'] },
  deep: { round: 0.4, walls: ['stone', 'coil'], roofs: ['spire', 'teeth'], hues: [TEAL, SLATE, PLUM], marks: ['buttress', 'balls'] },
  sokoban: { round: 0, walls: ['stone', 'brick'], roofs: ['teeth', 'hip'], hues: [STRAW, BLUE, RUST], marks: ['balls', 'lean', 'buttress'] },
  ludios: { round: 0.4, walls: ['stone', 'brick'], roofs: ['teeth', 'spire'], hues: [BLUE, RED, SLATE], marks: ['flag', 'buttress'] },
  gehennom: { round: 0.5, walls: ['drawn', 'stone'], roofs: ['spire', 'teeth'], hues: [ASH, RUST, RED], marks: ['balls', 'buttress'] },
  // Where the class of the hero has come to, everybody builds as they do, in their colours: but no two of their heroes have the same villages.
  archeologist: { round: 0.15, walls: ['stone', 'loaf'], roofs: ['teeth', 'dome', 'hip'], hues: [0xc9a866, RUST, TEAL], marks: ['porch', 'lean', 'buttress'] },
  barbarian: { round: 0.6, walls: ['drawn', 'loaf'], roofs: ['spire', 'gable'], hues: [0xb07a48, RED, RUST], marks: ['beams', 'flag', 'lean'] },
  'cave dweller': { round: 1, walls: ['coil', 'stone'], roofs: ['dome', 'hat'], hues: [0xa08262, RUST, STRAW], marks: ['buttress', 'balls', 'lean'] },
  healer: { round: 0.4, walls: ['drawn', 'loaf'], roofs: ['dome', 'hip', 'gable'], hues: [0x4f9a86, TEAL, GREEN], marks: ['porch', 'balls', 'chimney'] },
  knight: { round: 0.45, walls: ['stone', 'brick'], roofs: ['spire', 'teeth', 'gable'], hues: [0x4a6a9a, BLUE, RED], marks: ['flag', 'buttress', 'chimney'] },
  monk: { round: 0.1, walls: ['loaf', 'stone'], roofs: ['hip', 'gable'], hues: [0xd08a34, RED, STRAW], marks: ['flag', 'porch', 'balls'] },
  cleric: { round: 0.15, walls: ['brick', 'stone'], roofs: ['gable', 'spire'], hues: [0x6d7a8c, SLATE, PLUM], marks: ['buttress', 'porch', 'balls'] },
  rogue: { round: 0.2, walls: ['brick', 'drawn'], roofs: ['gable', 'hat'], hues: [0x5c6470, ASH, PLUM], marks: ['lean', 'chimney', 'beams'] },
  ranger: { round: 0.75, walls: ['drawn', 'coil'], roofs: ['hat', 'dome', 'gable'], hues: [0x5a8a42, GREEN, STRAW], marks: ['lean', 'beams', 'chimney'] },
  samurai: { round: 0, walls: ['loaf', 'stone'], roofs: ['hip', 'gable'], hues: [0x54687a, SLATE, RED], marks: ['porch', 'beams', 'balls'] },
  tourist: { round: 0.1, walls: ['brick', 'loaf'], roofs: ['teeth', 'hip', 'dome'], hues: [0xe8b22e, RED, TEAL], marks: ['flag', 'lean', 'balls'] },
  valkyrie: { round: 0.1, walls: ['drawn', 'loaf'], roofs: ['gable', 'spire'], hues: [0x9db8c6, BLUE, SNOW], marks: ['beams', 'chimney', 'flag'] },
  wizard: { round: 0.8, walls: ['stone', 'coil'], roofs: ['hat', 'spire'], hues: [0x5f4c94, PLUM, BLUE], marks: ['balls', 'chimney', 'lean'] },
  quest: { round: 0.2, walls: ['stone', 'loaf'], roofs: ['hip', 'gable', 'dome'], hues: [GREEN, RED, TEAL, STRAW], marks: ['porch', 'flag', 'beams'] },
};
export const ROLES = ['a', 'b', 'c', 'd', 'hall', 'tower'];
const NAME = /^own:([^:]+):(\d+):(\w+)$/;
export const dice = (n) => { let s = (n % 2147483000) + 17; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; r(); r(); return r; }, pick = (r, l) => l[min(l.length - 1, floor(r() * l.length))], sum = (t) => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1e6, 7);
export const nameOf = (kind, game, role) => `own:${OF[kind] ? kind : 'quest'}:${Math.abs(floor(game)) % 9973}:${role}`;
// { walls, roof, hue, mark: what the whole village does, round, storeys, w, d, h, side: what this house does }
export function recipeOf(name) {
  const [, kind, game, role] = NAME.exec(name), of = OF[kind], v = dice(+game * 131 + sum(kind)), way = { kind, walls: pick(v, of.walls), roof: pick(v, of.roofs.filter((q) => q !== 'teeth')), hue: pick(v, of.hues), second: pick(v, of.hues), mark: pick(v, of.marks), fat: 0.9 + 0.2 * v(), tilt: (v() - 0.5) * 0.3 }, r = dice(+game * 977 + sum(kind + role) * 3), big = role === 'hall', tall = role === 'tower';
  const curved = tall ? r() < 0.4 + of.round * 0.5 : !big && r() < of.round, storeys = tall ? 3 : big ? 1 : r() < 0.42 ? 2 : 1, w = (big ? 0.46 : tall ? 0.21 : 0.26 + 0.07 * r()) * way.fat, d = curved ? w : big ? 0.29 : tall ? w : w * (0.8 + 0.25 * r());
  // They are seen from above, so it is their roofs that tell the villages apart: only a tower has teeth.
  return { ...way, roof: tall && of.roofs.includes('teeth') ? 'teeth' : way.roof, hue: big || tall || r() < 0.75 ? way.hue : way.second, role, round: curved, storeys, w, d, h: big ? 0.36 : tall ? 0.31 : 0.27 + 0.08 * r(), side: r() < 0.5 ? -1 : 1, high: 0.85 + 0.35 * r() };
}
export const hueOf = (name) => { const o = recipeOf(name); return o.roof === 'teeth' ? SHADE : o.hue; };
// How far out it goes from its middle, as it was modelled: the corners of its roof, and what is built on.
export function reachOf(name) { const o = recipeOf(name), grown = o.storeys > 1 && o.role !== 'tower' ? 1.1 : 1, w = o.w * grown, d = o.d * grown, m = max(w, d), roof = { hat: m + 0.1, spire: m * 1.28 + 0.03, dome: m * 1.22, gable: Math.hypot(w + 0.08, d + 0.08), hip: Math.hypot(w + 0.1, d + 0.1), teeth: o.round ? w * 1.15 + 0.03 : Math.hypot(w + 0.06, d + 0.06) }[o.roof], more = { lean: Math.hypot(o.w + 0.28, o.d * 0.82), porch: Math.hypot(0.21, o.d + 0.24), buttress: Math.hypot(o.w + 0.06, o.d * 0.8 + 0.06), flag: o.w * 0.7 + 0.24 }[o.mark] || 0; return max(roof, more, (o.round ? o.w * 1.08 : Math.hypot(o.w, o.d)) + 0.02, Math.hypot(0.09, (o.round ? o.w + 0.03 : o.d) + 0.07)); }      // the last: its door
export const WALLS = {
  brick: (b, along) => laid(b, along, { h: 0.095, w: 0.19, edge: 0.03, deep: 0.02 }), stone: (b, along) => laid(b, along, { h: 0.14, w: 0.23, edge: 0.05, deep: 0.026 }), loaf: (b, along) => laid(b, along, { h: 0.18, w: 0.3, edge: 0.08, deep: 0.03 }), coil: (b) => coiled(b, 0.1, 0.034), drawn: (b) => drawn(b, 11, 0.022),
};
export const ROOFS = {
  hat: (P, o, y, w, d) => put(P, o.hue, hat(max(w, d) * 0.98, 0.52 * o.high, [o.tilt + 0.1 * o.side, 0.05], y - 0.03, { brim: 0.055 }), { detail: 42, melt: 0.03 }),
  spire: (P, o, y, w, d) => put(P, o.hue, [spire(max(w, d) * 1.28, 0.55 * o.high, { y: y - 0.03 }), ball(0, y + 0.55 * o.high - 0.04, 0, 0.042)], { detail: 44 }),
  dome: (P, o, y, w, d) => put(P, o.hue, [footed(drawn(ball(0, y - 0.02, 0, w * 1.2, 0.36 * o.high, d * 1.2), 9, 0.024), y - 0.03), ball(0, y + 0.34 * o.high, 0, 0.05)], { k: 0.03, detail: 42, melt: 0.03 }),
  gable: (P, o, y, w, d) => { const flip = w < d * 1.15; put(P, o.hue, gable(w + 0.06, y, 0.32 * o.high, d + 0.06, { flip, sag: 0.02 }), { detail: 44, melt: 0.02 }); },
  hip: (P, o, y, w, d) => put(P, o.hue, [hip(w + 0.09, y, 0.3 * o.high, d + 0.09), ball(0, y + 0.31 * o.high, 0, 0.045)], { k: 0.02, detail: 44 }),
  teeth: (P, o, y, w, d) => put(P, SHADE, o.round ? [lathe([[y - 0.04, w * 0.96], [y, w * 1.12], [y + 0.05, w * 1.12]]), ...ringed(max(6, floor(w * 24)), 0, 0, w * 0.98, y + 0.03)] : [slab(0, y, 0, w + 0.04, 0.045, d + 0.04, 0.02), ...teeth(w + 0.04, d + 0.04, y + 0.03, w > 0.35 ? 5 : 3)], { k: 0.014, detail: 46 }),
};
export const block = (o, w, y0, y1, d) => WALLS[o.walls](o.round ? lathe([[y0, w * 1.05], [y0 + 0.06, w * 1.07], [(y0 + y1) / 2, w], [y1, w * 0.95]], { safe: 0.9 }) : slab(0, (y0 + y1) / 2, 0, w, (y1 - y0) / 2, d, 0.045), o.round ? round(w) : square(w, d));
// What everybody in the village has: [what is of the clay of the walls, what is pressed on besides].
export const MARKS = {
  chimney: (P, o, top) => [[rod([-0.55 * o.w * o.side, top - 0.12, -0.45 * o.d], [-0.62 * o.w * o.side, top + 0.3 * o.high, -0.5 * o.d], 0.055, 0.058), hoop(-0.62 * o.w * o.side, top + 0.3 * o.high, -0.5 * o.d, 0.055, 0.026)], null],
  buttress: (P, o) => [pair((k) => pair((q) => [at(slab(0, o.h * 0.36, 0, 0.055, o.h * 0.38, 0.055, 0.03), [k * o.w * (o.round ? 0.78 : 1), 0, q * o.d * (o.round ? 0.78 : 0.8)])])), null],
  lean: (P, o) => { const x = o.side * (o.w + 0.1), y = o.h * 0.62; return [[slab(x, y / 2, -0.03, 0.12, y / 2, o.d * 0.7, 0.04)], () => put(P, o.hue, at(slab(0, 0, 0, 0.17, 0.028, o.d * 0.82, 0.025), [x + 0.01 * o.side, y + 0.035, -0.03], { z: -o.side * 0.42 }), { detail: 44 })]; },
  porch: (P, o) => [[slab(0, 0.025, o.d + 0.09, 0.19, 0.03, 0.12, 0.02), ...pair((k) => pillar(k * 0.145, o.d + 0.15, 0.03, 0.29, 0.034))], () => put(P, o.hue, gable(0.2, 0.3, 0.11, 0.13, { z: o.d + 0.09, flip: true, tile: null }), { detail: 46 })],
  beams: (P, o) => [[], () => { if (!o.round) P.trim(WOOD, pair((k) => [rod([k * o.w * 0.94, 0.02, o.d], [k * o.w * 0.94, o.h, o.d], 0.03), rod([k * o.w * 0.9, o.h * 0.35, o.d + 0.004], [k * o.w * 0.48, o.h * 0.95, o.d + 0.004], 0.022)])); else P.trim(WOOD, hoop(0, o.h * 0.94, 0, o.w * 0.98, 0.028)); }],
  balls: (P, o, top) => [[], () => P.trim(PALE, many(o.round ? 7 : 4, (i) => { const a = (i / (o.round ? 7 : 4)) * PI * 2 + PI / 4, s = Math.sin(a), c = Math.cos(a); return o.round ? ball(s * o.w * 1.02, o.h * 0.9, c * o.w * 1.02, 0.036) : ball(Math.sign(s) * o.w, top - 0.02, Math.sign(c) * o.d, 0.044); }))],
  flag: (P, o, top) => [[], () => { const y = top + 0.42 * o.high; P.trim(WOOD, [rod([o.w * 0.7 * o.side, top - 0.06, -o.d * 0.6], [o.w * 0.7 * o.side, y, -o.d * 0.6], 0.023), ball(o.w * 0.7 * o.side, y, -o.d * 0.6, 0.034)]); P.trim(o.second, pennant(o.w * 0.7 * o.side, y - 0.09, -o.d * 0.6, 0.2 * o.side, 0.058)); }],
};
function build(o) {
  return (P) => {
    const big = o.role === 'hall', lean = o.storeys > 1 && o.role !== 'tower' ? 1.1 : 0.94, walls = [], tops = []; let y = 0, w = o.w, d = o.d; for (let k = 0; k < o.storeys; k++) { const h = o.h * (k ? 0.88 : 1); walls.push(block(o, w, k ? y - 0.02 : 0, y + h, d)); y += h; tops.push([y, w, d]); if (k < o.storeys - 1) { w *= lean; d *= lean; } }
    const [own, more] = MARKS[o.mark](P, o, y); put(P, PALE, [...walls, ...own], { k: 0.02, detail: big ? 38 : 42, melt: 0.026 }); ROOFS[o.roof](P, o, y, w, d); more?.();
    for (const [h, a, b] of tops.slice(0, -1)) P.trim(o.round ? SHADE : WOOD, o.round ? hoop(0, h, 0, a * 0.99, 0.03) : slab(0, h, 0, a + 0.022, 0.028, b + 0.022, 0.02));
    const face = (a, b) => (o.round ? a * 1.0 : b), x = big ? -0.2 : 0; door(P, [x, 0, face(o.w, o.d) + (o.round ? 0.03 : 0)], big ? 0.095 : 0.075, 0.12, { knob: o.side }); if (big) pane(P, [[0.06, 0.2, o.d], [0.28, 0.2, o.d]], 0.06);
    for (const [k, [h, a, b]] of tops.entries()) if (k) pane(P, [[0, h - o.h * 0.42, face(a, b)]], 0.054); else if (!big && !o.round && o.w > 0.25) pane(P, [[0.17 * o.side, o.h * 0.62, o.d]], 0.045);
  };
}
const kept = new Map();
// The model by such a name, as those in models/scenery are, or undefined.
export function bespoke(name) { if (!NAME.test(name) || !OF[NAME.exec(name)[1]]) return undefined; let d = kept.get(name); if (!d) kept.set(name, (d = one(name, build(recipeOf(name))))); return d; }
