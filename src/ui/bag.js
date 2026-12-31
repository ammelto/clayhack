// The Bag: NetHack's inventory menu, shown as a clay sack. Clicking a thing picks it from that menu, and NetHack
// answers with its own list of what can be done with it. Dragging picks from both lists at once.
import { arrows } from './focus.js';
import { hot } from './hot.js';
import { paint } from './paint.js';
import { other } from './controls/pointer.js';
import { HERO_ROWS, SLOTS, fits, handFor, inTheWay, intent, pack, sizeOf, slotBox, swapFor, taken } from '../game/pack.js';
import { SackView } from '../view/sack.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; };
const SMALL = 700, WIDE = 900;
// The bow that a sack is tied with: pull it, and the sack is closed. v: the picture of the sack. over(on): somebody points at it.
export function bow(v, pull, over = () => {}) {
  const u = v.unit, b = place(el('button', 'bow'), { left: v.cx - 1.05 * u, top: v.top - 1.35 * u, width: 2.1 * u, height: 1.5 * u }); b.type = 'button'; b.setAttribute('aria-label', 'Close it'); b.onclick = pull; b.onpointerenter = b.onfocus = () => over(true); b.onpointerleave = b.onblur = () => over(false); return b;
}

export class Bag {
  // hero() is who to draw; health() is how they are; aside(px) asks the dungeon to make room on the right.
  // menus() says whether a right-click asks what can be done with a thing, as it does on the map.
  constructor({ hero, health, aside, menus = () => false }) { this.menus = menus; this.hero = hero; this.health = health; this.aside = aside; this.places = new Map(); this.box = null; addEventListener('resize', () => { if (this.ask && this.box?.isConnected) this.draw(true); }); }
  // Get the canvas ready before it is first wanted. Without WebGL to spare, the plain list does the job.
  warm() { if (this.view === undefined) try { this.view = new SackView(); } catch (e) { console.warn(e); this.view = null; } return !!this.view; }

  // `whole` says this is everything the hero has. A question lists only what would do, so then nothing is rearranged.
  show(ask, title, answer, { quiet, whole }) {
    Object.assign(this, { ask, title, answer, whole, count: '' });
    this.box = el('div', 'bag'); this.box.tabIndex = -1; this.box.setAttribute('role', 'dialog'); this.box.setAttribute('aria-label', title || 'Your bag'); this.ui = el('div'); this.box.append(this.view.canvas, this.ui); this.draw(quiet); this.wanted = null;
    return this.box;
  }
  close() { this.view?.stop(); this.box?.remove(); this.box = null; this.aside(0); }
  reshow() { this.box = el('div', 'bag'); this.box.append(this.view.canvas); this.view.start(); this.aside(this.room); }
  // While NetHack lists what can be done with something, the sack waits behind.
  behind() { this.box.classList.add('back'); this.box.inert = true; this.view.hover = this.picked; return this.box; }

  draw(still) {
    const { innerWidth: w, innerHeight: h } = window, small = w <= SMALL, cols = small ? 7 : 10, p = this.packed = pack(this.ask.items, cols, this.whole ? this.places : new Map(this.places), small ? 5 : 4), v = this.view;
    v.fit(w, h, cols, p.rows, w >= WIDE); v.show(p, this.hero(), still, this.whole); this.aside(this.room = w >= WIDE ? w - v.cx + (v.shape.width / 2) * v.unit : 0);
    this.ui.replaceChildren(); this.buttons = new Map(); this.slots = new Map();
    const s = v.shape; this.cloth = place(el('div', 'cloth'), v.rect('hero', { x: -0.85, y: -s.hero, w: s.width, h: s.height })); this.ui.append(this.cloth);
    for (const id of Object.keys(SLOTS)) { const e = place(el('div', 'slot'), v.rect('hero', slotBox(id, cols))); e.title = SLOTS[id][4]; this.slots.set(id, e); this.ui.append(e); }
    for (const [id, item] of p.worn) this.thing(item, id, v.rect('hero', slotBox(id, cols)));
    for (const l of p.loose) this.thing(l.item, 'sack', v.rect('grid', l), l);
    const foot = place(el('div', 'bagfoot'), v.rect('grid', { x: 0, y: p.rows + 0.2, w: cols, h: s.label })); this.label = el('p', 'label'); const row = el('div', 'bagrow');
    for (const o of p.others) { const b = this.button(o.text.replace(/^\((.*)\)$/, '$1'), () => this.pick(o), o.key); row.append(b); }
    if (this.title) row.append(this.button('Never mind', () => this.cancel(), '\x1b')); foot.append(this.label, ...(row.firstChild ? [row] : [])); this.ui.append(foot, bow(v, () => this.cancel(), (on) => { if (on) { this.label.textContent = 'Pull the bow to close it'; paint(this.label, null); } else this.say(); })); this.say();
  }
  button(text, onClick, key) { const b = el('button', 'btn', text); b.type = 'button'; b.onclick = onClick; return hot(b, key); }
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
    other(b, this.menus, () => { if (this.held || this.title) return; b.onpointermove = b.onpointerup = b.onpointercancel = null; dragged = true; this.pick(item); });
    b.onpointerdown = (e) => {
      dragged = false; if (e.button || !this.whole) return; const x0 = e.clientX, y0 = e.clientY, grab = loose && this.view.square('grid', x0, y0); b.setPointerCapture(e.pointerId);
      const move = (m) => {
        if (!dragged && Math.hypot(m.clientX - x0, m.clientY - y0) < 7) return;
        if (!dragged) for (const [cls, ids] of Object.entries({ fits: fits(from, item.thing, this.packed.worn), taken: taken(from, item.thing, this.packed.worn) })) for (const id of ids) this.slots.get(id).classList.add(cls);
        dragged = this.held = true; b.classList.add('held'); this.view.carry(item.key, m.clientX, m.clientY);
        const to = this.over(m.clientX, m.clientY); for (const [id, e2] of this.slots) e2.classList.toggle('over', id === to); this.box.classList.toggle('out', to === 'out');
        const first = this.slots.get(to)?.classList.contains('taken') && inTheWay(to, this.packed.worn).map((id) => this.packed.worn.get(id).text.replace(/ \([^()]*\)$/, '')).join(' and ');
        this.label.textContent = to === 'out' ? 'Let go to drop it' : first ? `Let go to swap. First off: ${first}` : item.text;
      };
      const stop = (m) => {
        b.onpointermove = b.onpointerup = b.onpointercancel = null; this.view.carry(null); this.held = false; b.classList.remove('held'); this.box?.classList.remove('out'); for (const e2 of this.slots.values()) e2.classList.remove('over', 'fits', 'taken');
        if (dragged && m.type === 'pointerup') this.drop(item, from, m.clientX, m.clientY, loose, grab);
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
    this.swap = null; this.wanted = this.title ? null : { keys, item, hand }; this.hp = this.health(); this.picked = item.key; const r = this.buttons?.get(item.key)?.getBoundingClientRect(); this.spot = r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; if (keys) this.view.cheer();
    this.answer({ picks: [{ index: item.index, count: this.count ? +this.count : -1 }] });
  }
  cancel() { this.answer({ picks: null }); }

  key(k) {
    const it = this.ask.items.find((i) => i.key === k); if (it && this.ask.how !== 'none') this.pick(it);
    else if (/\d/.test(k) && this.ask.how !== 'none' && this.title) { this.count += k; this.say(); } else if (/^[\x1b\r ]$/.test(k)) this.cancel();
    return true;
  }
  arrow(name) { return arrows(this.ui, name); }
}
