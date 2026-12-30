// The second way of packing a run (game/run.js): all of the dungeon, and what the hero did there, in the same short link.
//
// The levels themselves are not in it. NetHack makes them again (rebuild.js) out of the game's number and the few facts each was made of, and
// the link only says which of it was seen, what is different now, and where the marks go (deeds.js). Whoever writes a link has the
// levels built too, and a fact is only written down where guessing it would have given another level.
//
// Every bit is guessed first, as in squeeze.js, and the better the guess the less there is to write. The same function writes and reads:
// what it is given counts when writing, and what it gives back is the same either way. So nothing here may ever change, nor the two
// files of texts it has read beforehand. How NetHack makes a level may change, but then it has to know the old way too: see `rules`.
import { COLS, ROWS } from '../protocol.js';
import { monsters } from '../engine/glyphs.js';
import { Atlas, extent, ITEMS, KINDS } from './atlas.js';
import { Deeds } from './deeds.js';
import { Builder, RULES } from './rebuild.js';
import { fromLetters, Squeeze, toLetters } from './squeeze.js';
import phrases from '../data/phrases.json' with { type: 'json' };
import endings from '../data/endings.json' with { type: 'json' };

const N = COLS * ROWS, BROKEN = 'This is no run';
const ROLES = ['Archeologist', 'Barbarian', 'Caveman', 'Healer', 'Knight', 'Monk', 'Priest', 'Rogue', 'Ranger', 'Samurai', 'Tourist', 'Valkyrie', 'Wizard'], RACES = ['human', 'elf', 'dwarf', 'gnome', 'orc'], SEXES = ['male', 'female'], ALIGNS = ['lawful', 'neutral', 'chaotic'];

// ---- guessing ----
// From how sure something is (-2047 to 2047) to how likely it is (0 to 4095), and back. Whole numbers only, because browsers do not agree on the others.
const CURVE = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094];
const squash = (d) => { if (d > 2047) return 4095; if (d < -2047) return 0; const w = d & 127, i = (d >> 7) + 16; return (CURVE[i] * (128 - w) + CURVE[i + 1] * w + 64) >> 7; };
const STRETCH = new Int16Array(4096); { let at = 0; for (let x = -2047; x <= 2047; x++) { const v = squash(x); for (let i = at; i <= v; i++) STRETCH[i] = x; at = Math.max(at, v + 1); } STRETCH.fill(2047, at); }
const mix = (...ns) => { let h = 0x1234567; for (const n of ns) { h = Math.imul(h ^ n, 0x5bd1e995); h ^= h >>> 13; } return h; }, CONF = Array.from({ length: 256 }, (_, c) => Math.min(16, 2 + c * 2)), inside = (v) => Math.max(-2047, Math.min(2047, Math.floor(v / 65536)));

// `n` guessers, each looking at something else, and two judges who weigh what they say, by how right they have been: one for each of `sets`, one for each of `sets2`.
class Guesser {
  constructor(n, bits, { sets = 1, sets2 = 1, more = 0, speed = 8, first = 7209, limit = 250 } = {}) {
    const m = n * 2 + more; Object.assign(this, { n, m, more, speed, limit, shift: 32 - bits, size: 1 << bits, seen: new Uint32Array(n << bits), say: new Int32Array(m), at: new Int32Array(n), w1: new Int32Array(sets * m).fill(first), w2: new Int32Array(sets2 * m).fill(first), o1: 0, o2: 0, p1: 2048, p2: 2048 });
  }
  copy() { return Object.assign(Object.create(Guesser.prototype), this, { seen: this.seen.slice(), w1: this.w1.slice(), w2: this.w2.slice() }); }
  // keys: a number for what each guesser looks at. more: other opinions, from -2047 to 2047. Gives how likely a 1 is, of 4096.
  guess(keys, node, set = 0, set2 = 0, more = null) {
    const { n, m, say, at, w1, w2, seen, shift, size } = this, o1 = (this.o1 = set * m), o2 = (this.o2 = set2 * m); let s1 = 0, s2 = 0; node = Math.imul(node, 0x9e3779b1);
    for (let i = 0; i < n; i++) {      // of what it has seen: how often it was a 1 in the upper half, and below it how to know that this is the one, and how often it was seen
      let h = Math.imul(keys[i] ^ node, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); const k = (at[i] = i * size + (h >>> shift)), t = h & 255, v = seen[k], c = v & 255;
      if (c && ((v >>> 8) & 255) === t) { const p = v >>> 20; say[2 * i] = STRETCH[p]; say[2 * i + 1] = ((p - 2048) * CONF[c]) >> 4; } else { seen[k] = (0x80000000 | (t << 8)) >>> 0; say[2 * i] = say[2 * i + 1] = 0; }
    }
    for (let i = 0; i < this.more; i++) say[2 * n + i] = more[i]; for (let i = 0; i < m; i++) { const v = say[i]; s1 += v * w1[o1 + i]; s2 += v * w2[o2 + i]; }
    const a = inside(s1), b = inside(s2); this.p1 = squash(a); this.p2 = squash(b); return Math.max(1, Math.min(4095, squash((a + b) >> 1)));
  }
  learn(bit) {
    const { n, m, say, at, w1, w2, o1, o2, seen, limit } = this, e1 = ((bit << 12) - this.p1) * this.speed, e2 = ((bit << 12) - this.p2) * this.speed, to = bit ? 65535 : 0; for (let i = 0; i < m; i++) { const v = say[i]; w1[o1 + i] += (v * e1 + 32768) >> 16; w2[o2 + i] += (v * e2 + 32768) >> 16; }
    for (let i = 0; i < n; i++) { const k = at[i], v = seen[k], c = v & 255, o = v >>> 16; seen[k] = (((o + Math.trunc((to - o) * 10 / (c * 10 + 11))) << 16) | (v & 0xff00) | (c < limit ? c + 1 : c)) >>> 0; }
  }
}

