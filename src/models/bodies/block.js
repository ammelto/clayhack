// The giant block of clay that the dungeon is carved from (view/tower.js), cut open at the front. The clay lies in layers, a
// colour for each part of the dungeon. Every level is a hollow dug in from the cut, no wider or deeper than what the hero has
// seen of it, and its rooms and hallways are scooped out of the floor of that hollow. What nobody has seen is solid clay.
//
// A level is WIDE by DEEP, as in relief.js, with its middle at x = 0, z = 0. Its floor is at y = 0 and the cut is at z = FRONT.
import * as THREE from 'three';
import { noise3 } from 'claymation/kit';
import { KINDS, extent } from '../../game/atlas.js';
import { COLS, ROWS } from '../../protocol.js';
import { COLOR, DEEP, SQUARE, WIDE, dough, place, sample } from './relief.js';

export const STOREY = 2.1, HIGH = 1.2, WING = WIDE + 0.9, FRONT = DEEP / 2 + 0.2, BACK = -3.4, SILL = 0.3, LOW = 0.6;      // SILL: how far a hollow's edge goes below its floor. LOW: how far below its floor the clay of a level starts
const ROOF = 1, ROUND = 0.26, STEP = 0.14, FINE = 0.085, WALL = KINDS.indexOf('wall');      // ROOF: the clay between the first level and the grass
const CUT = { wall: 0.045, floor: -0.115, hall: -0.09, door: -0.02, doorway: -0.1, water: -0.15, lava: -0.15, ice: -0.1, tree: 0.08, bars: 0.02, bridge: -0.06, air: -0.1, cloud: -0.05, trap: -0.15 };
export const EARTH = new THREE.Color(0xa9714a);      // there is some of it in all the clay of the block
export const cutOf = (kind) => (kind === 'none' ? 0 : CUT[kind] ?? CUT.floor);
// Where a square is on a carved floor. It is flatter than dough.
export const spot = (x, y) => { const [px, pz, sag] = place(x, y); return [px, pz, sag * 0.25]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

// How big the block is for floors that stand at col, row: always a good lump, with clay left under the lowest of them.
export function blockOf(floors) {
  const cols = [0, ...floors.map((f) => f.col)], rows = floors.map((f) => f.row), row0 = rows.length ? Math.min(...rows) : 1, row1 = Math.max(row0 + 3, ...rows.map((r) => r + 1)), col0 = Math.min(...cols), col1 = Math.max(...cols);
  return { col0, col1, row0, row1, x0: (col0 - 0.5) * WING, x1: (col1 + 0.5) * WING, y0: -row1 * STOREY - LOW, y1: -row0 * STOREY + HIGH + ROOF, z0: BACK, z1: FRONT };
}
export const cellOf = (b, x, y) => [clamp(Math.floor(x / WING + 0.5), b.col0, b.col1), clamp(Math.floor((STOREY - LOW - y) / STOREY), b.row0, b.row1)];

// The colour of the clay at a place: pressed layers, not quite level, with a pale seam where one meets the next.
// tone(col, row) is a THREE.Color. The colour is put in `out`.
export const strata = (b, tone) => (x, y, z, out) => {
  const wy = y + 0.2 * noise3(x * 0.33, 1, z * 0.4, 21) + 0.03 * noise3(x * 1.1, 2, z * 1.1, 22), wx = x + 0.42 * noise3(3, y * 0.7, z * 0.6, 23) + 0.12 * noise3(5, y * 2.3, z * 2, 26), [c, r] = cellOf(b, wx, wy);
  // How far it is to the clay above or below, and to the clay beside it. Two colours smear into each other where they meet.
  const v = (STOREY - LOW - wy) / STOREY - r, h = wx / WING + 0.5 - c, up = STOREY * Math.min(v, 1 - v), by = WING * Math.min(h, 1 - h), near = (d) => 0.5 * soft(1 - d / 0.1);
  out.copy(tone(c, r)); if (by < 0.1) out.lerp(tone(clamp(c + (h < 0.5 ? -1 : 1), b.col0, b.col1), r), near(by)); if (up < 0.1) out.lerp(tone(c, clamp(r + (v < 0.5 ? -1 : 1), b.row0, b.row1)), near(up));
  const last = (r === b.row0 && v < 0.5) || (r === b.row1 && v > 0.5); return out.multiplyScalar(1 + 0.05 * Math.sin(wy * 9 + 2 * noise3(x * 0.5, y, z * 0.5, 24)) + 0.05 * noise3(x * 0.8, y * 1.6, z * 0.8, 25)).lerp(CREAM, last ? 0 : 0.42 * soft(1 - up / 0.13));
};
const CREAM = new THREE.Color(0xf3dfc0);

// The outside of the block. `raw` is a place on one of its flat faces, or past the edge of one; out comes the place on the clay.
export function crust(b, x, y, z) {
  const ix = clamp(x, b.x0 + ROUND, b.x1 - ROUND), iy = clamp(y, b.y0 + ROUND, b.y1 - ROUND), iz = clamp(z, b.z0 + ROUND, b.z1 - ROUND), dx = x - ix, dy = y - iy, dz = z - iz, l = Math.hypot(dx, dy, dz) || 1, r = ROUND + 0.035 * noise3(x * 0.9, y * 0.9, z * 0.9, 31) + 0.012 * noise3(x * 3, y * 3, z * 3, 32);
  return [ix + (dx / l) * r, iy + (dy / l) * r, iz + (dz / l) * r];
}

// A sheet of clay: at(i, j) is where each of its (w + 1) by (h + 1) corners is. It is asked for one more on every side, so that
// sheets laid edge to edge are shaded as one. i goes right and j goes up when it is seen from outside.
// tint(x, y, z, colour, i, j) colours it. keep(i, j) says whether to make a square at all.
function sheet(w, h, at, tint, { keep = null, loop = false, move = null } = {}) {
  const W = w + 3, P = new Float32Array(W * (h + 3) * 3), pos = [], nor = [], col = [], index = [], c = new THREE.Color(), id = (i, j) => (j + 1) * W + i + 1;
  for (let j = -1; j <= h + 1; j++) for (let i = -1; i <= w + 1; i++) P.set(at(loop ? (i + w) % w : i, j), id(i, j) * 3);
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) {
    const a = id(i + 1, j) * 3, b = id(i - 1, j) * 3, d = id(i, j + 1) * 3, e = id(i, j - 1) * 3, o = id(i, j) * 3, ux = P[a] - P[b], uy = P[a + 1] - P[b + 1], uz = P[a + 2] - P[b + 2], vx = P[d] - P[e], vy = P[d + 1] - P[e + 1], vz = P[d + 2] - P[e + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1e-9;      // where a sheet closes to a point there is no telling which way it faces: as the row before it
    const p = [P[o], P[o + 1], P[o + 2]]; tint(...p, c, i, j); if (move) move(p); pos.push(...p); if (j && l < 1e-7) nor.push(...nor.slice(-3 * (w + 1), -3 * w || undefined)); else nor.push(nx / l, ny / l, nz / l); col.push(c.r, c.g, c.b); if (i < w && j < h && (!keep || keep(i, j))) { const q = j * (w + 1) + i; index.push(q, q + 1, q + w + 2, q, q + w + 2, q + w + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeBoundingSphere(); return g;
}

// ---- hollows ----
// How far a level has been dug out: { l, r, back }, from what has been seen of it. null when nothing has.
// `least`: how wide it must be whatever was seen, for things to stand in its mouth.
export const hollowOf = (level, least = 0) => dig(extent(level), least);
function dig(e, least) {
  const most = WING / 2 - 0.3; if (!e && !least) return null; let mid = e ? ((e.x0 + e.x1 - COLS + 1) / 2) * SQUARE : 0, half = e ? Math.max(0.8, ((e.x1 - e.x0 + 1) / 2) * SQUARE + 0.24) : 0.8;
  if (least / 2 > half) { half = Math.min(least / 2, most); mid = clamp(mid, Math.min(most - half, half - most + 0.95), most - half); }      // further from the left, where the number of the level is
  if (!e) return { l: mid - half, r: mid + half, back: FRONT - 1.4 };
  return { l: Math.max(-most, mid - half), r: Math.min(most, mid + half), back: Math.max(-DEEP / 2 - 0.25, Math.min(FRONT - 0.9, (e.y0 - (ROWS - 1) / 2) * SQUARE - 0.3)) };
}
// One layer cut out of the block, for the map in the corner: { b, hollow, tint }, with the level at row 0. It is sliced open just above
// the level, so that all of it is seen from above, along the pale seam it had with the layer over it, and there is some of the one below. It is no wider than it must
// be. What has been seen counts a few squares at a time, or it would be a new piece at every step. tone is the colour of its clay.
const RIM = 0.46, FOOT = 1.35, LEAST = 5, TUCK = 0.17;      // TUCK: how far below the floor the cut face ends, behind the edge that rolls over it
export function segmentOf(level, tone) {
  const e = extent(level), down = (v) => Math.max(0, Math.floor(v / 4) * 4), up = (v, all) => Math.min(all - 1, Math.ceil(v / 4) * 4), hollow = { ...dig(e && { x0: down(e.x0), y0: down(e.y0), x1: up(e.x1, COLS), y1: up(e.y1, ROWS) }, e ? 0 : 2), open: true };
  const mid = (hollow.l + hollow.r) / 2, half = Math.max(LEAST / 2, (hollow.r - hollow.l) / 2 + 0.4), b = { col0: 0, col1: 0, row0: 0, row1: 0, x0: mid - half, x1: mid + half, y0: -FOOT, y1: RIM, z0: hollow.back - 0.42, z1: FRONT }, layers = strata({ ...b, row0: -1, row1: 1 }, () => tone);
  return { b, hollow, tint: (x, y, z, out) => layers(x, y, z, out).lerp(CREAM, 0.34 * soft((y - RIM + 0.17) / 0.12)) };
}
// The top of such a piece: the cut all round the hollow, and the walls down to its floor.
export function brim(b, tint, { l, r, back }) {
  const w = Math.round((b.x1 - b.x0) / 0.05), h = Math.round((b.z1 - b.z0) / 0.05), rad = 0.3, half = (r - l) / 2 - rad, edge = 0.1;
  const into = (x, z) => { const qx = Math.abs(x - (l + r) / 2) - half, qz = back + rad - z; return rad - Math.min(Math.max(qx, qz), 0) - Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + 0.03 * noise3(x * 1.3, 0, z * 1.3, 42); };      // how far inside the hollow a place is
  // The first row hangs down behind the cut face, and closes what is left open beside its mouth.
  return sheet(w, h + 1, (i, j) => { const x = b.x0 + ((b.x1 - b.x0) * i) / w, z = b.z1 - ((b.z1 - b.z0) * Math.max(0, j - 1)) / h, p = crust(b, x, b.y1, z), k = soft(into(x, z) / edge); return [p[0] + (x - p[0]) * k, j <= 0 ? -SILL - 0.1 : p[1] + (-TUCK - 0.04 - p[1]) * k, p[2] + (z - p[2]) * k - (j <= 0 ? 0.03 : 0)]; }, (x, y, z, c) => { tint(x, y, z, c); c.multiplyScalar(0.78 + 0.26 * soft((y + 0.1) / RIM)); });
}
// The shape of its mouth: points round it, each with the way out of it. Then how far a place is outside that shape.
const CORNERS = [0.12, 0.12, 0.42, 0.42];      // bottom left, bottom right, top right, top left
function mouth({ l, r }) {
  const out = [], line = (x0, y0, x1, y1, nx, ny) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.14)); for (let i = 0; i < n; i++) out.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, nx, ny]); };
  const bend = (x, y, rad, from) => { const n = Math.ceil(rad * 14); for (let i = 0; i < n; i++) { const a = from + (i / n) * Math.PI / 2; out.push([x + rad * Math.cos(a), y + rad * Math.sin(a), Math.cos(a), Math.sin(a)]); } }, [a, b, c, d] = CORNERS, q = Math.PI / 2;
  line(l + a, -SILL, r - b, -SILL, 0, -1); bend(r - b, -SILL + b, b, -q); line(r, -SILL + b, r, HIGH - c, 1, 0); bend(r - c, HIGH - c, c, 0); line(r - c, HIGH, l + d, HIGH, 0, 1); bend(l + d, HIGH - d, d, q); line(l, HIGH - d, l, -SILL + a, -1, 0); bend(l + a, -SILL + a, a, 2 * q); return out;
}
// open: it has no top, and there is no lip round it to hide where it ends.
function outside({ l, r, open }, x, y) {
  const high = open ? 99 : HIGH, sill = open ? TUCK : SILL, right = x > (l + r) / 2, up = y > (high - sill) / 2, rad = CORNERS[up ? (right ? 2 : 3) : right ? 1 : 0], qx = Math.abs(x - (l + r) / 2) - (r - l) / 2 + rad, qy = Math.abs(y - (high - sill) / 2) - (high + sill) / 2 + rad; return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - rad;
}
const faceAt = (b, x, y) => crust(b, x, y, b.z1);

