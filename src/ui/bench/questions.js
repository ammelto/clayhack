// Whatever the game asks that is not a list is asked on the tablet: yes or no, which thing, which way, how many, what to call it. The question is cut into the clay, and the answers under it, to be clicked, typed, or gone through
// with the arrows. The one that is picked is the deepest. What it all says is up to asking.js.
import { decides, describe, plan, spread } from './asking.js';
import { long, lines, ON_PAD, SIDE } from './words.js';

const el = (tag, more = {}) => Object.assign(document.createElement(tag), more), touch = matchMedia('(pointer: coarse)'), QUIET = 0.5, OPEN = 0.86, UNDER = 14;      // how deep an answer is cut that is not the one picked, and while none is. UNDER: how much of the tablet is under the tray, in pixels

export class Questions {
  // fit(): the tablet has to be as high as `rows` needs, or as high as it was.
  constructor({ slab, words, fit }) {
    Object.assign(this, { slab, words, fit }); this.q = null; this.at = -1; this.laid = null;
    this.box = el('div', { className: 'answers' }); this.box.setAttribute('role', 'group'); this.told = el('p', { className: 'sr' }); this.told.setAttribute('aria-live', 'assertive');
    const input = this.input = el('input', { type: 'text', id: 'answer', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', hidden: true }); slab.append(this.told, this.box, input);
    input.addEventListener('input', () => { if (this.q?.typing?.number) input.value = input.value.replace(/\D/g, ''); this.write(); }); for (const t of ['focus', 'blur', 'keyup', 'click']) input.addEventListener(t, () => this.write());
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); this.done(); } });
  }
  // What this question is to dialogs.js, or null if it is not for the tablet.
  show(ask, answer) {
    const q = describe(ask, { touch: touch.matches }); if (!q) return null; this.answer = answer; clearTimeout(this.going); this.ask(q); const me = this;
    return { tablet: true, dock: this.slab, get through() { return !!me.q?.through; }, get typing() { return document.activeElement === me.input; }, gone: () => this.gone(), arrow: (k) => this.arrow(k), key: (k) => { this.key(k); return true; }, click: (sq) => this.say(this.q?.point?.(sq)) };
  }
  ask(q) {
    const { slab, input } = this; this.q = q; this.words.pace = 1; this.at = q.first ? q.answers.findIndex((a) => a.key === q.first) : -1; slab.dataset.asks = document.body.dataset.asks = q.through ? 'aim' : 'word'; input.hidden = !q.typing;
    if (q.typing) { input.maxLength = q.typing.most; input.inputMode = q.typing.number ? 'numeric' : 'text'; input.value = q.typing.first; input.setAttribute('aria-label', q.title); setTimeout(() => { if (this.q === q) input.focus({ preventScroll: true }); }); }
    if (this.told.textContent !== q.title) this.told.textContent = q.title; this.box.setAttribute('aria-label', q.title || 'Go on'); this.fit(); this.lay(); this.write();
  }
  plan(room, rows) { return plan(this.q, { room, rows, tall: rows ? 1 : 2, long, lines }); }
  // Something to decide, over all of the tablet. wide, high: how big that is, in squares; line: how high a line is.
  whole(wide, high, line) { return decides(this.q) ? spread(this.q, { wide, high, line, long, lines, left: SIDE }) : null; }
  decide() {
    const { words } = this, u = words.unit, p = this.laid = this.whole(words.W - (touch.matches ? 0 : UNDER / u), touch.matches ? words.T : words.H, words.line);
    words.asks([...p.title.map((l, i) => ({ id: `title${i}`, text: l.text, x: l.x - SIDE, y: l.y, size: l.size, deep: 1 })), ...p.answers.map((a) => ({ id: `a${a.key}`, text: a.text, x: a.x + (a.w - long(a.text) * a.size) / 2 - SIDE, y: a.y, size: a.size, z: ON_PAD, deep: 1 }))], p.answers.map((a, i) => ({ x: a.x, y: a.y, w: a.w, h: a.h, on: i === this.at })));
    this.seat(p.answers.map((a) => [a, { left: a.x, width: a.w, bottom: a.y - a.h / 2, height: a.h }]), [u, words.H, words.up]);
  }
  // The buttons lie unseen on top, in squares from the lower left corner.
  seat(all, more) {
    const u = this.words.unit, sign = JSON.stringify([all.map(([a, r]) => [a.key, a.text, r]), more]); if (sign === this.sign) return; this.sign = sign;
    this.box.replaceChildren(...all.map(([a, r], i) => {
      const b = el('button', { type: 'button' }); b.setAttribute('aria-label', a.text); b.title = /^[\x21-\x7e]$/.test(a.key) && a.key !== a.text ? a.key : ''; for (const [k, v] of Object.entries(r)) b.style[k] = `${v * u}px`;
      b.onpointerdown = (e) => e.preventDefault(); b.onpointerenter = (e) => { if (e.pointerType === 'mouse') this.pick(i); }; b.onfocus = () => this.pick(i); b.onclick = () => this.take(i); return b;
    }));
  }
  // Where everything is, now that the tablet is as high as it is going to be. What is not written on lies in the middle.
  lay() {
    if (!this.q || !this.words.rows.length) return; if (decides(this.q)) { this.decide(); return; } const { words } = this, p = this.laid = this.plan(words.room, touch.matches ? 0 : words.fits + 1), lift = touch.matches || this.q.typing ? 0 : Math.max(0, words.fits + 1 - p.rows) / 2, y = (row) => words.spot(-1) + (row + lift) * words.line, h = words.line * (touch.matches ? 2 : 1);
    words.asks([...p.title.map((l) => ({ id: 'title', text: l.text, x: 0, y: y(l.row), deep: 1 })), ...p.answers.map((a, i) => ({ id: `a${a.key}`, text: a.text, x: a.x, y: y(a.row), deep: this.deep(i) }))]);
    this.seat(p.answers.map((a) => [a, { left: words.left + a.x - p.gap / 2, width: a.w + p.gap, bottom: y(a.row) - h / 2, height: h }]), [words.H, words.up]);
  }
  deep(i) { return this.at < 0 ? OPEN : i === this.at ? 1 : QUIET; }
  pick(i) { if (this.at === i || !this.laid) return; this.at = i; this.lay(); }
  take(i) { const a = this.laid?.answers[i]; if (a?.done) this.done(); else this.say(a?.say); }
  done() { const { typing } = this.q || {}; if (typing) this.say(typing.say(this.input.value)); }
  say(a) { if (!this.q || !a) return; if (a.next) { this.ask(a.next); return; } const { answer } = this; this.answer = null; answer?.(a); }
  end() { this.say(this.q?.end); }
  key(k) {
    const { q, at } = this; if (!q) return; if (q.typing && k !== '\x1b') { this.input.focus({ preventScroll: true }); if (/^[ -~]$/.test(k)) { this.input.value += q.typing.number ? k.replace(/\D/, '') : k; this.write(); } else if (k === '\r') this.done(); return; }
    if (k === '\r' && !q.through) { if (at >= 0) this.take(at); return; } this.say(q.keyed(k));
  }
  // Left and right go from one answer to the next, up and down to the row above or below. Where the arrows point somewhere, they are not for this.
  arrow(k) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 }[k], all = this.laid?.answers; if (!step || !all?.length || !this.q || this.q.through || (this.q.typing && /Left|Right/.test(k))) return false;
    if (/Left|Right/.test(k) || this.at < 0) { this.pick(this.at < 0 ? (step > 0 ? 0 : all.length - 1) : (this.at + step + all.length) % all.length); return true; }
    const me = all[this.at], next = all.map((a, i) => [a, i]).filter(([a]) => (me.row - a.row) * step > 0).sort(([a], [b]) => Math.abs(a.row - me.row) - Math.abs(b.row - me.row) || Math.abs(a.x - me.x) - Math.abs(b.x - me.x))[0]; if (next) this.pick(next[1]); return true;
  }
  write() { const { q, input, words } = this; if (!q) return; if (!q.typing) words.type('', null, true); else words.type(input.value, document.activeElement === input ? input.selectionStart ?? input.value.length : null, false); }
  // The answer has been given. What was asked stays for a moment, as very often there is something else to ask.
  gone() {
    this.answer = null; clearTimeout(this.going); this.going = setTimeout(() => { const typed = document.activeElement === this.input; this.q = this.laid = null; this.sign = ''; this.input.hidden = true; this.input.value = ''; this.box.replaceChildren(); this.told.textContent = ''; delete this.slab.dataset.asks; delete document.body.dataset.asks; this.words.asks(null); if (typed) document.getElementById('view').focus({ preventScroll: true }); this.fit(); }, 70);
  }
}
