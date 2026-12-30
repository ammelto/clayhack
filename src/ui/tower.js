// The map: a small slab of this level in the corner, which opens into the tower: the slabs of every level the hero has been to, on a rack, and
// this one on the table in front of it. It opens looking down on this one, with all of its rooms to see, and goes out to the tower from there. What is in it is NetHack's own #overview menu. Which floors there are and what is said of them comes from there, and writing a
// note on one picks it from that menu. The maps on the floors come from game/atlas.js.
import { ITEMS, KINDS, find } from '../game/atlas.js';
import { build, nameOf } from '../game/tower.js';
import { COLS } from '../protocol.js';
import { hourOf } from '../game/clock.js';
import { PIPS, TowerView } from '../view/tower.js';
import { hot } from './hot.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const WIDE = 900, MOST = 13, STAIRS = ['up', 'down', 'branch up', 'branch down'], SIDE = ['Gehennom', 'The Dungeons of Doom', 'The Elemental Planes'];
const MANY = { armor: 'armour', food: 'food', coin: 'gold', weapon: 'weapons', ball: 'iron balls', chain: 'iron chains', statue: 'statues', illegal: 'odd things' };

export class TowerMap {
  // dock is the corner; hero() is who to stand on the map; walk(x, y) sends them somewhere on this level.
  constructor({ dock, hero, walk }) { Object.assign(this, { dock, hero, walk, passage: null });      // passage: shows the way on the stairs (view/passage.js), if anything can
    this.box = null; this.atlas = null; this.focus = null; addEventListener('resize', () => { if (this.box) this.refit(); else this.settle(); }); }
  // Without WebGL to spare there is no picture, and the tower is a plain list.
  warm() { if (this.view === undefined) try { this.view = new TowerView(); if (this.grown) { this.view.grown = this.grown; this.view.seed = () => this.atlas?.seed ?? 0; } this.view.onDraw = () => this.follow(); this.settle(); } catch (e) { console.warn(e); this.view = null; this.dock.hidden = true; } return !!this.view; }
  // A new game, or one taken up again.
  start(atlas) { this.clear(); this.atlas = atlas; this.focus = this.now = null; this.view?.level(null); }
  // The hero has moved, or seen something. `level` is where they are now, as the atlas has it.
  note(level) {
    this.now = level; if (!this.view || !level) return; this.view.light(hourOf(this.atlas)); const h = this.hero(); this.view.stand(h, h?.x, h?.y, h && KINDS[level.squares[h.y * COLS + h.x]]); this.view.level(level);
  }
  // What stands on the slab is not as it was.
  grow() { if (!this.view || !this.now) return; if (this.view.open) { this.view.dirty = true; this.view.wake(); } else this.view.showCorner(); }
  settle() { if (!this.view || this.box) return; if (this.view.canvas.parentElement !== this.dock) this.dock.prepend(this.view.canvas); const w = this.dock.clientWidth, h = this.dock.clientHeight; if (w && h) { this.view.fit(w, h); this.view.level(this.now); } }

  // ---- on the stairs ----
  // Shows the hero's way from one level to another, where the game itself is shown (view/passage.js). It asks nothing: the game goes on when
  // it ends, or as soon as skip() is called. `ask` is NetHack's list of levels, as for the whole map. over() is called when it has ended.
  travel(ask, trip, into, sound, over = () => {}) {
    if (this.trip) this.clear(); const plan = this.atlas.tower = build(ask.items, this.atlas.tower), box = this.trip = el('div', 'trip'); box.setAttribute('aria-hidden', 'true'); box.onpointerdown = (e) => { e.preventDefault(); this.skip(); }; this.over_ = over; into.append(box); document.body.dataset.trip = true;
    if (!this.passage?.start(plan, this.atlas, trip, { sound, done: () => this.clear() })) this.clear();
  }
  get away() { return !!this.trip; }
  skip() { if (this.away) this.clear(); }
  // Puts an end to it, wherever it has got to. What was left standing for it goes too.
  clear() { this.passage?.end(); if (!this.trip) return; this.trip.remove(); this.trip = null; delete document.body.dataset.trip; const f = this.over_; this.over_ = null; f?.(); }

