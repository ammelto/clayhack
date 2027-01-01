// The spell book: every spell the hero knows, in a clay book at the side of the dungeon. Casting (Z) opens it in place of NetHack's menu of spells,
// and then a letter or a click picks from that menu. After that it stays where it is while the hero goes about, and a click casts, until it is shut.
// game/spells.js does the asking; view/spellbook.js draws it. Everything is a plain button on top of the picture.
import { Carry } from './carry.js';
import { arrows } from './focus.js';
import { paint } from './paint.js';
import { asksWay } from './controls/schemes.js';
import { bookShape, clearOf, colsFor, rowsFor, trouble } from '../game/spells.js';
import { BookView } from '../view/spellbook.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; };
const cased = (s) => s[0].toUpperCase() + s.slice(1), WIDE = 272, SMALL = 700, HALF = 30;      // HALF: how far the hero reaches to the side, in pixels

export class SpellBook {
  // dock is where it goes; spells is what is in it (game/spells.js); power() is how much the hero has; cast(name) casts one while NetHack waits for a
  // command; then(f) does something as soon as it does; press(key) is a key of NetHack's; room() is what it has to keep clear of: { top, bottom, and left or right }; opened() hears of it. bench(): see carry.js.
  constructor({ dock, spells, power, cast, then, press, room, opened, bench }) { Object.assign(this, { dock, spells, power, cast, then, press, room, opened }); this.choice = null; this.carry = new Carry({ dock, name: 'book', bench, away: () => this.close() }); this.ui = el('div'); addEventListener('resize', () => this.settle()); }
  // The window, or what is round the book, may have changed size (the buttons grow when they show other keys). It moves only if it has to.
  settle() { if (this.spells.open && JSON.stringify([innerWidth, innerHeight, this.room()]) !== this.spot) this.draw(); }
  // Without WebGL to spare NetHack's menu is shown as a list, like any other.
  warm() { if (this.view === undefined) try { this.view = new BookView(); BookView.warm(); this.dock.append(this.view.canvas, this.ui); } catch (e) { console.warn(e); this.view = null; } return !!this.view; }

  // NetHack asks which spell. answer(a) tells it.
  choose(ask, answer) { this.choice = { ask, answer }; this.open(); this.dock.focus({ preventScroll: true }); }
  open() { const fresh = !this.spells.open; this.spells.open = true; this.dock.hidden = false; this.view.start(); if (fresh) { this.home = !this.carry.spot; this.carry.front(); this.opened?.(); } this.draw(fresh); }
  // No longer choosing: something was picked, or it was put off.
  chosen() { this.choice = null; if (this.spells.open) this.letters(); }
  close() { this.spells.open = false; this.dock.hidden = true; this.view?.stop(); this.point(null); const c = this.choice; c?.answer({ picks: null }); }
  // The player does something else instead. The book stays open.
  leave(f) { const c = this.choice; if (!c) { f(); return; } this.then(f); c.answer({ picks: null }); }

  // After each turn. ask is what NetHack wants to know now: while that is something else, the book waits.
  turn(ask) {
    if (!this.spells.open || !this.view) return; const waits = ask.kind !== 'command' && !this.choice; if (waits !== this.waits) { this.waits = waits; this.dock.dataset.waits = waits; for (const b of this.buttons.values()) b.disabled = waits; this.way = asksWay(ask); this.tell(); }
    if (this.sign() !== this.drawn) this.draw();
  }
  sign() { const p = this.power(); return JSON.stringify(this.spells.list.map((s) => [s.name, s.key, s.fail, s.kept, trouble(s, p), s.look])); }

