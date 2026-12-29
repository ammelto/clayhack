// What lies at the hero's feet, spread out on the square (view/pile.js), with a plain button over each thing. One click gathers a thing, another takes
// all that was gathered, or everything, in one turn. If it came up as the hero walked onto it, walking on puts it away, and costs nothing.
import { holds } from '../game/pile.js';
import { short } from '../view/pile.js';
import { arrows } from './focus.js';
import { hot } from './hot.js';
import { paint } from './paint.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; }, TAP = 34;

export class PilePanel {
  // view() is what draws it; at() is the hero's square; send(f) gives f's answer to NetHack, where f gets game/pile.js; then(f) does something as soon as this is out of the way.
  constructor({ view, at, send, then }) { Object.assign(this, { view, at, send, then }); this.el = null; addEventListener('resize', () => { if (this.el) this.lay(); }); }

  show(now) {
    this.now = now; this.picked = new Map(); this.count = ''; this.on = null; this.view().open(now.items, this.at());
    const root = this.el = el('div', 'pile'); root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', now.asked ? 'Pick up what?' : 'What lies here'); root.dataset.letters = now.asked;
    this.cloth = el('div', 'cloth'); root.append(this.cloth); this.buttons = new Map(); for (const it of now.items) this.thing(it);
    const foot = this.foot = el('div', 'pilefoot'), row = el('div', 'bagrow'); this.label = el('p', 'label'); this.label.setAttribute('aria-live', 'polite');
    this.main = this.button('', () => this.take(), '\r', 'btn main'); row.append(this.main); this.chest = this.button('', () => this.open(this.box)); row.append(this.chest, this.button(now.asked ? 'Never mind' : 'Leave it', () => this.leave(), '\x1b')); foot.append(this.label, row); root.append(foot); this.tell(); return root;
  }
  button(text, onClick, key = '', cls = 'btn') { const b = el('button', cls, text); b.type = 'button'; b.onclick = onClick; return hot(b, key); }
  thing(it) {
    const b = el('button', 'thing'), n = /^(\d+) /.exec(it.text)?.[1]; b.type = 'button'; b.setAttribute('aria-label', it.text); b.setAttribute('aria-pressed', false); if (it.key) b.append(paint(el('kbd', '', it.key), it.look)); if (n && !this.view().named) b.append(el('i', '', n));
    const over = (on) => { this.on = on ? it : null; this.view().hover(on ? it.index : null); this.tell(); }; b.onpointerenter = b.onfocus = () => over(true); b.onpointerleave = b.onblur = () => over(false);
    b.onclick = () => this.choose(it); b.ondblclick = () => { if (holds(it)) this.open(it); else this.take(new Map([[it.index, -1]])); }; this.buttons.set(it.index, b); this.el.append(b);
  }
  // The buttons lie where the things will be once the camera is there.
  lay() {
    let box = null; for (const [i, b] of this.buttons) { const r = this.view().rect(i), x = Math.max(0, TAP - r.width) / 2, y = Math.max(0, TAP - r.height) / 2; place(b, { left: r.left - x, top: r.top - y, width: r.width + 2 * x, height: r.height + 2 * y }); box = box ? { left: Math.min(box.left, r.left), top: Math.min(box.top, r.top), right: Math.max(box.right, r.left + r.width), low: Math.max(box.low, r.top + r.height) } : { left: r.left, top: r.top, right: r.left + r.width, low: r.top + r.height }; }
    place(this.cloth, { left: box.left - 12, top: box.top - 12, width: box.right - box.left + 24, height: box.low - box.top + 24 });
    this.foot.style.top = `${Math.min(box.low + 18, innerHeight - this.foot.offsetHeight - 12)}px`;
  }

  // Take it along, or put it back. After a number, only so many.
  choose(it, on) {
    const n = this.count ? +this.count : -1; this.count = ''; if (n === 0 || on === false || (on === undefined && n < 0 && this.picked.has(it.index))) this.picked.delete(it.index); else this.picked.set(it.index, n);
    const now = this.picked.has(it.index), b = this.buttons.get(it.index); b.classList.toggle('on', now); b.setAttribute('aria-pressed', now); this.view().want(it.index, now); this.tell();
  }
  each(on) { for (const it of this.now.items) this.choose(it, on ?? !this.picked.has(it.index)); }
  tell() {
    const { items } = this.now, n = this.picked.size, on = this.on, some = on && this.picked.get(on.index) > 0 ? `, ${this.picked.get(on.index)} of them` : ''; if (!this.label) return;
    this.label.textContent = this.count ? `How many: ${this.count}` : on ? on.text + some : n ? items.filter((i) => this.picked.has(i.index)).map((i) => `${this.picked.get(i.index) > 0 ? `${this.picked.get(i.index)} of ` : ''}${short(i.text)}`).join(', ') : this.view().named ? 'Click what you want' : items.map((i) => short(i.text)).join(', '); paint(this.label, !this.count && on?.look);
    const text = n ? (n === items.length ? 'Take it all' : `Take ${n === 1 ? 'it' : `these ${n}`}`) : 'Take everything'; if (this.main.dataset.text !== text) { this.main.dataset.text = text; this.main.textContent = text; hot(this.main, '\r'); }
    const boxes = items.filter(holds), box = on && holds(on) ? on : boxes.find((i) => this.picked.has(i.index)) || (boxes.length === 1 ? boxes[0] : this.box && boxes.length ? this.box : boxes[0]); this.box = box; this.chest.hidden = !box; if (box) this.chest.textContent = `Open the ${/box|chest/.exec(box.text)?.[0] || 'bag'}`;
  }

  take(what = this.picked.size ? this.picked : new Map(this.now.items.map((i) => [i.index, -1]))) { this.gone([...what.keys()]); this.send((p) => p.take(what)); }
  leave() { this.gone([]); this.send((p) => p.leave()); }
  open(it) { if (!it) return; this.gone([]); this.send((p) => p.open(it)); }
  gone(taken) { this.view().close(taken); }
  close() { if (!this.el) return; this.el.remove(); this.el = null; this.view().close(); }
  // Something else first, then.
  put(f) { this.then(f); this.leave(); }

  // What keys do when it came up by itself: the rest is for walking on.
  own(a) {
    if (a.do === 'here' || a.key === '\r') this.take(); else if (a.do === 'settings' || a.key === '\x1b') this.leave(); else if (a.key === ',') { this.now = { ...this.now, asked: true }; this.el.dataset.letters = true; this.asks?.(); } else return false; return true;
  }
  // And when the player asked for it: NetHack's own for a list.
  key(k) {
    const { items } = this.now, it = items.find((i) => i.key === k), kin = items.filter((i) => i.group === k);
    if (it) this.choose(it); else if (/\d/.test(k) && (this.count || k !== '0')) { this.count += k; this.tell(); } else if (kin.length) for (const i of kin) this.choose(i);
    else if (k === '\x1b') { if (this.count) { this.count = ''; this.tell(); } else this.leave(); } else if (k === '\r') this.take(); else if (k === ' ') { if (this.picked.size) this.take(); else this.leave(); } else if (/[.,]/.test(k)) this.each(true); else if (/[-\\]/.test(k)) this.each(false); else if (/[@~]/.test(k)) this.each(); return true;
  }
  arrow(name) { return this.now.asked && arrows(this.el, name); }
}
