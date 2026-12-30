// Pictures without a browser: reads PNG and JPEG files, lays them over one another, and writes a JPEG. It needs nothing but what every place
// that runs JavaScript has, so the cards can be made wherever the site is hosted. JPEG because a card has to be small: some
// chats show no picture over a few hundred kilobytes, and clay has too much grain in it for a small PNG.

// { w, h, data }: four bytes to a dot, red, green, blue and how solid it is.
export const blank = (w, h) => ({ w, h, data: new Uint8ClampedArray(w * h * 4) });
export async function readPng(file) {
  const b = file instanceof Uint8Array ? file : new Uint8Array(file), v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (v.getUint32(0) !== 0x89504e47) throw new Error('Not a PNG'); let w, h, n; const parts = [];
  for (let i = 8; i < b.length; ) { const size = v.getUint32(i), type = String.fromCharCode(...b.subarray(i + 4, i + 8)), at = i + 8; if (type === 'IHDR') { w = v.getUint32(at); h = v.getUint32(at + 4); n = { 2: 3, 6: 4 }[b[at + 9]]; if (b[at + 8] !== 8 || !n || b[at + 12]) throw new Error('Not the kind of PNG this can read'); } else if (type === 'IDAT') parts.push(b.subarray(at, at + size)); i = at + size + 4; }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), row = w * n, out = blank(w, h); let up = new Uint8Array(row);
  for (let y = 0; y < h; y++) {
    const kind = raw[y * (row + 1)], line = raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1));
    for (let i = 0; i < row; i++) { const l = i < n ? 0 : line[i - n], u = up[i], c = i < n ? 0 : up[i - n]; let g = 0; if (kind === 1) g = l; else if (kind === 2) g = u; else if (kind === 3) g = (l + u) >> 1; else if (kind === 4) { const p = l + u - c, a = Math.abs(p - l), d = Math.abs(p - u), e = Math.abs(p - c); g = a <= d && a <= e ? l : d <= e ? u : c; } line[i] = line[i] + g; }
    for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; for (let k = 0; k < 3; k++) out.data[o + k] = line[x * n + k]; out.data[o + 3] = n === 4 ? line[x * n + 3] : 255; } up = line;
  }
  return out;
}

