// The Bag: NetHack's inventory menu, shown as a clay sack. Clicking a thing picks it from that menu, and NetHack
// answers with its own list of what can be done with it. Dragging picks from both lists at once.
// Taken by its cloth and put down somewhere, it gets smaller and stays open there while the hero goes about (`lies`): then game/satchel.js keeps it true, and a click on a thing asks NetHack for the menu first.
import { Carry, roomy } from './carry.js';
import { arrows } from './focus.js';
import { paint } from './paint.js';
import { other } from './controls/pointer.js';
import { HERO_ROWS, SLOTS, fits, handFor, inTheWay, intent, pack, sizeOf, slotBox, swapFor, taken } from '../game/pack.js';
import { SackView } from '../view/sack.js';
import { FPS, calm } from '../view/work.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; };
const SMALL = 700, WIDE = 900, LIES = 30, LIES_TOUCH = 36, COLS = 10, WAIT = 3, AWAY = 3;      // LIES: how many pixels a square is when it lies open beside the game
// The bow that a sack is tied with: pull it, and the sack is closed. v: the picture of the sack. over(on): somebody points at it.
export function bow(v, pull, over = () => {}) {
  const u = v.unit, b = place(el('button', 'bow'), { left: v.cx - 1.05 * u, top: v.top - 1.35 * u, width: 2.1 * u, height: 1.5 * u }); b.type = 'button'; b.setAttribute('aria-label', 'Close it'); b.onclick = pull; b.onpointerenter = b.onfocus = () => over(true); b.onpointerleave = b.onblur = () => over(false); return b;
}

export class Bag {
  // hero() is who to draw; health() is how they are; aside(px) asks the dungeon to make room on the right.
  // menus() says whether a right-click asks what can be done with a thing, as it does on the map.
  // dock is where it lies open; satchel is what is in it then; send(make) answers NetHack as soon as it waits for a command; then(f) does something as soon as it does; bench(): see carry.js.
  constructor({ hero, health, aside, dock, satchel, send, then, bench, menus = () => false }) {
    Object.assign(this, { dock, satchel, send, then }); this.carry = new Carry({ dock, name: 'bag', bench, but: '.thing', away: () => (this.box ? this.cancel() : this.away()), moved: () => this.draw(true), near: (on) => { this.view.press(on); this.written(on); } }); this.menus = menus; this.hero = hero; this.health = health; this.aside = aside; this.places = new Map(); this.box = null; 
    addEventListener('resize', () => { if (this.lies && !this.box && !this.carry.spot) this.away(); else if (this.box ? this.ask && this.box.isConnected : this.lies && this.drawn) this.draw(true); });
  }
  get lies() { return this.satchel.open; }
  // The picture is in the bag that lies open, and nobody has borrowed it.
  get home() { return this.lies && this.view?.canvas.parentNode === this.dock; }
  // Get the canvas ready before it is first wanted. Without WebGL to spare, the plain list does the job.
  warm() { if (this.view === undefined) try { this.view = new SackView(); } catch (e) { console.warn(e); this.view = null; } return !!this.view; }

  // `whole` says this is everything the hero has. A question lists only what would do, so then nothing is rearranged.
  show(ask, title, answer, { quiet, whole }) {
    Object.assign(this, { ask, title, answer, whole, count: '' }); this.drawn = null;
    this.box = el('div', 'bag'); this.box.tabIndex = -1; this.box.setAttribute('role', 'dialog'); this.box.setAttribute('aria-label', title || 'Your bag'); this.box.dataset.whole = !!whole; this.ui = el('div'); this.box.append(this.view.canvas, this.ui); this.draw(quiet); this.wanted = null;
    return this.box;
  }
  close() { const mine = this.box && this.view?.canvas.parentNode === this.box; if (mine) this.goes(this.shut ? 0 : WAIT); this.shut = false; if (!mine && !this.home) this.view?.stop(); this.box?.remove(); this.box = null; this.answer = null; this.aside(0); }
  // It is put away, and the game goes on at once. Only the clay is still there, over the game, until it has been pressed back into the bench. wait: what was picked may want it back in a moment (reshow), and then it has never been away. Whoever shuts it (cancel) sees it go at once.
  goes(wait = 0) {
    const { view: v } = this, r = v.canvas.getBoundingClientRect(), g = place(el('div', 'going'), v.canvas.parentNode.getBoundingClientRect()); if (!r.width) { v.stop(); return; } this.going?.remove(); this.going = g; g.append(v.canvas); document.getElementById('dialog').before(g); v.leave(() => { if (this.going === g) this.going = null; g.remove(); }, wait);
  }
  // Somebody has the picture again, or nobody will.
  back() { this.going?.remove(); this.going = null; }
  // How far the clay has to be carried from the bench, in pixels: to where it stands from the sack on it, which it comes out of.
  get far() { const b = (document.querySelector('#kit [data-part=bag]') || { getBoundingClientRect: this.carry.bench }).getBoundingClientRect() || null, d = this.dock.getBoundingClientRect(); return b?.width ? { x: b.left + b.width / 2 - d.left - d.width / 2, y: Math.min(innerHeight - d.bottom, b.bottom - d.bottom) } : null; }

