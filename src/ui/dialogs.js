// Everything NetHack asks that is not a step on the map: menus, questions, typed answers, pages of text.
// Each function shows one ask and calls answer() once. Keys go to `key(k)` of whatever is open.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export class Dialogs {
  constructor(root, answer, bag = null) { this.root = root; this.send = answer; this.open = null; this.bag = bag; this.last = null; this.again = null; }
  close() { if (this.bag?.box) this.bag.close(); this.open = null; this.root.replaceChildren(); this.root.className = ''; }
  answer(a) { this.close(); this.send(a); }

  // Returns true if this ask needs a dialog.
  show(ask) {
    const before = this.last; this.last = ask; this.close();
    if (ask.bag && ask.how !== 'any' && this.bag?.warm()) return this.sack(ask, before);
    const wanted = this.bag?.wanted; if (wanted) { this.bag.wanted = null; if (ask.kind === 'menu' && /^Do what with/.test(ask.title)) return this.act(ask, wanted); }
    const make = { menu: this.menu, text: this.text, line: this.line, extended: this.extended, key: this.question, pause: this.pause, position: this.position }[ask.kind];
    if (!make) return false;
    const box = el('section', `card ${ask.kind}`); this.root.className = 'open'; this.root.append(box);
    this.open = make.call(this, ask, box) || {}; return true;
  }
  // The hero's things, as a sack. If a question led here ("What do you want to wield?"), that is its title.
  sack(ask, before) {
    const quiet = !!this.again; this.again = null;
    const title = ask.title || (before?.kind === 'key' && before.query ? before.query.replace(/\s*\[[^\]]*\]\s*$/, '') : '');
    this.root.className = 'open'; this.root.append(this.bag.show(ask, title, (a) => this.answer(a), { quiet, whole: before?.kind === 'command' && this.bag.asked === 'i' })); this.bag.box.focus({ preventScroll: true });
    this.open = { bag: true, key: (k) => this.bag.key(k), arrow: (n) => this.bag.arrow(n), click: () => this.bag.cancel() }; return true;
  }
  // NetHack's list of what can be done with a thing from the sack. A drag has already said which.
  act(ask, { keys, item }) {
    const it = keys?.map((k) => ask.items.find((i) => i.key === k)).find(Boolean);
    if (it) { this.again = 'drag'; this.send({ picks: [{ index: it.index, count: -1 }] }); return true; }
    const box = el('section', 'card menu'); this.root.className = 'open'; if (this.bag.view) { this.bag.reshow(); this.root.append(this.bag.behind()); } this.root.append(box);
    const back = (a) => { if (!a.picks) this.again = 'back'; };
    this.open = this.menu(ask, box, back); this.open.click = () => { back({}); this.answer({ picks: null }); }; box.style.setProperty('--sack', `${this.bag.view.cx}px`); box.setAttribute('aria-label', item.text); return true;
  }
  key(k) { return this.open?.key?.(k) ?? false; }
  button(label, onClick, cls = 'btn') { const b = el('button', cls, label); b.type = 'button'; b.onclick = onClick; return b; }

  menu(ask, box, before = () => {}) {
    const say = (a) => { before(a); this.answer(a); };
    const picked = new Map(ask.items.filter((i) => i.selected).map((i) => [i.index, -1])), rows = new Map(); let count = '';
    box.append(el('h2', '', ask.title || (ask.how === 'none' ? 'Have a look' : ask.how === 'one' ? 'Pick one' : 'Pick any')));
    const list = el('div', 'list'); box.append(list);
    const done = () => say({ picks: [...picked].map(([index, n]) => ({ index, count: n })) });
    const choose = (it) => {
      const n = count ? +count : -1; count = '';
      if (ask.how === 'one') { picked.clear(); picked.set(it.index, n); return done(); }
      if (picked.has(it.index) && n < 0) picked.delete(it.index); else picked.set(it.index, n);
      const on = picked.has(it.index), row = rows.get(it.index); row.classList.toggle('on', on); row.setAttribute('aria-pressed', on);
    };
    for (const it of ask.items) {
      if (!it.key || ask.how === 'none') { list.append(el('p', it.heading ? 'heading' : 'plain', (it.key ? `${it.key} - ` : '') + it.text)); continue; }
      const row = this.button('', () => choose(it), `row${picked.has(it.index) ? ' on' : ''}`); row.append(el('kbd', '', it.key), el('span', '', it.text)); if (ask.how === 'any') row.setAttribute('aria-pressed', picked.has(it.index)); rows.set(it.index, row); list.append(row);
    }
    const foot = el('div', 'foot');
    if (ask.how === 'any') foot.append(this.button('Done', done, 'btn main'));
    foot.append(this.button(ask.how === 'none' ? 'Close' : 'Never mind', () => say({ picks: null }))); box.append(foot);
    return { key: (k) => {
      const it = ask.items.find((i) => i.key === k); if (it && ask.how !== 'none') { choose(it); return true; }
      if (/\d/.test(k) && ask.how !== 'none') { count += k; return true; }
      if (k === '\x1b') say({ picks: null }); else if (k === '\r' || k === ' ') ask.how === 'one' ? say({ picks: null }) : done();
      else if (ask.how === 'any' && (k === ',' || k === '.')) { for (const i of ask.items) if (i.key && !picked.has(i.index)) choose(i); } else if (k === 'j' || k === 'k') list.scrollBy(0, k === 'j' ? 60 : -60);
      return true;
    } };
  }
  text(ask, box) {
    const pre = el('pre', '', ask.lines.join('\n').replace(/^\n+|\s+$/g, '')); pre.tabIndex = 0; const ok = () => this.answer({});
    if (ask.title) box.append(el('h2', '', ask.title)); box.append(pre, el('div', 'foot')); box.lastChild.append(this.button('Carry on', ok, 'btn main'));
    return { key: (k) => { if (k === 'j' || k === 'k') pre.scrollBy(0, k === 'j' ? 60 : -60); else if (/^[\r\x1b ]$/.test(k)) ok(); return true; } };
  }
  line(ask, box) {
    const form = el('form'), label = el('label', '', ask.query), input = el('input'); input.maxLength = 120; input.autocomplete = 'off'; input.id = 'answer'; label.htmlFor = 'answer';
    form.append(label, input); const foot = el('div', 'foot'); const ok = this.button('OK', null, 'btn main'); ok.type = 'submit'; foot.append(ok, this.button('Never mind', () => this.answer({ text: null }))); form.append(foot);
    form.onsubmit = (e) => { e.preventDefault(); this.answer({ text: input.value }); }; box.append(form); setTimeout(() => input.focus());
    return { typing: true, key: (k) => { if (k === '\x1b') this.answer({ text: null }); return true; } };
  }
  extended(ask, box) {
    const input = el('input'), list = el('div', 'list'); input.placeholder = 'Type to find a command'; input.setAttribute('aria-label', 'Find a command'); box.append(el('h2', '', 'Do what?'), input, list); let shown = [];
    const fill = () => { const q = input.value.trim().toLowerCase(); shown = ask.commands.filter((c) => c.name.startsWith(q)).concat(ask.commands.filter((c) => q && !c.name.startsWith(q) && (c.name + c.about).toLowerCase().includes(q)));
      list.replaceChildren(...shown.slice(0, 60).map((c) => { const r = this.button('', () => this.answer({ name: c.name }), 'row'); r.append(el('b', '', c.name), el('span', '', c.about)); return r; })); };
    input.oninput = fill; fill(); input.onkeydown = (e) => { if (e.key === 'Enter' && shown[0]) this.answer({ name: shown[0].name }); };
    const foot = el('div', 'foot'); foot.append(this.button('Never mind', () => this.answer({ name: null }))); box.append(foot); setTimeout(() => input.focus());
    return { typing: true, key: (k) => { if (k === '\x1b') this.answer({ name: null }); return true; } };
  }
  question(ask, box) {
    box.classList.add('small'); const q = ask.query || 'Press a key to go on'; box.append(el('h2', '', q.replace(/\s*\[[^\]]*\]\s*$/, '')));
    const foot = el('div', 'foot'), say = (k) => (k === '#' && /y/.test(ask.choices || '') ? howMany() : this.answer({ key: k })), WORD = { y: 'Yes', n: 'No', a: 'All', q: 'Never mind', '#': 'Some' };
    // Only some of a stack: ask for the number here, and send it along with the '#'.
    const howMany = (first = '') => {
      const form = el('form'), input = el('input'); input.type = 'number'; input.min = 0; input.inputMode = 'numeric'; input.value = first; input.setAttribute('aria-label', 'How many?'); const ok = this.button('That many', null, 'btn main'); ok.type = 'submit';
      const row = el('div', 'foot'); row.append(ok, this.button('Never mind', () => this.answer({ key: 'q' }))); form.append(input, row); foot.replaceWith(form); setTimeout(() => input.focus());
      form.onsubmit = (e) => { e.preventDefault(); this.answer(+input.value > 0 ? { key: '#', count: Math.floor(+input.value) } : { key: 'n' }); };
      this.open.typing = true; this.open.key = (k) => { if (k === '\x1b') this.answer({ key: 'q' }); return true; };
    };
    if (/direction/i.test(q)) {
      const pad = el('div', 'pad'); for (const [k, a] of [['y', '↖'], ['k', '↑'], ['u', '↗'], ['h', '←'], ['.', '•'], ['l', '→'], ['b', '↙'], ['j', '↓'], ['n', '↘']]) { const b = this.button(a, () => say(k)); b.setAttribute('aria-label', { y: 'up left', k: 'up', u: 'up right', h: 'left', '.': 'here', l: 'right', b: 'down left', j: 'down', n: 'down right' }[k]); pad.append(b); }
      box.append(pad); for (const [k, a] of [['<', 'Above'], ['>', 'Below']]) foot.append(this.button(a, () => say(k)));
    } else if (ask.choices) for (const c of ask.choices.replace(/[^\x21-\x7e]/g, '')) { const b = this.button(/^[ynaq#]$/.test(c) && /y/.test(ask.choices) ? WORD[c] : c, () => say(c), `btn${c === ask.initial ? ' main' : ''}`); foot.append(b); }
    else {      // "What do you want to wield? [a-d or ?*]": offer those letters
      const m = /\[(.*?)( or .*)?\]\s*$/.exec(q), keys = []; if (m) { const s = m[1].replace(/\s/g, ''); for (let i = 0; i < s.length; i++) if (s[i + 1] === '-' && s[i + 2]) { for (let c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) keys.push(String.fromCharCode(c)); i += 2; } else keys.push(s[i]); if (/\?/.test(m[2] || '')) { keys.push('?'); } }
      for (const c of keys) foot.append(this.button(c === '?' ? 'Show me' : c === '*' ? 'Everything' : c === '-' ? 'Nothing' : c, () => say(c)));
    }
    if (!/n/.test(ask.choices || '')) foot.append(this.button('Never mind', () => say('\x1b'))); box.append(foot);
    return { key: (k) => { if (k === '\r' && ask.initial) say(ask.initial); else if (/^\d$/.test(k) && /#/.test(ask.choices || '')) howMany(k); else if (!ask.choices || ask.choices.includes(k) || k === '\x1b') say(k); return true; } };
  }
  pause(ask, box) { box.classList.add('hint'); box.append(this.button('Click or press a key to carry on', () => this.answer({}), 'plain')); return { through: true, click: () => this.answer({}), key: () => { this.answer({}); return true; } }; }
  position(ask, box) { box.classList.add('hint'); box.append(el('p', '', 'Choose a spot: click it, or move with the arrows and press Enter')); box.append(this.button('Never mind', () => this.answer({ key: '\x1b' }))); return { through: true, click: (at) => this.answer(at), key: (k) => { this.answer({ key: k === '\r' ? '.' : k }); return true; } }; }
}