// ---- words ----
// A reader of what NetHack writes. It looks at the letters before, at the words before, at the line above, and for the last two places that went like this one.
class Reader {
  constructor() { this.g = new Guesser(12, 19, { sets: 48, sets2: 1024, more: 2 }); this.h = []; this.word = this.last = this.last2 = this.line = this.head = this.page = this.col = this.same = 0; this.above = []; this.row = []; this.short = new Map(); this.long = new Map(); this.like = -1; }
  copy() { return Object.assign(new.target ? this : Object.create(Reader.prototype), this, { g: this.g.copy(), h: this.h.slice(), above: this.above.slice(), row: this.row.slice(), short: new Map(this.short), long: new Map(this.long) }); }
  // One byte, by way of `bit(p, b)`.
  byte(v, code) {
    const { h, col, above } = this, n = h.length, a = h[n - 1] ?? 0, b = h[n - 2] ?? 0, c = h[n - 3] ?? 0, d = h[n - 4] ?? 0, e = h[n - 5] ?? 0, f = h[n - 6] ?? 0;
    const keys = [1, mix(2, a), mix(3, a, b), mix(4, a, b, c), mix(5, a, b, c, d), mix(6, a, b, c, d, e, f), mix(7, this.word, this.last), mix(8, this.word, this.line), mix(9, this.word, this.last, this.last2), mix(10, this.word, this.head), mix(11, this.page, col > 8 ? 9 : col, a), mix(12, above[col] ?? 0, above[col + 1] ?? 0, a, this.head)];
    let node = 1; const next = this.like >= 0 ? h[this.like] | 256 : 0, sure = Math.min(2000, 250 + this.same * 90), far = this.same < 6 ? 1 : this.same < 10 ? 2 : this.same < 16 ? 3 : this.same < 28 ? 4 : 5;
    for (let i = 7; i >= 0; i--) { const on = next && next >> (i + 1) === node, p = this.g.guess(keys, node, (on ? far : 0) * 8 + i, Math.min(3, col) * 256 + node, [on ? ((next >> i) & 1 ? sure : -sure) : 0, 256]), bit = code(p, (v >> i) & 1); this.g.learn(bit); node = node * 2 + bit; }
    v = node & 255; h.push(v); if (this.like >= 0 && h[this.like] === v) { this.like++; this.same++; } else { this.like = -1; this.same = 0; } this.row.push(v); this.col++;
    if (v === 10 || v < 8) { this.last = this.last2 = this.word = this.line = this.head = this.col = 0; this.above = this.row; this.row = []; if (v === 1) this.page = 0; else if (!this.page) this.page = mix(...this.above.slice(0, 8)); }
    else if (v === 32) { this.line = mix(this.line, this.word); this.head ||= this.word; this.last2 = this.last; this.last = this.word; this.word = 0; } else this.word = mix(this.word, v);
    const s = mix(v, a, b, c), l = mix(v, a, b, c, d, e); if (this.like < 0 && n > 5) { let at = this.long.get(l); if (at !== undefined) { this.like = at; this.same = 6; } else if ((at = this.short.get(s)) !== undefined) { this.like = at; this.same = 4; } } if (n > 3) { this.short.set(s, n + 1); this.long.set(l, n + 1); }
    return v;
  }
}
// What it reads beforehand takes a moment, so that is only done once.
let read = null; function reader() { if (!read) { read = new Reader(); for (const v of new TextEncoder().encode(phrases.text + endings.text)) read.byte(v, (p, b) => b); } return read.copy(); }

// ---- writing and reading ----
class Pen {
  constructor(bytes = null) { this.reading = !!bytes; this.squeeze = new Squeeze('', bytes); this.tape = this.squeeze.tape; this.bit = (p, b) => this.tape.bit(p, b ? 1 : 0); this.g = {}; }
  // Another pen that goes on from here: it has written all of this, and forgotten how it guessed.
  branch() { const p = new Pen(), { lo, hi, out } = this.tape; Object.assign(p.tape, { lo, hi, out: out.slice() }); return p; }
  letters() { return toLetters(this.tape.end()); }
  // A whole number under n, all of them as likely.
  flat(v, n) { let lo = 0, hi = n; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.bit(Math.round((4096 * (hi - mid)) / (hi - lo)), v >= mid)) lo = mid; else hi = mid; } return lo; }
  // A number of so many bits. Each `name` learns by itself, from what `keys` say.
  guess(name, v, bits, keys) { const g = (this.g[name] ||= new Guesser(keys.length, 14, { first: Math.floor(60000 / keys.length), speed: 12 })); let node = 1; for (let i = bits - 1; i >= 0; i--) { const b = this.bit(g.guess(keys, node), (v >> i) & 1); g.learn(b); node = node * 2 + b; } return node - (1 << bits); }
  yes(name, v, ...keys) { return this.guess(name, v ? 1 : 0, 1, keys.length ? keys : [0]) === 1; }
  // A number of any size, the small ones for less.
  count(name, v, ...keys) { const n = this.num(name, v, ...keys); if (n > 9999) throw new Error(BROKEN); return n; }
  num(name, v, ...keys) { const w = (v ?? 0) + 1, e = this.guess(name, 31 - Math.clz32(w), 5, [0, ...keys.map((k) => mix(9, k))]); let u = 1; for (let i = e - 1; i >= 0; i--) u = u * 2 + this.bit(2048, (w >> i) & 1); return u - 1; }
  whole(name, v, ...keys) { const minus = this.yes(`${name}-`, v < 0, ...keys), n = this.num(name, Math.abs(v ?? 0), ...keys); return minus ? -n : n; }
  text(v) { const r = (this.reader ||= reader()), out = [], all = v === undefined ? null : new TextEncoder().encode(v); for (let i = 0; ; i++) { const b = r.byte(all ? all[i] ?? 0 : 0, this.bit); if (!b) break; out.push(b); if (out.length > 60000) throw new Error(BROKEN); } return new TextDecoder().decode(Uint8Array.from(out)); }
}

