// A finished game as a link: all that the clay dungeon and its treasure room show, in the link itself, so that no server has to keep it.
//
//   Run { m: { text, pages, events }, who, atlas }      as main.js has them when NetHack is done
//   seal(run) promises { code, left }, and open(code) promises { ...run, left }      left: what there was no room for, in words
//   unpack(code, { maps: false }) gives all but the maps at once, and is all that a server needs
//
// A code starts with the number of the way it was packed. Links live for ever: to pack differently, add a number and go on
// reading the old ones. Way 1 (pack, here) holds as many maps as there is room for. Way 2 (run2.js) holds the whole dungeon and what the hero did in
// it, but to open it takes the engine; it is for all games begun since levels can be built again. What is only a picture's size, say, is not in here, but names are, exactly as NetHack said them.
import { creatureIn } from '../engine/glyphs.js';
import { CLASS_NAMES, COLS, ROWS } from '../protocol.js';
import { Atlas, extent } from './atlas.js';
import { able, lost, open2, pack2, words2 } from './run2.js';
import { fromLetters, Squeeze, toLetters } from './squeeze.js';
import { ending, grave } from './closing.js';
import phrases from '../data/phrases.json' with { type: 'json' };

const WAY = '1', NEXT = '2';
// Discord takes messages of 2000 letters, and it is the strictest of the places where people paste links.
export const MOST = 1850;
// The marks between things, which NetHack's own text never has.
const PAGE = '\x01', NAME = '\x02', KIND = '\x03', LEVEL = '\x04', KEYED = '\x05', REST = '\x06', WORN = '\x07';
const LISTS = /^(Vanquished creatures|(Genocided|Extinct)( or extinct)? species):/, letter = (n) => String.fromCharCode(97 + n), number = (c) => c.charCodeAt(0) - 97;

// A thing, with NetHack's words for it: "a +1 (spear)ig" when its name is among them, and after them when it is not.
function writeThing(t, text = '') {
  const more = `${KIND}${t.kind === 'object' ? letter(Math.max(0, CLASS_NAMES.indexOf(t.cls))) : t.kind === 'corpse' ? 'Y' : 'Z'}${letter(t.color ?? 7)}${t.kind === 'object' ? '' : t.letter}${t.tint != null ? t.tint.toString(16) : ''}`, i = text.lastIndexOf(t.name);
  return i < 0 ? `${text}${NAME}${t.name}${more}` : `${text.slice(0, i)}${NAME}${t.name}${KIND}${text.slice(i + t.name.length)}${more}`;
}
function readThing(line) {
  const i = line.indexOf(NAME); if (i < 0) return { text: line, thing: null }; const parts = line.slice(i + 1).split(KIND), name = parts[0], end = parts.at(-1), kind = end[0], own = kind === 'Y' || kind === 'Z', color = number(end[1]), tint = end.slice(own ? 3 : 2);
  return { text: line.slice(0, i) + (parts.length > 2 ? name + parts[1] : ''), thing: { ...(own ? { kind: kind === 'Y' ? 'corpse' : 'statue', name, letter: end[2] } : { kind: 'object', name, cls: CLASS_NAMES[number(kind)] }), color, ...(tint && { tint: parseInt(tint, 16) }) } };
}
// NetHack numbers all its levels in one row. In each part of the dungeon that number is as far from the one on the page as on the level before.
const floorOf = (text) => +(/^\s*Level (-?\d+):/.exec(text)?.[1] ?? 0);