// ---- reading a JPEG, the plain kind that browsers write: whole rows one after the other, with colour as coarse as it likes ----
// only: { w, h } if it may be of no other, for one that a stranger sent: it is looked at before there is any room made for it.
export function readJpeg(file, only = null) {
  const b = file instanceof Uint8Array ? file : new Uint8Array(file), wrong = () => { throw new Error('Not a JPEG that can be read'); }; if (b[0] !== 0xff || b[1] !== 0xd8) wrong(); const tables = [], trees = {}; let w, h, parts, i = 2;
  const word = (o) => (b[o] << 8) | b[o + 1];
  for (;;) {
    if (b[i] !== 0xff) wrong(); const mark = b[i + 1], size = word(i + 2), end = i + 2 + size; let o = i + 4;
    if (mark === 0xdb) while (o < end) { const id = b[o++]; if (id >> 4) wrong(); const t = (tables[id] = new Float64Array(64)); for (let k = 0; k < 64; k++) t[ZIG[k]] = b[o++]; }
    else if (mark === 0xc4) while (o < end) { const id = b[o++], sizes = b.subarray(o, o + 16); o += 16; const first = new Int32Array(17), last = new Int32Array(17).fill(-1), from = new Int32Array(17); let code = 0, k = 0; for (let n = 1; n <= 16; n++) { first[n] = code; from[n] = k; code += sizes[n - 1]; k += sizes[n - 1]; if (sizes[n - 1]) last[n] = code - 1; code <<= 1; } trees[id] = { first, last, from, list: b.subarray(o, o + k) }; o += k; }
    else if (mark === 0xc0 || mark === 0xc1) { h = word(o + 1); w = word(o + 3); parts = Array.from({ length: b[o + 5] }, (_, k) => { const q = o + 6 + k * 3; return { id: b[q], across: b[q + 1] >> 4, down: b[q + 1] & 15, table: b[q + 2], last: 0 }; }); if (parts.length !== 3 || !w || !h || (only && (only.w !== w || only.h !== h)) || parts.some((p) => ![1, 2, 4].includes(p.across) || ![1, 2, 4].includes(p.down))) wrong(); }
    else if (mark === 0xda) { if (!parts) wrong(); for (let k = 0; k < b[o]; k++) { const p = parts.find((q) => q.id === b[o + 1 + k * 2]), t = b[o + 2 + k * 2]; p.dc = trees[t >> 4]; p.ac = trees[16 | (t & 15)]; } i = end; break; }
    else if ((mark > 0xc1 && mark < 0xd0) || mark === 0xdd) wrong(); i = end;
  }
  let bits = 0, left = 0; const bit = () => { if (!left) { bits = b[i++]; if (bits === 0xff) { if (b[i] === 0) i++; else { i--; bits = 0; } } left = 8; } return (bits >> --left) & 1; };
  const next = ({ first, last, from, list }) => { let code = 0; for (let n = 1; n <= 16; n++) { code = (code << 1) | bit(); if (code <= last[n]) return list[from[n] + code - first[n]]; } return wrong(); }, number = (n) => { let v = 0; for (let k = 0; k < n; k++) v = (v << 1) | bit(); return n && v < 1 << (n - 1) ? v - (1 << n) + 1 : v; };
  const A = Math.max(...parts.map((p) => p.across)), D = Math.max(...parts.map((p) => p.down)), wide = Math.ceil(w / (8 * A)), high = Math.ceil(h / (8 * D)), block = new Float64Array(64), half = new Float64Array(64); for (const p of parts) { p.w = wide * p.across * 8; p.dots = new Float32Array(p.w * high * p.down * 8); }
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) for (const p of parts) for (let v = 0; v < p.down; v++) for (let u = 0; u < p.across; u++) {
    const t = tables[p.table]; block.fill(0); p.last += number(next(p.dc)); block[0] = p.last * t[0]; let top = 0; for (let k = 1; k < 64; k++) { const s = next(p.ac), n = s & 15; k += s >> 4; if (!n) { if (s >> 4 === 15) continue; break; } const z = ZIG[k]; block[z] = number(n) * t[z]; top = Math.max(top, z >> 3); }
    for (let r = 0; r <= top; r++) for (let c = 0; c < 8; c++) { let s = 0; for (let k = 0; k < 8; k++) { const q = block[r * 8 + k]; if (q) s += q * WAVE[k][c]; } half[r * 8 + c] = s; }
    const o = (y * p.down + v) * 8 * p.w + (x * p.across + u) * 8; for (let c = 0; c < 8; c++) for (let r = 0; r < 8; r++) { let s = 0; for (let k = 0; k <= top; k++) s += half[k * 8 + c] * WAVE[k][r]; p.dots[o + r * p.w + c] = s; }
  }
  // Coarse colour is spread evenly between the middles of its dots.
  const out = blank(w, h), [Y, B, R] = parts, at = (p, x, y) => { const u = Math.max(0, ((x + 0.5) * p.across) / A - 0.5), v = Math.max(0, ((y + 0.5) * p.down) / D - 0.5), u0 = Math.floor(u), v0 = Math.floor(v), u1 = Math.min(p.w - 1, u0 + 1), v1 = Math.min(p.dots.length / p.w - 1, v0 + 1), f = u - u0, g = v - v0, d = p.dots; return (d[v0 * p.w + u0] * (1 - f) + d[v0 * p.w + u1] * f) * (1 - g) + (d[v1 * p.w + u0] * (1 - f) + d[v1 * p.w + u1] * f) * g; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, l = Y.dots[y * Y.w + x] + 128, cb = at(B, x, y), cr = at(R, x, y); out.data[o] = l + 1.402 * cr; out.data[o + 1] = l - 0.344136 * cb - 0.714136 * cr; out.data[o + 2] = l + 1.772 * cb; out.data[o + 3] = 255; }
  return out;
}

