// The card a shared run has in a chat: a photograph of the building that hero's class has, as far as their great deeds have built it, with the hero in the middle of it, what they slew on its ledges, their
// prizes, and who they were and what became of them on a board in front. No server has a way to draw the clay itself, so it is laid together from pictures of it (server/art, made by
// scripts/card-art.mjs). art(name) gives one of those files.
import { deepest, grownOf } from '../src/game/facts.js';
import { ROLES } from '../src/game/roles.js';
import { HARD } from '../src/view/sculpture/room/worth.js';
import { blank, jpeg, lay, readJpeg, readPng } from './picture.js';

export const WIDE = 1200, HIGH = 630;
const SHADE = 0x1a0f1c, DARK = 0x3f2318, PALE = 0xf6e6c4;

// Pictures take a while to read and a lot of room once they are, so the last few that were asked for are kept.
const kept = new Map(), once = (name, make) => { let p = kept.get(name); kept.delete(name); if (!p) p = Promise.resolve(make()).catch((e) => { kept.delete(name); throw e; }); kept.set(name, p); if (kept.size > 24) kept.delete(kept.keys().next().value); return p; };
const picture = (art, name) => once(name, async () => (/jpg$/.test(name) ? readJpeg : readPng)(await art(name))), list = (art, name) => once(name, async () => JSON.parse(new TextDecoder().decode(await art(name))));
const number = (hex) => parseInt(hex.slice(1), 16);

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

// ---- the building ----
// What the kiln made of the hero. A card from before there was a treasure only knows how the game ended.
const fateOf = (f) => f.fate ?? (f.how === 'died' ? ((f.level || 1) < 5 ? 'burst' : 'cracked') : f.how === 'quit' ? '' : 'glazed');
// Somebody who died as a newt has the shape of whoever they were before.
const MODELS = new Set(ROLES.map((r) => r.model)), CALLED = { Priestess: 'cleric', Priest: 'cleric', Cavewoman: 'cave dweller', Caveman: 'cave dweller' }, modelOf = (f) => (MODELS.has(f.who) ? f.who : CALLED[f.title] || ROLES.find((r) => r.role === f.title)?.model);
// The picture of it, and where things go in it (halls.json). deeds: which of the great deeds they did.
async function building(f, art) {
  const all = await list(art, 'halls.json'), deeds = HARD.filter((d) => (f.rooms || []).some((r) => r.type === d)), vows = deeds.length === HARD.length ? f.vows || [] : [], name = `hall-${(modelOf(f) || 'valkyrie').replace(' ', '-')}-${vows.length === 4 ? 'vows' : deeds.length}`, to = blank(WIDE, HIGH); to.data.set((await picture(art, `${name}.jpg`)).data); return { to, at: all[name], deeds, vows };
}
// What they slew, the first of each kind, each cast in the clay of that class, spread over all the places there are. The farthest go in first. Whoever harmed nobody has none.
async function fallen({ to, at, vows }, f, art) {
  if (vows.includes('pacifist') || !f.slain?.length) return; const [sheet, { cell, row, foot, high, named }] = await Promise.all([picture(art, 'statues.png'), list(art, 'statues.json')]), who = f.slain.map((name) => named[name]).filter((n) => n !== undefined).slice(0, at.spots.length), step = at.spots.length / who.length;
  who.map((n, i) => [n, at.spots[Math.floor((i + 0.5) * step)]]).sort(([, a], [, b]) => a[1] - b[1]).forEach(([n, spot]) => { const k = spot[2] / high, x = spot[0] - (cell * k) / 2, y = spot[1] - foot * k, how = { from: [(n % row) * cell, Math.floor(n / row) * cell, cell, cell] }; lay(to, sheet, x + 2, y + 1.5, cell * k, cell * k, { ...how, tint: SHADE, solid: 0.3, flat: true }); lay(to, sheet, x, y, cell * k, cell * k, { ...how, tint: number(at.statue) }); });
}
// A prize for every great deed, and a cup for everything else they achieved.
async function won({ to, at, deeds }, f, art) {
  const put = (p, [x, y, h]) => { const w = (p.w * h) / p.h; lay(to, p, x - w / 2, y - h, w, h); }, cup = await picture(art, 'cup.png'), own = await Promise.all(deeds.map((d) => picture(art, `prize-${d}.png`))); own.forEach((p, i) => at.first[i] && put(p, at.first[i])); for (const q of at.cups.slice(0, Math.max(0, (f.cups || 0) - deeds.length))) put(cup, q);
}
// There is one of whoever burst, who had not grown yet, and one of whoever did all there is to do in no armour, who had.
export const heroPicture = (model, fate, grown) => `hero-${model.replace(' ', '-')}-${fate}${fate === 'burst' || fate === 'bare' ? '' : `-${grown}`}`;
async function hero({ to, at, vows }, f, art) {
  const fate = fateOf(f), model = modelOf(f), [x, y, high] = at.hero; if (!fate) return; const name = model ? heroPicture(model, vows.includes('nudist') ? 'bare' : fate, grownOf(f.level)) : 'grave', p = await picture(art, `${name}.png`), [u, v, size] = model ? (await list(art, 'heroes.json'))[name] : [p.w / 2, p.h - 6, p.h], k = high / size;
  lay(to, p, x - u * k + 4, y - v * k + 2, p.w * k, p.h * k, { tint: SHADE, solid: 0.35, flat: true }); lay(to, p, x - u * k, y - v * k, p.w * k, p.h * k);
}

// facts: from game/facts.js.
export async function card(f, art) {
  const scene = await building(f, art), { to, at } = scene, type = { ...(await list(art, 'letters.json')), sheet: await picture(art, 'letters.png') };
  await fallen(scene, f, art); await won(scene, f, art); await hero(scene, f, art);
  // The words are cut in the board at the front, dark on light clay and light on dark.
  const [x, y, w, h] = at.board, said = (s) => plain(s || '', type.at), who = said(f.name) || f.title || 'Somebody', far = deepest(f), end = said(f.end), rows = []; let light = 0, many = 0; for (let j = Math.round(y); j < y + h; j += 3) for (let i = Math.round(x); i < x + w; i += 7) { const o = (j * WIDE + i) * 4; light += 0.3 * to.data[o] + 0.6 * to.data[o + 1] + 0.1 * to.data[o + 2]; many++; }
  const ink = light / many < 105 ? PALE : DARK, edge = ink === PALE ? DARK : PALE, add = (s, size) => { if (!s) return; const { size: k, rows: r } = fit(s, type, w * 0.94, size); rows.push({ s: r[0], size: k }); };
  add(f.title && said(f.name) ? `${who} the ${f.title}` : who, h * 0.4); add(far === null || f.how === 'ascended' ? end : `${end}${end ? ', ' : ''}${end ? 'dungeon level' : 'Dungeon level'} ${far}`, h * 0.25);
  const gap = h * 0.13, tall = rows.reduce((s, r) => s + r.size, 0) + gap * (rows.length - 1); let base = y + (h - tall) / 2; for (const r of rows) { base += r.size; write(to, type, r.s, x + w / 2 + 1.2, base + 1.4, r.size, edge, 0.5, 0.45); write(to, type, r.s, x + w / 2, base, r.size, ink, 0.5); base += gap; }
  return jpeg(to);
}
