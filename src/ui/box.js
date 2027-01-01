// An open chest or sack beside the hero's own. Things are dragged from one to the other, or onto the floor, which is anywhere else;
// a click moves a thing across, and a right-click asks what else can be done with it. It is only a picture: game/loot.js picks each move from NetHack's own menus, and after each the
// picture is drawn again from what NetHack says is where.
import { arrows } from './focus.js';
import { paint } from './paint.js';
import { other } from './controls/pointer.js';
import { SLOTS, pack, slotBox } from '../game/pack.js';
import { boxShape, colsFor } from '../game/loot.js';
import { BoxView } from '../view/box.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; };
const HANDS = / \((weapon in|tethered to|wielded|alternate weapon|in quiver|at the ready)[^()]*\)$/, GAP = 46;

export class Box {
  // bag is the hero's sack (ui/bag.js), which stands beside it; act(what) tells game/loot.js what was done, and
  // refuses(item, now) says why something will not go in. menus() says whether a right-click asks what can be done with a
  // thing, and about(item, side, { x, y }) then shows it.
  constructor({ hero, bag, act, refuses, about, menus = () => false }) { this.about = about; this.menus = menus; this.refuses = (it) => refuses(it, this.now); this.hero = hero; this.bag = bag; this.act = act; this.places = new Map(); this.el = null; addEventListener('resize', () => { if (this.el?.isConnected && this.now) this.draw(true); }); }
  warm() { if (this.view === undefined) try { this.view = this.bag.warm() ? new BoxView() : null; } catch (e) { console.warn(e); this.view = null; } if (this.view) BoxView.warm(innerWidth <= 700 ? 7 : 8); return !!this.view; }

  // Show what is where now. Returns the element, which stays the same while one container is open.
  show(now) {
    const same = !!this.el && this.title === now.title.replace(/^The /, '').toLowerCase(), was = this.seen; this.now = now; this.busy = false; this.count = '';
    if (!same) { this.title = now.title.replace(/^The /, '').toLowerCase(); this.places = new Map(); this.other = null; this.el = el('div', 'bag box'); this.el.tabIndex = -1; this.el.setAttribute('role', 'dialog'); this.el.setAttribute('aria-label', `${now.title}, open`); this.ui = el('div', 'shut'); }      // no letters show through a lid
    this.el.classList.remove('waits'); this.el.inert = false; if (same) this.ui.className = ''; this.draw(same); if (same && was) for (const [side, seen] of Object.entries(this.seen)) for (const [k, text] of seen) if (was[side].get(k) !== text) this.views[side].pop(k);
    return this.el;
  }
  stop() { this.view?.stop(); if (this.el && this.bag.view?.canvas.parentNode === this.el) this.bag.view.stop(); this.mini?.stop(); }
  close() { this.stop(); this.el?.remove(); this.el = null; this.now = null; this.seen = null; }
  // While NetHack asks something about it, the picture waits behind.
  behind() { this.el.classList.add('waits'); this.el.inert = true; for (const v of Object.values(this.views)) v.start(); return this.el; }