// ---- the dead ----
// NetHack lists them by how strong they are, so there is only a yes or no for each kind, and how many. MIGHT: how strong, in its own order of kinds.
const MIGHT = '21335915645600122446555777<126662445566<569123469=12333645601225789333011233353572568<>D0122331255:<344457345678589?073598:>@C0245456<<<<<<<<<<??????????88888011113313356689::@@??1234;>AI34556678333368:<579356:7<5<144666799;=9:<L36=8245567012234638<3345679;>@B02250456899<<<<<I68;:<6:DND:<866787899;;==@bhrxyz{|NNNh735757D012356680:::::::::::::DDDDDIIDDDDDD@@@B?I@?????55555555555555';
const NAMES = phrases.text.split('\n').slice(0, MIGHT.length), KIND = new Map(NAMES.map((n, i) => [n, i])), PAGE = '\x01', DEAD = 'lVanquished creatures:';
const BY_MIGHT = NAMES.map((_, i) => i).sort((a, b) => MIGHT.charCodeAt(b) - MIGHT.charCodeAt(a) || a - b);
const ONLY = new Set([228, 274, 276, 285, 286, 303, 304, 305, 306, 307, 308, 309, 310, 311, 312, 313, 330, ...Array.from({ length: 25 }, (_, i) => 344 + i)]);      // there is one of each of these, called "the Oracle" or "Medusa"
const SAME = /(-hai|manes|ninja|ronin|roshi|tengu|ki-rin|Nazgul|piranha|samurai|fish)$/, ODD = { mumak: 'mumakil', djinni: 'djinn', erinys: 'erinyes', 'lurker above': 'lurkers above', human: 'humans', shaman: 'shamans', Cyclops: 'Cyclopes', vortex: 'vortices', nemesis: 'nemeses', incubus: 'incubi', succubus: 'succubi' };
function plural(name) {
  if (ODD[name] || SAME.test(name)) return ODD[name] || name; const cut = name.lastIndexOf(' ') + 1, w = name.slice(cut), to = (a, b) => w.replace(a, b);
  return name.slice(0, cut) + (ODD[w] || (/man$/.test(w) ? to(/man$/, 'men') : /us$/.test(w) && !/(lotus|wumpus)$/.test(w) ? to(/us$/, 'i') : /ium$/.test(w) ? to(/um$/, 'a') : /[lraeiou]f$/.test(w) ? to(/f$/, 'ves') : /[zxs]$|[cs]h$/.test(w) ? `${w}es` : /[^aeiou]y$/.test(w) ? to(/y$/, 'ies') : `${w}s`));
}
const RANK = []; BY_MIGHT.forEach((k, i) => { RANK[k] = i; });
const TIMES = ['', '', ' (twice)', ' (thrice)'];
function bodies(k, n, the) { const name = NAMES[k]; if (ONLY.has(k)) return `${the ? 'the ' : '    '}${name}${n < 2 ? '' : TIMES[n] || ` (${n} times)`}`; return n === 1 ? (/^[aeiou]/i.test(name) ? ` an ${name}` : `  a ${name}`) : `${String(n).padStart(3)} ${plural(name)}`; }
export const toll = (dead) => [DEAD, '', ...[...dead].sort((a, b) => RANK[a.k] - RANK[b.k]).map((d) => bodies(d.k, d.n, d.the)), ...(dead.length > 1 ? ['', `${dead.reduce((s, d) => s + d.n, 0)} creatures vanquished.`] : [])].join('\n');
const LINES = new Map(NAMES.flatMap((n, k) => [[n, k], [plural(n), k]]).reverse());
// The kinds on such a page, or null if it is not quite as expected.
function counted(page) { const dead = []; for (const l of page.split('\n').slice(2)) { if (!l || / vanquished\.$/.test(l)) continue; const m = /^(the |\s*(?:an? |(\d+) )?)(.+?)(?: \((twice|thrice|(\d+) times)\))?$/.exec(l), k = m && LINES.get(m[3]); if (k === undefined || k === null) return null; dead.push({ k, n: m[2] ? +m[2] : m[4] ? +m[5] || { twice: 2, thrice: 3 }[m[4]] : 1, the: m[1] === 'the ' }); } return toll(dead) === page && dead.length ? dead : null; }
function bury(pen, dead) {
  const by = dead && new Map(dead.map((d) => [d.k, d])), out = []; let was = 0, was2 = 0, big = 0;
  for (const k of BY_MIGHT) {
    const one = ONLY.has(k) ? 1 : 0, d = by?.get(k), band = MIGHT.charCodeAt(k) >> 1, yes = pen.yes('dead', d, mix(1, one), mix(2, band, one), mix(3, was, was2, one)); was2 = was; was = yes ? 1 : 0; if (!yes) continue;
    const n = 1 + pen.num('many', d && d.n - 1, one, mix(1, band, one), mix(2, big, one)), the = one ? pen.yes('the', d?.the) : false; big = Math.min(9, 31 - Math.clz32(n)); out.push({ k, n, the });
  }
  return out;
}
// All the words of a run (run.js), as one text. The list of the dead is taken out of it, and only its place is left.
function tell(pen, all) {
  const pages = all?.split(PAGE), i = pages ? pages.findIndex((p) => p.startsWith(DEAD)) : -1, dead = i < 0 ? null : counted(pages[i]); if (dead) pages[i] = DEAD;
  const text = pen.text(pages?.join(PAGE)); if (!pen.yes('list', dead)) return { text, dead: null }; const found = bury(pen, dead); return { text: text.split(PAGE).map((p) => (p === DEAD ? toll(found) : p)).join(PAGE), dead: found };
}

