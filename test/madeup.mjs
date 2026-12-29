// Whole games that nobody played, as long as games get, for the links to hold (run2.js): a real engine makes every level of a dungeon for a hero
// who gets better on the way, and then somebody is made up who explored it, fought there and wrote home about it. What they say is in NetHack's words.
import { Atlas, KINDS } from '../src/game/atlas.js';
import { Deeds } from '../src/game/deeds.js';
import { creatureIn } from '../src/engine/glyphs.js';
import phrases from '../src/data/phrases.json' with { type: 'json' };
import { COLS, ROWS } from '../src/protocol.js';
import { toll } from '../src/game/run2.js';
import { Builder } from '../src/game/rebuild.js';
import { engine, play } from './player.mjs';

export const ROLES = ['Archeologist', 'Barbarian', 'Caveman', 'Healer', 'Knight', 'Monk', 'Priest', 'Rogue', 'Ranger', 'Samurai', 'Tourist', 'Valkyrie', 'Wizard'], N = COLS * ROWS;
export const dice = (s) => { s = (s * 48271 + 11) % 2147483647 || 1; const f = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) f(); f.n = (n) => Math.floor(f() * n); f.of = (l) => l[f.n(l.length)]; return f; };
const K = Object.fromEntries(KINDS.map((k, i) => [k, i])), D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], SOLID = new Set([K.none, K.wall, K.bars, K.tree]), WORDS = phrases.text.split('\n');
export const STYLES = { diver: { care: 0.3, legs: 8, most: 5 }, usual: { care: 0.7, legs: 26, most: 14 }, thorough: { care: 1, legs: 60, most: 30 } };

// Every level of a dungeon, made by the engine for a hero who goes down it with the branches on the way: up to 79, which is all there are. How it is
// laid out is asked of the debug mode's list of places. NetHack numbers all levels in one row, part after part.
const parts = async (number, options) => {
  let list = null; const log = await play((ask) => { if (ask.kind === 'command') return list ? null : { key: '\x16' }; if (ask.kind === 'line') return { text: '?' }; if (ask.kind === 'menu') { list = ask.items; return { picks: null }; } return { key: ask.kind === 'position' ? '\x1b' : ' ' }; }, { options: { ...options, playmode: 'debug' }, seed: 1, number }); if (log.crash) throw new Error(log.crash);
  const out = {}; let at = 1; for (const { text, pick } of list) { const m = !pick && /^(.*): (?:levels|depth) (-?\d+)(?: to (-?\d+))?/.exec(text); if (!m) continue; const n = +(m[3] ?? m[2]) - m[2] + 1; out[m[1]] = Array.from({ length: n }, (_, i) => ({ level: at + i, part: m[1], depth: /Planes/.test(m[1]) ? null : m[1] === 'The Quest' ? i + 1 : +m[2] + i })); at += n; } return out;
};
export async function dungeon(seed, most = 79) {
  const r = dice(seed), role = r.of(ROLES), options = { role, race: 'human', gender: r.of(['male', 'female']), align: { Archeologist: 'neutral', Knight: 'lawful', Samurai: 'lawful', Rogue: 'chaotic' }[role] || 'neutral' }, number = seed * 1000003, P = await parts(number, options); if (role === 'Valkyrie') options.gender = 'female';
  const main = P['The Dungeons of Doom'], hell = P.Gehennom, planes = P['The Elemental Planes'].slice(0, 5).reverse(), sides = [[3, P['The Gnomish Mines']], [6, [...P.Sokoban].reverse()], [11 + r.n(4), P['The Quest']], [15 + r.n(8), P['Fort Ludios']], [main.length + 9, [...P["Vlad's Tower"]].reverse()]], way = []; for (const l of [...main, ...hell]) { way.push(l); for (const [at, side] of sides) if (l.depth === at) way.push(...side); } way.push(...planes); way.length = Math.min(way.length, most);
  // What NetHack goes by: experience and luck, what there is one of and is there already, and so on. See clay_arrive() in winshim.c.
  let xl = 1, record = 10, luck = 0, world = 1; const artifacts = new Set(), gone = new Set(), facts = [], put = (set, v) => set.add(v);
  way.forEach((l, i) => {
    if (r() < 0.36 && xl < 30) xl++; if (i) record += r.n(14) - 2; if (r() < 0.12) luck = r.n(14) - 3; if (r() < 0.03) put(artifacts, 1 + r.n(20)); if (r() < 0.06) put(gone, 2 * r.n(300) + r.n(2)); if (r() < 0.02) world ^= 32; if (i === 1) world &= ~1; if (r() < 0.02) world |= 2; if (l.part === 'The Quest' && l.depth > 3) world |= 64; if (l.part === 'The Elemental Planes') world |= 132;
    facts.push({ level: l.level, xl, record, abuse: 0, luck, align: { lawful: 1, neutral: 0, chaotic: -1 }[options.align], world, fort: 0, deepest: world & 4 ? main.length + hell.length : 0, artifacts: [...artifacts].sort((a, b) => a - b), gone: [...gone].sort((a, b) => a - b), left: [] });
  });
  const begun = { number, ...options, debug: true, born: 1790000000 + r.n(90000000) }, b = new Builder(begun, engine), levels = await b.build(facts); b.close(); return { role, xl, begun, facts, levels: levels.map((l, i) => ({ ...l, part: way[i].part, depth: way[i].depth })) };
}

