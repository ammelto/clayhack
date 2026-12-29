// What was found on each level, to stand in the clay dungeon at the end of a game (view/finds.js). It reads the lines NetHack's
// #overview has about a level. No three.js here, so it can be tested alone.
//
//   Find { kind, many, words, ware, own }
//      kind: what to show for it. many: how many of them, 1 to 3: NetHack itself only says "a", "some" and "many"
//      words: what a model cannot say by itself, for a label. ware: what a shop sells. own: the hero's own grave
// A line that is not recognised is still a find: a signpost with NetHack's own words on it.
const MANY = { a: 1, an: 1, some: 2, many: 3 }, PLAIN = /^(shop|temple|altar|throne|fountain|sink|grave|tree)s?(?: to (.+))?$/;
const WARES = [[/armor/, 'armor'], [/scroll/, 'scroll'], [/potion/, 'potion'], [/weapon/, 'weapon'], [/food/, 'food'], [/ring/, 'ring'], [/wand/, 'wand'], [/tool/, 'tool'], [/book/, 'spellbook'], [/light/, 'light'], [/general/, 'general']];
const PLACES = [[/^Oracle of Delphi/, 'oracle'], [/^Solved/, 'solved'], [/^Unsolved/, 'unsolved'], [/^(The castle|Fort Ludios)/, 'castle'], [/^Valley of the Dead/, 'ghost'], [/^Moloch's Sanctum/, 'altar'], [/^Gateway to/, 'gateway']];

const upper = (s) => s[0].toUpperCase() + s.slice(1), bare = (s) => s.replace(/\.$/, '');
function thing(text) {
  const m = /^(an?|some|many) (.+)$/i.exec(text); if (!m) return null; const many = MANY[m[1].toLowerCase()], plain = PLAIN.exec(m[2]);
  if (plain) return { kind: plain[1], many, words: plain[2] ? `${upper(plain[1])} to ${plain[2]}` : '' };
  return /(shop\??|store)$/.test(m[2]) ? { kind: 'shop', many: 1, words: upper(m[2]), ware: WARES.find(([re]) => re.test(m[2]))?.[1] || null } : null;
}
export function findsOf(f) {
  const out = [], sign = (words, kind = 'sign') => out.push({ kind, many: 1, words }); if (f.here) out.push({ kind: 'you', many: 1, words: f.you || 'You were here' }); if (f.note) sign(f.note);
  let resting = false; for (const line of f.lines) {
    if (/^Final resting place for/.test(line)) { resting = true; continue; }
    // Who died there, and of what: the hero needs no name, and stands beside it.
    if (resting) { const m = /^(.+?), (.*)[.,]$/.exec(line); if (m?.[1] === 'you') out.splice(f.here ? 1 : 0, 0, { kind: 'grave', many: 1, words: upper(m[2]), own: true }); else sign(m ? `${m[1]}, ${m[2]}` : line, 'grave'); continue; }
    const way = /^(One way stairs|Stairs|Portal|Sealed portal|Connection)(?: (up|down))? (to .+)\.$/.exec(line); if (way) { sign(/^Seal/.test(way[1]) ? bare(line) : upper(way[3]), /ortal/.test(way[1]) ? 'portal' : way[2] === 'up' ? 'stairs up' : 'stairs down'); continue; }
    const place = PLACES.find(([re]) => re.test(line)); if (place) { sign(bare(line), place[1]); continue; }
    // "A temple and some altars" are two things, and a list is as many as it has commas.
    const parts = bare(line).split(', ').flatMap((t) => { const m = /^(.+ temples?) and (.+ altars?.*)$/.exec(t); return m ? [m[1], m[2]] : [t]; }), all = parts.map(thing); if (all.every(Boolean)) out.push(...all); else sign(bare(line));
  }
  return out;
}

// Places for things side by side between lo and hi, each as near as it can be to where it wants to stand and in that order:
// [{ want, wide }] gives their middles. They must fit.
export function abreast(things, lo, hi) {
  const order = things.map((t, i) => i).sort((a, b) => things[a].want - things[b].want || a - b), xs = [];
  let from = lo; for (const i of order) { const { want, wide } = things[i]; xs[i] = Math.max(from + wide / 2, want); from = xs[i] + wide / 2; }
  let to = hi; for (const i of [...order].reverse()) { const { wide } = things[i]; xs[i] = Math.min(to - wide / 2, xs[i]); to = xs[i] - wide / 2; } return xs;
}