// The cut face of the block at one place in it, with the mouth of a hollow left open. `thumb` presses a thumb into clay that
// nobody has carved. These are in the block's own measure, not a level's.
export function face(b, col, row, tint, { hollow = null, thumb = false } = {}) {
  const x0 = col === b.col0 ? b.x0 : (col - 0.5) * WING, x1 = col === b.col1 ? b.x1 : (col + 0.5) * WING, y0 = row === b.row1 ? b.y0 : -row * STOREY - LOW, y1 = row === b.row0 ? b.y1 : (1 - row) * STOREY - LOW, w = Math.round((x1 - x0) / STEP), h = Math.round((y1 - y0) / FINE), cx = col * WING, cy = -row * STOREY, dx = (x1 - x0) / w, dy = (y1 - y0) / h, d = (i, j) => outside(hollow, x0 + i * dx - cx, y0 + j * dy - cy);
  const press = (x, y) => (thumb ? 0.2 * Math.exp(-(((x - cx) / 0.42) ** 2 + ((y - cy - 0.45) / 0.3) ** 4)) : 0);
  return sheet(w, h, (i, j) => { const x = x0 + i * dx, y = y0 + j * dy, p = faceAt(b, x, y); p[2] -= press(x, y); return p; }, (x, y, z, c) => { tint(x, y, z, c); if (thumb) c.multiplyScalar(1 - 1.1 * press(x, y)); }, hollow ? {
    keep: (i, j) => Math.max(d(i, j), d(i + 1, j), d(i, j + 1), d(i + 1, j + 1)) > 0,
    // The corners that would hang over the mouth are drawn back to its edge.
    move: (p) => { const x = p[0] - cx, y = p[1] - cy, v = outside(hollow, x, y); if (v >= 0) return; const e = 0.01, gx = outside(hollow, x + e, y) - v, gy = outside(hollow, x, y + e) - v, l = Math.hypot(gx, gy) || 1; if (v > -2 * STEP) { p[0] -= (gx / l) * v; p[1] -= (gy / l) * v; } },
  } : {});
}