  // ---- lying open beside the game ----
  // Open it there, if that is where the player put it the last time. Says whether it was.
  open() { if (!this.carry.spot) return false; this.satchel.open = true; this.satchel.stale = true; this.carry.front(); this.send(() => this.satchel.look()); return true; }
  away() { const a = this.lies && !this.box ? this.answer : null; if (this.home && !this.box) { this.view.afar = this.far; this.goes(); } this.satchel.open = false; this.carry.drop(); this.dock.hidden = true; this.drawn = this.answer = null; a?.({ picks: null }); }
  // NetHack shows what the hero has, and it is this that shows it: until something is picked, or put off, the letters count.
  choose(ask, answer) { this.fill(ask); this.carry.front(); this.ask = ask; this.answer = answer; this.turn(ask); this.dock.focus({ preventScroll: true }); }
  chosen() { this.answer = null; }
  leave(f) { const a = this.answer; if (!a) { f(); return; } this.then(f); a({ picks: null }); }
  fill(ask) { Object.assign(this.satchel, { open: true, list: ask.items, stale: false }); }
  // After each turn. ask is what NetHack wants to know now: while that is something else, the bag waits. Another sack that was open may have had the picture.
  turn(ask) {
    if (!this.lies || this.box || !this.warm() || document.querySelector('#dialog .bag')) return; const waits = ask.kind !== 'command' && !this.answer, letters = !!this.answer; Object.assign(this.dock.dataset, { waits, letters });
    const now = JSON.stringify(this.satchel.list.map((i) => [i.key, i.text, i.look])); if (now !== this.drawn || this.view.canvas.parentNode !== this.dock) { const still = this.drawn !== null; this.drawn = now; this.draw(still); } for (const b of this.buttons.values()) b.disabled = waits;
  }
  // The bar finds its place a little after the window has changed, and the bag stands above it.
  settle() { if (this.home && !this.held && JSON.stringify(this.carry.room) !== this.within) this.draw(true); }
  // How big it is there, and where its top is: { unit, wide, high, top }, all in pixels.
  size(rows) { const s = this.view.shapeOf(COLS, rows), tall = s.height + s.neck + 0.7, unit = Math.min(matchMedia('(pointer: coarse)').matches ? LIES_TOUCH : LIES, (this.carry.room.high - 16) / tall); return { unit, wide: (s.width + 0.9) * unit, high: tall * unit, top: (s.neck + 0.2) * unit }; }
  // Somebody has taken hold of the big one by its cloth. It is carried away from the eye, and so gets smaller round the hand, pose by pose, and where it is let go it lies.
  lift(e) {
    if (e.button || !e.isPrimary || !this.whole || !roomy() || this.packed.cols !== COLS) return; const v = this.view, s = this.size(this.packed.rows), k = s.unit / v.unit, left = e.clientX + (v.cx - s.wide / k / 2 - e.clientX) * k, top = e.clientY + (v.top - s.top / k - e.clientY) * k, { box } = this; box.style.transformOrigin = `${e.clientX}px ${e.clientY}px`; let n = 0, last = null, timer = 0; const hold = (l, t) => { last = [l, t]; box.style.transform = `translate(${l - left}px, ${t - top}px) scale(${1 + (k - 1) * (calm.matches ? 1 : n / AWAY)})`; }, goes = () => { if (n < AWAY && last && this.box === box) { n++; hold(...last); timer = setTimeout(goes, 1000 / FPS); } };
    this.carry.grab(e, { left, top, w: s.wide, h: s.high }, {
      put: (l, t, back) => { if (back) { clearTimeout(timer); last = null; n = 0; box.style.transform = ''; } else if (!last) { last = [l, t]; goes(); } else hold(l, t); this.aside(back ? this.room : 0); },
      done: () => { const { ask, answer } = this; this.fill(ask); answer({ picks: null }); this.drawn = ''; this.turn({ kind: 'command' }); },
    });
  }
  // What is dragged out of it must not be cut off at its edge: for as long as that takes the picture is as big as the window.
  spread(on) {
    const v = this.view, { unit, cx, top, from, cols, rows } = v; if (on === !!this.wide) return; if (on) { const { innerWidth: w, innerHeight: h } = window; this.wide = { cx, top, from, w: v.w, h: v.h }; v.fit(w, h, cols, rows, false, { unit, cx: cx + from.x, top: top + from.y }); v.from = { x: 0, y: 0 }; v.canvas.style.cssText = `left:${-from.x}px;top:${-from.y}px;right:auto;bottom:auto;width:${w}px;height:${h}px`; return; }
    const o = this.wide; this.wide = null; v.fit(o.w, o.h, cols, rows, false, { unit, cx: o.cx, top: o.top }); v.from = o.from; v.canvas.style.cssText = '';
  }
  reshow() { this.box = el('div', 'bag'); this.box.append(this.view.canvas); this.back(); this.view.stay(); this.view.start(); this.aside(this.room); }
  // While NetHack lists what can be done with something, the sack waits behind.
  behind() { this.box.classList.add('back'); this.box.inert = true; this.view.hover = this.picked; return this.box; }

