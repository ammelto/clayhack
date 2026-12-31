// Everything NetHack asks that is not a step on the map: menus, questions, typed answers, pages of text.
// Each function shows one ask and calls answer() once. Keys go to `key(k)` of whatever is open.
import { paint } from './paint.js';
import { settings, touch } from '../settings.js';
import { isChoice } from '../game/spells.js';
import { RING, stepKey, stepLabel } from './controls/schemes.js';
import { cap, hot } from './hot.js';

// The commands most games need, first in the list. Everything else follows.
const COMMON = 'pray loot chat open close kick force sit offer engrave enhance ride turn monster untrap dip rub tip wipe invoke jump travel terrain overview attributes conduct chronicle vanquished known optionsfull saveoptions help'.split(' ');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class Dialogs {
  constructor(root, answer, bag = null, map = null, book = null, belt = null) { this.book = book; this.belt = belt; this.root = root; this.send = answer; this.open = null; this.bag = bag; this.map = map; this.last = null; this.again = null; this.hand = null; this.facing = () => null; }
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
    const make = { menu: this.menu, text: this.text, line: this.line, extended: this.extended, key: this.question, pause: this.pause, position: this.position }[ask.kind];
    if (!make) return false;
    const box = el('section', `card ${ask.kind}`); this.root.className = 'open'; this.root.append(box);
    this.open = make.call(this, ask, box) || {}; if (near && ask.kind === 'menu') this.beside(box, near); return true;
  }
  // Next to the square it is about, but always all of it in the window.
  beside(box, { x, y }) {
    box.classList.add('near'); const w = box.offsetWidth, h = box.offsetHeight, right = x + 34 + w < innerWidth - 8;
    box.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, right ? x + 34 : x - 34 - w))}px`; box.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, y - 40))}px`;
    this.open.click = () => this.answer({ picks: null });
  }
  // The hero's things, as a sack. If a question led here ("What do you want to wield?"), that is its title.
  sack(ask, before) {
    const quiet = !!this.again; this.again = null;
    const title = ask.title || (before?.kind === 'key' && before.query ? before.query.replace(/\s*\[[^\]]*\]\s*$/, '') : '');
    const whole = before?.kind === 'command' && this.bag.asked === 'i'; if (!quiet || !whole) this.bag.swap = null; else if (this.bag.swapping(ask, (a) => this.answer(a))) return true;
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
    if (it) { this.again = 'drag'; this.hand = hand; this.send({ picks: [{ index: it.index, count: -1 }] }); return true; }
    this.bag.swap = null; const box = el('section', 'card menu'); this.root.className = 'open'; if (this.bag.view) { this.bag.reshow(); this.root.append(this.bag.behind()); } this.root.append(box);
    const back = (a) => { if (!a.picks) this.again = 'back'; };
    this.open = this.menu(ask, box, back); this.open.click = () => { back({}); this.answer({ picks: null }); }; box.style.setProperty('--sack', `${this.bag.view.cx}px`); box.setAttribute('aria-label', item.text); return true;
  }
  key(k) { return this.open?.key?.(k) ?? false; }
  // `key` is the one that does the same, for the label on it.
  button(label, onClick, cls = 'btn', key = '', answering = true) { const b = el('button', cls, label); b.type = 'button'; b.onclick = onClick; return hot(b, key, answering); }

  menu(ask, box, before = () => {}) {
    const say = (a) => { before(a); this.answer(a); }, can = ask.how !== 'none', many = ask.how === 'any', long = ask.items.length > 18;
    const picked = new Map(ask.items.filter((i) => i.selected).map((i) => [i.index, -1])), rows = new Map(); let count = '';
    box.append(el('h2', '', ask.title || (!can ? 'Have a look' : many ? 'Pick any' : 'Pick one')));
    const find = el('input', 'find'), list = el('div', 'list'), tally = el('p', 'tally'); tally.hidden = true; box.append(find, list, tally); find.hidden = !long; find.placeholder = 'Find'; find.setAttribute('aria-label', 'Find in this list');
    const seen = (it) => !rows.get(it.index)?.hidden, counting = (c) => { count = c; tally.hidden = !c; tally.textContent = `How many: ${c}`; };
    const done = () => say({ picks: [...picked].map(([index, n]) => ({ index, count: n })) });
    const choose = (it, on) => {
      const n = count ? +count : -1; counting('');
      if (!many) { picked.clear(); picked.set(it.index, n); return done(); }
      if (on === false || (on === undefined && picked.has(it.index) && n < 0) || n === 0) picked.delete(it.index); else picked.set(it.index, n);
      const row = rows.get(it.index), now = picked.has(it.index); row.classList.toggle('on', now); row.setAttribute('aria-pressed', now); row.querySelector('i')?.remove(); if (picked.get(it.index) > 0) row.append(el('i', '', `${picked.get(it.index)} of them`));
    };
    for (const it of ask.items) {
      if (!it.pick || !can) { const p = el('p', it.heading ? 'heading' : 'plain', (it.key ? `${it.key} - ` : '') + it.text); paint(p, it.look); if (it.text.trim()) { rows.set(it.index, p); list.append(p); } continue; }
      const row = this.button('', () => choose(it), `row${picked.has(it.index) ? ' on' : ''}`); row.append(el('kbd', '', it.key || '\u00b7')); if (it.thing) { const img = el('img'); img.alt = ''; row.append(this.picture ? this.picture(img, it.thing) : img); } row.append(paint(el('span', '', it.text), it.look)); if (many) row.setAttribute('aria-pressed', picked.has(it.index)); rows.set(it.index, row); list.append(row);
    }
    find.oninput = () => { const q = find.value.trim().toLowerCase(); for (const it of ask.items) { const r = rows.get(it.index); if (r) r.hidden = !!q && (it.heading || !it.text.toLowerCase().includes(q)); } };
    find.onkeydown = (e) => { if (e.key !== 'Enter') return; const hits = ask.items.filter((i) => i.pick && seen(i)); if (!can || !find.value) return done(); if (hits[0]) choose(hits[0]); find.value = ''; find.oninput(); find.blur(); };
    const foot = el('div', 'foot'), each = (on) => { for (const i of ask.items) if (i.pick && !i.alone && seen(i)) choose(i, on === undefined ? !picked.has(i.index) : on); };
    if (many) foot.append(this.button('Done', done, 'btn main', '\r'), this.button('All', () => each(true), 'btn', '.'), this.button('None', () => each(false), 'btn', '-'));
    foot.append(this.button(can ? 'Never mind' : 'Close', () => say({ picks: null }), 'btn', '\x1b')); box.append(foot);
    // NetHack's own menu keys: . , all   - \ none   @ ~ the other ones   : find   < > pages   and an item's kind, such as " for amulets.
    const open = { key: (k) => {
      if (document.activeElement === find) { if (k === '\x1b') { find.value = ''; find.oninput(); find.blur(); } return true; }
      const it = can && ask.items.find((i) => i.pick && i.key === k), kin = many ? ask.items.filter((i) => i.pick && i.group === k) : can ? ask.items.filter((i) => i.pick && i.group === k).slice(0, 1) : [];
      if (it) choose(it); else if (/\d/.test(k) && can && (count || k !== '0' || !kin.length)) counting(count + k); else if (kin.length) for (const i of kin) choose(i);
      else if (k === '\x1b') count ? counting('') : say({ picks: null }); else if (k === '\r' || k === ' ') many ? done() : say({ picks: null });
      else if (many && /[.,]/.test(k)) each(true); else if (many && /[-\\]/.test(k)) each(false); else if (many && /[@~]/.test(k)) each(); else if (k === ':') { find.hidden = false; setTimeout(() => find.focus()); }
      else if (k === '^') list.scrollTop = 0; else if (k === '|') list.scrollTop = list.scrollHeight; else if (/[<>jk]/.test(k)) list.scrollBy(0, { '<': -1, '>': 1, j: 0.15, k: -0.15 }[k] * list.clientHeight);
      return true;
    } };
    Object.defineProperty(open, 'typing', { get: () => document.activeElement === find }); return open;
  }
  text(ask, box) {
    const pre = el('pre', '', ask.lines.join('\n').replace(/^\n+|\s+$/g, '')); pre.tabIndex = 0; const ok = () => this.answer({});
    if (ask.title) box.append(el('h2', '', ask.title)); box.append(pre, el('div', 'foot')); box.lastChild.append(this.button('Carry on', ok, 'btn main', ' '));
    return { key: (k) => { if (k === 'j' || k === 'k') pre.scrollBy(0, k === 'j' ? 60 : -60); else if (/^[\r\x1b ]$/.test(k)) ok(); return true; } };
  }
  line(ask, box) {
    const form = el('form'), label = el('label', '', ask.query), input = el('input'); input.maxLength = 120; input.autocomplete = 'off'; input.id = 'answer'; label.htmlFor = 'answer';
    form.append(label, input); const foot = el('div', 'foot'); const ok = this.button('OK', null, 'btn main', '\r'); ok.type = 'submit'; foot.append(ok, this.button('Never mind', () => this.answer({ text: null }), 'btn', '\x1b')); form.append(foot);
    form.onsubmit = (e) => { e.preventDefault(); this.answer({ text: input.value }); }; box.append(form); setTimeout(() => input.focus());
    return { typing: true, key: (k) => { if (k === '\x1b') this.answer({ text: null }); return true; } };
  }
  extended(ask, box) {
    const input = el('input'), list = el('div', 'list'); input.placeholder = 'Type to find a command'; input.setAttribute('aria-label', 'Find a command'); box.append(el('h2', '', 'Do what?'), input, list); let shown = [];
    const row = (c) => { const r = this.button('', () => this.answer({ name: c.name }), 'row'); r.append(el('b', '', c.name), el('span', '', c.about)); return r; };
    const fill = () => { const q = input.value.trim().toLowerCase(); if (!q) { const top = COMMON.map((n) => ask.commands.find((c) => c.name === n)).filter(Boolean); shown = []; list.replaceChildren(el('p', 'heading', 'Often useful'), ...top.map(row), el('p', 'heading', 'Everything'), ...ask.commands.filter((c) => /^[a-z]/.test(c.name)).map(row)); return; } shown = ask.commands.filter((c) => c.name.startsWith(q)).concat(ask.commands.filter((c) => q && !c.name.startsWith(q) && (c.name + c.about).toLowerCase().includes(q)));
      list.replaceChildren(...shown.slice(0, 60).map(row)); };
    input.oninput = fill; fill(); input.onkeydown = (e) => { if (e.key === 'Enter' && shown[0]) this.answer({ name: shown[0].name }); };
    const foot = el('div', 'foot'); foot.append(this.button('Never mind', () => this.answer({ name: null }), 'btn', '\x1b')); box.append(foot); setTimeout(() => input.focus());
    return { typing: true, key: (k) => { if (k === '\x1b') this.answer({ name: null }); return true; } };
  }
  question(ask, box) {
    box.classList.add('small'); const q = ask.query || 'Press a key to go on'; box.append(el('h2', '', q.replace(/\s*\[[^\]]*\]\s*$/, '')));
    const foot = el('div', 'foot'), say = (k) => (k === '#' && /y/.test(ask.choices || '') ? howMany() : this.answer({ key: k })), WORD = { y: 'Yes', n: 'No', a: 'All', q: 'Never mind', '#': 'Some' };
    // Only some of a stack: ask for the number here, and send it along with the '#'.
    const howMany = (first = '') => {
      const form = el('form'), input = el('input'); input.type = 'number'; input.min = 0; input.inputMode = 'numeric'; input.value = first; input.setAttribute('aria-label', 'How many?'); const ok = this.button('That many', null, 'btn main', '\r'); ok.type = 'submit';
      const row = el('div', 'foot'); row.append(ok, this.button('Never mind', () => this.answer({ key: 'q' }), 'btn', '\x1b')); form.append(input, row); foot.replaceWith(form); setTimeout(() => input.focus());
      form.onsubmit = (e) => { e.preventDefault(); this.answer(+input.value > 0 ? { key: '#', count: Math.floor(+input.value) } : { key: 'n' }); };
      this.open.typing = true; this.open.key = (k) => { if (k === '\x1b') this.answer({ key: 'q' }); return true; };
    };
    if (/direction/i.test(q) && touch.matches) {      // the dungeon itself is the pad (controls/thumb.js)
      box.classList.replace('small', 'hint'); box.classList.add('aim'); box.firstChild.remove(); box.append(el('p', '', `${q.replace(/\s*\[[^\]]*\]\s*$/, '')} Push and let go, or tap.`)); for (const [k, a] of [['.', 'Here'], ['<', 'Above'], ['>', 'Below'], ['\x1b', 'Never mind']]) box.append(this.button(a, () => say(k), 'btn'));
      return { through: true, click: () => {}, key: (k) => { say(k); return true; } };
    }
    if (/direction/i.test(q)) {
      const pad = el('div', 'pad'); for (const [k, a] of [['y', '↖'], ['k', '↑'], ['u', '↗'], ['h', '←'], ['.', '•'], ['l', '→'], ['b', '↙'], ['j', '↓'], ['n', '↘']]) { const b = this.button(a, () => say(k === '.' ? k : stepKey(RING.indexOf(k), false, this.facing()))); b.setAttribute('aria-label', { y: 'up left', k: 'up', u: 'up right', h: 'left', '.': 'here', l: 'right', b: 'down left', j: 'down', n: 'down right' }[k]); b.append(cap(k === '.' ? k : stepLabel(RING.indexOf(k), settings.get('controls')))); pad.append(b); }
      box.append(pad); for (const [k, a] of [['<', 'Above'], ['>', 'Below']]) foot.append(this.button(a, () => say(k), 'btn', k));
    } else if (ask.choices) for (const c of ask.choices.replace(/[^\x21-\x7e]/g, '')) { const b = this.button(/^[ynaq#]$/.test(c) && /y/.test(ask.choices) ? WORD[c] : c, () => say(c), `btn${c === ask.initial ? ' main' : ''}`, c); foot.append(b); }
    else {      // "What do you want to wield? [a-d or ?*]": offer those letters
      const m = /\[(.*?)( or .*)?\]\s*$/.exec(q), keys = []; if (m) { const s = m[1].replace(/\s/g, ''); for (let i = 0; i < s.length; i++) if (s[i + 1] === '-' && s[i + 2]) { for (let c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) keys.push(String.fromCharCode(c)); i += 2; } else keys.push(s[i]); if (/\?/.test(m[2] || '')) { keys.push('?'); } }
      for (const c of keys) foot.append(this.button(c === '?' ? 'Show me' : c === '*' ? 'Everything' : c === '-' ? 'Nothing' : c, () => say(c), 'btn', c));
    }
    if (!/n/.test(ask.choices || '')) foot.append(this.button('Never mind', () => say('\x1b'), 'btn', '\x1b')); box.append(foot);
    return { key: (k) => { if (k === '\r' && ask.initial) say(ask.initial); else if (/^\d$/.test(k) && /#/.test(ask.choices || '')) howMany(k); else if (!ask.choices || ask.choices.includes(k) || k === '\x1b') say(k); return true; } };
  }
  pause(ask, box) { box.classList.add('hint'); box.append(this.button(touch.matches ? 'Tap to carry on' : 'Click or press a key to carry on', () => this.answer({}), 'plain')); return { through: true, click: () => this.answer({}), key: () => { this.answer({}); return true; } }; }
  // Aiming. The buttons are NetHack's own keys for jumping from one interesting thing to the next.
  position(ask, box) {
    box.classList.add('hint', 'aim'); box.append(el('p', '', touch.matches ? 'Tap a spot, or push the marker there' : 'Choose a spot: click it, or move with the arrows and press Enter')); const go = (k) => this.answer({ key: k }); box.append(this.button('Here', () => go('.'), 'btn main', '\r'));
    for (const [k, label] of [['m', 'Creature'], ['o', 'Thing'], ['d', 'Door'], ['<', 'Way up'], ['>', 'Way down'], ['@', 'Me']]) { const b = this.button(label, () => go(k), 'btn', k, false); b.title = `Next: ${label.toLowerCase()} (${k})`; box.append(b); }
    box.append(this.button('Never mind', () => this.answer({ key: '\x1b' }), 'btn', '\x1b')); return { through: true, click: (at) => this.answer(at), key: (k) => { this.answer({ key: k === '\r' ? '.' : k }); return true; } };
  }
}
