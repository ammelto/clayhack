// What stays open while the hero goes about (the spell book, the belt, the bag) can be carried to wherever it is least in the way. It is taken hold of anywhere, a button on it included: a press that does not move is
// still a press. Where it was put down is kept, for the next time and the next game. Let go over the bench it came from it is put away, and opens where it always did after that.
import { settings } from '../settings.js';

const SURE = 6, EDGE = 8;      // SURE: how many pixels until it is being carried, and not pressed. EDGE: what stays clear of it at the edges of the window
// On a phone there is no room to put anything aside: there they are drawers (drawer.js).
export const roomy = () => innerWidth > 700 && innerHeight > 500;

// Where it was put down is kept as a share of the room there was, so that what stood in a corner stands in that corner of any window. all: { wide, high } of that room.
const share = (at, size, all) => Math.max(0, Math.min(1, (at - EDGE) / Math.max(1, all - size - EDGE * 2)));
export const spotOf = (left, top, w, h, all) => ({ x: share(left, w, all.wide), y: share(top, h, all.high) });
export const placeAt = ({ x, y }, w, h, all) => ({ left: Math.round(EDGE + x * Math.max(0, all.wide - w - EDGE * 2)), top: Math.round(EDGE + y * Math.max(0, all.high - h - EDGE * 2)) });

// Whether a box lies right over somebody, and not just over the tip of a hat: over any of the middle half of them.
export const hides = (box, who) => { const w = (who.right - who.left) / 4, h = (who.bottom - who.top) / 4; return box.left < who.right - w && box.right > who.left + w && box.top < who.bottom - h && box.bottom > who.top + h; };

let highest = 1;
export class Carry {
  // dock: what is carried. name: what its place is kept under. bench(): the box of the bench on the screen, or null. but: what in it is for something else. away() puts it away, moved() hears that it lies somewhere else now, near(on) that it is held over the bench, where it would be put away, or no longer.
  constructor({ dock, name, bench, but = null, away, moved = () => {}, near = () => {} }) {
    Object.assign(this, { dock, name, bench, but, away, moved, near }); this.held = null;
    dock.addEventListener('pointerdown', (e) => { this.front(); if (e.button || !e.isPrimary || !roomy() || (but && e.target.closest(but))) return; const r = dock.getBoundingClientRect(); this.grab(e, { left: r.left, top: r.top, w: r.width, h: r.height }); });
    // What was carried was not pressed.
    dock.addEventListener('click', (e) => { if (!this.just) return; this.just = false; e.stopPropagation(); e.preventDefault(); }, true);
  }
  get spot() { const s = settings.get('spots')?.[this.name]; return s && roomy() ? s : null; }
  set spot(s) { const { [this.name]: _, ...rest } = settings.get('spots') || {}; settings.set('spots', s ? { ...rest, [this.name]: s } : rest); }
  // What there is to put things down in: all of the window above the bench.
  get room() { const b = this.bench(); return { wide: innerWidth, high: b ? b.top : innerHeight }; }
  // Put it where it belongs, if the player has said where that is. It is w by h pixels.
  place(w, h) { if (this.held?.on) return true; const s = this.spot; if (!s) return false; const at = placeAt(s, w, h, this.room); this.put(at.left, at.top); return true; }
  put(left, top) { Object.assign(this.dock.style, { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto' }); }
  front() { if (+this.dock.style.zIndex !== highest) this.dock.style.zIndex = ++highest; }

  // e: the press it begins with. from: where it is, { left, top, w, h }. by: how it is moved about, put(left, top), and what comes of it, done(), if that is not just the dock that moves.
  grab(e, from, by = {}) {
    this.drop(); this.just = false; const put = by.put || ((l, t) => this.put(l, t)), h = this.held = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, left: from.left, top: from.top }, move = (m) => {
      if (m.pointerId !== h.id) return; const dx = m.clientX - h.x, dy = m.clientY - h.y; if (!h.on) { if (Math.hypot(dx, dy) < SURE) return; h.on = true; this.dock.dataset.carried = true; }
      h.left = Math.max(40 - from.w, Math.min(innerWidth - 40, from.left + dx)); h.top = Math.max(0, Math.min(innerHeight - 40, from.top + dy)); put(h.left, h.top); const home = this.over(m); if (home !== !!h.home) { h.home = home; this.near(home); } this.dock.dataset.home = home;
    }, stop = (m) => {
      if (m.pointerId !== h.id) return; const on = h.on; this.drop(); if (!on) return; this.just = m.type === 'pointerup'; setTimeout(() => { this.just = false; }, 60);
      if (m.type !== 'pointerup') { put(from.left, from.top, true); if (!by.put) this.moved(); return; } if (this.over(m)) { this.spot = null; this.away(); return; }
      this.spot = spotOf(h.left, h.top, from.w, from.h, this.room); if (by.done) { by.done(); return; } this.place(from.w, from.h); this.moved();
    };
    h.off = () => { removeEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel']) removeEventListener(t, stop); }; addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, stop);
  }
  drop() { if (this.held?.home) this.near(false); this.held?.off(); this.held = null; delete this.dock.dataset.carried; delete this.dock.dataset.home; }
  over({ clientX: x, clientY: y }) { const b = this.bench(); return !!b && x >= b.left && x < b.right && y >= b.top; }
}