  draw(fresh = false) {
    const list = this.spells.list, p = this.power(), v = this.view, cols = colsFor(list.length), rows = rowsFor(list.length, cols), s = bookShape(cols, rows), room = this.room(), { top, bottom, left, right = 0 } = room, small = innerWidth <= SMALL;
    const wide = small ? Math.min(206, innerWidth - right - 8) : WIDE, mid = small && innerWidth - right - wide < innerWidth / 2 + HALF ? clearOf((wide / s.width) * s.height, { tall: innerHeight, top, bottom }) : { high: innerHeight - top - bottom, bottom };      // mid: the hero is in the way
    const unit = Math.min(wide / s.width, Math.max(150, mid.high) / s.height); this.drawn = this.sign(); this.spot = JSON.stringify([innerWidth, innerHeight, room]);
    if (cols !== v.cols || rows !== v.rows || unit !== v.unit) v.fit(cols, rows, unit); const d = this.dock.style; d.setProperty('--letter', `${Math.round(Math.max(9, Math.min(12, unit * 0.24)))}px`); d.width = `${s.width * unit}px`; d.height = `${s.height * unit}px`; if (!this.carry.place(s.width * unit, s.height * unit)) { d.top = mid.top == null ? 'auto' : `${mid.top}px`; d.left = left == null ? 'auto' : `${left}px`; d.right = left == null ? `${right}px` : 'auto'; d.bottom = mid.top == null ? `${bottom}px` : 'auto'; }
    v.show(list.map((x) => ({ name: x.name, school: x.school, dull: !!trouble(x, p) })), fresh);
    const was = this.ui.contains(document.activeElement) && document.activeElement.dataset.spell; this.buttons = new Map(); this.ui.replaceChildren(); const cloth = el('div', 'page'); this.ui.append(cloth);
    list.forEach((x, i) => {
      const b = place(el('button', 'spell'), v.rect(v.cell(i))), no = trouble(x, p); b.type = 'button'; b.dataset.spell = x.name; b.disabled = !!this.waits; b.setAttribute('aria-label', `${cased(x.name)}. ${this.about(x).join('. ')}${no ? `. ${no}` : ''}`); b.append(paint(el('kbd', '', x.key), x.look));
      b.onpointerenter = b.onfocus = () => this.point(x.name); b.onpointerleave = b.onblur = () => { v.push(null); this.point(null); };
      b.onpointerdown = (e) => { if (!e.button) v.push(x.name); }; b.onpointerup = b.onpointercancel = () => v.push(null); b.onclick = () => this.pick(x.name); this.buttons.set(x.name, b); this.ui.append(b);
    });
    const shut = place(el('button', 'shut'), v.rect(v.shut())); shut.type = 'button'; shut.title = 'Shut the book'; shut.setAttribute('aria-label', 'Shut the spell book'); shut.onclick = () => this.close(); this.ui.append(shut);
    this.letters(); if (was) (this.buttons.get(was) || this.dock).focus({ preventScroll: true });
  }
  letters() { this.dock.dataset.letters = !!this.choice; this.tell(); }      // the letters mean something only while NetHack asks
  about(s) { return [`Level ${s.level} ${s.school}`, `${s.cost} power, fails ${s.fail}%`, s.kept ? `${s.kept} remembered` : 'Forgotten']; }
  point(name) { this.on = name; this.view?.point(name); if (this.spells.open) this.tell(); }
  tell() {
    const s = this.spells.list.find((x) => x.name === this.on), p = this.power(); if (!s || this.waits) { this.view.say(this.waits ? (this.way ? [{ text: 'Which way?' }] : []) : [{ text: this.choice ? 'Cast which one?' : 'Click one to cast it' }]); return; }
    const [what, cost, kept] = this.about(s), no = trouble(s, p); this.view.say([{ text: cased(s.name), head: true }, { text: what }, { text: cost }, { text: no || kept }]);
  }

  pick(name) {
    const s = this.spells.list.find((x) => x.name === name), c = this.choice; if (!s || this.waits) return; if (!trouble(s, this.power())) this.view.cheer(name);
    if (c) { const it = c.ask.items.find((i) => i.index === s.index); if (it) { c.answer({ picks: [{ index: it.index, count: -1 }] }); return; } } this.cast(name);
  }
  // While NetHack asks: a key of its own. Any that is no spell is for something else, and the book gets out of the way.
  key(k) { const s = this.spells.list.find((x) => x.key === k); if (s) this.pick(s.name); else if (k === '\x1b' || k === 'Z') this.close(); else this.leave(() => this.press(k)); return true; }
  // The same, as the page hears it. Returns true if the key was for the book.
  arrow(name, e) {
    if (e?.ctrlKey || e?.metaKey || e?.altKey) return false; if (name === 'Escape') { this.close(); return true; }
    if (name.length === 1 && (name === 'Z' || this.spells.list.some((x) => x.key === name))) { if (!e?.repeat) this.key(name); return true; }
    return arrows(this.ui, name);
  }
}
