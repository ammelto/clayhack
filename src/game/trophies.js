// What stands in the trophy room at the end of a game: everything NetHack would have shown in its last windows, sorted into
// panels. Nothing is left out: what is not recognised goes on a tablet of its own, word for word. No three.js here.
//
// Panel: { title, kind, ... }   kind is one of
//   'tablet'     lines: [{ text, head?, in? }]        words cut in stone. head: a heading; in: how far it is set in
//   'strengths'  items: [{ name, value, note, high }] the six of them, as columns. high: 0 to 1
//   'things'     items: [{ thing, text }]             on shelves
//   'heads'      items: [{ who, text, stone? }]       creatures on the wall. stone: as statues, for those there are no more of
//   'honours'    items: [{ text, cup }]               a cup for an achievement, a rosette for a challenge kept
//   'world'      plan, top                           the dungeon in clay, as on the map, with what was found in it (game/finds.js): a piece of
//                                                    game/tower.js's tower. top: with the grass on it
import { SKY, build, nameOf } from './tower.js';

export const FITS = { tablet: 22, things: 9, heads: 12, honours: 8 }, WIDE = 46;

// Breaks a line where it gets too long. What follows is set in a little more.
export function wrap(text, wide = WIDE) {
  const out = []; let line = ''; for (const w of text.trim().split(/\s+/)) { if (line && line.length + 1 + w.length > wide) { out.push(line); line = w; } else line = line ? `${line} ${w}` : w; } if (line) out.push(line); return out;
}
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, (i + 1) * n));
const panels = (kind, title, items) => chunks(items, FITS[kind]).map((some) => ({ kind, title, items: some }));

// Sections of { head, lines } on as few tablets as will hold them. A section stays in one piece if it can.
function tablets(title, sections) {
  const out = []; let now = null; const next = () => { now = { kind: 'tablet', title, lines: [] }; out.push(now); };
  for (const { head, lines } of sections) {
    const rows = [...(head ? [{ text: head, head: true }] : []), ...lines.flatMap(({ text, in: deep = 0 }) => wrap(text, WIDE - deep * 2).map((t, i) => ({ text: t, ...(deep + (i ? 1 : 0) && { in: deep + (i ? 1 : 0) }) })))]; if (!rows.length) continue;
    if (!now || (now.lines.length && now.lines.length + 1 + Math.min(rows.length, FITS.tablet) > FITS.tablet)) next(); else if (now.lines.length) now.lines.push({ text: '' });
    for (const r of rows) { if (now.lines.length >= FITS.tablet) next(); now.lines.push(r); }
  }
  return out;
}
// NetHack's pages of text: headings end in a colon and stand at the margin, what is under them is set in.
export function sections(lines) {
  const out = []; for (const l of lines) { if (!l.trim()) continue; if (/^\S.*:$/.test(l)) out.push({ head: l.slice(0, -1), lines: [] }); else { if (!out.length) out.push({ head: null, lines: [] }); out.at(-1).lines.push({ text: l }); } } return out;
}

// NetHack breaks its sentences to fit 80 columns. Put them together again.
export const together = (lines) => { const out = []; for (const l of lines) if (/^\s*[a-z]/.test(l) && out.length && !/[.:!?]\s*$/.test(out.at(-1)) && out.at(-1).trim()) out.push(`${out.pop()} ${l.trim()}`); else out.push(l); return out; };

