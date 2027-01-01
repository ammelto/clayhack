// The belt: what is readied, in its quiver, and everything else the hero could shoot or throw, at the side of the dungeon. The Fire button opens it, and
// so does #fire (f) when nothing is readied: then a letter or a click answers NetHack. After that it stays while the hero goes about, and a click fires,
// until it is shut. The pouch at the end holds everything else (ui/pouch.js). game/belt.js does the asking; view/belt.js draws it. Everything is a plain button on top of the picture.
import { Carry } from './carry.js';
import { arrows } from './focus.js';
import { paint } from './paint.js';
import { asksWay } from './controls/schemes.js';
import { about, clearRow, FIRST, fit, fitRow, isChoice, plain, rolledUp, slideOf, useless } from '../game/belt.js';
import { settings } from '../settings.js';
import { fold } from '../view/plaque.js';
import { BeltView } from '../view/belt.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; };
const MOST = 53, SMALL = 33, TAP = 32, ELSE = 'else', QUIVER = 'quiver', BUCKLE = 'buckle', ALONE = 36, ALONE_SMALL = 29;
// how many pixels a square is at most: as in the spell book, and on a phone. And the same when it is rolled up

export class BeltPanel {
  // dock is where it goes; belt is what is on it (game/belt.js); shots() is what there is to fire now; send(answer) answers NetHack while it waits for a
  // command; then(f) does something as soon as it does; room() is where it may be: { top, bottom, width, and left or right }, `slides` when it is to be one row, `over` how far down it begins when that has to go above the hero, and `fades` when that does not reach the edge of the screen; opened() hears of it.
  constructor({ dock, belt, shots, send, then, room, opened, bench }) { Object.assign(this, { dock, belt, shots, send, then, room, opened }); this.choice = null; this.carry = new Carry({ dock, name: 'belt', bench, but: '.rail', away: () => this.close() }); this.ui = el('div'); this.buttons = new Map(); addEventListener('resize', () => this.settle()); }
  settle() { if (this.belt.open && JSON.stringify([innerWidth, innerHeight, this.room()]) !== this.spot) this.draw(); }
  // Without WebGL to spare NetHack's questions are shown like any other.
  warm() { if (this.view === undefined) try { this.view = new BeltView(); BeltView.warm(); this.dock.append(this.view.canvas, this.ui); } catch (e) { console.warn(e); this.view = null; } return !!this.view; }

  // NetHack asks what to fire. answer(a) tells it. It is of no use when there is nothing on the belt.
  takes(ask) { return isChoice(ask) && this.shots().length > 0 && this.warm(); }
  choose(ask, answer) { this.choice = { ask, answer }; this.show(); this.dock.focus({ preventScroll: true }); }
  show() { const fresh = !this.belt.open; this.belt.open = true; this.belt.list = this.shots(); this.dock.hidden = false; this.view.start(); if (fresh) { this.waits = false; this.dock.dataset.waits = false; this.carry.front(); this.opened?.(); } this.draw(fresh); }
  chosen() { this.choice = null; if (this.belt.open) this.letters(); }
  close() { this.belt.open = false; this.dock.hidden = true; this.view?.stop(); this.on = null; const c = this.choice; c?.answer({ key: '\x1b' }); }
  // The player does something else instead. The belt stays open.
  leave(f) { const c = this.choice; if (!c) { f(); return; } this.then(f); c.answer({ key: '\x1b' }); }

  // After each turn. ask is what NetHack wants to know now: while that is something else, the belt waits.
  turn(ask) {
    if (!this.belt.open || !this.view) return; const waits = ask.kind !== 'command' && !this.choice, way = asksWay(ask);
    if (waits !== this.waits || way !== this.way) { this.waits = waits; this.way = way; this.dock.dataset.waits = waits; for (const b of this.buttons.values()) b.disabled = waits; this.tell(); } if (this.sign() !== this.drawn) this.draw();
  }
  sign() { return JSON.stringify([this.rolled, this.belt.list]); }
  // Only the quiver is out. When NetHack asks what to fire all of it has to be, for as long as that takes.
  get rolled() { return !!settings.get('rolled') && !this.choice; }
  roll(up) { settings.set('rolled', up); this.draw(true); }