function writePage(p) {
  if (p.lines) return `l${p.lines.join('\n')}`; let off = 0;
  return `i${p.items.map((i) => { let s = i.thing ? writeThing(i.thing, i.text) : `${i.key ? KEYED : ''}${i.text}`; if (i.level !== undefined) { const o = i.level - floorOf(i.text); if (o !== off) { s = `${LEVEL}${o} ${s}`; off = o; } else s = LEVEL + s; } return s; }).join('\n')}`;
}
function readPage(s) {
  const rows = s.slice(1).split('\n'); if (s[0] === 'l') return { lines: rows, ...(LISTS.test(rows[0]) && { who: rows.map(creatureIn) }) }; let off = 0;
  return { items: rows.map((row) => { let level; if (row[0] === LEVEL) { const m = /^\x04(-?\d+) /.exec(row); if (m) off = +m[1]; row = row.slice(m ? m[0].length : 1); level = off + floorOf(row); } const keyed = row[0] === KEYED, { text, thing } = readThing(keyed ? row.slice(1) : row); return { key: keyed || thing ? '*' : '', text, heading: false, thing, ...(level !== undefined && { pick: true, level }) }; }) };
}
const writeWho = (w) => [writeThing({ kind: 'statue', name: w.name, letter: w.letter, color: w.color, tint: w.tint }), `${w.x} ${w.y} ${w.kind}`, ...Object.entries(w.wears || {}).filter(([, t]) => t).map(([slot, t]) => writeThing(t, `${slot}${WORN}`))].join('\n');
function readWho(s) {
  if (!s) return null; const [me, at, ...worn] = s.split('\n'), { kind: _, ...who } = readThing(me).thing, m = /^(-?\d+) (-?\d+) (.*)$/.exec(at);
  return { ...who, x: +m[1], y: +m[2], kind: m[3], wears: Object.fromEntries(worn.map((l) => { const { text, thing } = readThing(l); return [text.slice(0, text.indexOf(WORN)), thing]; })) };
}

// What NetHack said at the end, but not its list of high scores: other people who play in the same browser are on that.
function lastWords({ events = [] }) { const all = events.filter((e) => e.t === 'message' && e.text.trim()).map((e) => e.text.trim()), i = all.findIndex((t) => /top ten list|^No +Points +Name/.test(t)); return (i < 0 ? all : all.slice(0, i)).slice(-8); }

// Everything but the maps, as text.
export function words({ m, who, atlas }, without) {
  const last = ending(m), { words: stone, after } = grave(last), said = lastWords(m), pages = (m.pages || []).filter((p) => (p.items || p.lines.some((l) => l.trim())) && !(p.lines && p.lines.join('\n') === last.join('\n')) && !without.some((w) => w.is(p)));
  return [`${stone.join('\n')}${REST}${after.join('\n')}`, said.join('\n'), who ? writeWho(who) : '', atlas ? String(atlas.seed) : '', without.map((w) => w.name).join('\n'), ...pages.map(writePage)].join(PAGE);
}
function speak(all) {
  const [end, said, who, seed, left, ...pages] = all.split(PAGE), [stone, after = ''] = end.split(REST);
  return { m: { text: [...(stone ? [...stone.split('\n').map((l) => `|${l}|`), '_)/\\\\_//'] : []), ...after.split('\n')], pages: pages.map(readPage), events: said ? said.split('\n').map((text) => ({ t: 'message', text })) : [] }, who: readWho(who), seed: +seed || 0, left: left ? left.split('\n') : [] };
}

// The maps go in as far as there is room: first the one the hero ended on, then from the bottom up, which is as far as they got.
function order(atlas, here) { return [...(atlas?.levels.values() ?? [])].filter((l) => extent(l)).sort((a, b) => (b.level === here) - (a.level === here) || b.level - a.level); }
function writeMap(z, l) {
  const { x0, y0, x1, y1 } = extent(l), w = x1 - x0 + 1, h = y1 - y0 + 1, cut = (from) => Uint8Array.from({ length: w * h }, (_, i) => from[(y0 + Math.floor(i / w)) * COLS + x0 + (i % w)]);
  z.number(1, 1); z.number(l.level + 64, 8); z.number(x0, 7); z.number(y0, 5); z.number(w, 7); z.number(h, 5); z.text(`${l.name}\n${l.style}`); const squares = cut(l.squares); z.map(squares, w * h, w); z.map(cut(l.items), w * h, w, squares);
}
function readMap(z) {
  const level = z.number(0, 8) - 64, x0 = z.number(0, 7), y0 = z.number(0, 5), w = z.number(0, 7), h = z.number(0, 5), [name, style] = z.text().split('\n'); if (x0 + w > COLS || y0 + h > ROWS || !w || !h) throw new Error('This is no run');
  const put = (from) => { const to = new Uint8Array(COLS * ROWS); from.forEach((v, i) => { to[(y0 + Math.floor(i / w)) * COLS + x0 + (i % w)] = v; }); return to; }, squares = z.map(null, w * h, w), items = z.map(null, w * h, w, squares); return { level, name, style, squares: put(squares), items: put(items) };
}