const SHORT = { strength: 'Str', dexterity: 'Dex', constitution: 'Con', intelligence: 'Int', wisdom: 'Wis', charisma: 'Cha' };
// "Your strength was 18/50 (limit:18/100)." Exceptional strength goes from 18/01 to 18/100, on the way to 19.
export function strength(line) {
  const m = /^\s*Your (\w+) (?:was|is) (\d+)(?:\/(\d+|\*\*))?(?: \((.*)\))?\.$/.exec(line); if (!m || !SHORT[m[1]]) return null; const [, name, n, more, note = ''] = m;
  return { name: SHORT[name], value: more ? `${n}/${more}` : n, note: note.replace(/:/g, ' '), high: Math.min(1, (+n + (more ? (more === '**' ? 100 : +more) / 101 : 0)) / 25) };
}
function self(lines) {
  const all = sections(together(lines.slice(1))), six = [];
  for (const s of all) if (/Characteristics$/.test(s.head || '')) s.lines = s.lines.filter(({ text }) => { const it = strength(text); if (it) six.push(it); return !it; });
  return [...(six.length ? [{ kind: 'strengths', title: 'Strengths', items: six }] : []), ...tablets('Who you were', all.filter((s) => s.lines.length))];
}
function deeds(lines) {
  const cups = [], rosettes = [], rest = []; for (const s of sections(lines)) (/^Achievement/.test(s.head || '') ? cups : /^Voluntary/.test(s.head || '') ? rosettes : rest).push(...s.lines.map(({ text }) => ({ text: text.trim() })));
  return [...panels('honours', 'Achievements', cups.map((i) => ({ ...i, cup: true }))), ...panels('honours', 'Conduct', [...rosettes, ...rest].map((i) => ({ ...i, cup: false })))];
}
function creatures({ lines, who = [] }) {
  const gone = !/^Vanquished/.test(lines[0]), title = gone ? 'Gone for good' : 'Vanquished', items = [], notes = [];
  lines.forEach((l, i) => { if (!i || !l.trim()) return; if (who[i]) items.push({ who: who[i], text: l.trim(), ...(gone && { stone: true }) }); else notes.push({ text: l.trim() }); });
  // What is left over is the count at the foot, and headings where the player sorts by kind.
  const out = panels('heads', title, items), foot = notes.filter(({ text }) => /\d/.test(text)), odd = notes.filter(({ text }) => !/\d/.test(text) && !/^[A-Z][a-z]/.test(text)); if (out.length) out[0].foot = foot.map((n) => n.text).join(' '); else odd.unshift(...foot);
  return [...out, ...(odd.length ? tablets(title, [{ head: null, lines: odd }]) : [])];
}
// NetHack's last list of levels as blocks for a pedestal each: a deep dungeon is cut into pieces, so that every level can be made
// out, and the Elemental Planes hang in the air by themselves. The list has all of them; the map (tower.js) takes one or the other.
const ROWS = 8;
export function blocks(items) {
  const sky = [], under = []; let to = under; for (const it of items) { if (!it.text.trim()) continue; const i = { ...it, heading: !/^\s/.test(it.text) }; if (i.heading) to = i.text.startsWith(SKY) ? sky : under; to.push(i); }      // at the end NetHack no longer marks its headings, but all else is set in
  const plan = build(under), rows = plan.floors.map((f) => f.row), out = []; const piece = (keep, top) => { const floors = plan.floors.filter(keep), at = new Map(floors.map((f, i) => [plan.floors.indexOf(f), i])); return { top, plan: { floors, joins: plan.joins.filter((j) => at.has(j.from) && at.has(j.to)).map((j) => ({ ...j, from: at.get(j.from), to: at.get(j.to) })) } }; };
  if (rows.length) { const lo = Math.min(...rows), n = Math.max(...rows) - lo + 1, many = Math.ceil(n / ROWS), high = Math.ceil(n / many); for (let k = 0; k < many; k++) out.push(piece((f) => Math.floor((f.row - lo) / high) === k, !k)); }
  if (sky.length) out.unshift({ top: false, plan: build(sky) }); return out;
}
const deep = (l) => Math.min(4, Math.floor(/^ */.exec(l)[0].length / 3));

// The words on NetHack's gravestone, which it draws with punctuation, and what comes after it.
export function grave(lines) {
  const words = lines.map((l) => /\|(.*)\|/.exec(l)?.[1].trim()).filter((t) => t && !/^[*\s]+$/.test(t)), foot = lines.findLastIndex((l) => /_\)?_*$|\/\\/.test(l));
  return { words, after: together((words.length ? lines.slice(foot + 1) : lines).map((l) => l.trim()).filter(Boolean)) };
}

// The page that tells how it ended.
const LAST = /^You were level \d+ .* when you (.*)\.$/;
export const ending = ({ text = [], pages = [] }) => pages.find((p) => p.lines?.some((t) => LAST.test(t)))?.lines || text;