// Somebody who walks about on a level that was made: what they saw of it, whom they fought, and what they took.
function visit(L, r, { care, legs, most }, slain, lately) {
  const sq = L.squares, now = Uint8Array.from(sq), items = Uint8Array.from(L.items), seen = new Uint8Array(N), floor = [], trod = [], out = { glaze: [], scars: [], firsts: [], taken: [], kills: [] }; for (let i = 0; i < N; i++) if (!SOLID.has(sq[i]) && sq[i] !== K.water && sq[i] !== K.lava) floor.push(i); if (!floor.length) return { squares: now, items, ...out };
  const mine = Math.min(1, Math.max(0.15, care + 0.5 * (r() - 0.5))), clear = (i) => !SOLID.has(now[i]) && now[i] !== K.door && now[i] !== K.cloud, looked = new Set(), dim = new Set();      // dim: parts of the level without light, where one only sees what is next to one
  const look = (c) => {
    if (looked.has(c)) return; looked.add(c); const x = c % COLS, y = (c - x) / COLS, dark = now[c] === K.hall || dim.has(`${x >> 4},${y >> 3}`) ? 1 : 9;
    for (let v = Math.max(0, y - dark); v < Math.min(ROWS, y + dark + 1); v++) for (let u = Math.max(0, x - 3 * dark); u < Math.min(COLS, x + 3 * dark + 1); u++) { const q = v * COLS + u; if (seen[q] || !now[q]) continue; const n = Math.max(Math.abs(u - x), Math.abs(v - y)); let ok = n < 2 || now[q] !== K.hall; for (let k = 1; k < n && ok; k++) ok = clear(Math.round(y + ((v - y) * k) / n) * COLS + Math.round(x + ((u - x) * k) / n)); if (ok) seen[q] = 1; }
  };
  const walk = (from, to) => { const prev = new Int32Array(N).fill(-1), q = [from]; prev[from] = from; for (let i = 0; i < q.length && prev[to] < 0; i++) { const c = q[i], x = c % COLS, y = (c - x) / COLS, turn = r.n(8); for (let k = 0; k < 8; k++) { const [a, b] = D8[(k + turn) & 7], n = c + a + b * COLS; if (x + a < 1 || x + a >= COLS || y + b < 0 || y + b >= ROWS || prev[n] >= 0 || SOLID.has(now[n]) || now[n] === K.water || now[n] === K.lava || (a && b && (now[n] === K.door || now[c] === K.door))) continue; prev[n] = c; q.push(n); } } if (prev[to] < 0) return null; const o = []; for (let c = to; c !== from; c = prev[c]) o.push(c); return o.reverse(); };
  let here = floor.find((i) => sq[i] === K.up) ?? r.of(floor); for (let k = 0; k < 6; k++) { const o = r.n(N); dim.add(`${(o % COLS) >> 4},${Math.floor(o / COLS) >> 3}`); } look(here); trod.push(here); const goals = floor.filter((i) => items[i] && r() < mine * 0.6); for (let i = 0; i < 2 + (legs / 3) * mine; i++) goals.push(r.of(floor)); goals.length = Math.min(goals.length, legs); goals.push(floor.find((i) => sq[i] === K.down) ?? r.of(floor));
  for (const g of goals) { let w = walk(here, g); if (!w) { if (r() < 0.94) continue; w = []; let x = here % COLS, y = (here - x) / COLS; const gx = g % COLS, gy = (g - gx) / COLS; while (x !== gx || y !== gy) { x += Math.sign(gx - x); y += Math.sign(gy - y); const c = y * COLS + x; if (SOLID.has(now[c])) { now[c] = now[c] === K.none ? K.hall : K.doorway; seen[c] = 1; } w.push(c); } } for (const c of w) { if (now[c] === K.door) now[c] = K.doorway; trod.push(c); look(c); } here = g; }
  for (let i = 0; i < N; i++) if (sq[i] === K.trap && !(r() < 0.5)) now[i] = K.floor; const near = (c) => { const x = c % COLS, y = (c - x) / COLS; let best = here, bd = 1e9; for (let k = 0; k < 40; k++) { const t = r.of(trod), d = Math.max(Math.abs((t % COLS) - x), Math.abs(Math.floor(t / COLS) - y)) + 3 * r(); if (d < bd) { bd = d; best = t; } } return best; };
  const fight = (name, c) => { const at = near(c), n = 1 + r.n(4), h = r(); for (let k = 0; k < n; k++) { const [a, b] = r.of(D8), q = at + a + b * COLS; if (q >= 0 && q < N && seen[q] && !SOLID.has(now[q])) out.glaze.push(q); } out.glaze.push(at); if (h > 0.86) out.scars.push([at, h > 0.95 ? 'red' : 'yellow']); out.kills.push(name); if (!slain.has(name)) { slain.add(name); out.firsts.push([at, name]); } };
  for (const w of L.who) { const c = w.y * COLS + w.x; if (r() < (seen[c] ? 0.6 : 0.1)) fight(w.name, c); } for (let k = 0; k < most && lately.length && r() < 0.8; k++) fight(r.of(lately).name, r.of(trod));
  for (const c of new Set(trod)) if (items[c] && r() < 0.35) { out.taken.push([c, items[c]]); items[c] = 0; } for (let i = 0; i < N; i++) { if (!seen[i]) { now[i] = 0; items[i] = 0; } else if (!items[i] && r() < 0.003 && !SOLID.has(now[i])) items[i] = 1 + r.n(12); }
  return { squares: now, items, ...out };
}

