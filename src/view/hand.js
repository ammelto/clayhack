// The letters that are cut into clay (strokes.js) as a font, for whatever is written on a page: a list that is scrolled, a button, a line somebody types on. It is made here, out of the same strokes of the same tool, so
// that the page and the clay have one hand. Everything is there three times, a little differently, and the next letter always takes the next one, so that no two that stand together are quite the same.
// No page and no three.js: the font comes out as the bytes of a TrueType file. What makes it look cut is the light on it (clay.js).
import { cutOf, wideOf } from './strokes.js';

const EM = 1000, CAP = 700, GAP = 0.24, SPACE = 0.42, WAYS = 3, FIXED = 0.74, UP = 880, DOWN = 300;      // CAP: how high a capital is. FIXED: how wide every letter is, in capitals, where they have to stand under each other
const CHARS = Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)), SAME = { '‹': '<', '›': '>', '×': 'x', '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '·': '.' };
const luck = (n) => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v) - 0.5; };

// One glyph: every bit of a stroke is a little sausage, and they lie over each other. { wide, rings: [[[x, y], ...], ...] }
function glyph(c, way, tool, fixed) {
  const [w, ...cuts] = cutOf(c), n = c.charCodeAt(0) + way * 131, lean = way ? luck(n) * 0.07 : 0, up = way ? luck(n + 41) * 0.05 : 0, big = way ? 1 + luck(n + 83) * 0.06 : 1, full = fixed ? FIXED : w + GAP, thin = fixed ? Math.min(1, (FIXED - 0.12) / w) : 1, from = (full - w * thin) / 2;
  const at = ([a, b]) => [(from + (a * big + b * lean) * thin) * CAP, (b * big + up) * CAP], rings = []; const r = tool * CAP;
  const cap = (p, q, r) => { const a = Math.atan2(q[1] - p[1], q[0] - p[0]), round = (o, from) => Array.from({ length: 6 }, (_, i) => { const t = from - (i * Math.PI) / 5; return [Math.round(o[0] + Math.cos(t) * r), Math.round(o[1] + Math.sin(t) * r)]; }); rings.push([...round(p, a - Math.PI / 2), ...round(q, a + Math.PI / 2)]); };
  for (const s of cuts) { const on = s.map(at); if (on.length < 2) cap(on[0], [on[0][0] + 1, on[0][1]], r * 1.35); for (let i = 1; i < on.length; i++) if (Math.hypot(on[i][0] - on[i - 1][0], on[i][1] - on[i - 1][1]) > 0.5) cap(on[i - 1], on[i], r); } return { wide: Math.round(full * CAP), rings };
}