  // Side by side in a wide window, with the hero; one above the other in a tall one, where only the hero's sack fits.
  draw(still) {
    const { innerWidth: w, innerHeight: h } = window, small = w <= 700 && h > w, beside = w > h * 1.15, full = beside && w >= 1000 && h >= 560, { contents, pack: mine, kind, sure } = this.now;
    const all = new Map(contents.map((i, n) => [i, `${i.text}#${contents.slice(0, n).filter((o) => o.text === i.text).length}`])), thing = (i) => i.thing || { kind: 'object', name: 'x', cls: 'tool', color: 7 };
    const inside = contents.map((i) => ({ key: all.get(i), text: 'x', thing: thing(i), it: i })), squares = pack(inside, 10, new Map(), 0).loose.reduce((n, l) => n + l.w * l.h, 0), cols = colsFor(squares, small);
    // On a small screen there is nowhere to wear things: what is only in the hero's hands goes with the rest, and what is worn is left out.
    const own = mine.map((i) => ({ key: i.key, text: full ? i.text : i.text.replace(HANDS, ''), thing: thing(i), it: i })), cols2 = full ? 10 : small ? 7 : beside ? 8 : 10;
    const kept = sure && cols2 === (w <= 700 ? 7 : 10);      // laid out as in the hero's own bag, if that is as wide: then what is moved here is moved there
    this.mine = kept ? this.bag.places : (this.other ||= new Map()); const p = { box: pack(inside, cols, this.places, 4), sack: pack(own, cols2, this.mine, small ? 5 : 4) }; this.packs = p;
    const v = this.views = { box: this.view, sack: full ? this.bag.view : (this.mini ||= new BoxView()) }; this.view.kind = kind; if (!full) v.sack.kind = 'sack'; else { v.sack.rest(); v.sack.still = false; v.sack.from = { x: 0, y: 0 }; v.sack.canvas.style.cssText = ''; }      // it may have been lying open
    const s = { box: boxShape(kind, cols, p.box.rows), sack: v.sack.shapeOf(cols2, p.sack.rows) }, tall = (q) => q.height + q.neck + 0.7, wide = (q) => q.width + 0.9;
    if (beside) {
      const unit = Math.min(54, (h - 8) / tall(s.sack), (w - 30) / (wide(s.box) + wide(s.sack))), unit2 = Math.min(unit, (h - 8) / tall(s.box)), at = (q, u, cx) => ({ unit: u, cx, top: (h - tall(q) * u) / 2 + (q.neck + 0.2) * u }), left = w - wide(s.sack) * unit - 10;
      v.sack.fit(w, h, cols2, p.sack.rows, false, at(s.sack, unit, left + (wide(s.sack) * unit) / 2)); v.box.fit(w, h, cols, p.box.rows, false, at(s.box, unit2, Math.max((wide(s.box) * unit2) / 2 + 6, left / 2)));
    } else {
      const unit = Math.min(54, (w - 8) / wide(s.box), (w - 8) / wide(s.sack), (h - GAP - 8) / (tall(s.box) + tall(s.sack))), rest = (h - GAP - 8 - (tall(s.box) + tall(s.sack)) * unit) / 2;
      v.box.fit(w, h, cols, p.box.rows, false, { unit, cx: w / 2, top: 4 + rest + (s.box.neck + 0.2) * unit }); v.sack.fit(w, h, cols2, p.sack.rows, false, { unit, cx: w / 2, top: h - 4 - rest - (s.sack.height + 0.4) * unit });
    }
    v.box.show(p.box, still); if (full) v.sack.show(p.sack, this.hero(), still, true); else v.sack.show(p.sack, still);
    if (v.sack.canvas.parentNode !== this.el || v.box.canvas.parentNode !== this.el) this.el.replaceChildren(v.sack.canvas, v.box.canvas, this.ui); for (const q of Object.values(v)) q.canvas.classList.remove('top');

    const was = this.ui.contains(document.activeElement) && document.activeElement, focus = was && was.matches(':focus-visible') && was.dataset.at; this.ui.replaceChildren(); this.buttons = new Map(); this.cloth = {}; this.label = {};
    this.floor = el('div', 'floorspot', 'Drop it on the floor'); this.ui.append(this.floor);
    if (beside) { const l = v.box.cx + (s.box.width / 2) * v.box.unit, r = v.sack.cx - (s.sack.width / 2) * v.sack.unit; this.floor.style.left = `${(l + r) / 2}px`; this.floor.style.bottom = '10px'; } else { this.floor.style.left = '50%'; this.floor.style.top = `${v.sack.top - (s.sack.neck + 0.3) * v.sack.unit - GAP / 2}px`; this.floor.style.transform = 'translate(-50%, -50%)'; }
    for (const side of ['box', 'sack']) { const q = v[side]; this.cloth[side] = place(el('div', 'cloth'), q.rect('hero', { x: -(s[side].width - q.cols) / 2, y: -s[side].hero, w: s[side].width, h: s[side].height })); this.ui.append(this.cloth[side]); }
    if (full) for (const [id, i] of p.sack.worn) this.thing(i, 'sack', v.sack.rect('hero', slotBox(id, cols2)), SLOTS[id][4]);
    for (const side of ['box', 'sack']) for (const l of p[side].loose) this.thing(l.item, side, v[side].rect('grid', l));
    for (const side of ['box', 'sack']) { const q = v[side], foot = place(el('div', 'bagfoot'), q.rect('grid', { x: 0, y: p[side].rows + 0.2, w: q.cols, h: s[side].label })); this.label[side] = el('p', 'label'); foot.append(this.label[side]); this.ui.append(foot); if (side === 'box') { const row = el('div', 'bagrow'); if (contents.length) row.append(this.button('Take everything', () => this.go({ all: true }))); row.append(this.button('More ways', () => this.go({ list: true }), 'Put in or take out many at once, from a list'), this.button('Close', () => this.go({ close: true }))); foot.append(row); } }
    this.seen = { box: new Map(inside.map((i) => [i.key, i.text])), sack: new Map(own.map((i) => [i.key, i.it.text])) }; this.say(); if (was) (focus && (this.buttons.get(focus) || [...this.buttons].find(([k]) => k.startsWith(focus.split(':')[0]))?.[1]) || this.el).focus({ preventScroll: true });      // whoever uses the keys stays on the same side
  }
  button(text, onClick, title) { const b = el('button', 'btn', text); b.type = 'button'; b.onclick = onClick; if (title) b.title = title; return b; }
  say(side, text, look) {
    const { contents, title, pack: mine } = this.now, n = contents.length, more = this.count ? `How many: ${this.count}` : null;
    for (const s of ['box', 'sack']) { this.label[s].textContent = s === side ? text : more || (s === 'box' ? (n ? `${title}: ${n} thing${n === 1 ? '' : 's'}. Drag one out, or click it.` : `${title} is empty.`) : mine.length ? 'What you have. Drag something over to put it in.' : 'You have nothing.'); paint(this.label[s], s === side && look); }
  }
  go(what) { if (this.busy || !this.now) return; this.busy = true; this.act({ ...what, count: what.count || +this.count || 0 }); }
  // Across to the other side, or say why not.
  cross(i, side) {
    if (side === 'box') return this.go({ take: i.it }); const no = this.refuses(i.it); if (no) { this.say('sack', no); return; }
    this.go({ put: i.it });
  }

