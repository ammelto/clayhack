// The card a shared run has in a chat: a photograph of the treasure room that game won, with its hero in the middle, what they slew in the rows, and who they were and what became of them on the
// front. No server has a way to draw the clay itself, so it is laid together from pictures of it (server/art, made by scripts/card-art.mjs), which are all taken from one place. Where a game won
// several rooms, each part of the picture is from the room that is there, and a seam goes over where they meet. art(name) gives one of those files.
import { deepest } from '../src/game/facts.js';
import { ROLES } from '../src/game/roles.js';
import { HARD, segments } from '../src/view/sculpture/room/worth.js';
import { blank, jpeg, lay, readJpeg, readPng } from './picture.js';

export const WIDE = 1200, HIGH = 630;
const SHADE = 0x1a0f1c, DARK = 0x3f2318, PALE = 0xf6e6c4;

// Pictures take a while to read and a lot of room once they are, so the last few that were asked for are kept.
const kept = new Map(), once = (name, make) => { let p = kept.get(name); kept.delete(name); if (!p) p = Promise.resolve(make()).catch((e) => { kept.delete(name); throw e; }); kept.set(name, p); if (kept.size > 24) kept.delete(kept.keys().next().value); return p; };
const picture = (art, name) => once(name, async () => (/jpg$/.test(name) ? readJpeg : readPng)(await art(name))), list = (art, name) => once(name, async () => JSON.parse(new TextDecoder().decode(await art(name))));
const number = (hex) => parseInt(hex.slice(1), 16), cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// ---- words, in letters of clay ----
// The letters there are none of lose their accents, or are left out.
const ALIKE = { ø: 'o', Ø: 'O', ł: 'l', Ł: 'L', đ: 'd', Đ: 'D', ð: 'd', Ð: 'D', ß: 'ss', æ: 'ae', Æ: 'AE', œ: 'oe', Œ: 'OE', þ: 'th', Þ: 'Th', ı: 'i' };
const plain = (s, at) => [...s.normalize('NFD').replace(/[^\x00-\x7f]/g, (c) => ALIKE[c] ?? c).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')].filter((c) => c === ' ' || at[c]).join('').replace(/ +/g, ' ').trim();
const SPACE = 0.36, GAP = 0.03;      // to a capital's height
function widthOf(s, { at, cap }) { let w = 0; for (const c of s) w += c === ' ' ? SPACE : at[c][2] / cap + GAP; return w - GAP; }
// align: 0 from the left, 0.5 in the middle. y is the line the letters stand on, size how high a capital is.
function write(to, type, s, x, y, size, tint, align = 0, solid = 1) {
  const { sheet, high, base, cap, at } = type, k = size / cap; let from = x - widthOf(s, type) * size * align;
  for (const c of s) { if (c === ' ') { from += SPACE * size; continue; } const [sx, line, w] = at[c]; lay(to, sheet, from, y - (high - base) * k, w * k, high * k, { from: [sx, line * high, w, high], tint, solid }); from += w * k + GAP * size; }
}
function fold(s, type, most) { const out = []; let line = ''; for (const w of s.split(' ')) { const next = line ? `${line} ${w}` : w; if (line && widthOf(next, type) > most) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; }
// The biggest this can be written in so many lines.
function fit(s, type, wide, size, lines = 1) { for (let k = size; ; k -= 2) { const rows = fold(s, type, wide / k); if ((rows.length <= lines && rows.every((r) => widthOf(r, type) * k <= wide)) || k <= 16) return { size: k, rows: rows.slice(0, lines) }; } }

// ---- the room ----
// What the kiln made of the hero. A card from before there was a treasure room only knows how the game ended.
const fateOf = (f) => f.fate ?? (f.how === 'died' ? ((f.level || 1) < 5 ? 'burst' : 'cracked') : f.how === 'quit' ? '' : 'glazed');
// The picture of the room, and where things go in it: at (rooms.json). tint: the clay of a statue in each part of it. part: which part a statue stands in.
async function room(f, art) {
  const { at, clay } = await list(art, 'rooms.json'), rooms = (f.rooms || []).filter((r, i, all) => HARD.includes(r.type) && all.findIndex((q) => q.type === r.type) === i).map((r) => ({ type: r.type, k: cl(Math.round(r.k) || 0, 0, 2) })), n = rooms.length, to = blank(WIDE, HIGH), whole = async (name, where) => { to.data.set((await picture(art, `${name}.jpg`)).data); return { to, at: at[where], tint: clay[name].statue, part: ([, , , i]) => i }; };
  if (n === HARD.length) { const vows = (f.vows || []).map((v) => v[0]).join(''), r = await whole(`room-rainbow${vows && `-${vows}`}`, 'rainbow'); return { ...r, all: true, flowers: (f.vows || []).includes('pacifist') }; }
  if (!n) return fateOf(f) === 'burst' && !f.grade ? whole('room-burst', 'burst') : whole(...Array(2).fill(['rough', 'good', 'best'][cl(f.grade || 0, 0, 2)]).map((s, i) => (i ? s : `room-${s}`)));
  const names = segments(rooms).list.map((r) => `room-${r.type}-${r.k}`); if (n === 1) return whole(names[0], 'won');
  // One dot at a time: see scripts/card-art.js for what the colours of a join mean.
  const best = n === 2 ? 1 : Math.ceil((n - 1) / 2), [join, hoard, ...own] = await Promise.all([picture(art, `join-${n}.png`), picture(art, `hoard-${n}.png`), ...names.map((name) => picture(art, `${name}.jpg`))]), from = (i) => own[i > 6 ? best : Math.min(i, n - 1)].data;
  for (let o = 0; o < to.data.length; o += 4) { const c = join.data[o] >> 2, a = from(c >> 3), b = from(c & 7), mix = join.data[o + 1] / 255, light = join.data[o + 2] / 127; for (let k = 0; k < 3; k++) to.data[o + k] = (a[o + k] * (1 - mix) + b[o + k] * mix) * light; to.data[o + 3] = 255; }
  lay(to, hoard, 0, 0, WIDE, HIGH); const part = ([x, y]) => { const i = join.data[(cl(Math.round(y) - 3, 0, HIGH - 1) * WIDE + cl(Math.round(x), 0, WIDE - 1)) * 4] >> 5; return i > 6 ? best : Math.min(i, n - 1); }; return { to, at: at.won, tint: names.map((name) => clay[name].statue[0]), part };
}
// What they slew, the first of each kind, each cast in the clay of the room it stands in. The farthest go in first.
async function fallen({ to, at, tint, part, flowers }, f, art) {
  if (flowers || !f.slain?.length) return; const [sheet, { cell, row, foot, high, named }] = await Promise.all([picture(art, 'statues.png'), list(art, 'statues.json')]);
  f.slain.map((name) => named[name]).filter((n) => n !== undefined).slice(0, at.spots.length).map((n, i) => [n, at.spots[i]]).sort(([, a], [, b]) => a[1] - b[1]).forEach(([n, spot]) => { const k = spot[2] / high, x = spot[0] - (cell * k) / 2, y = spot[1] - foot * k, how = { from: [(n % row) * cell, Math.floor(n / row) * cell, cell, cell] }; lay(to, sheet, x + 2, y + 1.5, cell * k, cell * k, { ...how, tint: SHADE, solid: 0.3, flat: true }); lay(to, sheet, x, y, cell * k, cell * k, { ...how, tint: number(tint[part(spot)] || tint[0]) }); });
}
// Somebody who died as a newt has the shape of whoever they were before.
const MODELS = new Set(ROLES.map((r) => r.model)), CALLED = { Priestess: 'cleric', Priest: 'cleric', Cavewoman: 'cave dweller', Caveman: 'cave dweller' }, modelOf = (f) => (MODELS.has(f.who) ? f.who : CALLED[f.title] || ROLES.find((r) => r.role === f.title)?.model);
async function hero({ to, at, all }, f, art) {
  const fate = fateOf(f), model = modelOf(f), [x, y, high] = at.hero; if (!fate) return; const name = model ? `hero-${model.replace(' ', '-')}-${all && (f.vows || []).includes('nudist') ? 'bare' : fate}` : 'grave', p = await picture(art, `${name}.png`), [u, v, size] = model ? (await list(art, 'heroes.json'))[name] : [p.w / 2, p.h - 6, p.h], k = high / size;
  lay(to, p, x - u * k + 4, y - v * k + 2, p.w * k, p.h * k, { tint: SHADE, solid: 0.35, flat: true }); lay(to, p, x - u * k, y - v * k, p.w * k, p.h * k);
}

// facts: from game/facts.js.
export async function card(f, art) {
  const scene = await room(f, art), { to, at } = scene, [type, cup] = await Promise.all([Promise.all([list(art, 'letters.json'), picture(art, 'letters.png')]).then(([t, sheet]) => ({ ...t, sheet })), picture(art, 'cup.png')]);
  await fallen(scene, f, art); for (const [x, y, h] of at.cups.slice(0, f.cups || 0)) { const w = (cup.w * h) / cup.h; lay(to, cup, x - w / 2, y - h, w, h); } await hero(scene, f, art);
  // The words are cut in the front of the lowest step, dark on light clay and light on dark.
  const [x, y, w, h] = at.board, said = (s) => plain(s || '', type.at), who = said(f.name) || f.title || 'Somebody', far = deepest(f), end = said(f.end), rows = []; let light = 0, many = 0; for (let j = Math.round(y); j < y + h; j += 3) for (let i = Math.round(x); i < x + w; i += 7) { const o = (j * WIDE + i) * 4; light += 0.3 * to.data[o] + 0.6 * to.data[o + 1] + 0.1 * to.data[o + 2]; many++; }
  const ink = light / many < 105 ? PALE : DARK, edge = ink === PALE ? DARK : PALE, add = (s, size) => { if (!s) return; const { size: k, rows: r } = fit(s, type, w * (scene.all && (f.vows || []).includes('illiterate') ? 0.56 : 0.94), size); rows.push({ s: r[0], size: k }); };
  add(f.title && said(f.name) ? `${who} the ${f.title}` : who, h * 0.4); add(far === null || f.how === 'ascended' ? end : `${end}${end ? ', ' : ''}${end ? 'dungeon level' : 'Dungeon level'} ${far}`, h * 0.25);
  const gap = h * 0.13, tall = rows.reduce((s, r) => s + r.size, 0) + gap * (rows.length - 1); let base = y + (h - tall) / 2; for (const r of rows) { base += r.size; write(to, type, r.s, x + w / 2 + 1.2, base + 1.4, r.size, edge, 0.5, 0.45); write(to, type, r.s, x + w / 2, base, r.size, ink, 0.5); base += gap; }
  return jpeg(to);
}
