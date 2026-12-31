// The floors and walls of the finished sculpture, laid with the very tiles and blocks the level had in play (models/form/floor.js, wall.js, models/bodies/marks.js). There are thousands of them, so each
// is only a few points, and what those cannot show is pressed into it as a stamp: a small picture of how much higher or lower the clay is there, and how its colour goes. The stamps lie one on another in
// one stack (worked.js draws them), and are made in the workers that cut the clay. Plain numbers only.
//
//   key: `floor/<floors>/<mark>/<accent>/<base>/<v>`, `top/<walls>/<join>/<v>` or `side/<walls>/<part>/<v>`, which is all that a stamp, or the shape under it, goes by
import * as THREE from 'three';
import { KINDS } from '../../game/atlas.js';
import { marked } from '../../models/bodies/marks.js';
import { floorOf } from '../../models/form/floor.js';
import { COPIES, joined, wall } from '../../models/form/wall.js';
import { COLS, ROWS } from '../../protocol.js';
import { SQUARE, dough } from '../tablet.js';
import { hash, markFor } from '../themes.js';

export const PALER = 0.3, STAMP = 64, DEEP = 0.2, BRIGHT = 4;      // how pale its rooms are (tablet.js), how many dots a stamp is wide, from how low to how high it goes, in squares, and the most it can lighten a colour
const M = 6, IN = 0.468, SKIRT = -0.16, MORTAR = 0.5, TALL = 0.72, CREST = 0.78, FACE = 0.5, PALE = new THREE.Color(0xfff3dc);      // pieces a side; where the last row before the edge is, and how far that hangs down
const kinds = (re) => KINDS.map((k) => re.test(k)), WALL = kinds(/^wall$/), GOES = kinds(/^(wall|door|doorway)$/), LAID = KINDS.map((k) => (/none|wall|water|lava|air|cloud/.test(k) ? null : /hall|bridge/.test(k) ? 'hall' : k === 'ice' ? 'ice' : 'floor'));
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), at = (i) => (i === 0 ? -0.5 : i === M ? 0.5 : -IN + (2 * IN * (i - 1)) / (M - 2));
const plain = (half, top) => ({ paint: null, f: (x, y, z) => { const a = Math.abs(x) - half + 0.09, b = Math.abs(z) - half + 0.09; return Math.max(Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - 0.09, y - top); } }), PLAIN = { hall: () => plain(0.46, 0.22), ice: () => plain(0.49, 0.24) };
// Where along a line the clay begins, which is somewhere between a, in it, and b, outside.
const edge = (f, a, b, n = 11) => { for (let k = 0; k < n; k++) { const m = (a + b) / 2; if (f(m) > 0) b = m; else a = m; } return a; };