// Lays `src`, or the part `from` of it ([x, y, w, h]), into the box x, y, w, h of `to`. tint: a colour to multiply it by. solid: how much
// of it shows. flat: only its outline, in the tint, which is how shadows are made.
export function lay(to, src, x, y, w, h, { from = [0, 0, src.w, src.h], tint = null, solid = 1, flat = false } = {}) {
  const [sx, sy, sw, sh] = from, kx = sw / w, ky = sh / h, x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y)), x1 = Math.min(to.w, Math.ceil(x + w)), y1 = Math.min(to.h, Math.ceil(y + h)), t = tint === null ? [255, 255, 255] : [tint >> 16, (tint >> 8) & 255, tint & 255];
  // Each dot is the middle of all that falls on it, so that small things do not come out ragged.
  const nx = Math.max(1, Math.min(8, Math.round(kx * 1.5))), ny = Math.max(1, Math.min(8, Math.round(ky * 1.5)));
  for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
    let r = 0, g = 0, b = 0, a = 0; for (let q = 0; q < ny; q++) for (let p = 0; p < nx; p++) {
      const u = (i + (p + 0.5) / nx - x) * kx - 0.5, v = (j + (q + 0.5) / ny - y) * ky - 0.5, u0 = Math.floor(u), v0 = Math.floor(v), fu = u - u0, fv = v - v0;
      for (let k = 0; k < 4; k++) { const cx = u0 + (k & 1), cy = v0 + (k >> 1); if (cx < 0 || cy < 0 || cx >= sw || cy >= sh) continue; const o = ((sy + cy) * src.w + sx + cx) * 4, m = (k & 1 ? fu : 1 - fu) * (k >> 1 ? fv : 1 - fv) * src.data[o + 3]; r += src.data[o] * m; g += src.data[o + 1] * m; b += src.data[o + 2] * m; a += m; }
    }
    if (!a) continue; const o = (j * to.w + i) * 4, s = (a / (nx * ny * 255)) * solid; if (flat) r = g = b = 255 * a; to.data[o] += (((r / a) * t[0]) / 255 - to.data[o]) * s; to.data[o + 1] += (((g / a) * t[1]) / 255 - to.data[o + 1]) * s; to.data[o + 2] += (((b / a) * t[2]) / 255 - to.data[o + 2]) * s; to.data[o + 3] = Math.max(to.data[o + 3], s * 255);
  }
}

