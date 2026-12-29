// Paying in a shop: what the hero owes for, laid out on the counter (view/counter.js) with a plain button over each thing. One click pays for it all;
// or gather some of it first. It is NetHack's own list of what is on the bill, and what can be paid for, and with what, is up to NetHack.
import { MOST, billOf, counterCols, isBill, total } from '../game/bill.js';
import { CounterView } from '../view/counter.js';
import { arrows } from './focus.js';
import { Gather, el, place } from './gather.js';

export class CounterPanel extends Gather {
  // gold() is how much the hero has on them, as far as NetHack shows.
  constructor({ gold }) { super(); this.gold = gold; this.some = false; addEventListener('resize', () => { if (this.el) this.draw(true); }); }
  warm() { if (this.view === undefined) try { this.view = new CounterView(); } catch (e) { console.warn(e); this.view = null; } return !!this.view; }
  takes(ask) { return isBill(ask) && ask.items.filter((i) => i.pick).length <= MOST && this.warm(); }
  items() { return this.bill; }

  show(ask, answer) {
    this.start(); this.bill = billOf(ask); this.keys = new Map(ask.items.map((i) => [i.index, i])); for (const b of this.bill) b.group = this.keys.get(b.index).group; this.answer = answer;
    this.el = el('div', 'bag counter'); this.el.tabIndex = -1; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', ask.title); this.ui = el('div'); this.el.append(this.view.canvas, this.ui); this.draw(); return this.el;
  }
  close() { this.view?.stop(); this.el?.remove(); this.el = null; }
  draw(still) {
    const { innerWidth: w, innerHeight: h } = window, n = this.bill.length, cols = counterCols(n, w, h), rows = Math.ceil(n / cols), v = this.view, s = v.shapeOf(cols, rows), words = 104, unit = Math.min(74, (w - 16) / (s.width + 0.6), (h - words - 40) / (s.height + 0.6)), top = Math.max(18, (h - words - s.height * unit) / 2);
    v.bill = this.bill; v.fit(w, h, cols, rows, false, { unit, cx: w / 2, top }); v.lineup(this.bill, still); this.ui.replaceChildren(); this.buttons = new Map(); this.ui.append(place(el('div', 'cloth'), { left: w / 2 - s.width * unit / 2, top, width: s.width * unit, height: s.height * unit }));
    this.bill.forEach((it, i) => {
      const b = place(el('button', 'thing'), v.rect('grid', v.cell(i, true))); b.type = 'button'; b.setAttribute('aria-label', `${it.name}, ${it.cost} ${it.coin}${it.used ? ', used up' : ''}`); if (it.key) b.append(el('kbd', '', it.key)); const over = (on) => { this.on = on ? it : null; v.hover = on ? it.index : null; this.tell(); };
      b.onpointerenter = b.onfocus = () => over(true); b.onpointerleave = b.onblur = () => over(false); b.onclick = () => this.choose(it); b.ondblclick = () => this.pay(new Map([[it.index, -1]])); this.buttons.set(it.index, b); this.ui.append(b);
    });
    const foot = el('div', 'pilefoot'), row = el('div', 'bagrow'); foot.style.top = `${top + s.height * unit + 12}px`; this.label = el('p', 'label'); this.label.setAttribute('aria-live', 'polite'); this.main = this.button('', () => this.take(), '\r', 'btn main'); row.append(this.main, this.button('Not now', () => this.leave(), '\x1b')); foot.append(this.label, row); this.ui.append(foot); for (const it of this.bill) this.mark(it, this.picked.has(it.index)); this.tell();
  }
  mark(it, on) { const b = this.buttons.get(it.index); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); this.view.want(it.index, on); }
  tell() {
    if (!this.label) return; const n = this.picked.size, on = this.on, sum = total(n ? this.bill.filter((i) => this.picked.has(i.index)) : this.bill), purse = this.gold();
    this.label.textContent = on ? `${on.name}${on.used ? ', used up' : ''}: ${on.cost} zorkmids` : `${n ? 'These come' : this.bill.length > 1 ? 'It all comes' : 'That comes'} to ${sum} zorkmids. You have ${purse}.`;
    const text = n && n < this.bill.length ? `Pay ${sum}` : `Pay for ${this.bill.length > 1 ? 'everything' : 'it'}`; if (this.main.dataset.text !== text) { this.main.dataset.text = text; const again = this.button(text, () => this.take(), '\r', 'btn main'); again.dataset.text = text; const had = document.activeElement === this.main; this.main.replaceWith(again); this.main = again; if (had) again.focus(); }
  }
  pay(what) { this.answer({ picks: [...what].map(([index, count]) => ({ index, count })) }); }
  take() { this.pay(this.chosen); }
  leave() { this.answer({ picks: null }); }
  arrow(name) { return arrows(this.ui, name); }
}
