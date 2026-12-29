// Opening a chest or a sack. NetHack asks about containers in a row of menus: what to do, what types, what things. This
// answers the dull ones, so that the player sees one picture (ui/box.js) with everything in the container on one side and
// everything they carry on the other. All that happens is still picked from NetHack's own menus and takes the time NetHack
// says; looking takes none. No three.js and no page, so the tests can run it.
//
//   sent(ask, answer)   every answer that goes to NetHack, whoever gave it: that is how it knows what was opened
//   step(ask, news)     null: not about a container, or a real question. { answer }: say this. { show }: ask this instead.
//                       { hold }: wait, with `now` to look at, until the player does something with do()
//   chosen(answer)      what the player picked from a list that was shown: the answer for NetHack, which knows only its own lines
import { slotOf } from './pack.js';

const isMenu = (ask, title) => ask.kind === 'menu' && title.test(ask.title || ''), one = (it, count) => ({ picks: [{ index: it.index, count: count > 0 ? count : -1 }] }), NOTHING = { picks: null };
const isOffer = (ask) => ask.kind === 'menu' && ask.how === 'one' && ask.items.some((i) => i.pick && /^Look inside /.test(i.text));
const things = (ask) => ask.items.filter((i) => i.pick), HOLDS = /^(sack|oilskin sack|bag of \w+|large box|chest|ice box)$/;

// Lines of our own in a list. Those among NetHack's have numbers that it never uses.
const PUT = -1, PUT_ONE = -2, line = (index, key, text) => ({ index, key, text, pick: true, alone: false, group: '', heading: false, selected: false, thing: null });
const many = (item) => +/^(\d+) /.exec(item.text)?.[1] > 1, them = (item) => (many(item) ? 'them' : 'it');