// What a key stands for: high(u, v), how far the clay stands out there, and tone(u, v, high), how much more or less of each colour there is. u, v: from -0.5 to 0.5.
function formOf(key) {
  const [what, name, a, b, c, d] = key.split('/'), out = new THREE.Color(), dark = (h, deep) => 1 - MORTAR * cl((-h - 0.012) / deep);
  if (what === 'floor') {
    const v = +d, base = new THREE.Color(+c), under = !a || a === 'checker' ? (PLAIN[name]?.() || floorOf(name, v)) : floorOf('slab', v), it = a ? marked({ THREE }, under.f, +c, a, +b, v) : under;
    const ratio = ['r', 'g', 'b'].map((k) => 1 / Math.max(0.004, base[k])); return { high: (x, z) => (it.f(x, 0, z) > 0 ? SKIRT : Math.max(SKIRT, edge((y) => it.f(x, y, z), 0, 0.34) - 0.25)), tone: (x, z, h) => { const k = dark(h, 0.09); if (a) { out.set(it.paint(x, Math.max(0.2, h + 0.25), z)); return [out.r * ratio[0] * k, out.g * ratio[1] * k, out.b * ratio[2] * k]; } return (it.paint ? it.paint(x, 0.25, z) : [1, 1, 1]).map((q) => q * k); } };
  }
  if (what === 'top') {
    const it = wall(name, { join: a, part: 'head', v: +b }), high = (x, z) => { for (let y = 1.12; y > 0.3; y -= 0.03) if (it.f(x, y, z) <= 0) return edge((q) => it.f(x, q, z), y, y + 0.03, 6) - CREST; return SKIRT; };
    return { high, tone: (x, z, h) => { const k = dark(h + 0.03, 0.16); return (it.paint ? it.paint(x, h + CREST, z) : [1, 1, 1]).map((q) => q * k); } };
  }
  const it = wall(name, { join: 's', part: a, v: +b }), y = (v) => (v + 0.5) * TALL;
  return { high: (u, v) => (it.f(u, y(v), 0.15) > 0 ? -0.2 : edge((w) => it.f(u, y(v), w), 0.15, 0.62) - FACE), tone: (u, v, h) => { const k = dark(h + 0.02, 0.1) * (0.86 + 0.14 * cl((v + 0.5) * 3)); return (it.paint ? it.paint(u, y(v), 0.5) : [1, 1, 1]).map((q) => q * k); } };
}
// The few points of a piece: how far out each of them is. Those on the edge of a floor tile go down between it and the next.
const shapes = new Map();
function shape(key) {
  let s = shapes.get(key); if (s) return s; const side = key.startsWith('side'), { high } = formOf(key), across = (i) => (side ? i / M - 0.5 : at(i)); s = new Float32Array((M + 1) ** 2);
  for (let j = 0, i = 0; j <= M; j++) for (let k = 0; k <= M; k++, i++) s[i] = key.startsWith('floor') && (k === 0 || j === 0 || k === M || j === M) ? SKIRT : high(across(k), across(j)); if (shapes.size > 900) shapes.clear(); shapes.set(key, s); return s;
}
// The stamp of a key: STAMP by STAMP dots, each how much the clay stands out from the piece's own few points, and the root of how much more or less there is of each colour.
export function stamp(key, out = new Uint8Array(STAMP * STAMP * 4)) {
  const { high, tone } = formOf(key), side = key.startsWith('side'), low = shape(key), slot = (u) => { if (side) { const q = cl((u + 0.5) * M, 0, M - 1e-6), i = Math.floor(q); return [i, q - i]; } let i = 0; while (i < M - 1 && u > at(i + 1)) i++; return [i, (u - at(i)) / (at(i + 1) - at(i))]; };
  for (let j = 0, o = 0; j < STAMP; j++) { const v = (j + 0.5) / STAMP - 0.5, [b, q] = slot(v); for (let i = 0; i < STAMP; i++, o += 4) {
    const u = (i + 0.5) / STAMP - 0.5, [a, p] = slot(u), h = high(u, v), n = b * (M + 1) + a, own = (low[n] * (1 - p) + low[n + 1] * p) * (1 - q) + (low[n + M + 1] * (1 - p) + low[n + M + 2] * p) * q, brim = !side && Math.max(Math.abs(u), Math.abs(v)) > IN ? 0 : 1;
    out[o] = Math.round(255 * cl(0.5 + (brim * (h - own)) / DEEP)); tone(u, v, h).forEach((c, k) => { out[o + 1 + k] = Math.round(255 * Math.sqrt(cl(c / BRIGHT))); });
  } } return out;
}

// ---- which piece lies on every square ----
const floorColor = (theme) => dough(theme).floor.lerp(PALE, 0.28 * PALER).getHex(), kindAt = (squares, x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : squares[y * COLS + x]);
// take({ i, x, y, wall: false, key, turn }) for a tile, and take({ i, x, y, wall: true, top, join, sides: [[turn, keys of its head and its foot]] }) for a block of wall
function each(squares, theme, take) {
  const base = floorColor(theme); squares.forEach((k, i) => {
    const x = i % COLS, y = (i - x) / COLS, h = hash(x, y, 1);
    if (WALL[k]) { const on = (a, b) => GOES[kindAt(squares, x + a, y + b)], { join, turn } = joined({ E: on(1, 0), S: on(0, 1), W: on(-1, 0), N: on(0, -1) }), v = Math.floor(h * COPIES[join]), sides = [[0, 1, 0], [1, 0, 1], [0, -1, 2], [-1, 0, 3]].filter(([a, b]) => !WALL[kindAt(squares, x + a, y + b)]).map((s) => s[2]); take({ i, x, y, wall: true, top: `top/${theme.walls}/${join}/${v}`, turn, sides, keys: ['head', 'foot'].map((part) => `side/${theme.walls}/${part}/${v}`) }); return; }
    if (!LAID[k]) return; const own = LAID[k] === 'floor', mark = own ? markFor(x, y, theme) : null; take({ i, x, y, wall: false, key: own ? `floor/${theme.floors}/${mark || ''}/${mark ? theme.accent : 0}/${base}/${Math.floor(h * 3)}` : `floor/${LAID[k]}//0/0/0`, turn: Math.floor(hash(x, y, 3) * 4) });
  });
}
// All the stamps a level needs.
export function keysOf(squares, theme) { const all = new Set(); each(squares, theme, (o) => { if (!o.wall) all.add(o.key); else { all.add(o.top); if (o.sides.length) for (const k of o.keys) all.add(k); } }); return all; }