  draw(fresh = false) {
    const { rolled } = this, { readied } = this.belt, rest = rolled ? [] : this.belt.rest, v = this.view, room = this.room(), n = rest.length + 1, space = { width: room.width, height: Math.max(120, innerHeight - room.top - room.bottom) }, s = rolled ? rolledUp(space, room.slides ? ALONE_SMALL : ALONE) : room.over != null ? clearRow(n, { ...room, tall: innerHeight }, SMALL) : (room.slides ? fitRow : fit)(n, space, room.slides ? SMALL : MOST), over = s.over ?? null; this.drawn = this.sign(); this.spot = JSON.stringify([innerWidth, innerHeight, room]);
    if (!v.shape || ['cols', 'rows', 'unit', 'long', 'middle', 'slides', 'rolled'].some((k) => v.shape[k] !== s[k])) v.fit(s); const d = this.dock.style; this.dock.dataset.fades = !!(room.fades && s.slides); d.setProperty('--letter', `${Math.round(Math.max(9, Math.min(12, s.unit * 0.24)))}px`); Object.assign(d, { width: `${s.width * s.unit}px`, height: `${s.height * s.unit}px` }); if (!this.carry.place(s.width * s.unit, s.height * s.unit)) Object.assign(d, { top: over == null ? 'auto' : `${over}px`, bottom: over == null ? `${room.bottom}px` : 'auto', left: room.left == null ? 'auto' : `${room.left}px`, right: room.left == null ? `${room.right}px` : 'auto' });
    v.show(readied, rest.map((x) => ({ key: x.key, thing: x.thing, count: x.count, dull: useless(x) })), fresh); const now = document.activeElement, was = this.ui.contains(now) && now.dataset.shot; const from = fresh ? 0 : this.rail?.scrollLeft || 0; this.buttons = new Map(); this.ui.replaceChildren(); this.rail = s.slides ? this.sliding(s, n) : null;
    const wider = (r) => { const x = Math.max(0, TAP - r.width) / 2, y = Math.max(0, TAP - r.height) / 2; return { left: r.left - x, top: r.top - y, width: r.width + x * 2, height: r.height + y * 2 }; }, add = (id, at, label, key) => {
      const b = place(el('button', 'shot'), id === BUCKLE ? wider(v.rect(at)) : v.rect(at)); b.type = 'button'; b.dataset.shot = id; b.disabled = !!this.waits; b.setAttribute('aria-label', label); if (key) b.append(paint(el('kbd', '', key))); if (rolled || id === BUCKLE) b.title = label;
      b.onpointerenter = b.onfocus = () => this.point(id); b.onpointerleave = b.onblur = () => { v.push(null); this.point(null); }; b.onpointerdown = (e) => { if (!e.button) v.push(id); }; b.onpointerup = b.onpointercancel = () => v.push(null); b.onclick = () => this.pick(id); this.buttons.set(id, b);
      if (this.rail && id !== QUIVER && id !== BUCKLE) { b.style.left = `${parseFloat(b.style.left) - this.rail.offsetLeft}px`; b.style.top = `${parseFloat(b.style.top) - this.rail.offsetTop}px`; this.rail.append(b); } else this.ui.append(b);
    };
    if (readied) add(QUIVER, v.quiver(), `${plain(readied.text)}. ${about(readied)}`, readied.key); rest.forEach((x, i) => add(x.key, v.cell(i), `${plain(x.text)}. ${about(x)}`, x.key)); if (!rolled) add(ELSE, v.cell(rest.length), 'Everything else. Open the pouch'); else if (!readied) add(QUIVER, v.quiver(), 'Nothing readied. Roll the belt out'); add(BUCKLE, v.buckle(), settings.get('rolled') ? 'Roll the belt out' : 'Roll the belt up, to the quiver alone');
    if (this.rail) this.rail.scrollLeft = from; v.slide(this.rail ? this.rail.scrollLeft / s.unit : 0);
    const shut = place(el('button', 'shut'), wider(v.rect(v.shut()))); shut.type = 'button'; shut.title = 'Put the belt away'; shut.setAttribute('aria-label', 'Put the belt away'); shut.onclick = () => this.close(); this.ui.append(shut);
    if (this.on && !this.buttons.has(this.on)) this.on = null; this.letters(); if (was) (this.buttons.get(was) || this.dock).focus({ preventScroll: true });
  }
  // The part of the strap that slides: the page scrolls it, so it goes the way everything else does under a finger. A mouse can drag it, or use the wheel.
  sliding(s, n) {
    const { left, top, height } = this.view.rect({ x: FIRST - 0.64, y: -0.7, w: 0, h: 3.4 }), rail = place(el('div', 'rail'), { left, top, width: s.width * s.unit - left, height }), end = el('i'); end.style.width = `${rail.offsetWidth}px`; this.ui.append(rail);
    end.style.width = `${rail.clientWidth + slideOf(n, s) * s.unit}px`; rail.append(end); let held = null, moved = false;
    rail.onscroll = () => { if (this.rail === rail) this.view.slide(rail.scrollLeft / s.unit); }; rail.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); rail.scrollLeft += e.deltaY; } }, { passive: false });
    rail.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse' && !e.button) held = { x: e.clientX, from: rail.scrollLeft }; });
    rail.addEventListener('pointermove', (e) => { if (!held) return; if (!(e.buttons & 1)) { held = null; return; } const d = e.clientX - held.x; if (!moved && Math.abs(d) > 5) { moved = true; rail.dataset.held = true; this.view.push(null); } if (moved) rail.scrollLeft = held.from - d; });
    for (const t of ['pointerup', 'pointerleave']) rail.addEventListener(t, () => { held = null; delete rail.dataset.held; }); rail.addEventListener('click', (e) => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true); return rail;
  }
  letters() { this.dock.dataset.letters = !!this.choice; this.tell(); }      // the letters mean something only while NetHack asks
  shot(id) { return id === QUIVER ? this.belt.readied : this.belt.rest.find((s) => s.key === id) || null; }
  point(id) { this.on = id; this.view?.point(id); if (this.belt.open) this.tell(); }
  tell() {
    const say = (head, ...more) => this.view.say([...fold(head, 34).slice(0, 2).map((l) => ({ ...l, head: true })), ...more.map((text) => ({ text }))]); if (this.waits) { if (this.way) say('Which way?'); else this.view.say([]); return; }
    if (this.on === ELSE) { say('Everything else', 'Open the pouch'); return; } const s = this.shot(this.on) || (!this.choice && this.belt.readied); if (s) say(plain(s.text), about(s)); else if (this.choice) say('Fire which one?'); else if (this.belt.list.length) say('Nothing readied', 'Click one to fire it'); else say('Nothing to fire');
  }

  pick(id) {
    if (this.waits) return; if (id === BUCKLE) { this.roll(!settings.get('rolled')); return; } const s = this.shot(id), c = this.choice; if (!s && id === QUIVER && this.rolled) { this.roll(false); return; } if (!s && id !== ELSE) return; this.bring(id); if (s) this.view.cheer(id);
    if (c) { if (s) c.answer({ key: s.key }); else this.leave(() => this.pick(ELSE)); return; } this.send(() => (s ? this.belt.fire(this.belt.list.find((x) => x.key === s.key) || s) : this.belt.other()));
  }
  // While NetHack asks, every key is an answer: other things in the pack have letters too, and ? lists them all.
  bring(id) { const b = this.buttons.get(id), r = this.rail; if (!r || b?.parentNode !== r) return; const over = b.offsetLeft + b.offsetWidth - r.scrollLeft - r.clientWidth; if (b.offsetLeft < r.scrollLeft) r.scrollLeft = b.offsetLeft; else if (over > 0) r.scrollLeft += over; }
  key(k) { if (k === '\x1b') this.close(); else { const s = this.belt.list.find((x) => x.key === k); if (s) this.pick(s.readied ? QUIVER : k); else this.choice?.answer({ key: k }); } return true; }
  arrow(name, e) { if (e?.ctrlKey || e?.metaKey || e?.altKey) return false; return arrows(this.ui, name); }
}
