// A level as a child would make it out of dough: every room is a dish with its walls pinched up, every hallway is a rolled
// snake squashed on between them, and where nobody has been there is nothing at all. The outline is found on a grid of
// samples, a few to a square, and the dough is a top and an underside that meet along it.
// One square of the map is SQUARE wide. A floor is at about y = 0, and the middle of the map is at x = 0, z = 0.
import * as THREE from 'three';
import { noise3 } from 'claymation/kit';
import { KINDS } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';

export const SQUARE = 0.1, WIDE = COLS * SQUARE, DEEP = ROWS * SQUARE, THICK = 0.1;
const HEIGHT = { wall: 1.45, floor: 0, hall: 0.35, door: 0.7, doorway: 0.12, water: -0.3, lava: -0.3, ice: 0.05, tree: 1.3, bars: 0.7, bridge: 0.15, air: -0.1, cloud: 0.5, trap: -0.45 };      // in squares
const COLOR = { door: 0xb4733a, doorway: 0xb4733a, water: 0x4f97d6, lava: 0xf0702a, ice: 0xbfe6ee, tree: 0x5c9c4c, bars: 0xb8bccb, bridge: 0xb4733a, air: 0x9cc6ee, cloud: 0xeef2fa, trap: 0xc8503c };
const HALL = KINDS.indexOf('hall'), WALL = KINDS.indexOf('wall'), MID = -0.35, UNDER = -1.05, ROLL = 0.47;
export const heightOf = (kind) => (HEIGHT[kind] ?? HEIGHT.floor) * SQUARE;
// Nothing a child makes is straight or level. Everything on the map goes through here: x, z and how far it sags.
export function place(x, y) {
  const a = noise3(x * 0.13, y * 0.13, 1, 5), b = noise3(x * 0.13, y * 0.13, 7, 6), c = noise3(x * 0.07, y * 0.1, 3, 9);
  return [(x - (COLS - 1) / 2 + 0.55 * a) * SQUARE, (y - (ROWS - 1) / 2 + 0.55 * b) * SQUARE, 1.3 * c * SQUARE];
}

// The dough of a theme: brighter than the level itself, as it comes out of the tub.
export function dough(theme) {
  const bright = (c, s, l) => { const o = new THREE.Color(c), h = {}; o.getHSL(h); return o.setHSL(h.h, Math.min(0.8, h.s * 1.25 + s), Math.min(0.78, h.l + l)); };
  return { wall: bright(theme.wall, 0.1, 0.06), floor: bright(theme.floor, 0.06, 0.02), hall: bright(theme.floor, 0.1, -0.05).lerp(bright(theme.wall, 0.1, 0.1), 0.45) };
}