// ---- what is left out ----
// Should it be too long, these go, in this order and never another. Each step leaves out all that the ones before it did.
//   glaze: of how many squares where blows fell one is kept. edge: how big the pieces are in which was seen or not. spots: where exactly the first of a kind fell,
//   floor: what was picked up and dropped. strays: the first of a kind that did not live where it fell. yellow: where health was low, but not very. dug: how the level itself was changed.
const ALL = { glaze: 1, edge: 0, spots: true, floor: true, strays: true, yellow: true, dug: true };
const STEPS = [{}, { glaze: 2 }, { glaze: 4 }, { glaze: 0 }, { edge: [2, 1] }, { edge: [3, 2] }, { edge: [4, 3] }, { edge: [6, 4] }, { edge: [10, 7] }, { edge: [80, 21] }, { spots: false }, { floor: false }, { strays: false }, { yellow: false }, { dug: false }], KEEP = STEPS.map((_, i) => Object.assign({}, ALL, ...STEPS.slice(0, i + 1)));
const LESS = [['glaze', 'some of the marks of blows'], ['edge', 'the exact edges of what was explored'], ['spots', 'where exactly the first of each kind fell'], ['floor', 'what was picked up'], ['strays', 'the first of the kinds that were only passing through'], ['yellow', 'the lighter wounds'], ['dug', 'what was dug and opened']];
export const lost = (step) => LESS.filter(([k]) => KEEP[step][k] !== ALL[k]).map(([k, w]) => (k === 'glaze' && !KEEP[step].glaze ? 'the marks of blows' : w)), LAST = STEPS.length - 1;

