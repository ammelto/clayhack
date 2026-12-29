// What lies at the hero's feet, spread out over the square they stand on. NetHack shows a page of what is there, which has to be put away, and
// then has a list to pick from. This answers the page and asks for the list, which takes no time in the game, so that the player sees one picture
// (ui/pile.js) and is done with one click. Whatever they take, they take from NetHack's own list, all at once: that is one turn, however much it is.
// No three.js and no page, so the tests can run it.
//
//   step(ask, news)   null: not about a pile. { answer, said }: say this, and put what was on the page among the messages.
//                     { hold }: show `now`, until take(), open() or leave() says what to answer
// `now` is { title, items, asked }. asked: the player wanted the list. If not, it came up as they walked, and must not be in the way of walking on.
const PAGE = /^(Other things|Things) that are here:$/, LIST = /^Pick up what\?$/, NOTHING = { picks: null };
const HOLDS = /^(sack|oilskin sack|bag of \w+|large box|chest|ice box)$/, MOST = 40;
const things = (ask) => ask.items.filter((i) => i.pick);

// What NetHack's page says, or null if it is another page. A hero who is blind feels about for things: they get the page itself, for there is nothing to see.
export function pageOf(ask) {
  if (ask.kind !== 'text') return null; const at = ask.lines.findIndex((l) => PAGE.test(l)); if (at < 0) return null;
  return { head: ask.lines[at], before: ask.lines.slice(0, at).filter((l) => l.trim()), names: ask.lines.slice(at + 1).filter((l) => l.trim()) };
}
export const holds = (item) => item.thing?.kind === 'object' && HOLDS.test(item.thing.name);

export class Pile {
  // can(): whether it can be shown just now.
  constructor({ can = () => true } = {}) { this.can = can; this.stop(); }
  stop() { this.now = null; this.wanted = this.asked = false; this.job = null; }
  get on() { return !!(this.now || this.wanted || this.job); }

  // idle: the player has not typed ahead, so nobody is waiting to go on.
  step(ask, { hp = 0, idle = true } = {}) {
    this.now = null; const page = pageOf(ask);
    if (page && this.can()) {
      // NetHack picks up a lone thing without asking, and does not count the chain on the hero's leg. So there must be two others.
      // Whoever types ahead wants to go on: for them the messages are enough.
      const many = page.names.filter((n) => !/\biron chain\b/.test(n)).length > 1; if (!many) return null; this.wanted = idle; this.asked = false; this.hp = hp; return { answer: {}, said: [...page.before, `${page.head} ${page.names.join(', ')}.`] };
    }
    if (this.job) return this.opening(ask);
    if (ask.kind === 'command' && this.wanted) { if (this.asked || !idle || hp < this.hp) { this.wanted = this.asked = false; return null; } this.asked = true; return { answer: { key: '#' } }; }
    if (ask.kind === 'extended' && this.wanted) return { answer: { name: 'pickup' } };
    if (ask.kind === 'menu' && ask.how === 'any' && LIST.test(ask.title || '') && this.can() && things(ask).length <= MOST) { const came = this.wanted; this.wanted = this.asked = false; this.now = { title: ask.title, items: things(ask), asked: !came }; return { hold: true }; }
    return null;
  }
  // picked: how many of each, by its place in the list. -1 is all of them.
  take(picked) { this.now = null; return { picks: [...picked].map(([index, count]) => ({ index, count })) }; }
  leave() { this.now = null; return NOTHING; }
  // Open a chest or a bag that lies there. When there are more, NetHack asks which, by what each is called.
  open(item) { const same = this.now.items.filter((i) => holds(i) && i.text === item.text); this.now = null; this.job = { text: item.text, nth: same.indexOf(item), step: 0 }; return NOTHING; }
  opening(ask) {
    const j = this.job; if (ask.kind === 'command' && !j.step++) return { answer: { key: '#' } }; if (ask.kind === 'extended' && j.step === 1) return { answer: { name: 'loot' } }; this.job = null;
    if (ask.kind === 'menu' && /^Loot which/.test(ask.title || '')) { const it = things(ask).filter((i) => j.text.startsWith(i.text))[j.nth]; if (it) return { answer: { picks: [{ index: it.index, count: -1 }] } }; } return null;
  }
}

// Where each of n things goes on the square, in the hero's own terms: x to the right and z towards the camera, both from the middle. The hero stands at the far side.
export const FIELD = { x0: -0.48, x1: 0.48, z0: -0.2, z1: 0.5 };
export function spread(n, { narrow = false } = {}) {
  const W = FIELD.x1 - FIELD.x0, D = FIELD.z1 - FIELD.z0, at = (cols) => { const rows = Math.ceil(n / cols); return { cols, rows, w: Math.min(W / cols, 0.42), d: Math.min(D / rows, 0.46) }; }, big = (g) => Math.min(g.w, g.d * 1.1);
  let g = at(1); for (let cols = 2; cols <= Math.min(n, narrow ? 5 : 8); cols++) if (big(at(cols)) > big(g) + 1e-9) g = at(cols); const { cols, rows, w, d } = g, out = [];
  for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), many = r === rows - 1 ? n - r * cols : cols; out.push({ x: (i % cols - (many - 1) / 2) * w, z: (FIELD.z0 + FIELD.z1) / 2 + (r - (rows - 1) / 2) * d, w, d }); } return { cols, rows, w, d, cells: out };
}
