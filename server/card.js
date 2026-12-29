// The card a shared run has in a chat: a photograph of the hall of trophies with the hero of that run in it, how far they got and
// what ended it, and the dungeon they dug through. It is laid together from pictures of the real clay (server/art, made by
// scripts/card-art.mjs), as no server has a way to draw the clay itself. art(name) gives one of those files.
import { deepest, reached } from '../src/game/facts.js';
import { ROLES } from '../src/game/roles.js';
import { SKY } from '../src/game/tower.js';
import { themeFor } from '../src/view/themes.js';
import { blank, jpeg, lay, readPng } from './picture.js';

export const WIDE = 1200, HIGH = 630;
const INK = 0x4a2f3a, RED = 0xc8452c, BLUE = 0x3f6fb8, BROWN = 0x8a5a3a, EARTH = 0xa9714a, SHADE = 0x1a0f1c;
const SLAB = { x: 348, y: 88, w: 538, h: 394 }, STAND = { x: 150, y: 476, w: 288, h: 345 }, BLOCK = { x: 1077, y: 508, w: 226, h: 420 };      // where the words, the hero and the dungeon go. STAND and BLOCK: the middle of the foot
const STYLE = { 'The Gnomish Mines': 'mines', Sokoban: 'sokoban', 'Fort Ludios': 'ludios', Gehennom: 'gehennom', "Vlad's Tower": 'gehennom' };

const kept = new Map(), picture = (art, name) => { if (!kept.has(name)) kept.set(name, Promise.resolve(art(`${name}.png`)).then(readPng).catch((e) => { kept.delete(name); throw e; })); return kept.get(name); };
const mix = (a, b, t) => [16, 8, 0].reduce((v, s) => v | (Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s), 0);

