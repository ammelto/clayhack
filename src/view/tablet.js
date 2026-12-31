// The slab a level is dug into (slab.js), made again small enough to hold: for the map and the rack (tower.js), and for the sculptor's hands to carry
// (journey.js). It is cut by the same rules (dig.js), from what the hero has seen of the level, so it says no more than the big one does. Squares are
// SQUARE wide, floors are at y = 0, and its middle is at x = 0, z = 0.
import * as THREE from 'three';
import { KINDS } from '../game/atlas.js';
import { sheet } from '../models/bodies/sheet.js';
import { COLS, ROWS } from '../protocol.js';
import { BED, isTiled, lay } from './tiles.js';
import { BOTTOM, EDGE, TOP, courseOf, cutOf, heightFrom, lowAt } from './dig.js';

export const SQUARE = 0.1;
// How much smaller a figure is that stands on a slab, on the map as in the finished sculpture, when its model is so wide, high and deep: at most two squares high.
export const figureOf = (x, y, z) => Math.min(0.2 / y, 0.17 / Math.max(x, z));
export const COLOR = { door: 0xb4733a, doorway: 0xb4733a, water: 0x4f97d6, lava: 0xf0702a, ice: 0xbfe6ee, tree: 0x5c9c4c, bars: 0xb8bccb, bridge: 0xb4733a, air: 0x9cc6ee, cloud: 0xeef2fa, trap: 0xc8503c };
const CREAM = new THREE.Color(0xf3dfc0), DUSK = new THREE.Color(0x8a78c0), PALE = new THREE.Color(0xfff3dc), GOLD = { wall: new THREE.Color(0xffe68a), floor: new THREE.Color(0xffce3a) }, WARM = new THREE.Color(0xffd9a0), BLOCK = 0.72, DUCKED = 0.27, WET = -0.13;
// The clay of a slab: its skin, where it has been cut, and its edges. Big or small, it is the same.
export function tones(theme) { const base = new THREE.Color(theme.wall).lerp(DUSK, 0.1); return { base, cut: base.clone().lerp(CREAM, 0.1), pale: base.clone().lerp(CREAM, 0.22), cream: CREAM }; }

// The dough of a theme: brighter than the level itself, as it comes out of the tub.
export function dough(theme) {
  const bright = (c, s, l) => { const o = new THREE.Color(c), h = {}; o.getHSL(h); return o.setHSL(h.h, Math.min(0.8, h.s * 1.25 + s), Math.min(0.78, h.l + l)); };
  return { wall: bright(theme.wall, 0.1, 0.06), floor: bright(theme.floor, 0.06, 0.02), hall: bright(theme.floor, 0.1, -0.05).lerp(bright(theme.wall, 0.1, 0.1), 0.45) };
}

// What the walls and the floors of a level are on the map, where the hero is: light dough, and the yellow of the room they are in.
export function doughOf(theme) { const { wall, floor } = dough(theme); return { wall: wall.lerp(PALE, 0.4).lerp(GOLD.wall, 0.5).lerp(WARM, 0.45), floor: floor.lerp(GOLD.floor, 0.4) }; }

const soft = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const LAID = KINDS.map((k) => (k === 'none' ? null : { terrain: { sym: k === 'wall' ? 'S_hwall' : k === 'water' ? 'S_pool' : k === 'lava' ? 'S_lava' : 'S_room' } })), LIQUID = KINDS.map((k) => k === 'water' || k === 'lava');
// A level of the atlas as a place to look squares up in: at(x, y) is as terrain.js has it.
export const seen = (squares) => (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? undefined : LAID[squares[y * COLS + x]] || undefined);
// The same with what lies about there: the world on its clay is worked out from this (diorama.js).
export const seenWith = (squares, items) => { const known = seen(squares); return (x, y) => known(x, y) || (items?.[y * COLS + x] ? { terrain: null, thing: true } : undefined); };
// Where a square is on it, and how high whatever stands on a kind of square stands.
export const flat = (x, y) => [(x - (COLS - 1) / 2) * SQUARE, (y - (ROWS - 1) / 2) * SQUARE, 0];
export const standing = (kind) => (kind === 'water' || kind === 'lava' ? WET * SQUARE : 0);
export const SIZE = { x0: (EDGE.x0 - (COLS - 1) / 2) * SQUARE, x1: (EDGE.x1 - (COLS - 1) / 2) * SQUARE, y0: BOTTOM * SQUARE, y1: TOP * SQUARE, z0: (EDGE.z0 - (ROWS - 1) / 2) * SQUARE, z1: (EDGE.z1 - (ROWS - 1) / 2) * SQUARE };