// The inside of a hollow: a soft lip round its mouth, its walls and its back.
export function hollowed(b, col, row, tint, hollow) {
  const ring = mouth(hollow), cx = col * WING, cy = -row * STOREY, { l, r, back } = hollow, mid = (HIGH - SILL) / 2, half = Math.min(mid + SILL, (r - l) / 2), walls = []; for (let z = FRONT - 0.12; z > back + 0.3; z -= 0.24) walls.push([0, z]);
  // How far out of the shape, and how deep. After those, the back closes towards its middle.
  const steps = [[0.09, null, -0.02], [0.075, null, 0.035], [0.035, null, 0.055], [0, null, 0.03], ...walls, [-0.02, back + 0.1], [-0.09, back + 0.02]], shut = [0.35, 0.7, 1], n = steps.length;
  return sheet(ring.length, n + shut.length - 1, (i, j) => {
    const [x, y, nx, ny] = ring[i % ring.length]; if (j >= n) { const t = shut[Math.min(shut.length - 1, j - n)], sx = clamp(x, l + half, r - half), px = x - 0.09 * nx, py = y - 0.09 * ny, qx = px + (sx - px) * t, qy = py + (mid - py) * t; return [qx, qy, back + 0.03 * noise3((qx + cx) * 1.5, (qy + cy) * 1.5, 0, 41)]; }
    const [out, z, proud] = steps[Math.max(0, j)], rough = z === null ? 0 : 0.03 * noise3((x + cx) * 1.3, (y + cy) * 1.3, z * 1.3, 42); return [x + nx * (out + rough), y + ny * (out + rough), z ?? faceAt(b, x + cx, y + cy)[2] + proud - (j < 0 ? 0.05 : 0)];
  }, (x, y, z, c) => { tint(x + cx, y + cy, FRONT, c); const into = soft((FRONT - z) / (FRONT - back)); c.multiplyScalar((1.06 - 0.3 * into) * (y > HIGH - 0.2 && z < FRONT - 0.05 ? 0.9 : 1)); }, { loop: true });
}
// The clay that was in the mouth of a hollow before it was dug: it sits flush with the cut, and comes out in one piece.
export function plug(b, col, row, tint, hollow) {
  const ring = mouth(hollow), cx = col * WING, cy = -row * STOREY, { l, r } = hollow, mid = (HIGH - SILL) / 2, half = Math.min(mid + SILL, (r - l) / 2), ts = [-0.02, 0.12, 0.4, 0.75, 1];
  return sheet(ring.length, ts.length, (i, j) => { const [x, y, nx, ny] = ring[i % ring.length]; if (j <= 0) return [x + nx * 0.1, y + ny * 0.1, FRONT - 0.35 + j * 0.1]; const t = ts[Math.min(ts.length, j) - 1], sx = clamp(x, l + half, r - half), px = x + nx * 0.1 * (1 - t) + (sx - x) * t, py = y + ny * 0.1 * (1 - t) + (mid - y) * t; return [px, py, faceAt(b, px + cx, py + cy)[2] + 0.06]; }, (x, y, z, c) => tint(x + cx, y + cy, FRONT, c), { loop: true });
}