const TURN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// Lays them on the sheet of a small slab (tablet.js calls it): g gets a point more for every point of each piece, and `work` with it, which is where on its stamp each point is, and the number of that stamp,
// from 1, or 0 where there is none. high(i): how high a wall is. stamps: { key: number }. bed(x, z): what `work` is on the sheet itself.
export function laid({ stamps, bed }) {
  return (g, squares, theme, _, { where, size, colour, high }) => {
    const P = [], N = [], C = [], W = [], index = [], old = g.attributes, first = old.position.count, c = new THREE.Color();
    // out(u, v, h): where a point is on the square and which way that is, from its place on the piece and how far it stands out.
    const put = (key, [X, Z], tone, place, faces) => {
      const s = shape(key), o = first + P.length / 3, id = stamps?.[key] ?? 0, side = key.startsWith('side'), across = (i) => (side ? i / M - 0.5 : at(i)); for (let j = 0, i = 0; j <= M; j++) for (let k = 0; k <= M; k++, i++) { const u = across(k), v = across(j), [x, y, z] = place(u, v, s[i], k, j); P.push(X + x * size, y * size, Z + z * size); N.push(0, 1, 0); C.push(c.r * tone, c.g * tone, c.b * tone); W.push(u + 0.5, v + 0.5, id, 0); }
      for (let j = 0; j < M; j++) for (let k = 0; k < M; k++) { const a = o + j * (M + 1) + k, b = a + M + 1; if (faces) index.push(a, a + 1, b, a + 1, b + 1, b); else index.push(a, b, a + 1, a + 1, b, b + 1); }
    };
    each(squares, theme, (o) => {
      const { i, x, y } = o, tone = 0.92 + 0.12 * hash(x, y, 7), spot = where(x, y); c.set(colour(i)); const [cos, sin] = TURN[o.turn];
      if (!o.wall) { put(o.key, spot, tone, (u, v, h) => [u * cos + v * sin, h, v * cos - u * sin]); return; }
      // Its top hangs down over the sides that are open, and goes straight on into the next block elsewhere. A side starts there and goes down, a second block under the first where it is high.
      const top = high(i), open = new Set(o.sides), bare = (u, v) => (v > IN && open.has(0)) || (u > IN && open.has(1)) || (v < -IN && open.has(2)) || (u < -IN && open.has(3));
      put(o.top, spot, tone, (u, v, h) => { const a = u * cos + v * sin, b = v * cos - u * sin, over = bare(a, b); return [a * (over ? 0.97 : 1), top + h - (over ? 0.12 : 0), b * (over ? 0.97 : 1)]; });
      for (const n of o.sides) { const [cx, sx] = TURN[n], left = open.has((n + 3) % 4) ? 0.93 : 1, right = open.has((n + 1) % 4) ? 0.93 : 1; o.keys.slice(0, top > TALL + 0.05 ? 2 : 1).forEach((key, part) => put(key, spot, tone, (u, v, h) => { const a = u * (u < 0 ? left : right), w = FACE + h - (part ? 0 : 0.03 * Math.max(0, v - 0.3)); return [a * cx + w * sx, top - 0.06 - TALL * part + (v - 0.5) * TALL, w * cx - a * sx]; }, true)); }
    });
    const join = (a, b, n) => { const out = new Float32Array(a.length + b.length); out.set(a); out.set(b, a.length); return new THREE.BufferAttribute(out, n); }, under = new Float32Array(first * 4); for (let i = 0; i < first; i++) under.set(bed(old.position.getX(i), old.position.getZ(i)), i * 4);
    const was = g.index.array, all = new Uint32Array(was.length + index.length); all.set(was); all.set(index, was.length); g.setAttribute('position', join(old.position.array, P, 3)); g.setAttribute('normal', join(old.normal.array, N, 3)); g.setAttribute('color', join(old.color.array, C, 3)); g.setAttribute('work', join(under, W, 4)); g.setIndex(new THREE.BufferAttribute(all, 1)); return g;
  };
}
// Which stamps there will be, `most` of them at the most, and the place of each: those in `first` as they come, and then of `wants`, the sets of what each level needs, one of every pattern before a second of any.
// What there is no room for looks like another copy of the same. { list, of: Map from what is wanted to its place }
export function numbered(first, wants, most) {
  const copy = (k) => +k.slice(k.lastIndexOf('/') + 1), same = (k) => k.slice(0, k.lastIndexOf('/')), list = [...new Set(first)].slice(0, most), have = new Set(list), all = [...new Set(wants.flatMap((w) => [...w]))]; for (const k of all.sort((a, b) => copy(a) - copy(b))) if (list.length < most && !have.has(k)) { have.add(k); list.push(k); }
  const of = new Map(list.map((k, i) => [k, i])), kin = new Map(); for (const k of list) if (!kin.has(same(k))) kin.set(same(k), of.get(k)); for (const k of all) if (!of.has(k) && kin.has(same(k))) of.set(k, kin.get(same(k))); return { list, of };
}