// ---- the facts ----
// They are guessed to be what they were the last time one was told, but for the hero's alignment: that is guessed to have gone from what everybody
// starts with to what it was in the end, a little with every level. Where that will not do, one of MORALS mostly will: it only matters which way some dice fall.
const LISTS = { artifacts: 1, gone: 1, left: 1 }, FACTS = ['abuse', 'luck', 'align', 'world', 'fort', 'deepest', 'artifacts', 'gone', 'left'];
const fresh = () => ({ abuse: 0, luck: 0, align: 0, world: 1, fort: 0, deepest: 0, artifacts: [], gone: [], left: [] }), alike = (a, b) => (typeof a === 'object' ? a.length === b.length && a.every((v, i) => v === b[i]) : a === b), asIf = (s, f, record) => ({ level: f.level, xl: f.xl, ...s, record });
const MORALS = [-40, -15, -10, -5, 0, 3, 6, 10, 15, 22, 33, 50, 75, 110, 170, 250, 400, 700, 1200, 2500], rung = (v) => { let k = 0; while (k < MORALS.length - 1 && MORALS[k + 1] <= v) k++; return k; }, morals = (last, i, n) => 10 + Math.floor(((last - 10) * i) / Math.max(1, n - 1));
function fact(pen, k, v, was) {
  if (!LISTS[k]) return was + pen.whole(k, v === undefined ? 0 : v - was); const n = pen.count(`${k}#`, v?.length), out = []; let from = 0;
  for (let i = 0; i < n; i++) { const known = pen.yes('known', v && was.includes(v[i]) && was.find((o) => o >= from) === v[i]); from = known ? was.find((o) => o >= from) ?? 0 : from + pen.num(k, v && v[i] - from); out.push(from); from++; } return out;
}
// The game itself, and of every level its number, the hero's level of experience and what else had to be told. levels: [{ level, facts, tell, moral }]
function head(pen, h) {
  const of = (list, v) => list[pen.flat(list.indexOf(v), list.length)], word = (v) => pen.flat(Math.floor((v ?? 0) / 65536), 65536) * 65536 + pen.flat((v ?? 0) % 65536, 65536), b = h?.begun, begun = { number: word(b?.number), role: of(ROLES, b?.role), race: of(RACES, b?.race), gender: of(SEXES, b?.gender), align: of(ALIGNS, b?.align) }; if (pen.yes('debug', b?.debug)) begun.debug = true; begun.born = word(b?.born);
  const n = pen.flat(h?.levels.length, 128), levels = [], been = new Set(); let at = 0, way = 1; const deep = () => Math.max(0, ...[...been].filter((o) => o < 48)) + 1;
  for (let i = 0; i < n; i++) {
    const l = h?.levels[i]; let next = at + way; while (been.has(next)) next += way; if (pen.yes('on', l && l.level === next)) at = next; else { at = pen.yes('back', l && l.level === deep()) ? deep() : pen.flat(l && l.level + 64, 256) - 64; way = pen.yes('up', h && h.levels[i + 1]?.level === at - 1) ? -1 : 1; } been.add(at); levels.push({ level: at, facts: pen.yes('bare', l && !l.facts) ? null : {} });
  }
  const some = levels.filter((l) => l.facts), from = h?.levels.filter((l) => l.facts), last = pen.whole('last', from?.at(-1)?.facts.record); let xl = 1, now = fresh();
  some.forEach((l, i) => {
    const f = from?.[i]; xl += pen.whole('xl', f ? f.facts.xl - xl : 0); let record = morals(last, i, some.length);
    if (pen.yes('told', f && (f.tell.length || f.moral !== null), i ? 1 : 0)) {
      if (pen.yes('moral', f && f.moral !== null)) { const k = rung(record); record = pen.yes('exact', f?.moral === -1) ? record + pen.whole('record', f ? f.facts.record - record : 0) : MORALS[k + pen.whole('rung', f ? f.moral - k : 0)]; if (record === undefined) throw new Error(BROKEN); }
      now = { ...now }; for (const k of FACTS) if (pen.yes('which', f?.tell.includes(k), mix(1, FACTS.indexOf(k)))) now[k] = fact(pen, k, f?.facts[k], now[k]);
    }
    l.facts = asIf(now, { level: l.level, xl }, record); if (!i) now = { ...now, world: now.world & ~1 };
  });
  return { begun, levels };
}
const twin = (a, b) => a.name === b.name && a.style === b.style && alike(a.squares, b.squares) && alike(a.items, b.items) && JSON.stringify([a.traps, a.who]) === JSON.stringify([b.traps, b.who]);
// What will be guessed for each level by whoever reads what has been told so far: the same steps as in head().
function guessed(some) {
  const last = some.at(-1)?.facts.record; let now = fresh();
  return some.map((l, i) => { const usual = morals(last, i, some.length); now = { ...now }; for (const k of l.tell) now[k] = l.facts[k]; const f = asIf(now, l.facts, l.moral === null ? usual : l.moral < 0 ? l.facts.record : MORALS[l.moral]); if (!i) now = { ...now, world: now.world & ~1 }; return f; });
}
// Finds out which facts have to be told for each level to come out as it was.
async function enough(builder, levels) {
  const some = levels.filter((l) => l.facts), truth = await builder.build(some.map((l) => l.facts)), same = (f, g) => f.record === g.record && FACTS.every((k) => alike(f[k], g[k])); some.forEach((l, i) => { l.built = truth[i]; l.tell = []; l.moral = null; });
  for (let round = 0; round < 9; round++) {
    const say = guessed(some), todo = some.map((_, i) => i).filter((i) => !same(some[i].facts, say[i])), got = await builder.build(todo.map((i) => say[i])), wrong = todo.filter((i, j) => !twin(got[j], some[i].built)); if (!wrong.length) return;
    for (const i of wrong) {
      const l = some[i], { facts } = l; if (round > 6) { l.tell = [...FACTS]; l.moral = -1; continue; } const is = async (list) => (await builder.build(list)).findIndex((o) => twin(o, l.built)), base = guessed(some)[i]; if (round || i !== wrong[0]) if ((await is([base])) === 0) continue;
      const off = FACTS.filter((k) => !alike(facts[k], base[k])), told = (keys, record) => ({ ...base, ...Object.fromEntries(keys.map((k) => [k, facts[k]])), record }), more = (keys) => FACTS.filter((k) => keys.includes(k) || l.tell.includes(k));
      // First with one thing told, then with another alignment, then with all of it, less what turns out not to matter.
      const k = await is(off.map((o) => told([o], base.record))), near = MORALS.map((_, i) => i).sort((a, b) => Math.abs(a - rung(base.record)) - Math.abs(b - rung(base.record))), moral = async (keys) => { for (let i = 0; i < near.length; i += 5) { const m = await is(near.slice(i, i + 5).map((o) => told(keys, MORALS[o]))); if (m >= 0) return near[i + m]; } return -1; };
      if (k >= 0) { l.tell = more([off[k]]); continue; } const m = await moral([]); if (m >= 0) { l.moral = m; continue; }
      let keys = off; for (const o of off) { const less = keys.filter((t) => t !== o); if ((await is([told(less, facts.record)])) === 0) keys = less; } l.tell = more(keys); l.moral = (await is([told(keys, base.record)])) === 0 ? l.moral : await moral(keys);
    }
  }
}
// To know that they have been built as they were.
const sum = (built) => { let h = 7; for (const b of built) { for (let i = 0; i < N; i++) if (b.squares[i] || b.items[i]) h = mix(h, i, b.squares[i], b.items[i]); for (const t of b.traps) h = mix(h, t.x, t.y, t.kind); for (const w of b.who) h = mix(h, w.x, w.y, KIND.get(w.name) ?? 0); } return h >>> 0 & 0xffff; };

// ---- the levels ----
const K = Object.fromEntries(KINDS.map((k, i) => [k, i])), SHUT = new Set([K.none, K.wall, K.bars, K.tree]), D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], x = (i) => i % COLS, y = (i) => Math.floor(i / COLS);
const near = Array.from({ length: N }, (_, i) => D8.map(([a, b]) => (x(i) + a >= 0 && x(i) + a < COLS && y(i) + b >= 0 && y(i) + b < ROWS ? i + a + b * COLS : -1)));
// The floors of a level in the order somebody would come to them, and then the walls and all that is around them.
function spread({ squares }) { const got = new Uint8Array(N), out = [], from = []; for (let i = 0; i < N; i++) if (squares[i] === K.up || squares[i] === K['branch up']) from.push(i); for (let i = 0; i < N; i++) if (!SHUT.has(squares[i])) from.push(i); for (const s of from) { if (got[s]) continue; got[s] = 1; let k = out.length; out.push(s); for (; k < out.length; k++) for (const n of near[out[k]]) if (n >= 0 && !got[n] && !SHUT.has(squares[n])) { got[n] = 1; out.push(n); } } const floors = out.length; for (let i = 0; i < N; i++) if (!got[i] && squares[i]) out.push(i); return { order: out, floors }; }
// Pieces of floor that go together: a small room, or so many squares of anything else.
function pieces({ squares }, [w, h]) {
  const id = new Int32Array(N).fill(-1), free = (i) => !SHUT.has(squares[i]) && squares[i] !== K.hall && squares[i] !== K.door && squares[i] !== K.doorway; let rooms = 0;
  for (let i = 0; i < N; i++) { if (id[i] >= 0 || !free(i)) continue; const room = [i]; id[i] = 0; for (let k = 0; k < room.length; k++) for (const n of near[room[k]].slice(0, 4)) if (n >= 0 && id[n] < 0 && free(n)) { id[n] = 0; room.push(n); } if (room.length <= 14 * w) { rooms++; for (const r of room) id[r] = 100000 + rooms; } else for (const r of room) id[r] = Math.floor(y(r) / h) * 100 + Math.floor(x(r) / w); }
  for (let i = 0; i < N; i++) if (id[i] < 0 && !SHUT.has(squares[i])) id[i] = 50000 + Math.floor(y(i) / h) * 100 + Math.floor(x(i) / w); return id;
}
// What is around the floors that were seen was seen too.
const around = (squares, seen) => { for (let i = 0; i < N; i++) if (squares[i] && SHUT.has(squares[i])) seen[i] = near[i].some((n) => n >= 0 && !SHUT.has(squares[n]) && seen[n]) ? 1 : 0; };