  draw(still) {
    const v = this.view, lies = !this.box; v.worked = true; v.still = lies; this.back(); if (!lies) v.afar = null; v.canvas.style.cssText = ''; this.wide = null; if (lies) this.lay(still); else {
      const { innerWidth: w, innerHeight: h } = window, small = w <= SMALL, cols = small ? 7 : COLS, p = this.packed = pack(this.ask.items, cols, this.whole ? this.places : new Map(this.places), small ? 5 : 4); v.from = { x: 0, y: 0 };
      v.fit(w, h, cols, p.rows, w >= WIDE); v.show(p, this.hero(), still, this.whole); this.aside(this.room = w >= WIDE ? w - v.cx + (v.shape.width / 2) * v.unit : 0);
    }
    const { packed: p } = this, { cols } = p; this.written();
    this.ui.replaceChildren(); this.buttons = new Map(); this.slots = new Map();
    const s = v.shape; this.cloth = place(el('div', 'cloth'), v.rect('hero', { x: -0.85, y: -s.hero, w: s.width, h: s.height })); if (!lies) this.cloth.onpointerdown = (e) => this.lift(e); this.ui.append(this.cloth);
    for (const id of Object.keys(SLOTS)) { const e = place(el('div', 'slot'), v.rect('hero', slotBox(id, cols))); e.title = SLOTS[id][4]; this.slots.set(id, e); this.ui.append(e); }
    for (const [id, item] of p.worn) this.thing(item, id, v.rect('hero', slotBox(id, cols)));
    for (const l of p.loose) this.thing(l.item, 'sack', v.rect('grid', l), l);
    (lies ? this.dock : this.box).style.setProperty('--unit', `${v.unit}px`); const foot = place(el('div', 'bagfoot'), v.rect('grid', { x: 0, y: p.rows + 0.2, w: cols, h: s.label })); this.label = el('p', 'label'); const row = el('div', 'bagrow');
    for (const o of p.others) { const b = this.button(o.text.replace(/^\((.*)\)$/, '$1'), () => this.pick(o)); row.append(b); }
    if (this.title) row.append(this.button('Never mind', () => this.cancel())); foot.append(this.label, ...(row.firstChild ? [row] : [])); this.ui.append(foot, bow(v, () => (lies ? this.away() : this.cancel()), (on) => { if (on) { this.label.textContent = 'Pull the bow to close it'; paint(this.label, null); } else this.say(); })); this.say();
  }
  // The same, where it lies: in a box of its own, no bigger than it is.
  lay(still) {
    if (!this.answer) this.ask = { kind: 'menu', items: this.satchel.list, how: 'one' }; Object.assign(this, { title: '', whole: true, count: '' }); const { dock, view: v } = this, p = this.packed = pack(this.ask.items, COLS, this.places, 4), s = this.size(p.rows);
    if (!this.lie) { this.lie = el('div'); dock.setAttribute('aria-label', 'Your bag'); } this.ui = this.lie; if (v.canvas.parentNode !== dock) dock.replaceChildren(v.canvas, this.ui); dock.hidden = false; this.within = JSON.stringify(this.carry.room); Object.assign(dock.style, { width: `${s.wide}px`, height: `${s.high}px` }); this.carry.place(s.wide, s.high); const r = dock.getBoundingClientRect(); v.afar = this.far;
    v.from = { x: r.left, y: r.top }; v.fit(Math.round(s.wide), Math.round(s.high), COLS, p.rows, false, { unit: s.unit, cx: s.wide / 2, top: s.top }); v.show(p, this.hero(), still, true);
  }
  // What is written on it is cut into the clay as soon as there is clay for it again. away: it is rubbed out for now.
  written(away) { const { ui } = this; if (away) { this.view.filled = null; ui.className = 'uncut'; } else ui.className = this.view.whenFilled(() => { ui.className = 'cut'; }) ? 'uncut' : ''; }
  button(text, onClick) { const b = el('button', 'btn', text); b.type = 'button'; b.onclick = onClick; return b; }
  say(item) {
    const n = this.packed.worn.size + this.packed.loose.length;
    this.label.textContent = this.count ? `How many: ${this.count}` : item ? item.text : this.title || (n ? `${n} thing${n === 1 ? '' : 's'}. Pick one to use it${this.whole ? ', or drag it' : ''}.` : 'Nothing in here.'); paint(this.label, !this.count && item?.look);
  }