// How far in from the edge, and how high, each row of the sides is. The rest of it is a grid with `n` pieces to a square.
const B = EDGE.bevel, R = 1.7, SIDE = [[B, TOP], [B * 0.62, TOP - B * 0.08], [B * 0.29, TOP - B * 0.29], [B * 0.08, TOP - B * 0.62], [0, TOP - B], [0, (TOP + BOTTOM) / 2], [0, BOTTOM + 0.2], [0.14, BOTTOM]], Q = SIDE.length - 1;
// `room` is the room the hero is in: a set of squares, which are yellow. half: how far it goes to each side of its middle, if it is only a piece of a slab.
// tiles: how many pieces there are to a floor tile each way (tiles.js), or 0 for floors that are one flat piece of clay, as they look from far off. laid: what lays them instead, and the walls too (sculpture/press.js). pale: how much lighter its rooms are than the level itself, so that a slab in the hand can be read.
export function tablet(squares, theme, { room = null, n = 3, half = null, tiles = 0, laid = null, pale = 1 } = {}) {
  const cells = new Array(COLS * ROWS).fill(null), highs = new Float32Array(COLS * ROWS), at = seen(squares), cut = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? null : cells[y * COLS + x]);
  for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, i++) { cells[i] = cutOf(x, y, at); if (cells[i]) highs[i] = cells[i].floor ? (LIQUID[squares[i]] ? WET : tiles && isTiled(squares[i]) ? BED : 0) : lowAt(x, y, at) ? DUCKED + courseOf(x, y, at) : BLOCK + courseOf(x, y, at); }
  const E0 = half === null ? EDGE.x0 : (COLS - 1) / 2 - half / SQUARE, E1 = half === null ? EDGE.x1 : (COLS - 1) / 2 + half / SQUARE, x0 = E0 + B, x1 = E1 - B, z0 = EDGE.z0 + B, z1 = EDGE.z1 - B, W = Math.round((x1 - x0) * n), D = Math.round((z1 - z0) * n), clay = tones(theme), tub = dough(theme), kinds = KINDS.map((k) => (k === 'wall' ? tub.wall.clone().lerp(PALE, 0.4 * pale) : k === 'hall' ? tub.hall.clone().lerp(PALE, 0.2 * pale) : COLOR[k] ? new THREE.Color(COLOR[k]) : tub.floor.clone().lerp(PALE, 0.28 * pale)));
  // Rows go from the near side to the far side, so that the sheet faces up. Past the grid, on every side, it goes over the edge and down.
  const spotOf = (i, j) => {
    const a = clamp(i - Q, 0, W), b = clamp(j - Q, 0, D), q = Math.min(Q, Math.max(Math.abs(i - Q - a), Math.abs(j - Q - b))), x = x0 + ((x1 - x0) * a) / W, z = z1 - ((z1 - z0) * b) / D, cx = clamp(x, x0 - B + R, x1 + B - R), cz = clamp(z, z0 - B + R, z1 + B - R), dx = x - cx, dz = z - cz, l = Math.hypot(dx, dz), most = R - SIDE[q][0], out = q ? most : Math.min(l, most); return { x, z, q, px: l ? cx + (dx / l) * out : x, pz: l ? cz + (dz / l) * out : z };
  };
  const over = W + 2 * Q, deep = D + 2 * Q, cell = (x, z) => { const X = Math.round(x), Z = Math.round(z); return X < 0 || Z < 0 || X >= COLS || Z >= ROWS ? -1 : Z * COLS + X; };
  const of = (c, k) => (room?.has(c) ? GOLD[KINDS[k]] || (KINDS[k] === 'doorway' ? GOLD.floor : kinds[k]) : kinds[k]);
  // One more row goes back to the near side underneath, which is seen when a slab is above the camera.
  const g = sheet(over, deep + 1, (i, j) => { const s = spotOf(clamp(i, 0, over), j > deep ? 0 : clamp(j, 0, deep)), c = cell(s.x, s.z), y = s.q ? SIDE[s.q][1] : cells[c] ? (laid && KINDS[squares[c]] === 'wall' ? BED : highs[c]) : heightFrom(s.x, s.z, cut, TOP); return [(s.px - (COLS - 1) / 2) * SQUARE, y * SQUARE, (s.pz - (ROWS - 1) / 2) * SQUARE]; }, (_, y, __, color, i, j) => {
    const { x, z, q } = spotOf(clamp(i, 0, over), clamp(j, 0, deep)), c = cell(x, z), k = c < 0 ? 0 : squares[c]; if (!q && k) { color.copy(of(c, k)); if (tiles && (isTiled(k) || (laid && KINDS[k] === 'wall'))) color.multiplyScalar(0.55); return; }
    const down = q ? 0 : soft((TOP - y / SQUARE - 0.05) / 0.3), rim = soft((B + 0.5 - Math.min(x - E0, E1 - x, z - EDGE.z0, EDGE.z1 - z)) / 0.4); color.copy(clay.base).multiplyScalar(0.82).lerp(clay.cut, down).lerp(clay.pale, q < 5 ? 0.75 * rim : 0);
  });
  return tiles ? (laid || lay)(g, squares, theme, tiles, { high: (i) => highs[i], where: (x, y) => flat(x, y), size: SQUARE, colour: (i) => (/^door/.test(KINDS[squares[i]]) && !room?.has(i) ? kinds[KINDS.indexOf('floor')] : of(i, squares[i])).getHex() }) : g;
}
