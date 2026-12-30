// The few things about a run that go on its card, the picture a link shows in a chat (server/card.js), and in the words beside it.
//
//   Facts { name, title, how, end, points, turns, level, who, wings: [{ name, col, from, to, here }], cups, rooms: [{ type, k }], vows, fate, grade, slain }
//      title: "Valkyrie". end: "Killed by a soldier ant". level: of experience. who: whose model it is, as in models/creatures.
//      wings: the parts of the dungeon and the rows of it they have been to (game/tower.js), here being the row they ended on.
//      rooms, vows: what their treasure room is (game/earned.js). fate: what the kiln made of them, 'burst', 'cracked', 'glazed' or ''. grade: how fine the room
//      is, from 0 to 2. slain: the names of the first of what they slew, as many as there is a place for. A card from before there was a treasure room has none of these.
// Any of them can be missing: NetHack tells no more than the player lets it (its `disclose` option).
import { SKY } from './tower.js';
import { fromLetters, Squeeze, toLetters } from './squeeze.js';
import { gradeOf, richOf } from '../view/sculpture/room/worth.js';
import { ending, grave, sections } from './closing.js';
import { earned } from './earned.js';
import { dungeonOf } from './whole.js';
import phrases from '../data/phrases.json' with { type: 'json' };

// A hero grows with their rank. On a card they are too small for each of the nine to tell, so there are pictures of three: of what level, and which is for whom, one for every three ranks.
export const GROWN = [3, 14, 26], grownOf = (level) => ((level || 1) < 10 ? 0 : level < 22 ? 1 : 2);

const upper = (s) => s && s[0].toUpperCase() + s.slice(1), number = (s) => (s === undefined ? null : +s.replace(/,/g, ''));
const PLACES = 44, NOWHERE = { levels: new Map(), get: () => null }, AWAY = { ascended: 'ascended to demigodhood', escaped: 'got out alive', quit: 'gave up' };
export function facts({ m, who, atlas }) {
  const { words, after } = grave([ending(m)].flat()), tale = after.join(' '), did = /You were level \d+ .* when you (.*?)\./.exec(tale)?.[1], how = AWAY[did] ? did : 'died', bye = /^\S.*? (\S.*?) the ([^.]+)\.\.\./.exec(tale), { sky, floors } = dungeonOf({ m, atlas: NOWHERE }), wings = [];
  const end = AWAY[how] || (words.length ? words.slice(1).filter((l) => !/^-?\d+ Au$|^-?\d{4}$/.test(l)).join(' ') : 'died'), cups = (m.pages || []).filter((p) => p.lines).flatMap((p) => sections(p.lines)).filter((s) => /^Achievement/.test(s.head || '')).reduce((n, s) => n + s.lines.length, 0);
  for (const f of [...sky, ...floors]) { if (f.blank) continue; const name = f.dungeon; let w = wings.find((o) => o.name === name); if (!w) wings.push((w = { name, col: f.col, from: f.row, to: f.row, here: null, n: f.n })); w.from = Math.min(w.from, f.row); w.to = Math.max(w.to, f.row); if (f.here) { w.here = f.row; w.n = f.n; } }
  return { name: words[0] || bye?.[1] || 'Somebody', title: bye?.[2] || '', how, end: upper(end), points: number(/with (-?[\d,]+) points?/.exec(tale)?.[1]), turns: number(/after ([\d,]+) moves?/.exec(tale)?.[1]), level: number(/You were level (\d+) /.exec(tale)?.[1]), who: who?.name || '', wings, cups, ...roomOf(earned({ m, who, atlas: { ...NOWHERE, seed: atlas?.seed ?? 0 } })) };
}

const roomOf = (won) => ({ rooms: won.rooms, vows: won.vowed, fate: won.end || (won.posed ? 'glazed' : ''), grade: gradeOf(richOf(won)), slain: won.slain.slice(0, PLACES).map((s) => s.name) });

