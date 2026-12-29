// Packs a run (game/run.js) into as few letters as it can, so that all of it fits in a link. Ordinary compression is no use on
// something this short: it has to see a phrase once before it can save anything on the second. This one has read NetHack's
// phrases beforehand (data/phrases.json), and guesses every bit from what came before it, with several guessers whose advice is
// weighed by how right they have been. The better the guess, the less there is to write down (arithmetic coding).
//
// Reading back makes the same guesses, so nothing here may ever change, or links people have shared stop working. The same goes
// for the phrases. A better way needs a new number in game/run.js, with this one kept for the old links. It is all done in
// whole numbers, because browsers do not agree on the last digit of the others.
const CURVE = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094];
// From how sure something is (-2047 to 2047) to how likely it is (0 to 4095), and back.
const squash = (d) => { if (d > 2047) return 4095; if (d < -2047) return 0; const w = d & 127, i = (d >> 7) + 16; return (CURVE[i] * (128 - w) + CURVE[i + 1] * w + 64) >> 7; };
const STRETCH = new Int16Array(4096); { let at = 0; for (let x = -2047; x <= 2047; x++) { const v = squash(x); for (let i = at; i <= v; i++) STRETCH[i] = x; at = Math.max(at, v + 1); } STRETCH.fill(2047, at); }