// The floor of a hollow, with everything the hero has seen scooped out of it, and an edge that rolls over the front.
export function carved(squares, theme, hollow, { fine = true, room: lit = null } = {}) {
  const n = fine ? 3 : 2, square = (v, all) => v / SQUARE + (all - 1) / 2, x0 = Math.floor(square(hollow.l - 0.2, COLS)) + 1, y0 = Math.floor(square(hollow.back - 0.2, ROWS)) + 1, w = Math.ceil((square(hollow.r + 0.2, COLS) - x0 + 2) * n), h = Math.ceil((ROWS - y0 + 1) * n), { deep, kind, glow, X, Y } = sample(squares, { x0, y0, w, h, n, lit });
  const tub = dough(theme), pale = new THREE.Color(0xfff3dc), rock = tub.wall.clone().lerp(EARTH, 0.32).multiplyScalar(0.93), wall = tub.wall.clone().lerp(pale, 0.4), floor = tub.floor.clone().lerp(pale, 0.28), tones = KINDS.map((k) => (k === 'wall' ? wall : k === 'hall' ? tub.hall.clone().lerp(pale, 0.2) : COLOR[k] ? new THREE.Color(COLOR[k]) : floor)), gold = [new THREE.Color(0xffe68a), new THREE.Color(0xffce3a)], cuts = KINDS.map(cutOf);
  const rough = new Float32Array(w * h), high = new Float32Array(w * h); for (let o = 0; o < w * h; o++) if (deep[o] > 0) rough[o] = cuts[kind[o]] * soft(deep[o] * 2.6 + 0.2);
  // A thumb goes over it once, so that no edge is sharp.
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, m = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const p = i + a, q = j + b; if (p < 0 || q < 0 || p >= w || q >= h) continue; const v = a || b ? (a && b ? 0.35 : 0.6) : 2.4; s += v * rough[q * w + p]; m += v; } high[j * w + i] = s / m; }
  // Rows go from the front to the back, so that the sheet faces up. The first few are the edge.
  const EDGE = [[-0.02, -SILL - 0.02], [0.06, -0.19], [0.085, -0.1], [0.055, -0.03], [-0.02, 0]], e = EDGE.length;
  return sheet(w - 1, h + e - 1, (i, j) => {
    const a = clamp(i, 0, w - 1), over = (i - a) / n, r = h - 1 - (Math.min(j, h + e - 1) - e), [px, pz, sag] = spot(X(a) + over, Y(clamp(r, 0, h - 1))); if (j < e) { const [out, y] = EDGE[Math.max(0, j)], in_ = soft((Math.min(px - hollow.l, hollow.r - px) - 0.02) / 0.16); return [px, y + (j === e - 1 ? sag * 0.5 : 0) - (j < 0 ? 0.1 : 0), FRONT + out * in_ - 0.17 * (1 - in_) + 0.02 * noise3(px * 2, 0, 5, 43)]; }
    return [px, high[r * w + a] + sag + 0.012 * noise3(px * 4, pz * 4, 1, 44), Math.min(pz, FRONT - 0.19) - (j > h + e - 1 ? 0.03 : 0)];
  }, (x, y, z, c, i, j) => {
    const r = h - 1 - (j - e), o = r * w + i; if (j < e || !(deep[o] > 0.12)) c.copy(rock); else c.copy(glow[o] ? (kind[o] === WALL ? gold[0] : KINDS[kind[o]] === 'floor' || KINDS[kind[o]] === 'doorway' ? gold[1] : tones[kind[o]]) : tones[kind[o]]); c.multiplyScalar(1 + 0.09 * noise3(x * 5, z * 5, 2, theme.seed));
  });
}