// What NetHack would write about it all.
const LETTER = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', CLS = { c: ['weapon', 'Weapons'], d: ['armor', 'Armor'], f: ['amulet', 'Amulets'], g: ['tool', 'Tools'], h: ['food', 'Comestibles'], i: ['potion', 'Potions', 'potion'], j: ['scroll', 'Scrolls', 'scroll'], k: ['spellbook', 'Spellbooks', 'spellbook'], e: ['ring', 'Rings', 'ring'], l: ['wand', 'Wands', 'wand'], n: ['gem', 'Gems/Stones'] };
const THINGS = WORDS.map((l) => /^\x02([^\x03]{3,})\x03([a-p])$/.exec(l)).filter((m) => m && CLS[m[2]]), an = (s) => `${/^[aeiou]/i.test(s) ? 'an' : 'a'} ${s}`, line = (text, more) => ({ key: '', text, heading: false, thing: null, ...more });
function bag(r, n) {
  const by = {}; for (let i = 0; i < n; i++) { const [, name, c] = r.of(THINGS); (by[c] ||= []).push(name); } let k = 0; const out = [];
  for (const [c, names] of Object.entries(by)) {
    const [cls, title, word] = CLS[c]; out.push(line(title)); for (const name of names) {
      const many = /[cijn]/.test(c) && r() < 0.35 ? 2 + r.n(9) : 1, buc = r.of(['blessed ', 'blessed ', 'uncursed ', 'uncursed ', 'uncursed ', 'cursed ']), more = c === 'd' && r() < 0.3 ? r.of(['fireproof ', 'rustproof ', 'greased ', 'rusty ']) : '', plus = 'cd'.includes(c) ? `+${r.n(6)} ` : '', what = word ? `${word}${many > 1 ? 's' : ''} of ${name}` : many > 1 ? `${name}s` : name;
      const text = `${buc}${more}${plus}${what}${c === 'l' ? ` (0:${r.n(9)})` : c === 'd' && r() < 0.4 ? ' (being worn)' : ''}`; out.push(line(many > 1 ? `${many} ${text}` : an(text), { key: LETTER[k++ % 52], thing: { kind: 'object', name, cls, color: 'cdgh'.includes(c) ? [6, 6, 6, 3, 3, 15, 1][name.length % 7] : r.n(16) } }));      // what the others look like is different in every game
    }
  }
  return { items: out };
}
const FEATS = ['altar', 'throne', 'fountain', 'sink', 'grave', 'tree'], amount = (n, w) => (n > 4 ? `many ${w}s` : n > 1 ? `some ${w}s` : an(w));
export function writeUp({ role, xl, levels }, seen, kills, r) {
  const parts = new Map(); levels.forEach((l, i) => { if (!parts.has(l.part)) parts.set(l.part, []); parts.get(l.part).push([l, seen[i]]); }); const last = levels.at(-1), page = [];
  for (const [name, all] of [...parts].sort((a, b) => /Planes/.test(b[0]) - /Planes/.test(a[0]))) {
    const down = all.map(([l]) => l.depth).filter((d) => d !== null), up = /Sokoban|Vlad/.test(name); page.push(line(down.length > 1 ? `${name}: levels ${up ? Math.max(...down) : Math.min(...down)} ${up ? 'up ' : ''}to ${up ? Math.min(...down) : Math.max(...down)}` : `${name}:`));
    for (const [l, s] of all.sort((a, b) => a[0].level - b[0].level)) {
      const has = FEATS.map((f) => [f, s.squares.reduce((n, k) => n + (k === K[f]), 0)]).filter(([, n]) => n), shop = r() < 0.12 ? [an(r.of(['general store', 'delicatessen', 'lighting shop', 'armor shop', 'liquor emporium']))] : [], feat = [...shop, ...has.map(([f, n]) => amount(n, f))].join(', '); if (!feat && l !== last && l !== all.at(-1)[0]) continue;
      page.push(line(`   ${l.depth === null ? { Astral: 'Astral Plane' }[l.name] || l.name : `Level ${l.depth}`}:${l === last ? ' <- You were here.' : ''}`, { pick: true, level: l.level })); if (feat) page.push(line(`      ${feat[0].toUpperCase()}${feat.slice(1)}.`));
    }
  }
  const count = new Map(); for (const k of kills) count.set(k, (count.get(k) || 0) + 1 + (r() < 0.3 ? r.n(12) : 0)); const slew = count.size && { lines: toll([...count].map(([n, c]) => ({ k: WORDS.indexOf(n), n: c }))).slice(1).split('\n') };
  const has = WORDS.filter((w) => /^ You (were (fire|cold|sleep|poison|shock|disint|telep|warned|stealthy|displaced|invisible|not subject)|had (auto|infra|teleport|slower|free|reflection)|could (see|teleport|rec))/.test(w)).filter(() => r() < xl / 34), turns = levels.length * (300 + r.n(900)), points = levels.length * (400 + r.n(20000)), hp = 12 + xl * 7, at = last.depth === null ? 'The Elemental Planes' : `${last.part} on dungeon level ${last.depth}`;
  const you = { lines: [`Zed the ${role}'s attributes:`, '', 'Background:', ` You were a level ${xl} human ${role}.`, ' You were neutral, on a mission for Odin', ' who was opposed by Tyr (lawful) and Loki (chaotic).', ' You were right-handed.', ` You entered the dungeon ${turns} turns ago.`, ` You had ${points * 3} experience points.`, '', 'Basics:', ` You had none of your ${hp} hit points.`, ` You had ${r.n(90)} out of ${90 + r.n(60)} energy points (spell power).`, ` Your armor class was ${4 - r.n(30)}.`, ` Your wallet contained ${r.n(9000)} zorkmids.`, " Autopickup was on for '$' plus thrown.", '', 'Final Characteristics:', ...['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'].map((s) => ` Your ${s} was ${8 + r.n(11)} (limit:18).`), '', 'Final Status:', " You weren't hungry.", ' You were unencumbered.', ' You were wielding a long sword.', ' You had expert skill with long sword.', '', 'Final Attributes:', ' You were piously aligned.', ...has, ' You were lucky.', ' You were dead.', '', 'Miscellaneous:', ' Total elapsed playing time was 9:12:41.'] };
  const vows = { lines: ['Voluntary challenges:', ' Character rerolling was not enabled.', ...WORDS.filter((w) => /^ You (went without food|were an atheist|never (hit with a w|genocided|polymorphed|changed)|were a pacifist|were illiterate)/.test(w)).filter(() => r() < 0.4), ` You used ${1 + r.n(5)} wishes.`, '', 'Achievements:', ...WORDS.filter((w) => /^ You (entered|completed|consulted|defeated|gained access|reached the)/.test(w)).slice(0, 14).filter(() => r() < levels.length / 80)] };
  const text = ['  | Zed |', `  | ${r.n(9000)} Au |`, '  | killed by a |', '  | master mind |', '  | flayer |', '  | 2026 |', '_)/\\\\_//(\\/', '', `Goodbye Zed the ${role}...`, '', `You were killed in ${at} with ${points} points,`, `and ${r.n(9000)} pieces of gold, after ${turns} moves.`, `You were level ${xl} with a maximum of ${hp} hit points when you were killed.`];
  return { text, pages: [bag(r, Math.min(50, 8 + Math.floor(levels.length * 0.6))), you, ...(slew ? [slew] : []), vows, { items: page }], events: [{ t: 'message', text: "The master mind flayer's tentacles suck you!" }, { t: 'message', text: 'You die...' }] };
}