// ---- JPEG, the plain kind, as the standard's own annex K has it: 8 by 8 dots at a time, colour as sharp as the rest ----
const ZIG = [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const LIGHT = [16, 11, 10, 16, 24, 40, 51, 61, 12, 12, 14, 19, 26, 58, 60, 55, 14, 13, 16, 24, 40, 57, 69, 56, 14, 17, 22, 29, 51, 87, 80, 62, 18, 22, 37, 56, 68, 109, 103, 77, 24, 35, 55, 64, 81, 104, 113, 92, 49, 64, 78, 87, 103, 121, 120, 101, 72, 92, 95, 98, 112, 100, 103, 99];
const COLOUR = [17, 18, 24, 47, 99, 99, 99, 99, 18, 21, 26, 66, 99, 99, 99, 99, 24, 26, 56, 99, 99, 99, 99, 99, 47, 66, 99, 99, 99, 99, 99, 99, ...Array(32).fill(99)];
const DC = [[0, 1, 5, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]];
const AC = [[0, 2, 1, 3, 3, 2, 4, 3, 5, 5, 4, 4, 0, 0, 1, 125], [...'01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa'.matchAll(/../g)].map((m) => parseInt(m[0], 16))];
const codes = ([sizes, list]) => { const out = []; let code = 0, k = 0; sizes.forEach((n, i) => { for (let j = 0; j < n; j++) out[list[k++]] = [code++, i + 1]; code <<= 1; }); return out; };
const WAVE = Array.from({ length: 8 }, (_, u) => Float64Array.from({ length: 8 }, (_, x) => Math.cos(((2 * x + 1) * u * Math.PI) / 16) * (u ? 0.5 : Math.SQRT1_2 / 2)));

export function jpeg({ w, h, data }, quality = 82) {
  const k = quality < 50 ? 5000 / quality : 200 - quality * 2, tables = [LIGHT, COLOUR].map((t) => t.map((v) => Math.max(1, Math.min(255, Math.floor((v * k + 50) / 100))))), dc = codes(DC), ac = codes(AC), out = []; let bits = 0, n = 0;
  const word = (v) => out.push(v >> 8, v & 255), put = ([v, size]) => { for (let i = size - 1; i >= 0; i--) { bits = (bits << 1) | ((v >> i) & 1); if (++n === 8) { out.push(bits); if (bits === 255) out.push(0); bits = n = 0; } } }, sized = (v) => { const size = 32 - Math.clz32(Math.abs(v)); return [v < 0 ? v + (1 << size) - 1 : v, size]; };
  word(0xffd8); word(0xffe0); word(16); out.push(0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0); tables.forEach((t, i) => { word(0xffdb); word(67); out.push(i, ...ZIG.map((z) => t[z])); });
  word(0xffc0); word(17); out.push(8); word(h); word(w); out.push(3, 1, 0x11, 0, 2, 0x11, 1, 3, 0x11, 1); for (const [id, [sizes, list]] of [[0, DC], [0x10, AC]]) { word(0xffc4); word(19 + list.length); out.push(id, ...sizes, ...list); }
  word(0xffda); word(12); out.push(3, 1, 0, 2, 0, 3, 0, 0, 63, 0); const last = [0, 0, 0], block = new Float64Array(64), half = new Float64Array(64), dots = [new Float64Array(64), new Float64Array(64), new Float64Array(64)];
  for (let by = 0; by < h; by += 8) for (let bx = 0; bx < w; bx += 8) {
    for (let i = 0; i < 64; i++) { const o = (Math.min(h - 1, by + (i >> 3)) * w + Math.min(w - 1, bx + (i & 7))) * 4, r = data[o], g = data[o + 1], b = data[o + 2]; dots[0][i] = 0.299 * r + 0.587 * g + 0.114 * b - 128; dots[1][i] = -0.168736 * r - 0.331264 * g + 0.5 * b; dots[2][i] = 0.5 * r - 0.418688 * g - 0.081312 * b; }
    for (let c = 0; c < 3; c++) {
      const d = dots[c], t = tables[c ? 1 : 0]; for (let y = 0; y < 8; y++) for (let u = 0; u < 8; u++) { let s = 0; for (let x = 0; x < 8; x++) s += d[y * 8 + x] * WAVE[u][x]; half[y * 8 + u] = s; } for (let v = 0; v < 8; v++) for (let u = 0; u < 8; u++) { let s = 0; for (let y = 0; y < 8; y++) s += half[y * 8 + u] * WAVE[v][y]; block[v * 8 + u] = Math.round(s / t[v * 8 + u]); }
      const [v, size] = sized(block[0] - last[c]); last[c] = block[0]; put(dc[size]); put([v, size]); let gap = 0; for (let i = 1; i < 64; i++) { const a = block[ZIG[i]]; if (!a) { gap++; continue; } for (; gap > 15; gap -= 16) put(ac[0xf0]); const [q, s] = sized(a); put(ac[(gap << 4) | s]); put([q, s]); gap = 0; } if (gap) put(ac[0]);
    }
  }
  if (n) put([127, 8 - n]); word(0xffd9); return Uint8Array.from(out);
}