// "Alex the Valkyrie", "reached level 12 of the dungeon", and all the rest in a sentence or two.
const many = (n, word) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;
export const deepest = (f) => { const down = f.wings.filter((w) => w.name !== SKY && w.name !== 'The Quest' && w.name !== 'Fort Ludios').map((w) => w.to); return down.length ? Math.max(...down) : null; };
export const reached = (f) => (f.wings.some((w) => w.name === SKY) ? 'the Elemental Planes' : deepest(f) === null ? null : `dungeon level ${deepest(f)}`);
export const called = (f) => (f.title ? `${f.name} the ${f.title}` : f.name);
export function inShort(f) {
  const far = reached(f), did = { ascended: 'ascended', escaped: far ? `reached ${far} and got out alive` : 'got out alive' }[f.how] || (far ? `reached ${far}` : 'met their end');
  return { title: `${called(f)} ${did}`, text: [f.how === 'ascended' || f.how === 'escaped' ? '' : f.end && `${f.end}.`, [f.points !== null && many(f.points, 'point'), f.turns !== null && many(f.turns, 'turn'), f.level && `experience level ${f.level}`].filter(Boolean).join(', '), 'See the dungeon and its treasure room, all in clay.'].filter(Boolean).map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join(' ') };
}
export const about = (run) => inShort(facts(run));

// The facts as a code of their own, for the address of the picture. As with game/run.js, what has been shared must go on working.
// Way 1 is from before there was a treasure room, and is only read.
const WAY = '2', FIELDS = ['name', 'title', 'how', 'end', 'who'], NUMBERS = ['points', 'turns', 'level', 'cups'], VOWS = ['pacifist', 'vegetarian', 'nudist', 'illiterate'], FATES = ['', 'burst', 'cracked', 'glazed'];
export function packFacts(f) {
  const z = new Squeeze(phrases.text), room = [f.rooms.map((r) => `${r.type} ${r.k}`).join(','), [VOWS.reduce((s, v, i) => s + (f.vows.includes(v) ? 1 << i : 0), 0), FATES.indexOf(f.fate), f.grade].join(' '), f.slain.join(',')];
  z.text([...FIELDS.map((k) => f[k]), NUMBERS.map((k) => f[k] ?? '').join(' '), ...room, ...f.wings.map((w) => `${w.name}:${[w.col, w.from, w.to, w.here ?? '', w.n].join(' ')}`)].join('\n')); return WAY + toLetters(z.end());
}
export function unpackFacts(code) {
  if (typeof code !== 'string' || !/^[12]/.test(code) || code.length > 1500) throw new Error('This is no card'); const rows = new Squeeze(phrases.text, fromLetters(code.slice(1))).text().split('\n'), figures = rows[FIELDS.length].split(' '), whole = (s) => { const n = parseInt(s, 10); return Number.isFinite(n) ? n : null; }, at = FIELDS.length + 1, list = (s) => (s ? s.split(',') : []);
  const f = { ...Object.fromEntries(FIELDS.map((k, i) => [k, rows[i]])), ...Object.fromEntries(NUMBERS.map((k, i) => [k, whole(figures[i])])) }, from = code[0] === '1' ? at : at + 3;
  if (from > at) { const [vows, fate, grade] = rows[at + 1].split(' ').map(whole); Object.assign(f, { rooms: list(rows[at]).slice(0, 8).map((r) => { const [type, k] = r.split(' '); return { type, k: whole(k) }; }), vows: VOWS.filter((_, i) => vows & (1 << i)), fate: FATES[fate] || '', grade, slain: list(rows[at + 2]).slice(0, PLACES) }); }
  return { ...f, wings: rows.slice(from, from + 11).map((l) => { const i = l.lastIndexOf(':'), [col, from_, to, here, n] = l.slice(i + 1).split(' ').map(whole); return { name: l.slice(0, i), col, from: from_, to, here, n }; }).filter((w) => w.col !== null && w.from !== null && w.to !== null && Math.abs(w.col) < 6 && w.to - w.from < 80) };
}