// All of it, as main.js would have it at the end. style: how they go about it.
export async function madeUp(seed, { levels = 79, style = 'usual' } = {}) {
  const D = await dungeon(seed, levels), r = dice(seed * 31 + 7), slain = new Set(), seen = D.levels.map((l, i) => visit(l, r, STYLES[style], slain, D.levels.slice(Math.max(0, i - 4), i + 1).flatMap((o) => o.who))), deeds = new Deeds(), look = (name) => { const { letter, color } = creatureIn(`a ${name}`) || { letter: '?', color: 7 }; return { name, letter, color }; };
  D.levels.forEach((l, i) => { const s = seen[i], at = (c) => [c % COLS, Math.floor(c / COLS)]; for (const c of s.glaze) deeds.mark(l.level, 'glaze', ...at(c)); for (const [c, how] of s.scars) deeds.mark(l.level, 'scar', ...at(c), how); for (const [c, name] of s.firsts) deeds.mark(l.level, 'first', ...at(c), look(name)); for (const [c, item] of s.taken) deeds.mark(l.level, 'taken', ...at(c), { item }); });
  const atlas = new Atlas({ seed: D.begun.number, begun: D.begun, born: D.facts, deeds: deeds.save(), levels: D.levels.map((l, i) => ({ level: l.level, name: l.name, style: l.style, squares: seen[i].squares, items: seen[i].items })) }), end = seen.at(-1).glaze[0] ?? 40;
  return { run: { m: writeUp(D, seen, seen.flatMap((s) => s.kills), r), atlas, who: { ...look(D.role === 'Priest' ? 'cleric' : D.role.toLowerCase()), x: end % COLS, y: Math.floor(end / COLS), kind: 'floor', wears: { weapon: { kind: 'object', name: 'long sword', cls: 'weapon', color: 6 }, body: { kind: 'object', name: 'plate mail', cls: 'armor', color: 6 } } } }, made: D, kills: seen.reduce((n, s) => n + s.kills.length, 0) };
}