const u16 = (...v) => v.flatMap((n) => [(n >> 8) & 255, n & 255]), u32 = (...v) => v.flatMap((n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]), even = (b, n = 4) => { while (b.length % n) b.push(0); return b; };
const flat = (rings) => rings.flat(), least = (rings, i) => Math.min(...flat(rings).map((p) => p[i])), most = (rings, i) => Math.max(...flat(rings).map((p) => p[i]));
function outline(rings) {
  if (!rings.length) return []; let n = -1, x = 0, y = 0; const ends = rings.map((r) => (n += r.length)), all = flat(rings), out = [...u16(rings.length, least(rings, 0), least(rings, 1), most(rings, 0), most(rings, 1), ...ends, 0), ...all.map((_, i) => (i ? 1 : 0x41))];      // 0x40: they lie over each other
  const xs = [], ys = []; for (const p of all) { xs.push(...u16(p[0] - x)); ys.push(...u16(p[1] - y)); [x, y] = p; } return even([...out, ...xs, ...ys]);
}
// Which letter becomes which: one that comes after the first kind is of the second, and one after the second is of the third. So it starts again with every word.
function swaps(n) {
  const from = 2, cover = (way) => u16(2, 1, from + way * n, from + way * n + n - 1, 0), chain = (back, look) => { const head = 20; return [...u16(3, 1, head, 1, head + 10, 0, 1, 0, look), ...u16(0), ...cover(back), ...cover(0)]; };
  const single = (way) => [...u16(1, 6, way * n), ...cover(0)], lookup = (type, ...subs) => { let at = 6 + subs.length * 2; const o = subs.map((s) => { const v = at; at += s.length; return v; }); return [...u16(type, 0, subs.length, ...o), ...subs.flat()]; };
  const looks = [lookup(6, chain(1, 2), chain(0, 1)), lookup(1, single(1)), lookup(1, single(2))]; let at = 2 + looks.length * 2; const offs = looks.map((l) => { const v = at; at += l.length; return v; }), list = [...u16(looks.length, ...offs), ...looks.flat()], tag = (t) => [...t].map((c) => c.charCodeAt(0));
  const script = [...u16(1), ...tag('DFLT'), ...u16(8, 4, 0, 0, 0xffff, 1, 0)], features = [...u16(1), ...tag('calt'), ...u16(8, 0, 1, 0)]; return even([...u16(1, 0, 10, 10 + script.length, 10 + script.length + features.length), ...script, ...features, ...list]);
}
// tool: how thick the tool is, half of it, in capitals. fixed: every letter is as wide as every other.
export function handFont({ name = 'Clay Hand', tool = 0.085, weight = 400, fixed = false } = {}) {
  const n = CHARS.length, box = { wide: 500, rings: [] }, all = [box, { wide: Math.round((fixed ? FIXED : SPACE) * CAP), rings: [] }]; for (let way = 0; way < WAYS; way++) for (const c of CHARS) all.push(glyph(c, way, tool, fixed));
  const codes = new Map([[32, 1], [160, 1]]); CHARS.forEach((c, i) => codes.set(c.charCodeAt(0), 2 + i)); for (const [c, like] of Object.entries(SAME)) codes.set(c.charCodeAt(0), codes.get(like.charCodeAt(0)));
  for (let c = 0xc0; c < 0x180; c++) { const plain = String.fromCharCode(c).normalize('NFD')[0]; if (/[A-Za-z]/.test(plain)) codes.set(c, codes.get(plain.charCodeAt(0))); }
  const glyf = [], loca = [0]; for (const g of all) { for (const b of outline(g.rings)) glyf.push(b); loca.push(glyf.length); }
  const inked = all.filter((g) => g.rings.length), low = [Math.min(...inked.map((g) => least(g.rings, 0))), Math.min(...inked.map((g) => least(g.rings, 1)))], high = [Math.max(...inked.map((g) => most(g.rings, 0))), Math.max(...inked.map((g) => most(g.rings, 1)))], bold = weight > 500, wide = Math.max(...all.map((g) => g.wide));
  // A run of characters whose glyphs follow each other too is one part of the map.
  const runs = []; for (const [c, g] of [...codes].sort((a, b) => a[0] - b[0])) { const r = runs.at(-1); if (r && c === r.to + 1 && g - c === r.by) r.to = c; else runs.push({ from: c, to: c, by: g - c }); } runs.push({ from: 0xffff, to: 0xffff, by: 1 });
  const s = runs.length, p = 2 ** Math.floor(Math.log2(s)), map = u16(4, 16 + s * 8, 0, s * 2, p * 2, Math.log2(p), (s - p) * 2, ...runs.map((r) => r.to), 0, ...runs.map((r) => r.from), ...runs.map((r) => r.by), ...runs.map(() => 0));
  const text = (t) => [...t].flatMap((c) => u16(c.charCodeAt(0))), kind = bold ? 'Bold' : 'Regular', names = [[1, name], [2, kind], [3, `${name} ${kind}`], [4, `${name} ${kind}`], [5, 'Version 1.0'], [6, `${name.replace(/ /g, '')}-${kind}`]]; let at = 0; const said = names.map(([id, t]) => { const r = u16(3, 1, 0x409, id, t.length * 2, at); at += t.length * 2; return r; });
  const tables = {
    GSUB: swaps(n), 'OS/2': [...u16(4, 550, weight, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0), ...new Array(10).fill(0), ...u32(1, 0, 0, 0), 67, 76, 65, 89, ...u16(bold ? 0x20 : 0x40, 32, 0xffff, UP, -DOWN, 0, UP + 60, DOWN + 60), ...u32(1, 0), ...u16(Math.round(0.64 * CAP), CAP, 0, 32, 3)],
    cmap: [...u16(0, 1, 3, 1), ...u32(12), ...map], glyf, head: [...u32(0x10000, 0x10000, 0, 0x5f0f3cf5), ...u16(3, EM), ...u32(0, 0, 0, 0), ...u16(...low, ...high, bold ? 1 : 0, 8, 2, 1, 0)], hhea: [...u32(0x10000), ...u16(UP, -DOWN, 0, wide, low[0], 0, high[0], 1, 0, 0, 0, 0, 0, 0, 0, all.length)],
    hmtx: all.flatMap((g) => u16(g.wide, g.rings.length ? least(g.rings, 0) : 0)), loca: loca.flatMap((v) => u32(v)), maxp: [...u32(0x10000), ...u16(all.length, Math.max(...inked.map((g) => flat(g.rings).length)), Math.max(...inked.map((g) => g.rings.length)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0)],
    name: [...u16(0, names.length, 6 + names.length * 12), ...said.flat(), ...names.flatMap(([, t]) => text(t))], post: [...u32(0x30000, 0), ...u16(-100, 60), ...u32(fixed ? 1 : 0, 0, 0, 0, 0)],
  };
  const tags = Object.keys(tables).sort(), count = tags.length, q = 2 ** Math.floor(Math.log2(count)); let where = 12 + count * 16; const sum = (b) => { let t = 0; for (let i = 0; i < b.length; i += 4) t = (t + ((b[i] << 24) | ((b[i + 1] || 0) << 16) | ((b[i + 2] || 0) << 8) | (b[i + 3] || 0))) >>> 0; return t; };
  const heads = [...u32(0x10000), ...u16(count, q * 16, Math.log2(q), (count - q) * 16)], places = {}; for (const t of tags) { const { length } = tables[t]; places[t] = where; heads.push(...[...t].map((c) => c.charCodeAt(0)), ...u32(sum(tables[t]), where, length)); where += Math.ceil(length / 4) * 4; }
  const out = new Uint8Array(where); out.set(heads); for (const t of tags) out.set(tables[t], places[t]); out.set(u32((0xb1b0afba - sum(out)) >>> 0), places.head + 8); return out;
}
// How long a text is at a size, as it is in clay as well.
export const longAt = (text, size) => (wideOf(text) + GAP) * CAP * size / EM;