  thing(i, side, r, where) {
    const v = this.views[side], b = place(el('button', 'thing'), r), it = i.it, letters = side === (this.now.contents.length ? 'box' : 'sack'); b.type = 'button'; b.dataset.at = `${side}:${i.key}`; b.setAttribute('aria-label', `${it.text}${where ? ` (${where})` : ''}. ${side === 'box' ? 'Take it out' : 'Put it in'}`);
    if (letters && it.key) b.append(paint(el('kbd', '', it.key), it.look)); const n = /^(\d+) /.exec(it.text)?.[1]; if (n) b.append(el('i', '', n));
    const hot = (on) => { v.hover = on ? i.key : null; if (on) this.say(side, it.text, it.look); else this.say(); };
    b.onpointerenter = b.onfocus = () => { if (!this.held) hot(true); }; b.onpointerleave = b.onblur = () => { if (!this.held) hot(false); };
    let dragged = false; b.onclick = () => { if (!dragged) this.cross(i, side); dragged = false; };
    other(b, this.menus, (x, y) => { if (this.held || this.busy) return; b.onpointermove = b.onpointerup = b.onpointercancel = null; dragged = true; this.about(it, side, { x, y }); });
    b.onpointerdown = (e) => {
      dragged = false; if (e.button || this.busy) return; const x0 = e.clientX, y0 = e.clientY; b.setPointerCapture(e.pointerId);
      const no = side === 'sack' && this.refuses(it), other = side === 'box' ? 'sack' : 'box';
      const move = (m) => {
        if (!dragged && Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return;
        if (!dragged) { for (const q of Object.values(this.views)) q.canvas.classList.toggle('top', q === v); this.floor.classList.add('on'); this.cloth[other].classList.add(no ? 'taken' : 'fits'); }
        dragged = this.held = true; b.classList.add('held'); v.carry(i.key, m.clientX, m.clientY); const to = this.over(m.clientX, m.clientY); this.cloth[other].classList.toggle('over', to === other); this.floor.classList.toggle('over', to === 'floor');
        this.say(side, to === 'floor' ? 'Let go to drop it on the floor' : to === other ? no || (side === 'box' ? 'Let go to take it' : 'Let go to put it in') : it.text);
      };
      const stop = (m) => {
        b.onpointermove = b.onpointerup = b.onpointercancel = null; this.held = false; v.carry(null); b.classList.remove('held'); this.floor.classList.remove('on', 'over'); for (const c of Object.values(this.cloth)) c.classList.remove('fits', 'taken', 'over'); if (!dragged || !this.now) return;
        const to = m.type === 'pointerup' ? this.over(m.clientX, m.clientY) : side; if (to === 'floor') this.go({ drop: it }); else if (to === other) this.cross(i, side); else { if (m.type === 'pointerup') this.tidy(i, side, m.clientX, m.clientY, x0, y0); this.say(); }
      };
      b.onpointermove = move; b.onpointerup = b.onpointercancel = stop;
    };
    this.buttons.set(b.dataset.at, b); this.ui.append(b);
  }
  over(px, py) { for (const side of ['box', 'sack']) { const r = this.cloth[side].getBoundingClientRect(); if (px >= r.left && px < r.right && py >= r.top && py < r.bottom) return side; } return 'floor'; }
  // Moved about on its own side: only a tidy-up, which NetHack need not know of.
  tidy(i, side, px, py, x0, y0) {
    const p = this.packs[side], l = p.loose.find((q) => q.item === i), v = this.views[side], places = side === 'box' ? this.places : this.mine; if (!l) return;
    const a = v.square('grid', x0, y0), b = v.square('grid', px, py), x = Math.max(0, Math.min(p.cols - l.w, Math.round(l.x + b.x - a.x))), y = Math.max(0, Math.round(l.y + b.y - a.y)); if (y + l.h > p.rows) return;
    places.delete(i.key); places.set(i.key, { x, y }); this.draw(true);
  }

  arrow(name) { return arrows(this.ui, name); }
  key(k) {
    if (this.busy) return true; const { contents, pack: mine } = this.now, side = contents.length ? 'box' : 'sack', it = (side === 'box' ? contents : mine).find((i) => i.key === k);
    if (it) this.cross({ it }, side); else if (/\d/.test(k)) { this.count += k; this.say(); } else if (k === ',' && contents.length) this.go({ all: true }); else if (k === '#') this.go({ list: true });
    else if (/^[\x1b\r ]$/.test(k)) { if (this.count) { this.count = ''; this.say(); } else this.go({ close: true }); } return true;
  }
}