// Guesses one bit at a time. `n` guessers, each looking at something else; `sets`: how many ways of weighing them there are.
class Guesser {
  constructor(n, sets, bits, speed) {
    this.n = n; this.speed = speed; this.mask = (1 << bits) - 1; this.odds = Array.from({ length: n }, () => new Uint16Array(1 << bits).fill(32768)); this.seen = Array.from({ length: n }, () => new Uint8Array(1 << bits));
    this.weights = new Int32Array(sets * (n + 1) * (n + 1)).fill(Math.floor(90000 / n)); this.say = new Int32Array(n + 1); this.at = new Int32Array(n); this.set = 0; this.p = 2048;
  }
  // keys: a number for what each guesser looks at. extra: one more opinion, from -2047 to 2047. Gives how likely a 1 is, of 4096.
  guess(keys, node, extra, set) {
    const { n, say, at, weights } = this; let sum = 0, known = 0; for (let i = 0; i < n; i++) { let h = Math.imul(keys[i] ^ Math.imul(node, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 15; const k = (at[i] = h & this.mask), c = this.seen[i][k]; say[i] = c ? STRETCH[this.odds[i][k] >> 4] : 0; if (c) known++; }
    say[n] = extra; const w = (this.set = (set * (n + 1) + known) * (n + 1)); for (let i = 0; i <= n; i++) sum += say[i] * weights[w + i];
    return (this.p = Math.max(1, Math.min(4095, squash(Math.max(-2047, Math.min(2047, Math.floor(sum / 65536)))))));
  }
  learn(bit) {
    const { n, say, at, weights, set } = this, wrong = ((bit << 12) - this.p) * this.speed; for (let i = 0; i <= n; i++) weights[set + i] += (say[i] * wrong + 32768) >> 16;
    for (let i = 0; i < n; i++) { const k = at[i], o = this.odds[i], c = this.seen[i][k]; o[k] += Math.trunc(((bit ? 65535 : 0) - o[k]) / (c + 1.5)); if (c < 30) this.seen[i][k]++; }
  }
}

// Writes bits, or reads them: `bit(p, b)` gives the bit back either way, so whatever is said twice is only written down once.
class Tape {
  constructor(bytes = null) { this.bytes = bytes; this.out = []; this.lo = 0; this.hi = 0xffffffff; this.pos = 0; this.x = 0; if (bytes) for (let i = 0; i < 4; i++) this.x = this.x * 256 + this.next(); }
  next() { return this.bytes[this.pos++] ?? 0; }
  bit(p, b) {
    const mid = this.lo + Math.floor(((this.hi - this.lo) * p) / 4096); if (this.bytes) b = this.x <= mid ? 1 : 0; if (b) this.hi = mid; else this.lo = mid + 1;
    while (Math.floor(this.lo / 0x1000000) === Math.floor(this.hi / 0x1000000)) { if (this.bytes) this.x = (this.x % 0x1000000) * 256 + this.next(); else this.out.push(Math.floor(this.hi / 0x1000000)); this.lo = (this.lo % 0x1000000) * 256; this.hi = (this.hi % 0x1000000) * 256 + 255; }
    return b;
  }
  // As few bytes as still say which way every bit went: what is missing at the end is read as noughts.
  end() { for (let n = 0; n < 5; n++) { const step = 2 ** (32 - 8 * n), v = Math.ceil(this.lo / step) * step; if (v <= this.hi) { for (let i = 0; i < n; i++) this.out.push(Math.floor(v / 2 ** (24 - 8 * i)) % 256); break; } } while (this.out.at(-1) === 0) this.out.pop(); return Uint8Array.from(this.out); }
}
const SILENT = { bit: (p, b) => b };      // for reading the phrases beforehand

const mix = (...ns) => { let h = 0x1234567; for (const n of ns) { h = Math.imul(h ^ n, 0x5bd1e995); h ^= h >>> 13; } return h; };
const WORDS = 7, PLACES = 7;

// bytes: what to read, or nothing to write. Text and maps can follow each other in any order, as long as it is the same one.
export class Squeeze {
  constructor(phrases, bytes = null) { this.tape = SILENT; this.words = new Guesser(WORDS, 4, 19, 6); this.past = []; this.word = this.line = this.last = 0; this.found = new Map(); this.like = -1; this.same = 0; this.text(phrases, true); this.tape = new Tape(bytes); this.reading = !!bytes; }
  get size() { return this.tape.out.length + 4; }
  end() { return this.tape.end(); }

  // One byte of text. It also looks for the last place that went like this one, and what came next there.
  byte(v) {
    const h = this.past, n = h.length, a = h[n - 1] ?? 0, b = h[n - 2] ?? 0, c = h[n - 3] ?? 0, d = h[n - 4] ?? 0, e = h[n - 5] ?? 0;
    const keys = [1, mix(2, a), mix(3, a, b), mix(4, a, b, c), mix(5, a, b, c, d, e), mix(6, this.word, this.last), mix(7, this.word, this.line, a)];
    let node = 1; const next = this.like >= 0 ? h[this.like] | 256 : 0, sure = Math.min(2000, 250 + this.same * 90);
    for (let i = 7; i >= 0; i--) {
      const with_ = next && next >> (i + 1) === node, want = (next >> i) & 1, set = !with_ ? 0 : this.same < 8 ? 1 : this.same < 20 ? 2 : 3, p = this.words.guess(keys, node, with_ ? (want ? sure : -sure) : 0, set), bit = this.tape.bit(p, (v >> i) & 1); this.words.learn(bit); node = node * 2 + bit;
    }
    v = node & 255; h.push(v); if (this.like >= 0 && h[this.like] === v) { this.like++; this.same++; } else { this.like = -1; this.same = 0; }
    this.last = v === 32 ? this.word : v === 10 ? 0 : this.last; this.line = v === 10 ? 0 : v === 32 ? mix(this.line, this.word) : this.line; this.word = v === 32 || v === 10 ? 0 : mix(this.word, v);
    const key = mix(h[n], a, b, c); if (this.like < 0 && n > 3) { const at = this.found.get(key); if (at !== undefined) { this.like = at; this.same = 4; } } if (n > 3) this.found.set(key, n + 1);
    return v;
  }
  // Text, up to a nought.
  text(s, open = false) { const out = [], all = s === undefined ? null : new TextEncoder().encode(s); for (let i = 0; ; i++) { if (open && i >= all.length) return s; const v = this.byte(all ? all[i] ?? 0 : 0); if (!v) break; out.push(v); if (out.length > 60000) throw new Error('This is no run'); } return new TextDecoder().decode(Uint8Array.from(out)); }
  // A whole number of so many bits, about which nothing is known.
  number(v, bits) { let n = 0; for (let i = bits - 1; i >= 0; i--) n = n * 2 + this.tape.bit(2048, Math.floor(v / 2 ** i) % 2); return n; }

  // A map: `size` places, `wide` to a row, each a number under 32. What is next to a place says most about it. `under`, if there is one,
  // is a map of the same size that is known already.
  map(cells, size, wide, under = null) {
    const g = (this[under ? 'things' : 'squares'] ||= new Guesser(PLACES, 1, 16, 10)), out = new Uint8Array(size), at = (x, y) => (x < 0 || y < 0 || x >= wide ? 31 : out[y * wide + x]);
    for (let i = 0; i < size; i++) {
      const x = i % wide, y = (i - x) / wide, w = at(x - 1, y), ww = at(x - 2, y), n = at(x, y - 1), nn = at(x, y - 2), nw = at(x - 1, y - 1), ne = at(x + 1, y - 1), u = under ? under[i] : 0; let node = 1;
      const keys = under ? [mix(1, u), mix(2, u, w), mix(3, u, n), mix(4, u, w, n, nw, ne), mix(5, u, under[i - 1] ?? 0, under[i + 1] ?? 0), mix(6, under[i - wide] ?? 0, under[i + wide] ?? 0, u), 7] : [mix(1, w, n), mix(2, w, n, nw, ne), mix(3, w, ww, n, ne), mix(4, w, n, nn, nw, ne, ww), mix(5, w, ww, at(x - 3, y), n), mix(6, n, ne, at(x + 2, y - 1), w, nw, at(x - 2, y - 1)), mix(7, n, nn, at(x, y - 3), w)];
      for (let k = 4; k >= 0; k--) { const bit = this.tape.bit(g.guess(keys, node, 0, 0), cells ? (cells[i] >> k) & 1 : 0); g.learn(bit); node = node * 2 + bit; } out[i] = node & 31;
    }
    return out;
  }
}

// Bytes as letters that need no care in a link.
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const toLetters = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 3) { const v = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0), n = Math.min(4, bytes.length - i + 1); for (let k = 0; k < n; k++) s += ABC[(v >> (18 - 6 * k)) & 63]; } return s; };
export const fromLetters = (s) => { const out = []; let v = 0, n = 0; for (const c of s) { const i = ABC.indexOf(c); if (i < 0) throw new Error('This is no run'); v = ((v << 6) | i) & 0xffffff; n += 6; if (n >= 8) { n -= 8; out.push((v >> n) & 255); } } return Uint8Array.from(out); };