// Which squares of a level that was built were seen. Squares of plain rock never are.
function explored(pen, how, built, seen) {
  const { squares } = built, { order, floors } = spread(built), out = new Uint8Array(N), done = new Uint8Array(N);
  if (how.edge) {
    const id = pieces(built, how.edge), said = new Map(), size = new Map(); let last = 1; for (const p of id) size.set(p, (size.get(p) || 0) + 1);
    for (let k = 0; k < floors; k++) { const i = order[k], p = id[i]; if (!said.has(p)) { let on = 0, off = 0; for (const n of near[i]) if (n >= 0 && said.has(id[n])) { if (said.get(id[n])) on = 1; else off = 1; } last = pen.yes('piece', seen?.[i], mix(1, on, off), mix(2, on, off, last, k ? 1 : 0), mix(3, on, off, p >= 100000 ? 2 : p >= 50000 ? 1 : 0, Math.min(7, size.get(p) >> 1))) ? 1 : 0; said.set(p, last); } out[i] = said.get(p); } around(squares, out); return out;
  }
  let was = 0, was2 = 0; order.forEach((i, k) => {
    let on = 0, off = 0, on2 = 0, off2 = 0, kinds = 0; near[i].forEach((n, d) => { if (n < 0) return; const s = SHUT.has(squares[n]) ? 1 : 0; if (done[n]) { if (out[n]) (d < 4 ? on++ : on2++); else (d < 4 ? off++ : off2++); } if (!s) kinds++; }); const kind = squares[i], about = mix(on, off, on2, off2), wall = k >= floors ? 1 : 0;
    was2 = was; was = out[i] = pen.yes(wall ? 'seen wall' : 'seen', seen?.[i], mix(1, about, kind), mix(2, on + on2, off + off2, kinds), mix(3, was, was2, about), mix(4, was, kind, on > 0 ? 1 : 0, off > 0 ? 1 : 0), mix(5, on + on2 > 0 ? 1 : 0, off + off2 > 0 ? 1 : 0)) ? 1 : 0; done[i] = 1;
  }); return out;
}

// How a level looks now, against how it was built. Gives { squares, items }.
function changed(pen, how, built, seen, now) {
  const squares = new Uint8Array(N), items = new Uint8Array(N), trap = new Map(built.traps.map((t) => [t.y * COLS + t.x, t.kind])), dug = how.dug && pen.yes('dug', now && now.squares.some((k, i) => k && !built.squares[i]));
  let any = 0; const own = (i) => (i >= 0 && squares[i] ? (built.squares[i] ? 1 : 2) : 0);
  for (let i = 0; i < N; i++) {
    const k = built.squares[i]; if (!k) { if (!dug || !pen.yes('dig', now?.squares[i], any, mix(1, own(i - 1), own(i - COLS), own(i - COLS - 1), own(i - COLS + 1)), mix(2, any, own(i - 1) + own(i - COLS) + own(i - COLS - 1) + own(i - COLS + 1), near[i].some((n) => n >= 0 && seen[n]) ? 1 : 0))) continue; } else if (!seen[i]) continue;
    const t = trap.get(i) ?? 0, v = now && (now.squares[i] || k); if (t && pen.yes('trap', v === t, mix(1, t))) squares[i] = t; else if (k && (!how.dug || !pen.yes('other', v !== k, k))) squares[i] = k; else squares[i] = pen.guess('kind', v, 5, [1, mix(2, k)]);
  }
  for (let i = 0; i < N; i++) { if (!squares[i]) continue; const o = built.items[i]; if (!how.floor) { items[i] = o; continue; } const v = now?.items[i]; items[i] = pen.yes('thing', v !== o, mix(1, o ? 1 : 0), mix(2, o), mix(3, squares[i], o ? 1 : 0)) ? pen.guess('item', v, 5, [1, mix(2, o)]) : o; }
  // Things on squares that nothing is known of.
  const loose = now && how.floor ? [...now.items.keys()].filter((i) => now.items[i] && !squares[i]) : []; for (let n = pen.count('loose', loose.length), k = 0; k < n; k++) { const i = pen.flat(loose[k], N); items[i] = pen.guess('item', now?.items[i], 5, [1, 2]); }
  return { squares, items };
}
// A level that is nothing like it was built, or that nobody can build, whole.
function drawn(pen, now) {
  const { x0, y0, x1, y1 } = (now && extent(now)) || { x0: 0, y0: 0, x1: 0, y1: 0 }, left = pen.flat(x0, COLS), top = pen.flat(y0, ROWS), w = 1 + pen.flat(x1 - x0, COLS), h = 1 + pen.flat(y1 - y0, ROWS), cut = (from) => from && Uint8Array.from({ length: w * h }, (_, i) => from[(top + Math.floor(i / w)) * COLS + left + (i % w)]), put = (from) => { const to = new Uint8Array(N); from.forEach((v, i) => { to[(top + Math.floor(i / w)) * COLS + left + (i % w)] = v; }); return to; };
  if (left + w > COLS || top + h > ROWS) throw new Error(BROKEN); const squares = pen.squeeze.map(cut(now?.squares), w * h, w), items = pen.squeeze.map(cut(now?.items), w * h, w, squares); return { squares: put(squares), items: put(items) };
}

