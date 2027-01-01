// Everything NetHack asks that is not a step on the map: menus and pages of text here, and whatever is short on the tablet (ui/bench/questions.js).
// Each function shows one ask and calls answer() once. Keys go to `key(k)` of whatever is open.
import { HOLE_AT, Strings } from './string.js';
import { paint } from './paint.js';
import { isChoice } from '../game/spells.js';
import { Board, canBoard } from './board.js';
import { Clipboard, canClip } from './clipboard.js';

// The commands most games need, first in the list. Everything else follows.
export const COMMON = 'pray loot chat open close kick force sit offer engrave enhance ride turn monster untrap dip rub tip wipe invoke jump travel terrain overview attributes conduct chronicle vanquished known optionsfull saveoptions help'.split(' ');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class Dialogs {
  constructor(root, answer, bag = null, map = null, book = null, belt = null) { this.book = book; this.belt = belt; this.root = root; this.send = answer; this.open = null; this.bag = bag; this.map = map; this.last = null; this.again = null; this.hand = null; }
  close() { this.ours = null; this.open?.gone?.(); if (this.bag?.box) this.bag.close(); if (this.map?.box) this.map.close(); this.open = null; this.root.replaceChildren(); this.root.className = ''; }
  answer(a) { const to = this.ours || this.send; this.close(); to(a); }

  // Returns true if this ask needs a dialog.
  show(ask) {
    const before = this.last, hand = this.hand, near = this.near; this.near = null; this.last = ask; this.hand = null; this.close();
    if (hand && ask.kind === 'key' && ask.choices === 'rl') { this.send({ key: hand }); return true; }      // the ring was dropped on that hand
    if (this.pouch?.takes(ask)) return this.tossing(ask);
    if (ask.bag && ask.how !== 'any' && this.bag?.warm()) return this.sack(ask, before);
    if (ask.tower && this.map?.warm()) return this.tower(ask);
    if (isChoice(ask) && this.book?.warm()) return this.spells(ask);
    if (this.belt?.takes(ask)) return this.shots(ask);
    if (this.counter?.takes(ask)) return this.bill(ask);
    const page = this.reading?.page(ask, () => this.answer({})); if (page) { this.root.className = 'open'; this.root.append(page.box); this.open = page.open; page.box.querySelector('.roll').focus({ preventScroll: true }); return true; }
    const wanted = this.bag?.wanted; if (wanted) { this.bag.wanted = null; if (ask.kind === 'menu' && /^Do what with/.test(ask.title)) return this.act(ask, wanted); }
    const own = this.tablet?.show(ask, (a) => this.answer(a)); if (own) { this.open = own; return true; }
    const make = { menu: this.menu, text: this.text }[ask.kind];
    if (!make) return false;
    const tag = near && ask.kind === 'menu', read = !tag && ask.kind === 'menu' && ask.how === 'none' && !ask.items.some((i) => i.thing) && canClip(), made = read || (!tag && (ask.kind === 'menu' ? canBoard() : canClip())), box = el('section', `${made ? 'made' : 'card'} ${ask.kind}`); this.root.className = 'open'; this.root.append(box);
    this.open = (read ? this.text : make).call(this, ask, box, undefined, made) || {}; if (tag) this.beside(box, near); return true;
  }
  // Next to the square it is about, but always all of it in the window.
  beside(box, { x, y }) {
    box.classList.add('near'); const w = box.offsetWidth, h = box.offsetHeight, right = x + 34 + w < innerWidth - 8;
    box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, right ? x + 34 : x - 34 - w))}px`; box.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, y - 40))}px`;
    this.open.click = () => this.answer({ picks: null }); new Strings(box).draw([[x, y, box.offsetLeft + HOLE_AT, box.offsetTop + HOLE_AT]]);
  }
  // The hero's things, as a sack. If a question led here ("What do you want to wield?"), that is its title.
  sack(ask, before) {
    const quiet = !!this.again; this.again = null;
    const title = ask.title || (before?.kind === 'key' && before.query ? before.query.replace(/\s*\[[^\]]*\]\s*$/, '') : '');
    const whole = before?.kind === 'command' && this.bag.asked === 'i'; if (!quiet || !whole) this.bag.swap = null; else if (this.bag.swapping(ask, (a) => this.answer(a))) return true;
    // It lies open already, or that is where the player wants it: then it is that one which shows it, and asks.
    if (whole && quiet && this.bag.lies) { this.bag.fill(ask); this.send({ picks: null }); return true; }
    if (whole && (this.bag.lies || this.bag.carry.spot)) { this.open = { keeps: this.bag, key: (k) => this.bag.key(k), arrow: (n) => this.bag.arrow(n), gone: () => this.bag.chosen() }; this.bag.choose(ask, (a) => this.answer(a)); return true; }
    this.root.className = 'open'; this.root.append(this.bag.show(ask, title, (a) => this.answer(a), { quiet, whole })); this.bag.box.focus({ preventScroll: true });
    this.open = { bag: true, key: (k) => this.bag.key(k), arrow: (n) => this.bag.arrow(n), click: () => this.bag.cancel() }; return true;
  }
  // An open chest or sack, which stays up from one thing done with it to the next.
  container(box, now) {
    this.near = null;
    if (this.open?.box) { box.show(now); return true; }
    this.close(); const e = box.show(now); this.root.className = 'open'; this.root.append(e); e.focus({ preventScroll: true });
    this.open = { bag: true, box: true, key: (k) => box.key(k), arrow: (n) => box.arrow(n), click: () => box.key('\x1b'), gone: () => box.stop() }; return true;
  }
  // What can be done with a thing in there. NetHack has no such list, so this one is ours, and done(answer) hears what was picked.
  about(box, ask, near, done) {
    this.close(); const card = el('section', 'card menu'); this.root.className = 'open'; this.root.append(box.behind(), card);
    this.ours = done; this.open = this.menu(ask, card); this.beside(card, near);
  }
  // What lies here, on a copy of the tile. If it came up by itself the keys are still for walking.
  spread(panel, now) {
    this.close(); this.root.className = 'open'; const e = panel.show(now); this.root.append(e); panel.lay(); e.focus({ preventScroll: true });
    this.open = { pile: true, walks: !now.asked, keeps: { leave: (f) => panel.put(f) }, own: (a) => panel.own(a), key: (k) => panel.key(k), arrow: (n) => panel.arrow(n), gone: () => panel.close() }; panel.asks = () => { this.open.walks = false; }; return true;
  }
  // Everything there is to throw that is not on the belt, in the pouch that hangs there.
  tossing(ask) {
    this.root.className = 'open'; const e = this.pouch.show(ask, (a) => this.answer(a)); this.root.append(e); e.focus({ preventScroll: true });
    this.open = { bag: true, key: (k) => this.pouch.key(k), arrow: (n) => this.pouch.arrow(n), click: () => this.pouch.leave(), gone: () => this.pouch.close() }; return true;
  }
  // What the hero owes in a shop, on the counter.
  bill(ask) {
    this.root.className = 'open'; const e = this.counter.show(ask, (a) => this.answer(a)); this.root.append(e); e.focus({ preventScroll: true });
    this.open = { key: (k) => this.counter.key(k), arrow: (n) => this.counter.arrow(n), click: () => this.counter.leave(), gone: () => this.counter.close() }; return true;
  }
  // Every level the hero has been to, as a tower.
  tower(ask) {
    this.root.className = 'open'; this.root.append(this.map.show(ask, (a) => this.answer(a))); this.map.begin();
    this.open = { key: (k) => this.map.key(k), arrow: (n, e) => this.map.arrow(n, e) }; return true;
  }
  // Which spell to cast: the book asks, and stays open afterwards.
  spells(ask) {
    this.open = { book: true, walks: true, keeps: this.book, key: (k) => this.book.key(k), arrow: (n, e) => this.book.arrow(n, e), gone: () => this.book.chosen() }; this.book.choose(ask, (a) => this.answer(a)); return true;
  }
  // What to fire, when nothing is readied: the belt asks, and stays open afterwards. keeps: it is put off rather than closed when the player does something else.
  shots(ask) {
    this.open = { keeps: this.belt, key: (k) => this.belt.key(k), arrow: (n, e) => this.belt.arrow(n, e), gone: () => this.belt.chosen() }; this.belt.choose(ask, (a) => this.answer(a)); return true;
  }
  // NetHack's list of what can be done with a thing from the sack. A drag has already said which.
  act(ask, { keys, item, hand }) {
    const it = keys?.map((k) => ask.items.find((i) => i.key === k)).find(Boolean);
    const { lies } = this.bag;      // then it has not gone away, and need not come back
    if (it) { if (!lies || this.bag.swap) this.again = 'drag'; this.hand = hand; this.send({ picks: [{ index: it.index, count: -1 }] }); return true; }
    this.bag.swap = null; const box = el('section', 'card menu'); this.root.className = 'open'; if (this.bag.view && !lies) { this.bag.reshow(); this.root.append(this.bag.behind()); } this.root.append(box);
    const back = (a) => { if (!a.picks && !lies) this.again = 'back'; }, at = this.bag.spot;
    this.open = this.menu(ask, box, back); if (at) this.beside(box, at); this.open.click = () => { back({}); this.answer({ picks: null }); }; box.setAttribute('aria-label', item.text); return true;
  }
  key(k) { return this.open?.key?.(k) ?? false; }
  // `key` is the one that does the same, for the label on it.
  button(label, onClick, cls = 'btn') { const b = el('button', cls, label); b.type = 'button'; b.onclick = onClick; return b; }

  // made: it is a board with strips of clay on it (board.js), and not a tag.
  menu(ask, box, before = () => {}, made = false) {
    const say = (a) => { before(a); this.answer(a); }, can = ask.how !== 'none', many = ask.how === 'any', long = ask.items.length > 18;
    const picked = new Map(ask.items.filter((i) => i.selected).map((i) => [i.index, -1])), rows = new Map(); let count = '';
    const title = ask.title || (!can ? 'Have a look' : many ? 'Pick any' : 'Pick one'); box.append(el('h2', made ? 'sr' : '', title)); let board = null;
    const find = el('input', 'find'), list = el('div', 'list'), tally = el('p', 'tally'); tally.hidden = true; box.append(find, list, tally); find.hidden = !long; find.placeholder = 'Find'; find.setAttribute('aria-label', 'Find in this list');
    const seen = (it) => !rows.get(it.index)?.hidden, counting = (c) => { count = c; tally.hidden = !c; tally.textContent = `How many: ${c}`; board?.say(c ? `How many? ${c}` : title); };
    const done = () => say({ picks: [...picked].map(([index, n]) => ({ index, count: n })) });
    const choose = (it, on) => {
      const n = count ? +count : -1; counting('');
      if (!many) { picked.clear(); picked.set(it.index, n); return done(); }
      if (on === false || (on === undefined && picked.has(it.index) && n < 0) || n === 0) picked.delete(it.index); else picked.set(it.index, n);
      const row = rows.get(it.index), now = picked.has(it.index); row.classList.toggle('on', now); row.setAttribute('aria-pressed', now); row.querySelector('i')?.remove(); if (picked.get(it.index) > 0) row.append(el('i', '', `${picked.get(it.index)} of them`)); board?.tell();
    };
    for (const it of ask.items) {
      if (!it.pick || !can) { const p = el('p', it.heading ? 'heading' : 'plain', (it.key ? `${it.key} - ` : '') + it.text); paint(p, it.look); if (it.text.trim()) { rows.set(it.index, p); list.append(p); } continue; }
      const row = this.button('', () => choose(it), `row${picked.has(it.index) ? ' on' : ''}`); row.append(el('kbd', '', it.key || '\u00b7')); if (it.thing) { const img = el('img'); img.alt = ''; row.append(this.picture ? this.picture(img, it.thing) : img); } row.append(paint(el('span', '', it.text), it.look)); if (many) row.setAttribute('aria-pressed', picked.has(it.index)); rows.set(it.index, row); list.append(row);
    }
    find.oninput = () => { const q = find.value.trim().toLowerCase(); for (const it of ask.items) { const r = rows.get(it.index); if (r) r.hidden = !!q && (it.heading || !it.text.toLowerCase().includes(q)); } if (board) { list.scrollTop = 0; board.tell(); } };
    find.onkeydown = (e) => { if (e.key !== 'Enter') return; const hits = ask.items.filter((i) => i.pick && seen(i)); if (!can || !find.value) return done(); if (hits[0]) choose(hits[0]); find.value = ''; find.oninput(); find.blur(); };
    const foot = el('div', 'foot'), each = (on) => { for (const i of ask.items) if (i.pick && !i.alone && seen(i)) choose(i, on === undefined ? !picked.has(i.index) : on); };
    if (made) {
      const bit = (say, go, main) => { const b = this.button(say, go, `bit${main ? ' main' : ''}`); b.dataset.say = say; return b; }, bits = many ? [bit('None', () => each(false)), bit('All', () => each(true)), bit('Done', done, true)] : [], shut = this.button('', () => say({ picks: null }), 'shut'); shut.setAttribute('aria-label', can ? 'Never mind' : 'Put it away');
      board = new Board({ box, title, list, foot: bits, find, shut, rows: ask.items.filter((i) => rows.has(i.index)).map((i) => ({ e: rows.get(i.index), text: i.text, key: i.pick && can ? i.key || '\u00b7' : '', thing: can && i.pick ? i.thing : null, look: i.look, heading: i.heading, plain: !i.pick || !can, on: () => picked.has(i.index), count: () => (picked.get(i.index) > 0 ? `${picked.get(i.index)} of them` : '') })) }); box.append(foot, shut); foot.append(...bits); board.lay();
    } else if (many) foot.append(this.button('Done', done, 'btn main'), this.button('All', () => each(true)), this.button('None', () => each(false)));
    if (!made) { foot.append(this.button(can ? 'Never mind' : 'Close', () => say({ picks: null }))); box.append(foot); }
    // NetHack's own menu keys: . , all   - \ none   @ ~ the other ones   : find   < > pages   and an item's kind, such as " for amulets.
    const open = { gone: () => board?.gone(), click: made ? () => say({ picks: null }) : undefined, key: (k) => {
      if (document.activeElement === find) { if (k === '\x1b') { find.value = ''; find.oninput(); find.blur(); } return true; }
      const it = can && ask.items.find((i) => i.pick && i.key === k), kin = many ? ask.items.filter((i) => i.pick && i.group === k) : can ? ask.items.filter((i) => i.pick && i.group === k).slice(0, 1) : [];
      if (it) choose(it); else if (/\d/.test(k) && can && (count || k !== '0' || !kin.length)) counting(count + k); else if (kin.length) for (const i of kin) choose(i);
      else if (k === '\x1b') count ? counting('') : say({ picks: null }); else if (k === '\r' || k === ' ') many ? done() : say({ picks: null });
      else if (many && /[.,]/.test(k)) each(true); else if (many && /[-\\]/.test(k)) each(false); else if (many && /[@~]/.test(k)) each(); else if (k === ':') { find.hidden = false; board?.lay(); setTimeout(() => find.focus()); }
      else if (k === '^') list.scrollTop = 0; else if (k === '|') list.scrollTop = list.scrollHeight; else if (/[<>jk]/.test(k)) list.scrollBy(0, { '<': -1, '>': 1, j: 0.15, k: -0.15 }[k] * list.clientHeight);
      return true;
    } };
    Object.defineProperty(open, 'typing', { get: () => document.activeElement === find }); return open;
  }
  // A menu of which nothing can be picked is a page as well.
  text(ask, box, _, made) {
    const all = ask.lines || ask.items.map((i) => i.text), pre = el('pre', '', ask.lines ? all.join('\n').replace(/^\n+|\s+$/g, '') : null); if (!ask.lines) for (const i of ask.items) pre.append(paint(el(i.heading ? 'b' : 'span', '', i.text), i.look), '\n'); pre.tabIndex = 0; const ok = () => this.answer(ask.lines ? {} : { picks: null });
    let clip = null; if (made) { const page = el('div', 'page'), shut = this.button('', ok, 'shut'), long = Math.max(20, ...all.map((l) => l.length)); shut.setAttribute('aria-label', 'Carry on'); if (ask.title) page.append(el('h2', '', ask.title)); page.append(pre); box.append(page, shut); clip = new Clipboard({ box, page, shut, wide: Math.max(420, Math.min(900, long * 9.2 + 110)), high: Math.min(860, all.length * 22 + (ask.title ? 50 : 0) + 130) }); clip.start(); }
    else { if (ask.title) box.append(el('h2', '', ask.title)); box.append(pre, el('div', 'foot')); box.lastChild.append(this.button('Carry on', ok, 'btn main')); } const roll = made ? box.querySelector('.page') : pre;
    return { gone: () => clip?.gone(), click: made ? ok : undefined, key: (k) => { if (k === 'j' || k === 'k') roll.scrollBy(0, k === 'j' ? 60 : -60); else if (/^[\r\x1b ]$/.test(k)) ok(); return true; } };
  }
}
