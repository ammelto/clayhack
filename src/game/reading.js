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
