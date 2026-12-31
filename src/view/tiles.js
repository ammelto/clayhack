// The tiles of a floor, for the small slabs (tablet.js): the ones the level itself is laid with (models/form/floor.js, themes.js), each on the same square, turned
// the same way and with the same pattern pressed into it. Only the top of each is made, out of a few points. No page is needed: cutter.js uses this in workers.
import * as THREE from 'three';
import { KINDS } from '../game/atlas.js';
import { marked } from '../models/bodies/marks.js';
import { floorOf, underOf } from '../models/form/floor.js';
import { COLS } from '../protocol.js';
import { hash, markFor } from './themes.js';

export const BED = -0.13;      // how deep the clay is under them, which shows between them
const TOP = 0.25, SKIRT = -0.16, MORTAR = 0.5, VARIANTS = 3;
// How a kind of place is laid. Whatever flows, or is nothing but air, has no tiles.
const LAID = KINDS.map((k) => (/none|wall|water|lava|air|cloud/.test(k) ? null : /hall|bridge/.test(k) ? 'hall' : k === 'ice' ? 'ice' : 'floor'));
export const isTiled = (k) => !!LAID[k];
const box = (x, z, h, r) => { const a = Math.abs(x) - h + r, b = Math.abs(z) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - r; };
const PLAIN = { hall: { half: 0.46, top: 0.22 }, ice: { half: 0.49, top: 0.24 } };
const plain = ({ half, top }) => ({ f: (x, y, z) => Math.max(box(x, z, half, 0.09), y - top), paint: null });

const cut = new Map();
// One tile, `m` pieces each way: how high each of its points is, and its colour. The outermost row goes down between the tiles.
function tile(name, mark, accent, v, base, m) {
  const key = `${name} ${mark} ${accent} ${v} ${base} ${m}`, had = cut.get(key); if (had) return had; if (cut.size > 400) cut.clear();
  const own = PLAIN[name] ? plain(PLAIN[name]) : floorOf(name, v), under = PLAIN[name] ? own : floorOf(underOf(name, mark), v), it = mark ? marked({ THREE }, under.f, base, mark, accent, v, name) : own, at = (i) => (i === 0 ? -0.5 : i === m ? 0.5 : -0.468 + (0.936 * (i - 1)) / (m - 2));
  const N = (m + 1) ** 2, pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), col = new Float32Array(N * 3), c = new THREE.Color(), high = (x, z) => { let a = 0, b = 0.34; if (it.f(x, a, z) > 0) return SKIRT; for (let k = 0; k < 11; k++) { const y = (a + b) / 2; if (it.f(x, y, z) > 0) b = y; else a = y; } return Math.max(SKIRT, a - TOP); };
  for (let j = 0, i = 0; j <= m; j++) for (let k = 0; k <= m; k++, i++) {
    const x = at(k), z = at(j), edge = k === 0 || j === 0 || k === m || j === m, y = edge ? SKIRT : high(x, z); pos.set([x, y, z], i * 3); c.set(base);
    if (mark) c.set(it.paint(x, Math.max(0.2, y + TOP), z)); else if (it.paint) { const [r, g, b] = it.paint(x, TOP, z); c.setRGB(c.r * r, c.g * g, c.b * b); }
    c.multiplyScalar(1 - MORTAR * Math.min(1, Math.max(0, -y - 0.012) / 0.09)); col.set([c.r, c.g, c.b], i * 3);
  }
  const id = (k, j) => (Math.min(m, Math.max(0, j)) * (m + 1) + Math.min(m, Math.max(0, k))) * 3; for (let j = 0, i = 0; j <= m; j++) for (let k = 0; k <= m; k++, i++) {
    const a = id(k + 1, j), b = id(k - 1, j), d = id(k, j + 1), e = id(k, j - 1), nx = -(pos[a + 1] - pos[b + 1]) / (pos[a] - pos[b]), nz = -(pos[d + 1] - pos[e + 1]) / (pos[d + 2] - pos[e + 2]), l = Math.hypot(nx, 1, nz); nor.set([nx / l, 1 / l, nz / l], i * 3);
  }
  const out = { pos, nor, col }; cut.set(key, out); return out;
}

// Adds a tile to `g` for every square that has one. where(x, y) is the middle of a square, size how wide that is, and colour(i) what clay it is of (a hex number).
export function lay(g, squares, theme, m, { where, size, colour }) {
  const todo = []; squares.forEach((k, i) => { if (LAID[k]) todo.push(i); }); if (!todo.length) return g;
  const N = (m + 1) ** 2, old = g.attributes, n0 = old.position.count, all = ['position', 'normal', 'color'].map((k) => { const a = new Float32Array((n0 + todo.length * N) * 3); a.set(old[k].array); return a; }), [P, A, C] = all, was = g.index.array, index = new Uint32Array(was.length + todo.length * m * m * 6); index.set(was); let q = was.length;
  todo.forEach((i, t) => {
    const x = i % COLS, y = (i - x) / COLS, kind = LAID[squares[i]], mark = kind === 'floor' ? markFor(x, y, theme) : null, { pos, nor, col } = tile(kind === 'floor' ? theme.floors : kind, mark, mark ? theme.accent : 0, Math.floor(hash(x, y, 1) * VARIANTS), colour(i), m);
    const [X, Z] = where(x, y), turn = Math.floor(hash(x, y, 3) * 4), c = [1, 0, -1, 0][turn], s = [0, 1, 0, -1][turn], tone = 0.92 + 0.12 * hash(x, y, 7), o = n0 + t * N;
    for (let k = 0; k < N; k++) { const a = k * 3, b = (o + k) * 3; P[b] = X + (pos[a] * c + pos[a + 2] * s) * size; P[b + 1] = pos[a + 1] * size; P[b + 2] = Z + (pos[a + 2] * c - pos[a] * s) * size; A[b] = nor[a] * c + nor[a + 2] * s; A[b + 1] = nor[a + 1]; A[b + 2] = nor[a + 2] * c - nor[a] * s; C[b] = col[a] * tone; C[b + 1] = col[a + 1] * tone; C[b + 2] = col[a + 2] * tone; }
    for (let j = 0; j < m; j++) for (let k = 0; k < m; k++) { const a = o + j * (m + 1) + k; index[q++] = a; index[q++] = a + m + 1; index[q++] = a + 1; index[q++] = a + 1; index[q++] = a + m + 1; index[q++] = a + m + 2; }
  });
  ['position', 'normal', 'color'].forEach((k, i) => g.setAttribute(k, new THREE.BufferAttribute(all[i], 3))); g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
}
