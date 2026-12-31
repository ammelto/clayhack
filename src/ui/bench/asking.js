// What a question of NetHack's is, once it is asked on the tablet: what it says, what can be answered, and where all of that is written. No page and no three.js (questions.js does the asking).
//
//   { title, answers: [{ key, text, say, letter }], end, first, keyed(k), typing, through }
//   say: what goes back to the game, or what to ask next (next, below). letter: only the letter of a thing in the bag; those are left out when there is no room for all of them, and can still be typed
//   end: what is said by whoever does not want to answer. first: the key that Enter stands for before anything was picked. keyed: what a key says, or null
//   typing: { number, most, first, say(text) }      there is something to write
//   through: the dungeon is where one answers, by pointing at it. point(square): what that says, where main.js does not know it already
import { waysIn } from '../controls/schemes.js';
const WORD = { y: 'Yes', n: 'No', a: 'All', q: 'Never mind', '#': 'Some' }, SIDE = { r: 'Right', l: 'Left' }, STRAIGHT = { '.': 'Myself', '<': 'Ceiling', '>': 'Floor' }, KEPT = { '?': 'Show me', '*': 'Everything', '-': 'Nothing' }, NONE = '\x1b';
export const bare = (query) => (query || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim();
// "What do you want to wield? [a-d or ?*]": which keys that offers.
export function offered(query) {
  const m = /\[(.*?)( or .*)?\]\s*$/.exec(query || ''), keys = []; if (!m) return keys; const s = m[1].replace(/\s/g, '');
  for (let i = 0; i < s.length; i++) if (s[i + 1] === '-' && s[i + 2]) { for (let c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) keys.push(String.fromCharCode(c)); i += 2; } else keys.push(s[i]);
  if (/\?/.test(m[2] || '')) keys.push('?'); return keys;
}
const key = (k, text, letter = false) => ({ key: k, text, say: { key: k }, letter }), never = key(NONE, 'Never mind');
// Only some of a stack. How many goes along with the #.
const some = (first = '') => ({ title: 'How many?', answers: [{ key: '\r', text: 'That many', done: true }, { ...never, say: { key: 'q' } }], end: { key: 'q' }, keyed: (k) => (k === NONE ? { key: 'q' } : null), typing: { number: true, most: 9, first, say: (t) => (+t > 0 ? { key: '#', count: Math.floor(+t) } : { key: 'n' }) } });

// The hero has died, and may go on in practice mode (end.c). Neither Escape nor Enter answers this by itself: whoever is still pressing keys from the fight would end the game by it, or spoil its score.
export const fateful = (ask) => ask.kind === 'key' && /^You died\. +Keep playing/.test(ask.query || '');
// The same in debug mode, where NetHack asks it its own way.
export const dies = (ask) => fateful(ask) || (ask.kind === 'key' && /^Die\?/.test(ask.query || '')), lives = (ask, a) => dies(ask) && (a.key === 'y') === fateful(ask);
function question(ask, touch) {
  const title = bare(ask.query) || 'Press a key to go on', c = ask.choices || '';
  // There are arrows round the hero for it (view/ways.js). Only what is not one of those is written here.
  if (/direction/i.test(title)) return { title: `${/^In what direction\?$/.test(title) ? 'Which way?' : title} ${touch ? 'Tap an arrow, or push and let go.' : 'Click an arrow, or press its key.'}`, answers: [...waysIn(ask.query).more.map((k) => key(k, STRAIGHT[k])), never], end: { key: NONE }, through: true, keyed: (k) => ({ key: k }) };
  if (fateful(ask)) return { title, answers: [key('y', 'Keep playing'), key('n', 'The end')], end: null, first: null, keyed: (k) => (/^[yn]$/.test(k) ? { key: k } : null) };
  const words = c.includes('y') ? WORD : c === 'rl' ? SIDE : {}, count = c.includes('#') && c.includes('y');
  const answers = c ? [...c.replace(/[^\x21-\x7e]/g, '')].map((k) => ({ ...key(k, words[k] || k), ...(k === '#' && count && { say: { next: some() } }) })) : offered(ask.query).map((k) => key(k, KEPT[k] || k, !KEPT[k])); if (!c.includes('n')) answers.push(never);
  return { title, answers, end: { key: NONE }, first: ask.initial || null, keyed: (k) => (/^\d$/.test(k) && count ? { next: some(k) } : k !== '\r' && (!c || c.includes(k) || k === NONE) ? { key: k } : null) };
}
const SPOTS = [['m', 'Creature'], ['o', 'Thing'], ['d', 'Door'], ['<', 'Way up'], ['>', 'Way down'], ['@', 'Me']];      // NetHack's own keys, to jump from one of them to the next
// null: this is not for the tablet.
export function describe(ask, { touch = false } = {}) {
  if (ask.kind === 'key') return question(ask, touch);
  if (ask.kind === 'line') return { title: bare(ask.query) || 'Write it here', answers: [{ key: '\r', text: 'Done', done: true }, { ...never, say: { text: null } }], end: { text: null }, keyed: (k) => (k === NONE ? { text: null } : null), typing: { most: 120, first: '', say: (text) => ({ text }) } };
  if (ask.kind === 'pause') return { title: '', answers: [{ key: ' ', text: touch ? 'Tap to go on' : 'Click, or press a key', say: {} }], end: {}, through: true, keyed: () => ({}), point: () => ({}) };
  if (ask.kind === 'position') return { title: touch ? 'Tap a spot, or push the marker there.' : 'Which spot? Click it, or press Enter on it.', answers: [key('.', 'Here'), ...SPOTS.map(([k, t]) => key(k, t)), never], end: { key: NONE }, through: true, keyed: (k) => ({ key: k === '\r' ? '.' : k }), point: (sq) => sq || null };
  return null;
}

// Where it is all written, in squares: x from the left, row from the bottom (the first is 0). room: how long a line can be; rows: how many there are, or none if the tablet grows with them; tall: how many rows an answer takes, for a finger.
// long, lines: how long a text is, and how it breaks (words.js).
export function plan(q, { room, rows = 0, tall = 1, long, lines }) {
  const GAP = tall > 1 ? 1.1 : 0.9, flow = (list) => { const out = [[]]; let x = 0; for (const a of list) { const w = Math.max(long(a.text), tall > 1 ? 0.7 : 0.3); if (x && x + w > room) { out.push([]); x = 0; } out.at(-1).push({ ...a, x, w }); x += w + GAP; } return out; };
  let list = q.answers, laid = flow(list); const typed = q.typing ? 1 : 0, fewer = list.filter((a) => !a.letter); if (laid.length > 1 && fewer.length < list.length && fewer.length) { list = fewer; laid = flow(list); }
  const most = rows ? Math.max(1, rows - typed - laid.length) : 4, words = q.title ? lines(q.title, room) : [], title = words.length > most ? [...words.slice(0, most - 1), words.slice(most - 1).join(' ')] : words;
  const answers = laid.flatMap((l, i) => l.map((a) => ({ ...a, row: typed + (laid.length - 1 - i + 0.5) * tall - 0.5 }))), base = typed + laid.length * tall;
  return { answers, title: title.map((text, i) => ({ text, row: base + title.length - 1 - i })), rows: base + title.length, gap: GAP };
}
// Yes or no, right or left: something has to be decided before the game goes on, and nobody may miss that. So it has all of the tablet to itself: what is asked is cut in as big as there is room for, and every answer is a pat of clay, side by side.
export const decides = (q) => !!q && !q.typing && !q.through && q.answers.length > 1 && q.answers.length < 5 && q.answers.every((a) => !a.letter && a.text.length < 13);
// wide, high: the tablet in squares; without high it is as high as this needs. line: how high a line is at size 1. left, edge: how much clay there is beside it, and between the pats. All of it is measured from the lower left corner.
export function spread(q, { wide, high = 0, line, long, lines, left = 0.5, edge = 0.22 }) {
  const n = q.answers.length, h = high ? Math.min(1.7, Math.max(1.2, high * 0.42)) : 1.7, w = (wide - edge * (n + 1)) / n, room = wide - left * 2, free = high ? high - h - edge * 2 - 0.12 : Infinity;
  let size = 1.6, words = []; for (; ; size -= 0.1) { words = lines(q.title, room / size); if (size <= 0.75 || (words.length * line * size <= free && words.length <= (size > 1 ? 2 : 4) && words.every((t) => long(t) * size <= room))) break; }
  const tall = words.length * line * size, all = high || h + edge * 2 + tall + 0.35, top = h + edge, mid = top + (all - top) / 2, big = Math.min(1.7, ...q.answers.map((a) => (w - 0.5) / Math.max(0.1, long(a.text))));
  return { high: all, title: words.map((text, i) => ({ text, size, x: (wide - Math.min(room, long(text) * size)) / 2, y: mid + tall / 2 - (i + 0.5) * line * size })), answers: q.answers.map((a, i) => ({ ...a, x: edge + i * (w + edge), y: edge + h / 2, w, h, size: big })) };
}