// ---- words, in letters of clay ----
// The letters there are none of lose their accents, or are left out.
const ALIKE = { ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', ß: 'ss', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', þ: 'th', Þ: 'Th', ı: 'i' };
const plain = (s, at) => [...s.normalize('NFD').replace(/[^\x00-\x7f]/g, (c) => ALIKE[c] ?? c).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')].filter((c) => c === ' ' || at[c]).join('').replace(/ +/g, ' ').trim();
const SPACE = 0.36, GAP = 0.03;      // to a capital's height
function widthOf(s, { at, cap }) { let w = 0; for (const c of s) w += c === ' ' ? SPACE : at[c][2] / cap + GAP; return w - GAP; }
// align: 0 from the left, 0.5 in the middle. y is the line the letters stand on, size how high a capital is.
function write(to, type, s, x, y, size, tint, align = 0) {
  const { sheet, high, base, cap, at } = type, k = size / cap; let from = x - widthOf(s, type) * size * align;
  for (const c of s) { if (c === ' ') { from += SPACE * size; continue; } const [sx, line, w] = at[c]; lay(to, sheet, from, y - (high - base) * k, w * k, high * k, { from: [sx, line * high, w, high], tint }); from += w * k + GAP * size; }
}
function fold(s, type, most) { const out = []; let line = ''; for (const w of s.split(' ')) { const next = line ? `${line} ${w}` : w; if (line && widthOf(next, type) > most) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; }
// The biggest this can be written in so many lines.
function fit(s, type, wide, size, lines = 1) { for (let k = size; ; k -= 2) { const rows = fold(s, type, wide / k); if ((rows.length <= lines && rows.every((r) => widthOf(r, type) * k <= wide)) || k <= 16) return { size: k, rows: rows.slice(0, lines) }; } }

// ---- what stands beside them ----
const MODELS = new Map(ROLES.map((r) => [r.model, r.model.replace(' ', '-')])), CALLED = { Priestess: 'cleric', Priest: 'cleric', Cavewoman: 'cave-dweller', Caveman: 'cave-dweller' };
// Somebody who died as a newt has the shape of whoever they were before.
const heroOf = (f) => { const own = MODELS.get(f.who) || CALLED[f.title] || ROLES.find((r) => r.role === f.title)?.model; return own ? `${own}${f.how === 'died' || f.how === 'quit' ? '-flat' : ''}` : 'grave'; };
function stand(to, p, { x, y, w, h }) { const k = Math.min(w / p.w, h / p.h, 1), a = p.w * k, b = p.h * k; lay(to, p, x - a / 2 + 9, y - b + 5, a, b, { tint: SHADE, solid: 0.3, flat: true }); lay(to, p, x - a / 2, y - b, a, b); }

// The dungeon as a block with its levels dug in it, as it is in the hall: every part of it in a column of its own.
async function dungeon(to, f, art) {
  if (!f.wings.length) return; const [layer, hollow, grass, flag] = await Promise.all(['layer', 'hollow', 'grass', 'flag'].map((n) => picture(art, n))), cols = f.wings.map((w) => w.col), left = Math.min(0, ...cols), many = Math.max(0, ...cols) - left + 1, top = Math.min(...f.wings.map((w) => w.from)), foot = Math.max(...f.wings.map((w) => w.to)), rows = foot - top + 1;
  const wide = Math.min(170, BLOCK.w / many), high = Math.min(54, BLOCK.h / (rows + 0.6)), x0 = BLOCK.x - (wide * many) / 2, y0 = BLOCK.y - high * rows, sky = f.wings.find((w) => w.name === SKY), ground = Math.min(...f.wings.filter((w) => w !== sky).map((w) => w.from), foot + 1);
  const theme = (w, row) => themeFor(STYLE[w.name] || 'main', w.name === 'The Quest' ? 'Home 1' : w.name === SKY ? 'Astral Plane' : `Dlvl:${row}`).wall, at = (col, row) => f.wings.find((w) => w.col === col && row >= w.from && row <= w.to), main = f.wings.find((w) => !w.col && w !== sky) || f.wings[0];
  for (let row = foot; row >= top; row--) for (let c = 0; c < many; c++) { const w = at(c + left, row), y = y0 + (row - top) * high, x = x0 + c * wide; if (!w && row < ground) continue; lay(to, layer, x - 1, y - 1, wide + 2, high + 3, { tint: mix(theme(w || main, row), EARTH, w ? 0.25 : 0.55) }); if (w) lay(to, hollow, x + wide * 0.13, y + high * 0.24, wide * 0.74, high * 0.56); }
  if (ground <= foot) lay(to, grass, x0 - wide * many * 0.025, y0 + (ground - top) * high - Math.min(17, high * 0.55) + 3, wide * many * 1.05, Math.min(20, high * 0.7 + 5));
  const here = f.wings.find((w) => w.here !== null); if (here) { const tall = Math.max(54, Math.min(84, high * 1.5)), x = x0 + (here.col - left + 0.32) * wide, y = y0 + (here.here - top + 0.8) * high; lay(to, flag, x, y - tall, (flag.w * tall) / flag.h, tall); }
}

// facts: from game/facts.js.
export async function card(f, art) {
  const to = blank(WIDE, HIGH), [hall, sheet, type, cup, hero] = await Promise.all([picture(art, 'hall'), picture(art, 'letters'), Promise.resolve(art('letters.json')).then((b) => JSON.parse(new TextDecoder().decode(b))), picture(art, 'cup'), picture(art, heroOf(f))]); to.data.set(hall.data); Object.assign(type, { sheet });
  stand(to, hero, STAND); await dungeon(to, f, art);
  const said = (s) => plain(s, type.at), far = deepest(f), mid = SLAB.x + SLAB.w / 2, rows = [], add = (s, size, tint, { lines = 1, after = 0.42 } = {}) => { const text = s && said(s); if (!text) return; const { size: k, rows: r } = fit(text, type, SLAB.w, size, lines); r.forEach((t, i) => rows.push({ t, size: k, tint, after: i < r.length - 1 ? k * 0.42 : size * after })); };
  add(said(f.name) ? f.name : f.title || 'Somebody', 78, RED, { after: 0.36 }); add(f.title && said(f.name) ? `the ${f.title}` : '', 42, BROWN, { after: 0.85 }); add(f.end, 42, INK, { lines: 3, after: 0.85 }); add(f.how === 'ascended' || !reached(f) ? '' : far === null ? reached(f) : `Dungeon level ${far}`, 54, BLUE, { after: 0.6 });
  add([f.points !== null && `${f.points.toLocaleString('en')} points`, f.turns !== null && `${f.turns.toLocaleString('en')} turns`].filter(Boolean).join(', '), 32, INK, { after: 0.7 });
  const cups = Math.min(f.cups || 0, 9), shelf = cups ? 62 : 0, full = () => rows.reduce((h, r, i) => h + r.size + (i < rows.length - 1 || cups ? r.after : 0), 0) + shelf, k = Math.min(1, SLAB.h / full()); let y = SLAB.y + (SLAB.h - full() * k) / 2;
  for (const r of rows) { y += r.size * k; write(to, type, r.t, mid, y, r.size * k, r.tint, 0.5); y += r.after * k; } for (let i = 0; i < cups; i++) { const h = 62 * k, w = (cup.w * h) / cup.h, step = Math.min(w + 7, (SLAB.w - w) / Math.max(1, cups - 1)); lay(to, cup, mid + (i - (cups - 1) / 2) * step - w / 2, y, w, h); }
  return jpeg(to);
}
