// What the hero can cast, for the spell book that can stay open (ui/spellbook.js). Everything in it is read from NetHack's own menu of spells, and
// every spell is cast by picking it from that menu, so the book never knows or does more than NetHack says. No three.js and no page, so the
// tests can run it.
//
//   step(ask, news)     null: nothing to do with spells, or the player is to choose. { answer }: say this
//   cast(name)          the answer that begins it, for when NetHack waits for a command. step() does the rest
const LINE = /^(.+?)\s+(\d+)\s+([a-z]+)\s+(\d+)%\s+(\(gone\)|\d+%(?:-\d+%)?)(?:\s+-?\d+)?\s*$/;      // debug mode puts the turns left at the end
const LISTS = /^(Choose which spell to cast|Currently known spells)$/, CHOOSE = /^Choose which spell to cast$/, LETTER = /^Cast which spell\?/;
const NEWS = /spell|repertoire|knowledge|forget|forgot|mind|Maud/i;      // what NetHack says when spells are learnt, brushed up or lost
const AGES = 200;      // turns after which it is time to look again how well they are remembered

// "force bolt  1  attack  0%  100%" -> what the book shows. kept: how well it is remembered, in NetHack's words.
export function spellOf(item) {
  const m = item.pick !== false && LINE.exec(item.text || ''); if (!m) return null; const [, name, level, school, fail, kept] = m;
  return { name, level: +level, school, fail: +fail, kept: kept === '(gone)' ? null : kept.replace(/^\d+%-/, ''), cost: +level * 5, key: item.key, index: item.index, look: item.look };
}
export const spellsIn = (ask) => (ask.kind === 'menu' && LISTS.test(ask.title || '') ? ask.items.map(spellOf).filter(Boolean) : []);
export const isChoice = (ask) => ask.kind === 'menu' && CHOOSE.test(ask.title || '') && spellsIn(ask).length > 0;
// Why it is no use trying, when that is plain to see. NetHack has the last word: a click still asks it.
export const trouble = (s, power) => (!s.kept ? 'Forgotten' : power < s.cost ? 'Too little power' : null);
// What the chances depend on: what is worn and wielded, how clever and experienced the hero is, and time.
export const signOf = ({ gear, status }) => JSON.stringify([Object.entries(gear?.worn || {}).map(([k, t]) => [k, t?.name]), status.level, status.int, status.wis, Math.floor((+status.time || 0) / AGES)]);

export class Spells {
  constructor() { this.stop(); }
  stop() { this.open = false; this.list = []; this.wanted = null; this.looking = null; this.next = null; this.sign = null; }      // open: the book is, so it has to stay true

  begin(command) { this.next = command; return { key: '#' }; }
  cast(name) { this.wanted = name; return this.begin('cast'); }

  // sign: what the chances depend on now. idle: nobody is waiting to do something else, so there is time for a look.
  step(ask, { sign = '', messages = [], idle = true } = {}) {
    if (messages.some((t) => NEWS.test(t))) this.sign = null;
    if (ask.kind === 'extended' && this.next) { const name = this.next; this.next = null; return { answer: { name } }; }
    const list = spellsIn(ask); if (list.length) { this.list = list; this.sign = sign; }
    if (this.looking) { this.looking = false; if (list.length) return { answer: { picks: null } }; }
    if (this.wanted && ask.kind === 'key' && LETTER.test(ask.query || '')) return { answer: { key: '*' } };      // menustyle:traditional asks for a letter first; this is how to see the list
    if (this.wanted && isChoice(ask)) { const s = list.find((x) => x.name === this.wanted); this.wanted = null; return { answer: { picks: s ? [{ index: s.index, count: -1 }] : null } }; }
    this.next = null; if (ask.kind !== 'command') return null; this.wanted = null;      // it said no, or it is done
    if (!this.open || !this.list.length || !idle || this.sign === sign) return null;
    this.sign = sign; this.looking = true; return { answer: this.begin('showspells') };      // takes no time in the game
  }
}

// How many squares across, and the shape of the book in squares: the spine is on the left, a title above and a few words below. y goes down from the top edge.
export const colsFor = (n) => (n <= 20 ? 4 : n <= 30 ? 5 : n <= 42 ? 6 : 7);
export function bookShape(cols, rows) {
  const k = cols / 4, left = 0.66 * k, right = 0.42 * k, head = 0.98 * k, foot = 1.62 * k; return { k, left, head, foot, width: left + cols + right, height: head + rows + foot };
}
export const rowsFor = (n, cols) => Math.max(3, Math.ceil(n / cols));
// On a narrow screen there is no room beside the hero, who stands in the middle of it, so the book goes below them, near the thumb, or else above. high: how high it would like to be; tall: how high the window is; top and bottom: what
// it has to keep clear of at either end. HAT and FEET: how far the hero reaches from the middle, in pixels. SNUG: how much smaller it gets rather than go above. Gives how high it can be, and how far it is from the top or from the bottom.
export const HAT = 48, FEET = 34; const SNUG = 0.85;
export function clearOf(high, { tall, top, bottom }) {
  const over = tall / 2 - HAT - top, under = tall / 2 - FEET - bottom; return under >= high * SNUG || under > over ? { high: Math.min(high, under), bottom } : { high: Math.min(high, over), top };
}
// Where a picture's own z = 0 is, on a square whose face is FACE high. lift: how far it is held off the square. When it is pressed flat it goes flat against that face,
// so that no more of it is inside the square than before.
export const FACE = 0.115, REST = 0.02; export const seat = (flat, lift = 0) => FACE - (FACE - REST) * flat + lift;
