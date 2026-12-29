// What lies at the hero's feet, on a copy of their tile at the side (view/pile.js), with a plain button over each thing. One click gathers a thing, another takes
// all that was gathered, or everything, in one turn. If it came up as the hero walked onto it, walking on puts it away, and costs nothing.
import { holds, tileRoom } from '../game/pile.js';
import { short } from '../view/pile.js';
import { arrows } from './focus.js';
import { Gather, el, place } from './gather.js';
import { hot } from './hot.js';
import { paint } from './paint.js';

const TAP = 34, few = (names) => { const all = names.join(', '); return all.length > 70 ? `${names.length} things` : all; };      // there is room for two lines

export class PilePanel extends Gather {
  // view() is what draws it; at() is the hero's square; room() is what tileRoom() needs to know of the page; send(f) gives f's answer to NetHack, where f gets game/pile.js; then(f) does something as soon as this is out of the way.
  constructor({ view, at, room, send, then }) { super(); Object.assign(this, { view, at, room, send, then }); this.some = true; this.el = null; addEventListener('resize', () => this.settle()); }

  show(now) {
    this.now = now; this.start(); this.view().open(now.items, this.at(), this.where());
    const root = this.el = el('div', 'pile'); root.tabIndex = -1; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', now.asked ? 'Pick up what?' : 'What lies here'); root.dataset.letters = now.asked;
    this.cloth = el('div', 'cloth'); root.append(this.cloth); this.buttons = new Map(); for (const it of now.items) this.thing(it);
    const foot = this.foot = el('div', 'pilefoot'), row = el('div', 'bagrow'); this.label = el('p', 'label'); this.label.setAttribute('aria-live', 'polite');
    this.main = this.button('', () => this.take(), '\r', 'btn main'); row.append(this.main); this.chest = this.button('', () => this.open(this.box)); row.append(this.chest, this.button(now.asked ? 'Never mind' : 'Leave it', () => this.leave(), '\x1b')); foot.append(this.label, row); root.append(foot); this.tell(); return root;
  }
  thing(it) {
    const b = el('button', 'thing'), n = /^(\d+) /.exec(it.text)?.[1]; b.type = 'button'; b.setAttribute('aria-label', it.text); b.setAttribute('aria-pressed', false); if (it.key) b.append(paint(el('kbd', '', it.key), it.look)); if (n && !this.view().named) b.append(el('i', '', n));
    const over = (on) => { this.on = on ? it : null; this.view().hover(on ? it.index : null); this.tell(); }; b.onpointerenter = b.onfocus = () => over(true); b.onpointerleave = b.onblur = () => over(false);
    b.onclick = () => this.choose(it); b.ondblclick = () => { if (holds(it)) this.open(it); else this.take(new Map([[it.index, -1]])); }; this.buttons.set(it.index, b); this.el.append(b);
  }
  // Something else on the page has changed its size.
  settle() { if (this.el?.isConnected) this.lay(); }
  where() { return tileRoom({ w: innerWidth, h: innerHeight, ...this.room() }); }
  // The buttons lie where the things are on the tile, and slide in with it.
  lay() {
    const r = this.where(), { side, left, top, foot, off } = r; this.view().fit(r); this.el.dataset.tight = !!r.tight; this.el.dataset.at = off < 0 ? 'left' : 'right'; this.el.style.setProperty('--off', `${off}px`);
    for (const [i, b] of this.buttons) { const r = this.view().rect(i), x = Math.max(0, TAP - r.width) / 2, y = Math.max(0, TAP - r.height) / 2; place(b, { left: r.left - x, top: r.top - y, width: r.width + 2 * x, height: r.height + 2 * y }); }
    place(this.cloth, { left, top, width: side, height: side }); this.foot.classList.toggle('beside', !!foot.beside); Object.assign(this.foot.style, { left: `${foot.left}px`, top: `${foot.top}px`, width: `${foot.width}px` });
  }

  items() { return this.now.items; }
  mark(it, on) { const b = this.buttons.get(it.index); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); this.view().want(it.index, on); }
  tell() {
    const { items } = this.now, n = this.picked.size, on = this.on, some = on && this.picked.get(on.index) > 0 ? `, ${this.picked.get(on.index)} of them` : ''; if (!this.label) return;
    this.label.textContent = this.count ? `How many: ${this.count}` : on ? on.text + some : n ? few(items.filter((i) => this.picked.has(i.index)).map((i) => `${this.picked.get(i.index) > 0 ? `${this.picked.get(i.index)} of ` : ''}${short(i.text)}`)) : this.view().named ? 'Pick what you want' : few(items.map((i) => short(i.text))); paint(this.label, !this.count && on?.look);
    const text = n ? (n === items.length ? 'Take it all' : `Take ${n === 1 ? 'it' : `these ${n}`}`) : 'Take everything'; if (this.main.dataset.text !== text) { this.main.dataset.text = text; this.main.textContent = text; hot(this.main, '\r'); }
    const boxes = items.filter(holds), box = on && holds(on) ? on : boxes.find((i) => this.picked.has(i.index)) || (boxes.length === 1 ? boxes[0] : this.box && boxes.length ? this.box : boxes[0]); this.box = box; this.chest.hidden = !box; if (box) this.chest.textContent = `Open the ${/box|chest/.exec(box.text)?.[0] || 'bag'}`;
  }

  take(what = this.chosen) { this.gone([...what.keys()]); this.send((p) => p.take(what)); }
  leave() { this.gone([]); this.send((p) => p.leave()); }
  open(it) { if (!it) return; this.gone([]); this.send((p) => p.open(it)); }
  gone(taken) { this.view().close(taken); }
  close() { if (!this.el) return; this.el.remove(); this.el = null; this.view().close(); }
  // Something else first, then.
  put(f) { this.then(f); this.leave(); }

  // What keys do when it came up by itself: the rest is for walking on. When the player asked for it they are those of a list.
  own(a) {
    if (a.do === 'here' || a.key === '\r') this.take(); else if (a.do === 'settings' || a.key === '\x1b') this.leave(); else if (a.key === ',') { this.now = { ...this.now, asked: true }; this.el.dataset.letters = true; this.asks?.(); } else return false; return true;
  }
  arrow(name) { return this.now.asked && arrows(this.el, name); }
}