// Should the words alone be too many, these are left out, the first of them first.
const SPARE = [{ name: 'the last of the notes', is: (p) => p.lines && !/attributes:$|^(Vanquished|Genocided|Extinct|Voluntary|Achievement|Contents of )/.test(p.lines[0]) }, { name: 'what was in the bags', is: (p) => /^Contents of /.test(p.lines?.[0]) }, { name: 'who is gone for good', is: (p) => /^(Genocided|Extinct)/.test(p.lines?.[0]) }, { name: 'who they were', is: (p) => /attributes:$/.test(p.lines?.[0]) }, { name: 'challenges and achievements', is: (p) => /^(Voluntary|Achievement)/.test(p.lines?.[0]) }, { name: 'who was vanquished', is: (p) => /^Vanquished/.test(p.lines?.[0]) }];

export function pack(run, most = MOST) {
  const bytes = Math.floor(((most - 1) * 3) / 4), here = run.m.pages?.flatMap((p) => p.items || []).find((i) => i.level !== undefined && /<- You/.test(i.text))?.level, maps = order(run.atlas, here), start = (without) => { const z = new Squeeze(phrases.text); z.text(words(run, without)); return z; };
  let without = [], z = start(without); for (const s of SPARE) { if (z.size + 1 <= bytes) break; if (!run.m.pages?.some(s.is)) continue; without = [...without, s]; z = start(without); }
  // How many maps there is room for is only known once they are written, and nothing can be taken back.
  let n = 0; for (const l of maps) { writeMap(z, l); if (z.size + 1 > bytes) break; n++; } if (n < maps.length) { z = start(without); for (const l of maps.slice(0, n)) writeMap(z, l); } z.number(0, 1);
  return { code: WAY + toLetters(z.end()), left: left(without.map((s) => s.name), maps.length - n) };
}
const left = (names, maps) => [...names, ...(maps ? [`the map${maps > 1 ? 's' : ''} of ${maps} level${maps > 1 ? 's' : ''}`] : [])];

// The best there is for this run. engine: { worker }, for rebuild.js, if it is not to be the page's own.
export async function seal(run, most = MOST, engine = undefined) {
  const spare = SPARE.filter((s) => run.m.pages?.some(s.is)), made = able(run) && (await pack2(run.atlas, (n) => words({ ...run, atlas: null }, spare.slice(0, n)), spare.length, Math.floor(((most - 1) * 3) / 4), engine).catch((e) => { console.warn('The dungeon could not be built again:', e); return null; }));
  return made ? { code: NEXT + made.code, left: [...spare.slice(0, made.without).map((s) => s.name), ...lost(made.step)] } : pack(run, most);
}
export async function open(code, engine = undefined) {
  if (typeof code !== 'string' || code[0] !== NEXT || code.length > 8000) return unpack(code); const { text, step, atlas } = await open2(code.slice(1), engine), { seed, left: names, ...run } = speak(text); return { ...run, atlas, left: [...names, ...lost(step)] };
}

// maps: whether the maps are wanted. What the card says (game/facts.js) needs only the words.
export function unpack(code, { maps = true } = {}) {
  if (typeof code === 'string' && code[0] === NEXT && code.length <= 8000 && !maps) { const { text, seed } = words2(code.slice(1)), { seed: _, left: names, ...run } = speak(text); return { ...run, atlas: new Atlas({ seed, levels: [] }), left: names }; }
  if (typeof code !== 'string' || code[0] !== WAY || code.length > 8000) throw new Error('This is no run'); const z = new Squeeze(phrases.text, fromLetters(code.slice(1))), { seed, left: names, ...run } = speak(z.text()), levels = [];
  while (maps && z.number(0, 1)) { levels.push(readMap(z)); if (levels.length > 128) throw new Error('This is no run'); } return { ...run, atlas: new Atlas({ seed, levels }), left: names };
}
