// The few things about a run that go on its card, the picture a link shows in a chat (server/card.js), and in the words beside it.
//
//   Facts { name, title, how, end, points, turns, level, who, wings: [{ name, col, from, to, here }], cups }
//      title: "Valkyrie". end: "Killed by a soldier ant". level: of experience. who: whose model it is, as in models/creatures.
//      wings: the parts of the dungeon and the rows of it they have been to (game/tower.js), here being the row they ended on.
// Any of them can be missing: NetHack tells no more than the player lets it (its `disclose` option).
import { SKY } from './tower.js';
import { fromLetters, Squeeze, toLetters } from './squeeze.js';
import { trophies } from './trophies.js';
import phrases from '../data/phrases.json' with { type: 'json' };

const upper = (s) => s && s[0].toUpperCase() + s.slice(1), number = (s) => (s === undefined ? null : +s.replace(/,/g, ''));
export function facts(run) {
  const room = trophies(run.m), all = [...room.middle, ...room.left, ...room.right], tale = all.filter((p) => p.title === 'How it ended').flatMap((p) => p.lines.map((l) => l.text)).join(' '), stone = room.title === 'Rest in peace' ? room.epitaph : null;
  const bye = /^\S.*? (\S.*?) the ([^.]+)\.\.\./.exec(tale), end = stone ? stone.slice(1).filter((l) => !/^-?\d+ Au$|^-?\d{4}$/.test(l)).join(' ') : { ascended: 'ascended to demigodhood', escaped: 'got out alive', quit: 'gave up' }[room.how] || 'died', wings = [];
  for (const f of all.filter((p) => p.kind === 'world').flatMap((p) => p.plan.floors)) { if (f.blank) continue; const name = f.dungeon; let w = wings.find((o) => o.name === name); if (!w) wings.push((w = { name, col: f.col, from: f.row, to: f.row, here: null, n: f.n })); w.from = Math.min(w.from, f.row); w.to = Math.max(w.to, f.row); if (f.here) { w.here = f.row; w.n = f.n; } }
  return { name: stone?.[0] || bye?.[1] || 'Somebody', title: bye?.[2] || '', how: room.how, end: upper(end), points: number(/with (-?[\d,]+) points?/.exec(tale)?.[1]), turns: number(/after ([\d,]+) moves?/.exec(tale)?.[1]), level: number(/You were level (\d+) /.exec(tale)?.[1]), who: run.who?.name || '', wings, cups: all.filter((p) => p.title === 'Achievements').reduce((n, p) => n + p.items.length, 0) };
}

// "Alex the Valkyrie", "reached level 12 of the dungeon", and all the rest in a sentence or two.
const many = (n, word) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;
export const deepest = (f) => { const down = f.wings.filter((w) => w.name !== SKY && w.name !== 'The Quest' && w.name !== 'Fort Ludios').map((w) => w.to); return down.length ? Math.max(...down) : null; };
export const reached = (f) => (f.wings.some((w) => w.name === SKY) ? 'the Elemental Planes' : deepest(f) === null ? null : `dungeon level ${deepest(f)}`);
export const called = (f) => (f.title ? `${f.name} the ${f.title}` : f.name);
export function inShort(f) {
  const far = reached(f), did = { ascended: 'ascended', escaped: far ? `reached ${far} and got out alive` : 'got out alive' }[f.how] || (far ? `reached ${far}` : 'met their end');
  return { title: `${called(f)} ${did}`, text: [f.how === 'ascended' || f.how === 'escaped' ? '' : f.end && `${f.end}.`, [f.points !== null && many(f.points, 'point'), f.turns !== null && many(f.turns, 'turn'), f.level && `experience level ${f.level}`].filter(Boolean).join(', '), 'See the trophy room, all in clay.'].filter(Boolean).map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join(' ') };
}
export const about = (run) => inShort(facts(run));

// The facts as a code of their own, for the address of the picture. As with game/run.js, what has been shared must go on working.
const WAY = '1', FIELDS = ['name', 'title', 'how', 'end', 'who'], NUMBERS = ['points', 'turns', 'level', 'cups'];
export function packFacts(f) { const z = new Squeeze(phrases.text); z.text([...FIELDS.map((k) => f[k]), NUMBERS.map((k) => f[k] ?? '').join(' '), ...f.wings.map((w) => `${w.name}:${[w.col, w.from, w.to, w.here ?? '', w.n].join(' ')}`)].join('\n')); return WAY + toLetters(z.end()); }
export function unpackFacts(code) {
  if (typeof code !== 'string' || code[0] !== WAY || code.length > 1500) throw new Error('This is no card'); const rows = new Squeeze(phrases.text, fromLetters(code.slice(1))).text().split('\n'), figures = rows[FIELDS.length].split(' '), whole = (s) => { const n = parseInt(s, 10); return Number.isFinite(n) ? n : null; };
  return { ...Object.fromEntries(FIELDS.map((k, i) => [k, rows[i]])), ...Object.fromEntries(NUMBERS.map((k, i) => [k, whole(figures[i])])), wings: rows.slice(FIELDS.length + 1, FIELDS.length + 12).map((l) => { const i = l.lastIndexOf(':'), [col, from, to, here, n] = l.slice(i + 1).split(' ').map(whole); return { name: l.slice(0, i), col, from, to, here, n }; }).filter((w) => w.col !== null && w.from !== null && w.to !== null && Math.abs(w.col) < 6 && w.to - w.from < 80) };
}
