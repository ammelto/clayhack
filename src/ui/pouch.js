// The pouch at the end of the belt: everything the hero carries that is not on the belt and could be thrown all the same. It opens where the belt is, and a
// click on a thing, or its letter, throws it; then NetHack asks which way. It is NetHack's own list of what to throw: game/belt.js asks for it and says what
// belongs in here, and view/box.js draws it.
import { inPouch, pouchCols } from '../game/belt.js';
import { boxShape } from '../game/loot.js';
import { pack } from '../game/pack.js';
import { arrows } from './focus.js';
import { el, place } from './gather.js';
import { hot } from './hot.js';
import { paint } from './paint.js';

const KIND = 'pouch', MOST = 54, LEAST = 40, EDGE = 8, HELD = / \((weapon in|tethered to|wielded|alternate weapon|in quiver|at the ready)[^()]*\)/;      // MOST, LEAST: how many pixels a square is, if there is room

export class Pouch {
  // view() is what draws it, or null; room() is where the belt may be (see ui/belt.js); tossed() hears that something was picked.
  constructor({ belt, view, room, tossed }) { Object.assign(this, { belt, view, room, tossed }); this.el = null; addEventListener('resize', () => { if (this.el?.isConnected) this.draw(true); }); }
  takes(ask) { return !!ask.bag && this.belt.wants === ask && !!this.view(); }

  // answer(a) tells NetHack.
  show(ask, answer) {
    this.answer = answer; this.things = inPouch(ask.items, this.belt.list); this.count = ''; this.on = null; this.places = new Map();
    this.el = el('div', 'bag pouch'); this.el.tabIndex = -1; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', 'Your pouch: throw what?'); this.ui = el('div', 'fresh'); this.draw(false); this.el.append(this.view().canvas, this.ui); return this.el;
  }
  close() { if (!this.el) return; this.view()?.stop(); this.el.remove(); this.el = null; }

  draw(still) {
    const { innerWidth: w, innerHeight: h } = window, r = this.room(), v = this.view(); v.kind = KIND; v.canvas.classList.remove('top');
    const loose = this.things.map((it) => ({ key: it.key, text: it.text.replace(HELD, ''), thing: it.thing || { kind: 'object', name: 'x', cls: 'tool', color: 7 }, it })), squares = pack(loose, 10, new Map(), 0).loose.reduce((n, l) => n + l.w * l.h, 0);
    const cols = pouchCols(squares, r.slides, w > h), p = pack(loose, cols, this.places, 3), s = boxShape(KIND, cols, p.rows), wide = s.width + 0.9, tall = s.height + s.neck + 0.7, fit = (W, H) => Math.min(MOST, W / wide, H / tall);
    // Where the belt is. If that is too small for it, as on a phone, it takes the height of the window, and there the middle of it.
    const bottom = r.slides ? EDGE : r.bottom, high = h - EDGE - bottom; let unit = r.slides ? fit(w - EDGE, high) : fit(r.width, high - r.top + EDGE); if (!r.slides && unit < LEAST) unit = fit(r.width, high);
    const cx = r.slides ? w / 2 : r.left != null ? r.left + (wide * unit) / 2 : w - r.right - (wide * unit) / 2, low = r.slides ? (h + tall * unit) / 2 : h - bottom; v.fit(w, h, cols, p.rows, false, { unit, cx, top: low - (s.height + 0.45) * unit }); v.show(p, still);
    const was = this.ui.contains(document.activeElement) && document.activeElement.dataset.key; if (still) this.ui.className = ''; this.ui.replaceChildren(); this.ui.append(place(el('div', 'cloth'), v.rect('hero', { x: -(s.width - cols) / 2, y: 0, w: s.width, h: s.height })));
    for (const l of p.loose) this.thing(l.item, v.rect('grid', l));
    const foot = place(el('div', 'bagfoot'), v.rect('grid', { x: 0, y: p.rows + 0.2, w: cols, h: s.label })), row = el('div', 'bagrow'), shut = el('button', 'btn', 'Close the pouch'); this.label = el('p', 'label'); this.label.setAttribute('aria-live', 'polite'); shut.type = 'button'; shut.onclick = () => this.leave(); row.append(hot(shut, '\x1b')); foot.append(this.label, row); this.ui.append(foot); this.tell();
    if (was) ([...this.ui.querySelectorAll('.thing')].find((b) => b.dataset.key === was) || this.el).focus({ preventScroll: true });
  }
  thing({ key, it }, r) {
    const b = place(el('button', 'thing'), r), n = /^(\d+) /.exec(it.text)?.[1]; b.type = 'button'; b.dataset.key = key; b.setAttribute('aria-label', `Throw ${it.text}`); if (it.key) b.append(paint(el('kbd', '', it.key), it.look)); if (n) b.append(el('i', '', n));
    const over = (on) => { this.on = on ? it : null; this.view().point(on ? key : null); this.tell(); }; b.onpointerenter = b.onfocus = () => over(true); b.onpointerleave = b.onblur = () => over(false); b.onclick = () => this.toss(it); this.ui.append(b);
  }
  tell() {
    const it = this.on, coins = it?.thing?.cls === 'coin';
    this.label.textContent = this.count ? `How many coins: ${this.count}` : it ? (coins ? `${it.text}: all of it, or type how many first` : it.text) : this.things.length ? 'Toss which one?' : 'Nothing else to toss'; paint(this.label, !this.count && it?.look);
  }

  // NetHack throws one thing at a time, and only of gold as many as it is told.
  toss(it) { const n = it.thing?.cls === 'coin' && +this.count > 0 ? +this.count : -1; this.tossed?.(); this.answer({ picks: [{ index: it.index, count: n }] }); }
  leave() { this.answer({ picks: null }); }
  arrow(name) { return arrows(this.ui, name); }
  key(k) {
    const it = this.things.find((i) => i.key === k); if (it) this.toss(it); else if (/^\d$/.test(k) && this.things.some((i) => i.thing?.cls === 'coin')) { this.count += k; this.tell(); }
    else if (/^[\x1b\r ]$/.test(k)) { if (this.count) { this.count = ''; this.tell(); } else this.leave(); } return true;
  }
}