  // ---- the tower ----
  show(ask, answer) {
    this.clear(); this.ask = ask; this.answer = answer; this.plan = this.atlas.tower = build(ask.items, this.atlas.tower);
    this.box = el('div', 'towerbox'); this.box.tabIndex = -1; this.box.setAttribute('role', 'dialog'); this.box.setAttribute('aria-label', 'The dungeon so far');
    this.floors = el('div', 'floors'); this.floors.append(this.hint = el('p', 'hint')); this.card = el('section', 'card floorcard'); this.card.setAttribute('aria-live', 'polite'); this.box.append(this.view.canvas, this.floors, this.card); this.hands();
    this.buttons = this.plan.floors.map((f, i) => { const b = el('button', `floor${f.blank ? ' blank' : ''}${f.here ? ' here' : ''}`); b.type = 'button'; b.setAttribute('aria-label', `${nameOf(f)}${f.here ? ', you are here' : ''}`); b.append(el('b', '', f.title.replace('Level ', ''))); if (f.note) b.append(el('i', '', f.note)); b.onclick = () => this.visit(i); this.floors.append(b); return b; });
    // Each wing has its name above it.
    this.names = [...new Map(this.plan.floors.filter((f) => !SIDE.includes(f.dungeon)).map((f) => [f.dungeon, f])).keys()].map((name) => { const own = this.plan.floors.map((f, i) => [f, i]).filter(([f]) => f.dungeon === name), top = own.reduce((a, b) => (b[0].row < a[0].row ? b : a))[1], e = el('span', 'wing', name); this.floors.append(e); return [e, top]; });
    const at = this.plan.floors.findIndex((f) => f.level !== null && f.level === this.focus), here = this.plan.floors.findIndex((f) => f.here), again = at >= 0; this.focus = null; this.first = again ? at : Math.max(0, here); this.quick = again;
    return this.box;
  }
  // Once it is in the page, and has a size.
  begin() {
    this.over = false; this.lay(); this.view.build(this.plan, this.atlas, this.first, { quick: this.quick }); if (this.plan.floors[this.first].here) this.study(true); else { this.choose(this.first); this.zoom(this.quick ? this.usual() : this.view.whole(MOST)); } this.box.focus({ preventScroll: true });
  }
  // Look down on the slab of this level.
  study(now = false) { this.over = true; this.choose(this.plan.floors.findIndex((f) => f.here)); this.lay(); this.view.study(true, now); this.view.zoom(this.view.slabSpan); if (now) this.view.span = 0; }
  // Look at the tower that it belongs to.
  tower() { this.over = false; this.choose(this.chosen); this.lay(); this.view.study(false); this.zoom(this.view.whole(MOST)); this.choose(this.chosen); }
  // The window has another size.
  refit() { const part = this.view.spanGoal / this.view.slabSpan; this.lay(); this.view.zoom(this.over ? this.view.slabSpan * part : this.view.spanGoal); }
  close() { this.box.remove(); this.box = null; this.over = false; this.view.close(); this.settle(); }
  get near() { return !this.over && this.view.spanGoal < Math.min(this.usual() * 1.3, this.view.whole() * 0.98); }
  zoom(span) { const was = this.near; this.view.zoom(span); if (was !== this.near) this.choose(this.chosen); }
  usual() { return innerWidth < 700 ? 8.9 : 10.4; }
  // Over the slab the card is below it, as a slab is wide and not deep.
  lay() {
    const w = innerWidth, h = innerHeight, beside = w >= WIDE && !this.over; this.box.classList.toggle('beside', beside); this.box.classList.toggle('over', this.over); this.hint.textContent = this.over ? 'Drag to look around. Scroll to come closer. Right-drag to move. Double-click to straighten.' : 'Drag to turn it. Scroll to go up and down.';
    if (this.over) this.view.fit(w, h, w / 2, (h - this.card.offsetHeight - 10) / 2); else this.view.fit(w, h, beside ? (w - 350) / 2 : w / 2, beside ? h / 2 : h * 0.3);
  }
  // Keep the buttons over their floors.
  follow() {
    if (!this.box) return; const tiny = this.view.storey < 34; this.floors.classList.toggle('tiny', tiny);
    this.buttons.forEach((b, i) => { const r = this.view.rect(i); b.hidden = !r; if (r) { b.style.left = `${r.x}px`; b.style.top = `${r.y}px`; } });
    for (const [e, top] of this.names) { const r = this.view.rect(top, true); e.hidden = !r; if (r) { e.style.left = `${(r.left + r.right) / 2}px`; e.style.top = `${r.top}px`; } }
  }
  // Pick a floor and come closer to it.
  visit(i) { if (this.plan.floors[i].here) { if (!this.over) this.study(); return; } if (this.over) { this.tower(); return; } this.choose(i); if (!this.near) this.zoom(this.usual()); }
  choose(i) {
    if (this.chosen !== undefined) this.buttons[this.chosen]?.removeAttribute('aria-current'); this.chosen = i; this.buttons[i].setAttribute('aria-current', 'true'); this.view.choose(i); const f = this.plan.floors[i], level = f.level === null ? null : this.atlas.get(f.level);
    const say = [], add = (tag, cls, text) => { const e = el(tag, cls, text); say.push(e); return e; }; add('h2', '', nameOf(f)); if (f.note) add('p', 'note', f.note); if (f.here) add('p', 'you', 'You are here.');
    if (f.blank) add('p', '', 'You went past this one without seeing it.'); else if (f.old) add('p', '', 'There is no way back.'); if (f.lines.length) { const ul = add('ul'); for (const l of f.lines) ul.append(el('li', '', l)); }
    if (!f.blank && !level) add('p', '', 'No map of this one was kept. It will be drawn when you go back.');
    if (level) {
      const n = new Map(); for (const k of level.items) if (k) n.set(ITEMS[k], (n.get(ITEMS[k]) || 0) + 1);
      if (n.size) { add('p', 'seen', f.here ? 'Lying about, that you have seen:' : 'Lying about when you left:'); const row = add('div', 'pips'); for (const [kind, many] of n) { const s = el('span', '', `${MANY[kind] ?? (many > 1 ? kind.replace(/([^s])$/, '$1s') : kind)}${many > 1 ? ` ×${many}` : ''}`); s.style.setProperty('--pip', `#${(PIPS[kind] ?? 0xb4733a).toString(16).padStart(6, '0')}`); row.append(s); } }
    }
    const foot = add('div', 'foot'), button = (text, go, key, cls = 'btn') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = go; foot.append(hot(b, key)); return b; }, ways = new Set();
    if (f.here) for (const s of this.stairs()) { button(s.text, () => this.go(s), ways.has(s.way) ? '' : s.way === 'up' ? '<' : '>'); ways.add(s.way); }
    if (f.index !== null) button(f.note ? 'Change the note' : 'Write a note', () => this.write(), 'n'); if (this.over) button('Whole tower', () => this.tower(), 't'); else if (f.here) button('Look closer', () => this.study(), '+'); else button(this.near ? 'Whole tower' : 'Look closer', () => this.zoom(this.near ? this.view.whole(MOST) : this.usual()), this.near ? '-' : '+'); button('Close', () => this.cancel(), '\x1b', 'btn main'); this.card.replaceChildren(...say);
  }
  // The stairs on this level that the hero could walk to.
  stairs() {
    const h = this.hero(), i = this.plan.floors.findIndex((f) => f.here), all = find(this.now, ...STAIRS), join = this.plan.joins.find((j) => j.from === i || j.to === i), other = join && this.plan.floors[join.from === i ? join.to : join.from].dungeon.replace(/^The /, '');
    return all.filter((s) => s.x !== h?.x || s.y !== h?.y).map((s) => {
      const way = s.kind.replace('branch ', ''), twins = all.filter((o) => o.kind === s.kind), west = twins.length > 1 && s.x === Math.min(...twins.map((o) => o.x));
      return { ...s, way, text: /branch/.test(s.kind) && other ? `Walk to the ${other} stairs` : `Walk to the ${twins.length > 1 ? (west ? 'left ' : 'right ') : ''}stairs ${way}` };
    });
  }
  go(s) { this.answer({ picks: null }); this.walk(s.x, s.y); }
  write() { const f = this.plan.floors[this.chosen]; if (f.index === null) return; this.focus = f.level; this.noting = true; this.answer({ picks: [{ index: f.index, count: -1 }] }); }
  cancel() { this.answer({ picks: null }); }

  key(k) {
    if (/^[\x1b ]$/.test(k)) this.cancel(); else if (k === '\r' || k === 'n') this.write(); else if (k === 't' && this.over) this.tower(); else if ((k === '+' || k === '=') && !this.over && this.plan.floors[this.chosen].here) this.study(); else if (k === '-' && this.over && this.view.spanGoal > this.view.slabSpan * 0.99) this.tower(); else if (k === '+' || k === '=') this.zoom(this.view.spanGoal / 1.3); else if (k === '[' || k === ']') this.view.spin(k === '[' ? -0.35 : 0.35); else if (k === '-') this.zoom(this.view.spanGoal * 1.3);
    else if ((k === '<' || k === '>') && this.plan.floors[this.chosen].here) { const s = this.stairs().find((x) => x.way === (k === '<' ? 'up' : 'down')); if (s) this.go(s); } else if (/^[hjkl]$/i.test(k)) this.arrow({ h: 'ArrowLeft', j: 'ArrowDown', k: 'ArrowUp', l: 'ArrowRight' }[k.toLowerCase()], { shiftKey: k < 'a' });
    return true;
  }
  // Up and down go through the floors of a wing; left and right go to the next wing. Over the slab they go round it, and with Shift they move about on it.
  arrow(name, e) {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[name] || []; if (dx === undefined) return false; if (this.over && e?.shiftKey) this.view.pan(dx * 90, dy * 90); else if (this.over) this.view.spin(dx * 0.3, -dy * 0.15); else this.step(dx, dy); return true;
  }
  step(dx, dy) {
    const f = this.plan.floors[this.chosen]; let best = -1, least = Infinity;
    this.plan.floors.forEach((o, i) => { const along = dx ? (o.col - f.col) * dx : (o.row - f.row) * dy, across = dx ? Math.abs(o.row - f.row) : Math.abs(o.col - f.col); if (along <= 0 || (dy && across)) return; const far = along * (dx ? 100 : 1) + across; if (far < least) { least = far; best = i; } });
    if (best >= 0) this.choose(best);
  }
  // Come closer to the place at x, y of the picture, over the slab, so that it stays where it is.
  nearer(span, x, y) { const v = this.view, was = v.spanGoal; v.zoom(span); const k = was / v.spanGoal - 1; if (k) v.pan((x - v.cx) * k, (y - v.cy) * k); }
  // Drag to turn, pinch to come closer, wheel to climb. Over the slab a drag goes round it, one with the right button, Shift or two fingers moves about on it, and the wheel comes closer. A press that goes nowhere picks what is under it.
  hands() {
    const at = new Map(); let climbed = 0, apart = 0, far = 0, slide = false; this.floors.addEventListener('contextmenu', (e) => e.preventDefault()); this.floors.addEventListener('dblclick', (e) => { if (this.over && !e.target.closest('button')) this.study(); }); const gap = () => { const [a, b] = [...at.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    this.floors.addEventListener('wheel', (e) => { e.preventDefault(); if (this.over) { this.nearer(this.view.spanGoal * Math.exp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.002)), e.clientX, e.clientY); return; } if (e.ctrlKey || e.metaKey) { this.zoom(this.view.spanGoal * Math.exp(e.deltaY * 0.004)); return; } if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { this.view.spin(e.deltaX * 0.004); return; } climbed += e.deltaY * (e.deltaMode ? 30 : 1); while (Math.abs(climbed) >= 60) { this.step(0, Math.sign(climbed)); climbed -= 60 * Math.sign(climbed); } }, { passive: false });
    this.floors.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; this.floors.setPointerCapture?.(e.pointerId); if (!at.size) { far = 0; slide = e.button === 2 || e.shiftKey; } at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size > 1) { apart = gap(); far = 99; } });
    this.floors.addEventListener('pointermove', (e) => {
      const was = at.get(e.pointerId); if (!was) return; const dx = e.clientX - was[0], dy = e.clientY - was[1]; at.set(e.pointerId, [e.clientX, e.clientY]); far += Math.hypot(dx, dy);
      if (at.size > 1) { const now = gap(); if (apart && now) { const span = this.view.spanGoal * apart / now, [a, b] = [...at.values()]; if (this.over) { this.nearer(span, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); this.view.pan(-dx / 2, -dy / 2); } else this.zoom(span); } apart = now; } else if (far > 5 && this.over && slide) this.view.pan(-dx, -dy); else if (far > 5) this.view.spin(-dx * 0.008, dy * 0.005);
    });
    const up = (e) => { if (!at.delete(e.pointerId)) return; apart = 0; if (e.type === 'pointerup' && far <= 5 && !slide) { const i = this.view.pick(e.clientX, e.clientY); if (i >= 0) this.visit(i); } }; this.floors.addEventListener('pointerup', up); this.floors.addEventListener('pointercancel', up);
  }
}