// ---- ways through ----
// A stairway scored into the cut, from one place on it down to another: down, along between two levels, and down again.
// `lane` is how far below the start it runs along.
export function way(b, from, to, { lane = 0.16, wide = 0.08, tint, dark = 0.34 }) {
  const mid = Math.max(to.y + 0.06, from.y - lane), dx = to.x - from.x, turn = Math.min(0.16, Math.abs(dx) / 2, from.y - mid, mid - to.y), pts = [], s = Math.sign(dx), go = (x, y) => pts.push([x, y]);
  go(from.x, from.y); if (Math.abs(dx) < 0.05) go(to.x, to.y); else { const bend = (ax, ay, bx, by, cx, cy) => { for (let i = 0; i <= 5; i++) { const t = i / 5; go((1 - t) ** 2 * ax + 2 * t * (1 - t) * bx + t * t * cx, (1 - t) ** 2 * ay + 2 * t * (1 - t) * by + t * t * cy); } }; bend(from.x, mid + turn, from.x, mid, from.x + s * turn, mid); bend(to.x - s * turn, mid, to.x, mid, to.x, mid - turn); go(to.x, to.y); }
  const far = [0]; for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const long = far.at(-1), n = Math.max(4, Math.ceil(long / 0.035));
  const at = (d) => { let k = 1; while (k < pts.length - 1 && far[k] < d) k++; const t = clamp((d - far[k - 1]) / (far[k] - far[k - 1] || 1), 0, 1), [ax, ay] = pts[k - 1], [bx, by] = pts[k]; return [ax + (bx - ax) * t, ay + (by - ay) * t + 0.025 * noise3((ax + (bx - ax) * t) * 1.4, by, 3, 51)]; };
  // Across it: a lip on either side, and the dark between them, crossed by its steps.
  const ACROSS = [[-1.75, -0.03, 1], [-1.4, 0.04, 1.08], [-1, 0.045, 1.04], [-0.8, 0.018, dark], [0, 0.012, dark], [0.8, 0.018, dark], [1, 0.045, 1.04], [1.4, 0.04, 1.08], [1.75, -0.03, 1]];
  return sheet(ACROSS.length - 1, n, (i, j) => {
    const d = (j / n) * long, [x, y] = at(d), [ax, ay] = at(Math.max(0, d - 0.04)), [bx, by] = at(Math.min(long, d + 0.04)), l = Math.hypot(bx - ax, by - ay) || 1, [v, proud] = ACROSS[clamp(i, 0, ACROSS.length - 1)], out = (v + (i < 0 ? -0.3 : i >= ACROSS.length ? 0.3 : 0)) * wide * (1 + 0.12 * noise3(d * 3, v, 1, 52)), px = x + (-(by - ay) / l) * -out, py = y + ((bx - ax) / l) * -out; return [px, py, faceAt(b, px, py)[2] + proud];
  }, (x, y, z, c, i, j) => { tint(x, y, z, c); const v = ACROSS[i][2]; c.multiplyScalar(v === dark && j % 4 < 2 ? dark + 0.24 : v); });
}