  thing(item, from, r, loose) {
    const b = place(el('button', 'thing'), r); b.type = 'button'; b.setAttribute('aria-label', `${item.key}: ${item.text}`); b.append(paint(el('kbd', '', item.key), item.look)); b.disabled = this.ask.how === 'none';
    const n = /^(\d+) /.exec(item.text)?.[1]; if (n) b.append(el('i', '', n));
    const hot = (on) => { this.view.hover = on ? item.key : null; this.say(on ? item : null); };
    b.onpointerenter = b.onfocus = () => hot(true); b.onpointerleave = b.onblur = () => { if (!this.held) hot(false); };
    let dragged = false; b.onclick = () => { if (!dragged) this.pick(item); dragged = false; };
    other(b, this.menus, () => { if (this.held || this.title || b.disabled) return; b.onpointermove = b.onpointerup = b.onpointercancel = null; dragged = true; this.pick(item); });
    b.onpointerdown = (e) => {
      dragged = false; if (e.button || !this.whole) return; const x0 = e.clientX, y0 = e.clientY, grab = loose && this.view.square('grid', x0, y0); b.setPointerCapture(e.pointerId);
      const move = (m) => {
        if (!dragged && Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return;
        if (!dragged && !this.box) this.spread(true);
        if (!dragged) for (const [cls, ids] of Object.entries({ fits: fits(from, item.thing, this.packed.worn), taken: taken(from, item.thing, this.packed.worn) })) for (const id of ids) this.slots.get(id).classList.add(cls);
        dragged = this.held = true; b.classList.add('held'); this.view.carry(item.key, m.clientX, m.clientY);
        const to = this.over(m.clientX, m.clientY); for (const [id, e2] of this.slots) e2.classList.toggle('over', id === to); (this.box || this.dock).classList.toggle('out', to === 'out');
        const first = this.slots.get(to)?.classList.contains('taken') && inTheWay(to, this.packed.worn).map((id) => this.packed.worn.get(id).text.replace(/ \([^()]*\)$/, '')).join(' and ');
        this.label.textContent = to === 'out' ? 'Let go to drop it' : first ? `Let go to swap. First off: ${first}` : item.text;
      };
      const stop = (m) => {
        b.onpointermove = b.onpointerup = b.onpointercancel = null; this.view.carry(null); this.held = false; b.classList.remove('held'); (this.box || this.dock).classList.remove('out'); for (const e2 of this.slots.values()) e2.classList.remove('over', 'fits', 'taken');
        if (dragged && m.type === 'pointerup') this.drop(item, from, m.clientX, m.clientY, loose, grab); else if (dragged) this.say(); if (this.wide) this.spread(false);
      };
      b.onpointermove = move; b.onpointerup = b.onpointercancel = stop;
    };
    this.buttons.set(item.key, b); this.ui.append(b);
  }
  over(px, py) {
    const inside = (e) => { const r = e.getBoundingClientRect(); return px >= r.left && px < r.right && py >= r.top && py < r.bottom; };
    if (!inside(this.cloth)) return 'out'; for (const [id, e] of this.slots) if (inside(e)) return id;
    const a = this.view.square('hero', px, py); return a.y >= 0 && a.y < HERO_ROWS && a.x >= 0 && a.x < this.packed.cols ? 'hero' : 'sack';
  }
  drop(item, from, px, py, loose, grab) {
    const to = this.over(px, py);
    if (to === 'sack' && loose) {     // only a tidy-up: NetHack need not know
      const at = this.view.square('grid', px, py), x = Math.max(0, Math.min(this.packed.cols - loose.w, Math.round(loose.x + at.x - grab.x))), y = Math.max(0, Math.round(loose.y + at.y - grab.y));
      if (y + loose.h <= this.packed.rows) { this.places.delete(item.key); this.places.set(item.key, { x, y }); } this.draw(true); this.buttons.get(item.key)?.focus({ preventScroll: true }); return;
    }
    const swap = swapFor(from, to, item, this.packed.worn), first = swap?.next(this.packed); if (first) { this.pick(first.item, first.keys, first.hand); this.swap = swap; return; }
    const keys = intent(from, to, item.thing), hand = handFor(to, item.thing); if (!keys || (hand && this.packed.worn.has(to))) return;      // NetHack would put it on the other hand
    if (to === 'sack') { const at = this.view.square('grid', px, py), [w, h] = sizeOf(item.thing), at0 = (v, size, most) => Math.max(0, Math.min(most - size, Math.round(v - size / 2))); this.places.set(item.key, { x: at0(at.x, w, this.packed.cols), y: at0(at.y, h, this.packed.rows) }); }
    this.pick(item, keys, hand);
  }
  // Halfway through a swap, the next thing to do is picked before the sack is even drawn. Says whether it was.
  swapping(ask, answer) {
    const swap = this.swap, p = swap && pack(ask.items, 10), next = swap?.next(p); if (!next) { this.swap = null; return false; }
    Object.assign(this, { ask, answer, title: '', count: '' }); this.pick(next.item, next.keys, next.hand); this.swap = swap; return true;
  }
  pick(item, keys = null, hand = null) {
    this.swap = null; const wanted = this.title ? null : { keys, item, hand }; this.hp = this.health(); this.picked = item.key; const r = this.buttons?.get(item.key)?.getBoundingClientRect(); this.spot = r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; if (keys) this.view.cheer();
    const a = this.answer, lies = !this.box && this.lies; if (lies && !a) { this.send(() => { this.wanted = wanted; return this.satchel.pick(item.key); }); return; }
    this.wanted = wanted; if (lies) { this.answer = null; this.satchel.stale = true; } a({ picks: [{ index: item.index, count: this.count ? +this.count : -1 }] });
  }
  cancel() { this.shut = true; this.answer?.({ picks: null }); this.shut = false; }

  key(k) {
    const it = this.ask.items.find((i) => i.key === k); if (it && this.ask.how !== 'none') this.pick(it);
    else if (/\d/.test(k) && this.ask.how !== 'none' && this.title) { this.count += k; this.say(); } else if (/^[\x1b\r ]$/.test(k)) { if (this.box) this.cancel(); else this.away(); }
    return true;
  }
  arrow(name) { return arrows(this.ui, name); }
}