// `squares` is a level's from the atlas. `fine` has three samples to a square and is for looking at closely; otherwise there are two.
// `room` is the room the hero is in, which is made of yellow dough.
// null when there is nothing to show.
export function relief(squares, theme, { fine = true, room: lit = null } = {}) {
  let x0 = COLS, x1 = -1, y0 = ROWS, y1 = -1; squares.forEach((k, i) => { if (k) { const x = i % COLS, y = (i - x) / COLS; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }); if (x1 < 0) return null;
  const n = fine ? 3 : 2, w = (x1 - x0 + 3) * n, h = (y1 - y0 + 3) * n, at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : squares[y * COLS + x]);
  // How far inside the dough each sample is (0 is the edge), and which kind of square it belongs to.
  const deep = new Float32Array(w * h), kind = new Uint8Array(w * h), glow = new Uint8Array(w * h), X = (i) => x0 - 1.5 + (i + 0.5) / n, Y = (j) => y0 - 1.5 + (j + 0.5) / n;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = X(i), y = Y(j), fx = Math.floor(x), fy = Math.floor(y), u = x - fx, v = y - fy, cx = Math.round(x), cy = Math.round(y); let cover = 0, most = 0, best = 0;
    for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) { const k = at(fx + a, fy + b), part = (a ? u : 1 - u) * (b ? v : 1 - v); if (!k || k === HALL) continue; cover += part; if (part > most) { most = part; best = k; } }
    let near = 9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const hx = cx + a, hy = cy + b; if (at(hx, hy) !== HALL) continue; near = Math.min(near, Math.hypot(x - hx, y - hy));
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const o = (p || q) && at(hx + p, hy + q); if (!o || o === WALL || (p && q && o !== HALL)) continue; const t = Math.max(0, Math.min(1, ((x - hx) * p + (y - hy) * q) / (p * p + q * q))); near = Math.min(near, Math.hypot(x - hx - t * p, y - hy - t * q)); }
    }
    const room = (cover - 0.4) / 0.6, roll = 1 - near / ROLL, own = at(cx, cy), o = j * w + i; deep[o] = Math.max(room, roll); kind[o] = roll > room ? HALL : own && own !== HALL ? own : best; glow[o] = lit && roll <= room && (lit.has(cy * COLS + cx) || (!own && [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => lit.has((fy + b) * COLS + fx + a)))) ? 1 : 0;
  }
  const pos = [], col = [], index = [], top = new Int32Array(w * h).fill(-1), across = new Int32Array(w * h).fill(-1), down = new Int32Array(w * h).fill(-1), tub = dough(theme);
  const tones = KINDS.map((k) => tub[k] || (COLOR[k] ? new THREE.Color(COLOR[k]) : tub.floor)), highs = KINDS.map((k) => HEIGHT[k] ?? HEIGHT.floor);
  const warm = tones.map((c, i) => (KINDS[i] === 'wall' ? new THREE.Color(0xffe68a) : KINDS[i] === 'floor' || KINDS[i] === 'doorway' ? new THREE.Color(0xffce3a) : c));
  const put = (x, y, high, k, shade, on) => { const [px, pz, sag] = place(x, y), c = (on ? warm : tones)[k], s = shade * (1 + 0.1 * noise3(x * 0.5, y * 0.5, 2, theme.seed)); pos.push(px, high * SQUARE + sag, pz); col.push(c.r * s, c.g * s, c.b * s); return pos.length / 3 - 1; };
  // A square that is inside has a vertex on top and, straight after it, one underneath.
  const inside = (o, i, j) => {
    if (top[o] >= 0) return top[o]; const k = kind[o], x = X(i), y = Y(j), t = Math.min(1, deep[o] * 1.25), round = Math.sqrt(1 - (1 - t) ** 2), lump = noise3(x * 0.9, y * 0.9, 4, theme.seed);
    const high = highs[k] + (k === WALL ? 0.34 * lump : 0.1 * lump), mid = k === HALL ? -0.15 : MID, low = k === HALL ? -0.6 : UNDER; top[o] = put(x, y, mid + (high - mid) * round, k, 1, glow[o]); put(x, y, mid + (low + 0.2 * lump - mid) * round, k, 0.8, glow[o]); return top[o];
  };
  const rim = (list, o, i, j, p, i2, j2) => { if (list[o] >= 0) return list[o]; const t = Math.max(0.1, Math.min(0.9, deep[o] / (deep[o] - deep[p]))), k = deep[o] > 0 ? kind[o] : kind[p]; return (list[o] = put(X(i) + (X(i2) - X(i)) * t, Y(j) + (Y(j2) - Y(j)) * t, k === HALL ? -0.15 : MID, k, 0.94, glow[deep[o] > 0 ? o : p])); };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = j * w + i, round = [[a, i, j], [a + w, i, j + 1], [a + w + 1, i + 1, j + 1], [a + 1, i + 1, j]], first = round.findIndex(([o]) => deep[o] > 0); if (first < 0) continue; const ring = [];
    for (let e = 0; e < 4; e++) {
      const p = round[(first + e) % 4], q = round[(first + e + 1) % 4]; if (deep[p[0]] > 0) ring.push([inside(...p), 1]);
      if (deep[p[0]] > 0 !== deep[q[0]] > 0) { const [s, t] = p[0] < q[0] ? [p, q] : [q, p]; ring.push([rim(t[0] - s[0] === 1 ? across : down, ...s, ...t), 0]); }
    }
    for (let e = 1; e < ring.length - 1; e++) { const [p, q, r] = [ring[0], ring[e], ring[e + 1]]; index.push(p[0], q[0], r[0], p[0] + p[1], r[0] + r[1], q[0] + q[1]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
}

// A snake of dough rolled between two hands and pressed on at both ends. `points` are where it goes; two colours are twisted together.
export function snake(points, { radius = 0.12, colors, twist = 5, press = 1.7, seed = 1 }) {
  const curve = new THREE.CatmullRomCurve3(points), long = curve.getLength(), n = Math.max(8, Math.ceil(long / 0.11)), R = 12, f = curve.computeFrenetFrames(n), pos = [], col = [], index = [], v = new THREE.Vector3(), c = new THREE.Color(), [one, two] = colors.map((x) => new THREE.Color(x));
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), end = Math.min(t, 1 - t) * long, fat = 1 + (press - 1) * Math.exp(-((end / 0.16) ** 2)) + 0.2 * noise3(t * long * 1.5, seed, 0, 3);
    for (let k = 0; k < R; k++) {
      const a = (k / R) * Math.PI * 2, stripe = 0.5 + 0.5 * Math.tanh(2.5 * Math.sin(a * 1 + t * long * twist)), r = radius * fat * (1 + 0.1 * noise3(Math.cos(a) * 1.4 + seed, Math.sin(a) * 1.4, t * long * 3, 8) + 0.07 * stripe);
      v.copy(f.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i], Math.sin(a)).multiplyScalar(r).add(p); pos.push(v.x, v.y, v.z); c.copy(one).lerp(two, stripe); col.push(c.r, c.g, c.b);
      if (i < n) { const x = i * R + k, y = i * R + ((k + 1) % R); index.push(x, y, x + R, y, y + R, x + R); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
