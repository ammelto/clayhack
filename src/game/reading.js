// Words that are somewhere in the dungeon: in the dust, on a gravestone, on a scrap of paper, out of the mouth of the Oracle. They are shown cut into clay
// (ui/reading.js) rather than as a line among the messages. It goes only by what NetHack has said, and says no more than that.
// No three.js and no page, so the tests can run it.
//
//   Reading { on, words: [string], from }     on: what it is written on or with, for its looks. from: what NetHack says before the words
const PLACES = [
  [/^Something is written here in the (dust|frost)\.$/, (m) => m[1]], [/^Something is engraved here on the (headstone|grave)\.$/, () => 'grave'], [/^Something is engraved here on the .+\.$/, () => 'stone'],
  [/^Some text has been (burned|melted) into the .+ here\.$/, (m) => (m[1] === 'melted' ? 'frost' : 'burnt')], [/^There's some graffiti on the .+ here\.$/, () => 'paint'], [/^You see a message scrawled in blood here\.$/, () => 'blood'],
];
const SAID = /^You (?:read|feel the words): "(.*)"\.?$/s, QUOTE = /^"(.*)"\.?$/s, OWN = /(?:^| )(It reads|It is signed|You read|You feel the (?:embossed words|engraved signature)):$/, INLINE = [/^The wrapper reads: "(.+)"\.$/s, /It reads: {2}([A-Z]+)\.$/];

// Everything there was to read among the messages of one turn. NetHack may put several in one line.
export function readingsIn(messages) {
  const out = []; let on = null, from = '', more = false;
  for (const text of messages.flatMap((t) => t.split(/(?<=[.:]) {2}(?=You (?:read|feel)|")/)).map((t) => t.trim())) {
    const place = PLACES.map(([re, what]) => { const m = re.exec(text); return m && what(m); }).find(Boolean); if (place) { on = place; from = text; continue; }
    const words = SAID.exec(text); if (words && on) { out.push({ on, from, words: [words[1]] }); on = null; continue; }
    const inline = INLINE.map((re) => re.exec(text)).find(Boolean); if (inline) { out.push({ on: 'paper', from: '', words: [inline[1]] }); on = null; continue; }
    if (OWN.test(text)) { on = 'paper'; from = text; more = false; continue; }
    if (on === 'paper') { const quote = QUOTE.exec(text), last = more && out.at(-1); if (quote && last) last.words.push(quote[1]); else if (!last) { out.push({ on, from, words: [quote ? quote[1] : text] }); more = true; continue; } if (quote) continue; } on = null; more = false;      // a cookie's words have no quotes, and a card has two lines
  }
  return out;
}

const HELP = /^(Wish details:|.*\b(commands?|options?|keys?)\b.*:$)/i;
// A whole page of it: what the Oracle says, a passage of a book, a message about the quest. Lists and tables are not: their columns would be lost, and
// nor is a page of help, which nobody in the dungeon has written.
export function pageOfWords(ask) {
  if (ask?.kind !== 'text' || ask.title) return null; const lines = ask.lines.map((l) => l.trimEnd()), full = lines.filter(Boolean); if (!full.length || full.join('').length < 60) return null;
  const oracle = /^(The Oracle (?:meditates for a moment and then intones|scornfully takes all your gold and says)|The message reads):$/.exec(full[0]);
  if (oracle) { const rest = lines.slice(lines.indexOf(full[0]) + 1); while (rest.length && !rest[0]) rest.shift(); return { on: /^The Oracle/.test(full[0]) ? 'oracle' : 'paper', from: full[0], words: rest }; }
  const passage = /^\s*\[.+, by .+\]$/.test(full.at(-1)); if (passage) return { on: 'book', from: '', words: lines };
  if (/^It is written in the Book of /.test(full[0])) return { on: 'page', from: '', words: lines };      // how every game begins
  if (!ask.prose || HELP.test(full[0])) return null; const wide = full.filter((l) => /\S {3,}\S/.test(l)).length, ends = /[.!?]["')\]]*$/.test(full.at(-1).trim()); return !wide && ends ? { on: 'page', from: '', words: lines } : null;
}
// What was one paragraph run together, to be broken again to fit. One that is set in further begins where that begins.
export function paragraphs(words) { const out = []; let now = '', far = 0; for (const l of [...words, '']) { const at = l.search(/\S/); if (now && (at < 0 || Math.abs(at - far) > 3)) { out.push(now); now = ''; } if (at >= 0) { now = now ? `${now} ${l.trim()}` : l.trim(); far = at; } } return out; }

// What each is carved into: its shape (models/props/tablet.js), its colours, what is down in the letters, and how much clay there is around the words.
export const FACE = 0.09, STEP = 0.25;
const slab = (color, more) => ({ shape: 'slab', color, side: 0.22, top: 0.2, foot: 0.2, middle: true, ...more });
export const LOOKS = {
  dust: slab(0xcf9c62), frost: slab(0xc3e0ec, { ink: '#4b7f9c', shine: 0.8 }), stone: slab(0xb3a8b8), burnt: slab(0xbda58f, { ink: '#231512' }), paint: slab(0xb3a8b8, { ink: '#246f78' }), blood: slab(0xb3a8b8, { ink: '#8c1c22' }),
  grave: { shape: 'grave', color: 0xaaa5b0, side: 0.24, top: 0.42, foot: 0.3, middle: true, wide: 1.75 }, paper: { shape: 'paper', color: 0xf6e8c8, side: 0.18, top: 0.14, foot: 0.16, middle: true },
  page: { shape: 'page', color: 0xf0dcae, trim: 0x9a5f3c, side: 0.36, top: 0.36, foot: 0.36, lip: 0.23 }, book: { shape: 'book', color: 0xf6e8c8, trim: 0x8e3b3f, side: 0.32, top: 0.28, foot: 0.28 }, oracle: { shape: 'oracle', color: 0xdfe4ea, trim: 0xf2eee6, side: 0.42, top: 0.28, foot: 0.28 },
};
// How big all of it is for so much room for words, and where the middle of the words is.
export function tabletShape(on, cols, rows) { const l = LOOKS[on]; return { w: cols * STEP + l.side * 2, h: rows * STEP + l.top + l.foot, y: (l.foot - l.top) / 2, words: { w: cols * STEP, h: rows * STEP } }; }
// A page that may be only so many squares high: what there is no room for is found by scrolling, and the sheet with its rolls stays where it is. at: where the words are seen, from the top left of the picture, which
// goes RIM past the sheet all round, and how much of the sheet is above the first of them and below the last, all in squares. lip: how far in from its end the sheet is flat.
export const RIM = 0.12;
export function opened(on, cols, rows, high) {
  const l = LOOKS[on], lip = l.lip ?? 0.14, seen = Math.min(rows, Math.max(4, Math.floor((high - RIM * 2 - l.top - l.foot) / STEP + 1e-6))), s = tabletShape(on, cols, seen);
  return { ...s, rows: seen, at: { x: RIM + l.side, y: RIM + lip, w: s.words.w, h: s.h - lip * 2, above: l.top - lip, below: l.foot - lip } };
}