// The marks on a level: scars, blows, whoever fell first there, what was taken.
function marks(pen, how, built, now, deeds, level, dead, strict) {
  const d = deeds.from?.get(level), spots = [], glaze = d && new Set(d.glaze.map(([a, b]) => b * COLS + a)), scar = d && new Map(d.scars.filter((s) => how.yellow || s.how === 'red').map((s) => [s.y * COLS + s.x, s.how])), put = (kind, i, more) => deeds.to.mark(level, kind, x(i), y(i), more), HOW = ['yellow', 'red'];
  for (let i = 0; i < N; i++) if (now.squares[i] && !SHUT.has(now.squares[i])) spots.push(i); const known = new Set(spots), kept = (i) => how.glaze === 1 || (how.glaze && (mix(i, 5) >>> 4) % how.glaze === 0), place = (i) => { const k = pen.yes('spot', known.has(i), 0) ? spots[pen.flat(spots.indexOf(i), spots.length)] : pen.flat(i, N); return k; };
  const one = (i, ways) => put('scar', i, how.yellow ? HOW[pen.yes('red', ways === 'red') ? 1 : 0] : 'red'), odd = (name, list) => { const l = list.filter((i) => !known.has(i)), n = pen.count(`${name}?`, l.length), out = []; for (let k = 0; k < n; k++) out.push(pen.flat(l[k], N)); return out; };
  if (pen.yes('scars', scar?.size)) { for (const i of spots) if (pen.yes('scar', scar?.has(i), 0, mix(1, Math.min(9, spots.length >> 5)))) one(i, scar?.get(i)); for (const i of odd('scar', scar ? [...scar.keys()] : [])) one(i, scar?.get(i)); }
  if (how.glaze && pen.yes('blows', glaze?.size)) {
    const on = new Uint8Array(N); let sofar = 0, been = 0; for (const i of spots) { if (!kept(i)) continue; const at = (k) => (i + k >= 0 ? on[i + k] : 0), a = at(-1) + at(-COLS), b = at(-COLS - 1) + at(-COLS + 1), c = at(-2) + at(-COLS * 2) + at(-COLS - 2) + at(-COLS + 2); been++; if (pen.yes('blow', glaze?.has(i), mix(1, a, b), mix(2, a, b, c), mix(3, now.squares[i], a + b), mix(4, Math.floor((sofar * 12) / been), a + b > 0 ? 1 : 0))) { on[i] = 1; sofar++; put('glaze', i); } }
    for (const i of odd('blow', glaze ? [...glaze].filter(kept) : [])) put('glaze', i);
  }
  // Most were killed where they lived, or near it.
  const all = d ? d.firsts.map((f) => ({ ...f, i: f.y * COLS + f.x, k: KIND.get(f.name) ?? -1 })) : null, put1 = (k, i, name) => { const { letter = '?', color = 7 } = monsters.find((m) => m.name === name) || {}; put('first', i, { name, letter, color }); if (k >= 0) dead.delete(k); }, home = new Set();
  for (const w of built?.who || []) {
    const k = KIND.get(w.name) ?? -1, i = w.y * COLS + w.x; if (!dead.has(k) || home.has(k)) continue; const f = all?.find((o) => o.k === k); if (!pen.yes('fell', f, now.squares[i] ? 1 : 0, mix(1, now.squares[i] ? 1 : 0, ONLY.has(k) ? 1 : 0, strict ? 1 : 0))) { home.add(k); continue; } let at = i;
    if (how.spots) { const dx = f ? f.x - w.x + 3 : 0, dy = f ? f.y - w.y + 3 : 0; if (pen.yes('close', f && dx >= 0 && dx < 7 && dy >= 0 && dy < 7)) { const a = pen.guess('dx', dx, 3, [1]); at = i + a - 3 + (pen.guess('dy', dy, 3, [1, mix(2, a)]) - 3) * COLS; } else at = place(f?.i); if (at < 0 || at >= N) throw new Error(BROKEN); } put1(k, at, w.name); if (f) f.done = true;
  }
  const strays = how.strays ? (all || []).filter((f) => !f.done) : [], n = how.strays ? pen.count('strays', strays.length) : 0;
  for (let j = 0; j < n; j++) { const f = strays[j], list = [...dead], known = pen.yes('kind?', f && f.k >= 0 && dead.has(f.k)), k = known ? list[pen.flat(list.indexOf(f?.k), list.length)] : -1, name = known ? NAMES[k] : pen.text(f?.name); put1(k, place(f?.i), name); }
  if (!how.floor) return; const taken = d ? d.taken.map((t) => ({ i: t.y * COLS + t.x, item: t.item })) : null, rest = taken && [...taken];
  if (built) for (let i = 0; i < N; i++) { const o = built.items[i]; if (!o || !now.squares[i] || now.items[i] === o) continue; const k = rest ? rest.findIndex((t) => t.i === i && t.item === o) : -1; if (pen.yes('taken', k >= 0, 0, mix(1, o))) { put('taken', i, { item: o }); rest?.splice(k, 1); } }
  for (let m = pen.count('more taken', rest?.length), j = 0; j < m; j++) { const i = place(rest?.[j].i); put('taken', i, { item: pen.guess('item', rest?.[j].item, 5, [1, 3]) }); }
}
// Every level, one after another. built: what the engine made of each, or null. from: the run's atlas, or null when reading.
function dungeon(pen, how, levels, built, dead, from) {
  const names = from?.deeds ? levels.flatMap((l) => (from.deeds.get(l.level)?.firsts || []).map((f) => KIND.get(f.name))) : [], strict = pen.yes('strict', dead && names.every((k) => k !== undefined && dead.some((d) => d.k === k))), left = new Set(strict ? dead?.map((d) => d.k) : NAMES.keys()), deeds = { from: from?.deeds, to: new Deeds() }, out = [];
  levels.forEach(({ level }, j) => {
    const b = built[j], was = from?.get(level); let now; const other = was && b ? was.squares.reduce((n, k, i) => n + (k && b.squares[i] !== k ? 1 : 0), 0) : 0, all = was ? was.squares.reduce((n, k) => n + (k ? 1 : 0), 0) : 0, whole = !b || pen.yes('whole', other > 12 && other * 3 > all);
    if (whole) now = drawn(pen, was); else { let seen = was && Uint8Array.from(was.squares, (k) => (k ? 1 : 0)); if (seen && how.edge) seen = blurred(b, how, seen, from.deeds.get(level)); seen = explored(pen, how, b, seen); now = changed(pen, how, b, seen, was); }
    const name = b && pen.yes('name', was?.name === b.name) ? b.name : pen.text(was?.name), style = b && pen.yes('style', was?.style === b.style) ? b.style : pen.text(was?.style); out.push({ level, name, style, ...now }); marks(pen, how, b, now, deeds, level, left, strict);
  });
  return { levels: out, deeds: deeds.to };
}
// What was seen, in pieces: all of one if most of it was, or if there is a mark on it that has to have somewhere to be.
function blurred(built, how, seen, d) {
  const id = pieces(built, how.edge), n = new Map(), on = new Map(), out = new Uint8Array(N); for (let i = 0; i < N; i++) if (id[i] >= 0) { n.set(id[i], (n.get(id[i]) || 0) + 1); on.set(id[i], (on.get(id[i]) || 0) + seen[i]); }
  if (d) for (const s of d.scars) if (how.yellow || s.how === 'red') { const p = id[s.y * COLS + s.x]; if (p >= 0) on.set(p, n.get(p)); } for (let i = 0; i < N; i++) if (id[i] >= 0) out[i] = 2 * on.get(id[i]) >= n.get(id[i]) ? 1 : 0; return out;
}