// What to call it: NetHack asks "Do what with your sack?", or "Your sack is empty.  Do what with it?"
export const nameOf = (title) => { const m = /^Do what with (.+)\?$/.exec(title) || /^(.+) is (?:now )?empty\. /.exec(title); const s = m && m[1] !== 'it' ? m[1] : 'the container'; return s[0].toUpperCase() + s.slice(1); };
// Which clay to use, by nothing but what NetHack calls it, so the clay cannot know more than the player.
export const kindOf = (name) => { const s = name.replace(/ (called|named|labeled) .*$/i, ''); return /ice box/i.test(s) ? 'ice-box' : /chest/i.test(s) ? 'chest' : /box/i.test(s) ? 'box' : 'bag'; };
// "k - 2 daggers (5 in total)." is how NetHack says what is now in the pack: under which letter, and how many came.
export function arrived(messages) {
  for (const t of messages) { const m = /(?:^|\. | )([a-zA-Z$#]) - (\d+ )?/.exec(t); if (m) return { key: m[1], count: m[2] ? +m[2] : 0 }; } return null;
}

export class Loot {
  // can() says whether there is a picture to show it in.
  constructor({ can = () => true } = {}) { this.can = can; this.trail = []; this.stop(); }
  stop() { this.on = false; this.now = null; this.job = null; this.next = null; this.typing = []; this.falling = false; this.plain = false; this.asking = null; this.menu = null; }

  sent(ask, a) { if (this.on) return; if (ask.kind === 'command') this.trail = []; this.trail.push([ask, a]); }
  // How the player got here, so that the same container can be opened again after each thing they do with it.
  found() {
    const way = { letter: null, nth: null };
    for (const [ask, a] of this.trail) {
      if (ask.kind === 'key' && /use or apply/.test(ask.query || '') && /^[a-zA-Z]$/.test(a.key)) way.letter = a.key;
      const it = ask.kind === 'menu' && a.picks?.length === 1 && ask.items[a.picks[0].index]; if (!it) continue;
      if (ask.bag) way.letter = it.key; else if (/^Loot which/.test(ask.title)) way.nth = things(ask).length - things(ask).indexOf(it);      // from the bottom of the pile: what is dropped here lands on top
    }
    return way;
  }

  step(ask, { hp = 0, messages = [] } = {}) {
    if (!this.on) {
      if (isMenu(ask, /^Loot which/) && ask.how === 'any' && this.can()) return { show: { ...ask, how: 'one', title: 'Open which one?' } };
      if (!isOffer(ask) || this.plain || !this.can()) { if (ask.kind === 'command') this.plain = false; return null; }
      this.stop(); this.on = true; this.way = this.found(); this.hp = hp; this.tries = 0; this.pack = []; this.sure = true;
    }
    if (this.falling) this.landed ||= arrived(messages);
    if (this.asking && ask.kind === 'menu') return this.listing(ask);
    if (isOffer(ask)) return this.offered(ask);
    if (isMenu(ask, /^(Put|Take) what type/)) { const all = ask.items.find((i) => /^All types/.test(i.text)); return { answer: { picks: (all ? [all] : things(ask).filter((i) => i.group)).map((i) => ({ index: i.index, count: -1 })) } }; }
    if (isMenu(ask, /^Put what /)) return this.putting(ask);
    if (isMenu(ask, /^Take what /)) { this.contents = things(ask); return this.hold('out'); }
    if (isMenu(ask, /^Loot which/)) { const all = things(ask), it = all[all.length - this.way.nth]; if (it) return { answer: one(it) }; this.stop(); return { answer: NOTHING }; }
    if (ask.kind === 'command') return this.commanded(hp);
    if (ask.kind === 'extended' && this.next) { const name = this.next; this.next = null; return { answer: { name } }; }
    // The letter it wants, after a number if only some of a stack should go. A letter NetHack will not have ends it all.
    if (this.typing.length && (ask.kind === 'position' || ask.kind === 'key')) { this.asked = true; return { answer: { key: this.typing.shift() } }; }
    if (this.typing.length && ask.kind === 'menu' && ask.bag) { const it = ask.items.find((i) => i.key === this.typing.at(-1)), n = +this.typing.slice(0, -1).join(''); this.typing = []; if (it) return { answer: one(it, n) }; }
    if (this.asked && ask.kind === 'key' && /^What do you want to (use or apply|drop)/.test(ask.query || '')) { this.stop(); return { answer: { key: '\x1b' } }; }
    return null;      // NetHack really wants to know something: the player answers, and it goes on from there
  }

  offered(ask) {
    if (this.plain) { this.stop(); this.plain = true; return null; }
    this.title = nameOf(ask.title); const item = (re) => ask.items.find((i) => i.pick && re.test(i.text)), put = item(/^put something in$/), take = item(/^take something out$/), both = item(/put in, then take out$/);
    if (this.job?.put) { if (put) return { answer: one(put) }; this.job = null; }
    this.contents = take ? null : [];
    if (put && take && both) return { answer: one(both) };      // shows what the hero has, then what is in there: both without taking any time
    const it = put || take; if (it) return { answer: one(it) }; this.stop(); return null;
  }
  putting(ask) {
    this.pack = things(ask); this.sure = this.pack.every((i) => !i.given); const job = this.job?.put;
    if (job) { this.job = null; const it = this.pack.find((i) => i.index === job.index && i.text === job.text); return { answer: it ? one(it, job.count) : NOTHING }; }
    return this.contents?.length === 0 ? this.hold('in') : { answer: NOTHING };
  }
  hold(side) { this.tries = 0; this.now = { title: this.title, kind: kindOf(this.title), contents: this.contents, pack: this.pack, side, letter: this.way.letter, sure: this.sure }; return { hold: true }; }

  // Back on the map, with time gone by or not. Go on with what was asked for, then open the container again to see how things are.
  commanded(hp) {
    const hurt = hp < this.hp; this.hp = hp; this.asked = false; this.typing = []; this.next = null; this.asking = null;
    if (this.falling) { const l = this.landed; this.falling = false; this.landed = null; if (l) this.job = { drop: l }; }
    if (hurt || (this.way.letter && !this.sure && this.done)) { this.stop(); return null; }      // something bit, or letters move about (the fixinv option is off): then it is not safe to go on
    if (this.job?.drop) { const { key, count } = this.job.drop; this.job = null; this.done = true; this.next = 'drop'; this.typing = [...(count > 0 ? String(count) : ''), key]; return { answer: { key: '#' } }; }
    if (this.job?.menu) { this.asking = this.job.menu; this.job = null; this.next = 'inventory'; return { answer: { key: '#' } }; }
    if (this.tries++ > 1) { this.stop(); return null; }
    if (this.way.letter) { this.next = 'apply'; this.typing = [this.way.letter]; } else this.next = 'loot';
    return { answer: { key: '#' } };
  }

  // What can be done with something the hero has: NetHack's own list, by way of the inventory, with the container put on top.
  listing(ask) {
    const { item, no } = this.asking;
    if (!/^Do what with/.test(ask.title || '')) {
      const it = things(ask).find((i) => (this.sure ? i.key === item.key : i.text === item.text)); if (!it) { this.asking = null; return { answer: NOTHING }; }
      this.trail = [[{ ...ask, bag: true }, one(it)]]; return { answer: one(it) };      // it may be a bag, about to be opened
    }
    this.menu = this.asking; this.asking = null; if (no) return { show: ask };
    const to = this.title[0].toLowerCase() + this.title.slice(1), ours = [line(PUT, 'm', `Put ${them(item)} in ${to}`), ...(many(item) ? [line(PUT_ONE, 'o', `Put one in ${to}`)] : [])];
    return { show: { ...ask, items: [...ours, ...ask.items] } };
  }
  // After one of NetHack's own lines the picture is gone, as the bag is: the hero may be anywhere by then. Otherwise it comes back.
  chosen(a) {
    const m = this.menu, p = a.picks?.[0]; this.menu = null; if (!m || !p) return a; if (p.index >= 0) { this.stop(); return a; }
    this.done = true; this.job = { put: { index: m.item.index, text: m.item.text, count: p.index === PUT_ONE ? 1 : p.count > 0 ? p.count : m.count } }; return NOTHING;
  }
  // What can be done with something in the container. `what` is for do().
  inside(item) {
    const all = [['m', `Take ${them(item)} out`, { take: item }], ...(many(item) ? [['o', 'Take one out', { take: item, count: 1 }]] : []), ['d', `Drop ${them(item)} on the floor`, { drop: item }]];
    return { kind: 'menu', how: 'one', title: `Do what with ${item.text}?`, items: all.map(([key, text, what], i) => ({ ...line(i, key, text), what })) };
  }

  // What the player did with the picture. Returns the answer to the menu that NetHack is waiting at.
  //   { take: item, count }  { all: true }  { put: item, count }  { drop: item, count }   item: from now.contents or now.pack
  //   { menu: item, count }   ask what can be done with it; item: from now.pack
  //   { list: true }   NetHack's own menus, for everything else they can do      { close: true }
  do({ take, all, put, drop, menu, count = 0, list, close }) {
    const { side, contents } = this.now, no = menu && this.refuses(menu); this.now = null; this.tries = 0; this.done = !!(take || all || put);
    if (close) { this.stop(); return NOTHING; } if (list) { this.plain = true; return NOTHING; }
    if (menu) { this.job = { menu: { item: menu, no, count } }; return NOTHING; }
    if (all) return { picks: contents.map((i) => ({ index: i.index, count: -1 })) };
    if (take) return one(take, count);
    if (put) { if (side === 'in') return one(put, count); this.job = { put: { index: put.index, text: put.text, count } }; return NOTHING; }
    if (contents.includes(drop)) { this.done = true; this.falling = true; this.landed = null; return one(drop, count); }      // NetHack has no way straight to the floor: out into the pack, then down
    this.job = { drop: { key: drop.key, count } }; return NOTHING;
  }
  // Why something cannot go in, when that is plain to see. NetHack would say so too, but take a turn for it.
  refuses(item, now = this.now) {
    if (now?.letter && now.sure && item.key === now.letter && HOLDS.test(item.thing?.name)) return 'It cannot go inside itself';
    const slot = slotOf(item); return slot && !/^(weapon|alt|quiver)$/.test(slot) ? 'Take it off first' : null;
  }
}

// The shape of an open container, in squares: the same words as the sack's own shape in pack.js. `neck` is what stands up behind it.
export function boxShape(kind, cols, rows) {
  const grid = 0.62, foot = grid + rows + 0.22, label = cols < 8 ? 2.1 : 1.75; return { width: cols + 1.5, height: foot + label + 0.2, label, neck: kind === 'bag' || kind === 'sack' ? 1.55 : 1.75, left: -cols / 2, hero: 0, grid, foot };
}
// How wide to lay things out: a hoard gets a bigger box, so that its squares do not shrink too much.
export const colsFor = (squares, small) => (small ? 7 : squares <= 34 ? 8 : squares <= 80 ? 10 : 14);
