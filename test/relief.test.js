import { describe, expect, it } from 'vitest';
import { KINDS, roomAt } from '../src/game/atlas.js';
import { relief, snake } from '../src/models/bodies/relief.js';
import { COLS, ROWS } from '../src/protocol.js';
import { themeFor } from '../src/view/themes.js';
import * as THREE from 'three';

// Two rooms with a crooked hallway between them.
const MAP = ['-----            ', '|...|      ----- ', '|...+##    |...| ', '|...|  ##  |...| ', '-----    ##....| ', '           ----- '];
const KIND = { '-': 'wall', '|': 'wall', '.': 'floor', '#': 'hall', '+': 'door', ' ': 'none' }, theme = themeFor('main', 'Dlvl:1');
const draw = (map, at = [10, 5]) => { const s = new Uint8Array(COLS * ROWS); map.forEach((row, y) => [...row].forEach((c, x) => { s[(y + at[1]) * COLS + x + at[0]] = KINDS.indexOf(KIND[c]); })); return s; };
// Every edge of a closed skin is shared by exactly two triangles, which run along it in opposite ways.
const open = (g) => { const n = new Map(), i = g.index.array; for (let t = 0; t < i.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const k = `${i[t + a]},${i[t + b]}`; n.set(k, (n.get(k) || 0) + 1); } let bad = 0; for (const [k, c] of n) if (c !== 1 || n.get(k.split(',').reverse().join(',')) !== 1) bad++; return bad; };

describe('a level in dough', () => {
  it('is a closed skin, with nothing where nobody has been', () => {
    for (const fine of [true, false]) { const g = relief(draw(MAP), theme, { fine }); expect(open(g)).toBe(0); expect([...g.attributes.position.array].every(Number.isFinite)).toBe(true); g.computeBoundingBox(); const b = g.boundingBox; expect(b.max.x - b.min.x).toBeLessThan(1.9); expect(b.max.z - b.min.z).toBeLessThan(0.85); }
    expect(relief(new Uint8Array(COLS * ROWS), theme)).toBeNull();
  });
  it('reaches the very edge of the map, and copes with a map that is full', () => { const g = relief(new Uint8Array(COLS * ROWS).fill(KINDS.indexOf('floor')), theme, { fine: false }); expect(open(g)).toBe(0); });
  it('joins a hallway that runs aslant into one piece with its rooms', () => {
    const i = relief(draw(MAP), theme).index.array, up = new Map(), find = (a) => { while (up.has(a)) a = up.get(a); return a; }; for (let t = 0; t < i.length; t += 3) for (const k of [1, 2]) { const a = find(i[t]), b = find(i[t + k]); if (a !== b) up.set(a, b); }
    expect(new Set([...i].map(find)).size).toBe(1);
  });
  it('knows which room the hero is in', () => {
    const level = { squares: draw(MAP) }, room = roomAt(level, 12, 7); expect(room.size).toBe(25); expect(roomAt(level, 22, 7).size).toBeLessThan(26); expect(roomAt(level, 15, 7)).toBeNull(); expect(roomAt({ squares: new Uint8Array(COLS * ROWS).fill(KINDS.indexOf('floor')) }, 40, 10)).toBeNull();
    const lit = relief(level.squares, theme, { room }), plain = relief(level.squares, theme); expect(lit.attributes.position.array).toEqual(plain.attributes.position.array); expect(lit.attributes.color.array).not.toEqual(plain.attributes.color.array);
  });
  it('rolls a snake between two places', () => { const g = snake([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.3, -1, 0), new THREE.Vector3(1, -3, 0.2)], { colors: [0xff0000, 0x00ff00] }); g.computeBoundingBox(); expect(g.boundingBox.min.y).toBeLessThan(-2.9); expect([...g.attributes.normal.array].every(Number.isFinite)).toBe(true); });
});
