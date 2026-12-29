// A made-up dungeon for tests: as many levels as are asked for, with rooms, hallways, stairs and all that, and the list NetHack would give of them.
import { Atlas, KINDS } from '../src/game/atlas.js';
import { COLS, ROWS } from '../src/protocol.js';

const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
export const dice = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
export function rooms(r, full = false) {
  const q = new Uint8Array(COLS * ROWS), put = (x, y, k) => { if (x > 0 && y > 0 && x < COLS - 1 && y < ROWS - 1) q[y * COLS + x] = k; }, mids = [];
  for (let n = 0, many = full ? 1 : 5 + Math.floor(r() * 4); n < many; n++) {
    const w = full ? 72 : 3 + Math.floor(r() * 9), h = full ? 17 : 2 + Math.floor(r() * 4), x0 = 2 + Math.floor(r() * (COLS - w - 5)), y0 = 2 + Math.floor(r() * (ROWS - h - 4)); for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const edge = x < 0 || y < 0 || x === w || y === h; if (!edge || !q[(y0 + y) * COLS + x0 + x]) put(x0 + x, y0 + y, edge ? K.wall : K.floor); } mids.push([x0 + (w >> 1), y0 + (h >> 1)]);
    if (n) { let [x, y] = mids[n - 1]; const [tx, ty] = mids[n]; while (x !== tx || y !== ty) { if (x !== tx) x += Math.sign(tx - x); else y += Math.sign(ty - y); if (q[y * COLS + x] === K.none) put(x, y, K.hall); else if (q[y * COLS + x] === K.wall) put(x, y, K.doorway); } }
  }
  const place = (kind, [x, y]) => put(x, y, K[kind]); place('up', mids[0]); place('down', mids.at(-1).map((v, i) => (mids.length > 1 ? v : v + (i ? 3 : 20)))); if (mids.length > 3) place('fountain', [mids[2][0] + 1, mids[2][1]]); return q;
}
const PLANES = ['Earth', 'Air', 'Fire', 'Water', 'Astral Plane'];
export function dungeon({ seed = 7, main = 12, mines = 0, sokoban = 0, quest = 0, fort = 0, vlad = 0, planes = 0, missed = [], full = false } = {}) {
  const r = dice(seed), atlas = new Atlas({ seed, levels: [] }), under = [], sky = []; let id = 0;
  const level = (style, name) => { const l = { level: ++id, name, style, squares: rooms(r, full), items: new Uint8Array(COLS * ROWS) }; atlas.levels.set(id, l); return id; }, head = (text, to = under) => to.push({ text }), floor = (text, n, to = under) => to.push({ text: `   ${text}:`, pick: true, level: n, index: to.length }), says = (text) => under.push({ text: `      ${text}` });
  const deep = Math.min(main, 26); head(`The Dungeons of Doom: levels 1 to ${deep}`); const links = { 3: mines && 'Stairs down to The Gnomish Mines.', 7: sokoban && 'Stairs up to Sokoban, level 6.', 12: quest && 'Portal to The Quest.', 19: fort && 'Portal to Fort Ludios.' }, seen = (n) => !missed.includes(n);
  for (let n = 1; n <= deep; n++) if (seen(n)) { floor(`Level ${n}`, level('main', `Dlvl:${n}`)); if (links[n]) says(links[n]); }
  const branch = (name, list, style, title) => { if (!list.length) return; head(`${name}: level${list.length > 1 ? `s ${Math.min(...list)} to ${Math.max(...list)}` : ` ${list[0]}`}`); for (const n of list) floor(`Level ${n}`, level(style, title(n))); }, run = (from, many) => Array.from({ length: many }, (_, i) => from + i);
  branch('The Gnomish Mines', run(4, mines), 'mines', (n) => `Dlvl:${n}`); branch('Sokoban', run(7 - sokoban, sokoban), 'sokoban', (n) => `Dlvl:${n}`); branch('The Quest', run(1, quest), 'main', (n) => `Home ${n}`); branch('Fort Ludios', run(1, fort), 'ludios', () => 'Fort Ludios');
  if (main > 26) { head(`Gehennom: levels 27 to ${main}`); for (let n = 27; n <= main; n++) if (seen(n)) { floor(`Level ${n}`, level('gehennom', `Dlvl:${n}`)); if (n === 36 && vlad) says("Stairs up to Vlad's Tower, level 35."); } } branch("Vlad's Tower", run(36 - vlad, vlad), 'gehennom', (n) => `Dlvl:${n}`);
  if (planes) { head('The Elemental Planes:', sky); for (let k = planes - 1; k >= 0; k--) floor(k === 4 ? 'Astral Plane' : `Plane of ${PLANES[k]}`, level('main', PLANES[k]), sky); }
  return { atlas, m: { text: '', events: [], pages: [{ title: '', items: [...sky, ...under] }] } };
}
export const GAMES = { short: { main: 1 }, small: { main: 3, seed: 3 }, middle: { main: 12, mines: 4, sokoban: 4, seed: 11 }, falls: { main: 14, missed: [5, 6, 7, 10], mines: 2, seed: 5 }, wide: { main: 6, full: true, seed: 9 }, whole: { main: 50, mines: 8, sokoban: 4, quest: 7, fort: 1, vlad: 3, planes: 5, seed: 21 } };