// ---- the whole ----
// Can this run be packed this way? Not if it was begun before levels could be built again.
export const able = ({ atlas }) => !!atlas?.begun && ROLES.includes(atlas.begun.role) && RACES.includes(atlas.begun.race) && SEXES.includes(atlas.begun.gender) && ALIGNS.includes(atlas.begun.align) && atlas.levels.size > 0 && atlas.levels.size < 128;
// words(without): all the text, but for some of the SPARE pages. Gives { code, step, without }, or null if even that is too long.
// options: { worker }, see rebuild.js, and for the tests { rules }, the rules to pack by, and { newest }, the newest that the worker knows.
export async function pack2(atlas, words, spare, bytes, options) {
  const levels = atlas.order.map((level) => ({ level, facts: atlas.born.get(level) || null })), builder = new Builder(atlas.begun, options); try { await enough(builder, levels); } finally { builder.close(); } const built = levels.map((l) => l.built || null);
  for (let without = 0; without <= spare; without++) {
    const text = words(without); if (text === null) continue; const start = new Pen(); start.flat(options?.rules ?? RULES, 64); const { dead } = tell(start, text), upto = start.branch(); head(upto, { begun: atlas.begun, levels }); upto.flat(sum(built.filter(Boolean)), 65536);
    const attempt = (step) => { const pen = upto.branch(); pen.flat(step, 32); dungeon(pen, KEEP[step], levels, built, dead, atlas); return pen.letters(); }, fits = (s) => (s.length * 3) / 4 <= bytes;
    // As little as possible is left out: `no` is too long, `yes` is not.
    let no = -1, yes = LAST, best = attempt(LAST); if (!fits(best)) continue; while (yes - no > 1) { const mid = no < 0 ? 0 : (no + yes) >> 1, s = attempt(mid); if (fits(s)) { yes = mid; best = s; } else no = mid; } return { code: best, step: yes, without };
  }
  return null;
}
const start = (letters) => { const pen = new Pen(fromLetters(letters)), rules = pen.flat(0, 64); return { pen, rules, ...tell(pen) }; };
// All that can be read without the engine: the words, and the number of the game, which its treasure room gets its looks from.
export const words2 = (letters) => { const { pen, text } = start(letters); pen.g = {}; pen.reader = null; return { text, seed: head(pen).begun.number }; };
export async function open2(letters, options) {
  const { pen, rules, text, dead } = start(letters), afresh = () => { pen.g = {}; pen.reader = null; }; if (!rules || rules > (options?.newest ?? RULES)) throw new Error(BROKEN); afresh(); const { begun, levels } = head(pen), check = pen.flat(0, 65536), some = levels.filter((l) => l.facts);
  const builder = new Builder(begun, { ...options, rules }); let made; try { made = await builder.build(some.map((l) => l.facts)); } finally { builder.close(); } if (sum(made) !== check) throw new Error('This dungeon cannot be built any more');
  afresh(); const step = pen.flat(0, 32), how = KEEP[step]; if (!how) throw new Error(BROKEN); const built = levels.map((l) => (l.facts ? made[some.indexOf(l)] : null)), { levels: all, deeds } = dungeon(pen, how, levels, built, dead, null);
  return { text, step, atlas: new Atlas({ seed: begun.number, begun, born: some.map((l) => l.facts), levels: all, deeds: deeds.save() }) };
}