// ---- the outside ----
// The two sides of the block. The back is never seen.
export function side(b, s, tint) {
  const w = Math.round((b.z1 - b.z0) / 0.18), h = Math.round((b.y1 - b.y0) / 0.18), x = s > 0 ? b.x1 : b.x0; return sheet(w, h, (i, j) => crust(b, x, b.y0 + ((b.y1 - b.y0) * j) / h, s > 0 ? b.z1 - ((b.z1 - b.z0) * i) / w : b.z0 + ((b.z1 - b.z0) * i) / w), tint);
}
// The top of a piece that has no grass on it.
export function lid(b, tint) { const w = Math.round((b.x1 - b.x0) / 0.2), h = Math.round((b.z1 - b.z0) / 0.2); return sheet(w, h, (i, j) => crust(b, b.x0 + ((b.x1 - b.x0) * i) / w, b.y1, b.z1 - ((b.z1 - b.z0) * j) / h), tint); }
// The clay that is squeezed out where two stacks are pressed together, up the front of the block at `x`. swell(y) is how much of it there is: 0 is flat.
export function ridge(b, x, y0, y1, tint, swell) {
  const n = Math.max(2, Math.round((y1 - y0) / 0.09)), w = 8;
  return sheet(w, n, (i, j) => { const y = y0 + ((y1 - y0) * j) / n, a = Math.PI * (1 - i / w), r = swell(y) * (0.23 + 0.09 * noise3(x, y * 1.9, 1, 81) + 0.03 * noise3(x, y * 6, 2, 82)), px = x + 0.05 * noise3(x, y * 1.1, 3, 83) + Math.cos(a) * (0.03 + r); return [px, y, faceAt(b, px, y)[2] - 0.045 + Math.sin(a) * r * 1.25]; }, tint);
}
// The grass on top, which hangs over every edge in tongues.
const BLUE = new THREE.Color(0x4f9fe0), FOAM = new THREE.Color(0xd6eefb), SAND = new THREE.Color(0xe6c88c), ROLL = 0.2, LIP = 0.08, HANG = 6;
export function turf(b, land) {
  const w = Math.round((b.x1 - b.x0) / 0.08), h = Math.round((b.z1 - b.z0) / 0.08), [one, two] = land.look.grass.map((c) => new THREE.Color(c)), deep = one.clone().multiplyScalar(0.8), px = (i) => b.x0 + LIP + ((b.x1 - b.x0 - 2 * LIP) * clamp(i, 0, w)) / w, pz = (k) => b.z1 - LIP - ((b.z1 - b.z0 - 2 * LIP) * clamp(k, 0, h)) / h;
  return sheet(w + 2 * HANG, h + 2 * HANG, (i, j) => {
    i -= HANG; j -= HANG; const x = px(i), z = pz(j), ox = i < 0 ? i : i > w ? i - w : 0, oz = j < 0 ? -j : j > h ? h - j : 0, y = b.y1 + land.height(x, z), most = Math.max(Math.abs(ox), Math.abs(oz)); if (!most) return [x, y, z];
    const run = x * 1.0 + z * 0.9, long = 0.36 + 0.13 * Math.sin(run * 3.6 + Math.sin(run * 1.3)) + 0.07 * noise3(x * 2, z * 2, 0, 61), d = (Math.min(most, HANG) / HANG) * long, a = Math.min(Math.PI / 2, d / ROLL), out = ROLL * Math.sin(a) - (most >= HANG ? 0.1 : 0), l = Math.hypot(ox, oz); return [x + (ox / l) * out, y - ROLL * (1 - Math.cos(a)) - Math.max(0, d - (ROLL * Math.PI) / 2), z + (oz / l) * out];
  }, (x, y, z, c, i, j) => {
    const hang = i < HANG || j < HANG || i > w + HANG || j > h + HANG, tile = (Math.floor(x / 0.5) + Math.floor(z / 0.5)) & 1; c.copy(tile ? one : two).multiplyScalar(1 + 0.06 * noise3(x * 1.5, z * 1.5, 2, 62) + 0.12 * Math.max(0, y - b.y1)); if (hang) c.lerp(deep, 0.6);
    const ex = clamp(x, b.x0 + LIP, b.x1 - LIP), ez = clamp(z, b.z0 + LIP, b.z1 - LIP), path = land.trod(ex, ez), wet = land.wet(ex, ez); if (path < 0.04) c.lerp(SAND, soft((0.04 - path) / 0.08) * (hang ? 0.5 : 1)); if (wet < 0.05) c.lerp(BLUE, soft((0.05 - wet) / 0.07));
  });
}
// Where the stream goes over the side, and all the way down.
// `foot`: this is where it ends.
export function falls(b, land, foot = true) {
  const x = land.flow > 0 ? b.x1 : b.x0, z = land.streamAt(x), s = land.flow, top = b.y1 - 0.06, n = Math.ceil((top - b.y0) / 0.12), w = 6;
  return sheet(w, n, (i, j) => {
    const v = i / w - 0.5, y = b.y0 + (Math.max(0, j) / n) * (top - b.y0), wide = 0.34 + 0.06 * noise3(y * 0.8, 1, 1, 71) + (foot ? 0.22 * soft(1 - (y - b.y0) / 0.6) : 0), pz = z - s * v * wide + 0.04 * noise3(y * 0.5, 2, 2, 72), out = 0.02 + 0.07 * Math.cos(v * Math.PI) + 0.1 * soft((y - top + 0.75) / 0.35) - (j >= n ? 0.12 : 0);
    return [crust(b, x, clamp(y, b.y0 + ROUND, b.y1 - ROUND), pz)[0] + s * out, y, pz];
  }, (px, y, pz, c, i) => c.copy(BLUE).lerp(FOAM, clamp(0.12 + 0.55 * noise3(i * 1.7, y * 0.9, 1, 73) + (foot ? 0.5 * soft(1 - (y - b.y0) / 0.35) : 0), 0, 0.8)));
}