// { how, title, epitaph, middle: [Panel], left: [Panel], right: [Panel] }. `scores` is NetHack's list, best first (game/scores.js).
// `events` are what came with NetHack's last word: things it said that there was no time to read.
export function trophies({ text = [], pages = [], events = [] }, scores = []) {
  const last = ending({ text, pages }), { words, after } = grave(last);
  const did = LAST.exec(last.find((l) => LAST.test(l)) || '')?.[1] || 'died', how = { quit: 'quit', escaped: 'escaped', ascended: 'ascended' }[did] || 'died', name = /^\S+ (.+)\.\.\.$/.exec(after[0] || '')?.[1] || '';
  const you = [], bag = [], done = [], dead = [], gone = [], where = [], other = [];
  for (const p of pages) {
    if (p.items) {
      const things = p.items.filter((i) => !i.heading && i.text.trim()); if (!things.length) continue;
      if (things.some((i) => i.thing) || things.every((i) => i.key)) bag.push(...panels('things', 'What you had', things.map(({ thing, text }) => ({ thing: thing || null, text }))));
      else if (p.items.some((i) => i.level !== undefined)) where.push(...blocks(p.items).map((b) => ({ kind: 'world', title: 'The dungeon', ...b })));
      else { const list = []; for (const i of p.items) { if (!i.text.trim()) continue; if (i.heading || !/^\s/.test(i.text)) list.push({ head: i.text.trim().replace(/:$/, ''), lines: [] }); else { if (!list.length) list.push({ head: null, lines: [] }); list.at(-1).lines.push({ text: i.text, in: deep(i.text) }); } } other.push(...tablets('And also', list)); }
      continue;
    }
    const top = p.lines.find((l) => l.trim()) || ''; if (!top || p.lines === last || p.lines.join('\n') === last.join('\n')) continue;
    if (/attributes:$/.test(top)) you.push(...self(p.lines)); else if (/^Vanquished creatures:/.test(top)) dead.push(...creatures(p)); else if (/^(Genocided|Extinct).*species:/.test(top)) gone.push(...creatures(p));
    else if (/^(Voluntary challenges|Achievements?):/.test(top)) done.push(...deeds(p.lines)); else if (/^Contents of |^Your? .* (is|are) empty/.test(top)) bag.push(...tablets('Inside', sections(p.lines)));
    else other.push(...tablets('And also', sections(p.lines)));
  }
  const said = events.filter((e) => e.t === 'message' && e.text.trim()).map((e) => e.text.trim()).slice(-8);
  const best = scores.slice(0, 10).map((s, i) => ({ text: `${i + 1}. ${s.points.toLocaleString('en')}  ${s.name}, ${s.role}: ${s.how}` })), title = { ascended: 'Ascended', escaped: 'Got away' }[how] || (words.length ? 'Rest in peace' : 'The end');
  return { how, title, epitaph: words.length ? words : [name, { ascended: 'ascended', escaped: 'got out alive', quit: 'gave it up' }[how] || 'died'].filter(Boolean), middle: [...tablets('How it ended', [{ head: null, lines: after.map((t) => ({ text: t })) }, { head: 'The last words', lines: said.map((t) => ({ text: t })) }].filter((s) => s.lines.length)), ...(best.length ? tablets('High scores', [{ head: null, lines: best }]) : [])], left: [...you, ...bag], right: [...done, ...where, ...dead, ...gone, ...other] };
}
// All that NetHack said of a level, in one line: "Level 2: A fountain." The clay shows the same.
export const tell = (f) => { const all = [f.note && `"${f.note}"`, f.here && `${f.you || 'You were here'}.`, ...f.lines].filter(Boolean); return `${nameOf(f)}${all.length ? `: ${all.join(' ')}` : ''}`; };
// Everything in the room in plain words, for those who listen to the page: [{ title, lines: [string] }]
export function readOut(room) {
  const say = (p) => (p.kind === 'world' ? p.plan.floors.filter((f) => !f.blank).map(tell) : p.kind === 'tablet' ? p.lines.map((l) => l.text) : p.kind === 'strengths' ? p.items.map((i) => `${i.name} ${i.value}${i.note ? `, ${i.note}` : ''}`) : [...p.items.map((i) => i.text), p.foot || '']).filter(Boolean);
  return [{ title: room.title, lines: room.epitaph }, ...[...room.middle, ...room.left, ...room.right].map((p) => ({ title: p.title, lines: say(p) }))];
}
