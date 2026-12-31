// The map: the slabs of every level the hero has been to, on a rack, and this one on the table in front of it. Whoever goes far enough away from the hero comes to it (view/zoom.js).
// It opens looking down on this one, with all of its rooms to see, and goes out to the tower from there. What is in it is NetHack's own #overview menu. Which floors there are and what is said of them comes from there, and writing a
// note on one picks it from that menu. The maps on the floors come from game/atlas.js.
import { ITEMS, KINDS, find } from '../game/atlas.js';
import { build, nameOf } from '../game/tower.js';
import { COLS } from '../protocol.js';
import { hourOf } from '../game/clock.js';
import { NEAREST, PIPS, TowerView } from '../view/tower.js';
import { FORGET, HEAD, HOLD, NUDGE, OUT, SLAB, STIFF, part } from '../view/zoom.js';
import { touch } from '../settings.js';
import { HOLE_AT, Strings } from './string.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// PAUSE: a wheel that has been still for so long is turned anew. RUNS: how long it may run on by itself. THROUGH: how much of a pinch it takes to get from one view to the next. SPIN: how much a finger turns the rack.
const WIDE = 900, MOST = 13, PAUSE = 250, RUNS = 700, THROUGH = 0.3, SPIN = 0.0045, STAIRS = ['up', 'down', 'branch up', 'branch down'], SIDE = ['Gehennom', 'The Dungeons of Doom', 'The Elemental Planes'];
const MANY = { armor: 'armour', food: 'food', coin: 'gold', weapon: 'weapons', ball: 'iron balls', chain: 'iron chains', statue: 'statues', illegal: 'odd things' };

export class TowerMap {
  // hero() is who to stand on the map; walk(x, y) sends them somewhere on this level.
  constructor({ hero, walk }) { Object.assign(this, { hero, walk, passage: null, game: null, leaving: null, scrolled: false, held: 0, wheeled: 0, topped: 0 });      // passage: shows the way on the stairs (view/passage.js), if anything can. game: the stage, which has the dial (view/zoom.js). leaving: the map, when it has been closed and the camera is still on its way down into the game. held, wheeled, topped: when it came to rest on the whole slab, when the wheel was last turned, and since when it has been at that end
    this.box = null; this.atlas = null; this.focus = null; addEventListener('resize', () => { if (this.box) this.refit(); else this.settle(); }); }
  // Without WebGL to spare there is no picture, and the tower is a plain list.
  warm() { if (this.view === undefined) try { this.view = new TowerView(); if (this.grown) { this.view.grown = this.grown; this.view.seed = () => this.atlas?.seed ?? 0; } this.view.onDraw = () => this.follow(); this.settle(); } catch (e) { console.warn(e); this.view = null; } return !!this.view; }
  // A new game, or one taken up again.
  start(atlas) { this.clear(); if (this.leaving) this.finish(); this.atlas = atlas; this.focus = this.now = null; this.view?.level(null); }
  prepare() { if (!this.box && !this.leaving && !this.trip) this.view?.prepare(this.atlas); }
  // The hero has moved, or seen something. `level` is where they are now, as the atlas has it.
  note(level) {
    this.now = level; if (!this.view || !level) return; this.view.light(hourOf(this.atlas)); const h = this.hero(); this.view.stand(h, h?.x, h?.y, h && KINDS[level.squares[h.y * COLS + h.x]]); this.view.level(level);
  }
  // What stands on the slab is not as it was.
  grow() { if (!this.view || !this.now) return; if (this.view.open) { this.view.dirty = true; this.view.wake(); } }
  // It is as big as the window beforehand, too: another size takes a moment, and that is not to be waited for on the way there.
  settle() { if (!this.view || this.box) return; if (this.leaving) { this.finish(); return; } this.view.fit(innerWidth, innerHeight); }

  // ---- on the stairs ----
  // Shows the hero's way from one level to another, where the game itself is shown (view/passage.js). It asks nothing: the game goes on when
  // it ends, or as soon as skip() is called. `ask` is NetHack's list of levels, as for the whole map. over() is called when it has ended.
  travel(ask, trip, into, sound, over = () => {}) {
    if (this.leaving) this.finish(); if (this.trip) this.clear(); const plan = this.atlas.tower = build(ask.items, this.atlas.tower), box = this.trip = el('div', 'trip'); box.setAttribute('aria-hidden', 'true'); box.onpointerdown = (e) => { e.preventDefault(); this.skip(); }; this.over_ = over; into.append(box); document.body.dataset.trip = true;
    if (!this.passage?.start(plan, this.atlas, trip, { sound, done: () => this.clear() })) this.clear();
  }
  get away() { return !!this.trip; }
  skip() { if (this.away) this.clear(); }
  // Puts an end to it, wherever it has got to. What was left standing for it goes too.
  clear() { this.passage?.end(); if (!this.trip) return; this.trip.remove(); this.trip = null; delete document.body.dataset.trip; const f = this.over_; this.over_ = null; f?.(); }

  // ---- the tower ----
  show(ask, answer) {
    this.clear(); if (this.leaving) this.finish(); this.view.light(null); this.posted = null; this.ask = ask; this.answer = answer; this.plan = this.atlas.tower = build(ask.items, this.atlas.tower);
    this.box = el('div', 'towerbox'); this.box.tabIndex = -1; this.box.setAttribute('role', 'dialog'); this.box.setAttribute('aria-label', 'The dungeon so far');
    this.floors = el('div', 'floors'); this.card = el('section', 'card floorcard'); this.card.setAttribute('aria-live', 'polite'); this.card.addEventListener('click', () => { if (this.box?.classList.contains('folded')) this.fold(false); }); this.ways = el('div', 'ways'); this.posts = []; this.box.append(this.view.canvas, this.floors, this.ways, this.card); this.string = new Strings(this.card); this.hands();
    this.buttons = this.plan.floors.map((f, i) => { const b = el('button', `floor${f.blank ? ' blank' : ''}${f.here ? ' here' : ''}`); b.type = 'button'; b.setAttribute('aria-label', `${nameOf(f)}${f.here ? ', you are here' : ''}`); b.append(el('b', '', f.title.replace('Level ', ''))); if (f.note) b.append(el('i', '', f.note)); b.onclick = () => this.visit(i); this.floors.append(b); return b; });
    // Each wing has its name above it.
    this.names = [...new Map(this.plan.floors.filter((f) => !SIDE.includes(f.dungeon)).map((f) => [f.dungeon, f])).keys()].map((name) => { const own = this.plan.floors.map((f, i) => [f, i]).filter(([f]) => f.dungeon === name), top = own.reduce((a, b) => (b[0].row < a[0].row ? b : a))[1], e = el('span', 'wing', name); this.floors.append(e); return [e, top]; });
    const at = this.plan.floors.findIndex((f) => f.level !== null && f.level === this.focus), here = this.plan.floors.findIndex((f) => f.here), again = at >= 0; this.focus = null; this.first = again ? at : Math.max(0, here); this.quick = again;
    return this.box;
  }
  // Once it is in the page, and has a size.
  begin() {
    const g = this.game, v = this.view, { here } = this.plan.floors[this.first]; this.over = false; this.lay(); v.build(this.plan, this.atlas, this.first, { quick: this.quick, game: here ? g : null }); if (here) this.study(true); else { v.study(false, true); this.choose(this.first); this.zoom(this.quick ? this.usual() : v.whole(MOST)); }
    // From here on there is one dial for both. If somebody is turning it, it goes on as they do.
    if (g) { v.share(g); if (here) { if (g.calm) g.dial.set(v.most); else if (g.dial.still(performance.now())) g.dial.to(v.most); } this.fade(v.there); } this.topped = this.held = 0; this.box.focus({ preventScroll: true });
  }
  // One moment of it, just before the game underneath draws itself. Says whether it has the dial.
  drive(dt) {
    const g = this.game, v = this.view; if (!v?.game) return false; v.time += dt; v.tick(dt); this.fade(v.there); const { dial } = g;
    if (this.leaving === 'down' && v.there <= 0.001) this.finish(); else if (this.box && v.over && v.homing && dial.way < 0 && part(dial.goal, OUT, SLAB) < 1 - NUDGE) this.back(); return true;
  }
  // there: how much of it is to be seen, over the game.
  fade(there) {
    const g = this.game, { style } = this.view.canvas, all = there > 0.999; style.opacity = all ? '' : there; if (g.covered !== all) { g.covered = all; g.dirty = true; }
    if (this.box) { this.box.classList.toggle('through', !all); this.box.style.setProperty('--ui', Math.max(0, (there - 0.6) / 0.4)); }
  }
  // Look down on the slab of this level.
  study(now = false) { this.view.keep(); this.over = true; this.choose(this.plan.floors.findIndex((f) => f.here)); this.lay(); this.view.study(true, now); this.view.zoom(this.view.slabSpan); if (now) this.view.span = 0; }
  // Look at the tower that it belongs to.
  tower() { this.view.keep(); this.over = false; this.choose(this.chosen); this.lay(); this.view.study(false); this.zoom(this.view.whole(MOST)); this.choose(this.chosen); }
  // The window has another size.
  refit() { const part = this.view.spanGoal / this.view.slabSpan; this.lay(); this.view.zoom(this.over ? this.view.slabSpan * part : this.view.spanGoal); }
  // The game goes on at once. The camera is still on its way down, and the last there is to be seen of the map goes with it.
  close() {
    const g = this.game, v = this.view, shared = !!v.game; this.over = false; if (!shared || g.calm) { this.box.remove(); this.box = null; this.finish(); if (shared) g.dial.set(g.following ? HEAD : g.play); return; }
    this.leaving = this.noting ? 'held' : 'down'; const rest = this.rest = el('div', 'maprest'); rest.inert = true; rest.setAttribute('aria-hidden', 'true'); rest.append(v.canvas, this.card); g.renderer.domElement.after(rest); this.box.remove(); this.box = null; if (this.noting) return;
    if (!v.over) v.study(true); v.homing = 1; v.leaving = true; if (!this.scrolled) g.dial.to(g.following ? HEAD : g.play);
  }
  // It is out of sight, or has to be at once.
  finish() { if (this.box) return; this.leaving = null; this.rest?.remove(); this.rest = null; this.view.canvas.style.opacity = ''; this.view.close(); if (this.game) { this.game.covered = false; this.game.dirty = true; } this.settle(); }
  get near() { return !this.over && this.view.spanGoal < Math.min(this.usual() * 1.3, this.view.whole() * 0.98); }
  zoom(span) { const was = this.near; this.view.zoom(span); if (was !== this.near) this.choose(this.chosen); }
  usual() { return innerWidth < 700 ? 8.9 : 10.4; }
  // Over the slab the card is below it, as a slab is wide and not deep.
  lay() {
    const w = innerWidth, h = innerHeight, beside = w >= WIDE && !this.over; this.box.classList.toggle('beside', beside); this.box.classList.toggle('over', this.over);
    this.view.covered = this.over && this.card.offsetWidth > w - 40 ? this.card.offsetHeight : 0;      // nothing of the picture is to be seen there
    if (this.over) this.view.fit(w, h, w / 2, (h - this.card.offsetHeight - 10) / 2); else this.view.fit(w, h, beside ? (w - 350) / 2 : w / 2, beside ? h / 2 : h * 0.3);
  }
  // On a small screen the card can be put away, all but its name, and the map has the room. It is still the map: a tap on the name, or a pull, brings the card back.
  fold(on) { if (!this.box) return; this.box.classList.toggle('folded', on); this.refit(); }
  // The flags on the hero's own level are a way to send them there. Each has a button lying on it, unseen, for the keyboard and whoever has the page read out to them; a click or a tap goes through to the map, which finds the flag itself (flagAt), so that one can still take hold of the map anywhere.
  post() {
    const all = this.view.posts, key = all.map((p) => `${p.name} ${p.x} ${p.y}`).join('|');
    if (key !== this.posted) { this.posted = key; this.posts = all.map((p) => { const b = el('button', 'way', `Walk to: ${p.name}`); b.type = 'button'; b.onclick = () => this.go(p); b.onfocus = () => this.view.light(p); b.onblur = () => this.view.light(null); return b; }); this.ways.replaceChildren(...this.posts); }
    all.forEach((p, i) => Object.assign(this.posts[i].style, { left: `${p.left}px`, top: `${p.top}px`, width: `${p.right - p.left}px`, height: `${p.bottom - p.top}px` }));
  }
  // The flag at a place in the window, or the nearest one that a finger may have meant.
  flagAt(x, y, slack = 4) { let best = null, least = slack; for (const p of this.view.posts) { const far = Math.hypot(Math.max(p.left - x, 0, x - p.right), Math.max(p.top - y, 0, y - p.bottom)); if (far <= least) { least = far; best = p; } } return best; }
  // Keep the buttons over their floors.
  follow() {
    if (!this.box) return; this.tied(); this.post(); const tiny = this.view.storey < 34; this.floors.classList.toggle('tiny', tiny);
    this.buttons.forEach((b, i) => { const r = this.view.rect(i); b.hidden = !r; if (r) { b.style.left = `${r.x}px`; b.style.top = `${r.y}px`; } });
    for (const [e, top] of this.names) { const r = this.view.rect(top, true); e.hidden = !r; if (r) { e.style.left = `${(r.left + r.right) / 2}px`; e.style.top = `${r.top}px`; } }
  }
  // What there is to say of a level is on a tag, which is tied to its slab, or to the hero if that is where they are.
  tied() {
    const r = this.chosen === undefined ? null : this.view.rect(this.chosen), c = this.card.getBoundingClientRect(), beside = this.box.classList.contains('beside'), to = [c.left + HOLE_AT, c.top + HOLE_AT];
    if (r && this.plan.floors[this.chosen].here && this.view.heroAt()) { const [x, y] = this.view.heroAt(); this.string.draw([this.sees() && (beside ? x < c.left : y < c.top - 6) ? [x, y + 13, ...to, !beside] : null]); return; }
    this.string.draw([!r ? null : beside ? [Math.min(r.right - 8, to[0] - 40), (r.top + r.bottom * 2) / 3, ...to] : [Math.max(24, Math.min(innerWidth - 24, this.over ? to[0] - 26 : (r.left + r.right) / 2)), Math.min(r.bottom - 5, to[1] - 20), ...to]]);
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
    const foot = add('div', 'foot'), button = (text, go, cls = 'btn') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = go; foot.append(b); return b; };
    if (f.index !== null) button(f.note ? 'Change the note' : 'Write a note', () => this.write()); if (this.over) button('Slab Rack', () => this.tower()); else if (f.here) button('Look closer', () => this.study()); else button(this.near ? 'Slab Rack' : 'Look closer', () => this.zoom(this.near ? this.view.whole(MOST) : this.usual())); const shut = el('button', 'shut'); shut.type = 'button'; shut.setAttribute('aria-label', 'Close the map'); shut.onclick = () => this.cancel(); this.card.replaceChildren(...say, shut); if (this.view.camera) this.tied();
  }
  // The stairs on this level that the hero could walk to: < and > go there, as a click on their flags does.
  stairs() {
    const h = this.hero(); return find(this.now, ...STAIRS).filter((s) => s.x !== h?.x || s.y !== h?.y).map((s) => ({ ...s, way: s.kind.replace('branch ', '') }));
  }
  go(s) { this.answer({ picks: null }); this.walk(s.x, s.y); }
  write() { const f = this.plan.floors[this.chosen]; if (f.index === null) return; this.focus = f.level; this.noting = true; this.answer({ picks: [{ index: f.index, count: -1 }] }); }
  cancel() { this.answer({ picks: null }); }

  key(k) {
    if (/^[\x1b ]$/.test(k)) this.cancel(); else if (k === '\r' || k === 'n') this.write(); else if (/^[rt]$/.test(k) && this.over) this.tower(); else if ((k === '+' || k === '=') && !this.over && this.plan.floors[this.chosen].here) this.study(); else if (k === '-' && this.over && this.view.spanGoal > this.view.slabSpan * 0.99) this.tower(); else if (k === '+' || k === '=') { if (this.over) { if (this.sees()) this.view.homing = 1; else this.view.free(); this.view.turned(1 / 1.3, performance.now()); } else this.zoom(this.view.spanGoal / 1.3); } else if (k === '[' || k === ']') this.view.spin(k === '[' ? -0.35 : 0.35); else if (k === '-' && this.over) this.view.turned(1.3, performance.now()); else if (k === '-') this.zoom(this.view.spanGoal * 1.3);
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
  // The wheel, over the slab. Coming closer to the hero, or near them, leads back into the game, and anywhere else only closer. Further off than all of the slab is the rack that it belongs on: there it
  // holds a little too, and longer against what is left of the turn that led there.
  nearer(f, x, y) {
    const v = this.view, { dial } = this.game, now = performance.now(), gap = now - this.wheeled, again = gap > PAUSE; this.wheeled = now; if (this.held && !again && now - this.held < RUNS) return; this.held = 0; const was = v.spanGoal, at = v.heroAt();
    if (f < 1) { if (at && Math.hypot(at[0] - x, at[1] - y) < 0.28 * Math.min(v.w, v.h)) v.homing = 1; else if (dial.goal * f < SLAB * 1.35) v.free(); } else if (dial.goal > v.most * 0.95) v.homing = 1;
    if (f > 1 && dial.goal > v.most * 0.999) { if (!this.topped || gap > FORGET) { this.topped = now; this.pushed = 0; this.anew = false; } this.anew ||= again; this.pushed += Math.min(0.2, Math.log(f)); if (this.pushed >= STIFF && now - this.topped >= (this.anew ? HOLD : RUNS)) { this.topped = 0; this.tower(); } return; }
    this.topped = 0; v.turned(f, now); const k = was / v.spanGoal - 1; if (k) v.pan((x - v.cx) * k, (y - v.cy) * k);
  }
  // The same before the rack: nearer than the slab that is being played, it is that slab one looks down on.
  climb(f) {
    const now = performance.now(), again = now - this.wheeled > PAUSE, v = this.view; this.wheeled = now; if (this.held && !again && now - this.held < RUNS) return; this.held = 0;
    if (f < 1 && this.plan.floors[this.chosen].here && v.spanGoal * f < this.usual()) { this.held = now; this.study(); } else this.zoom(v.spanGoal * f);
  }
  // Two fingers. One pinch stays in the view it began in, however long it is, so that nobody who only wants to see something better ends up somewhere else. Whoever is at the end of it already, and pinches once more, goes on: out to the
  // Slab Rack, or in to the slab, and from there into the game.
  hold() { const v = this.view, { dial } = this.game || {}; this.grip = this.over ? { far: dial.goal > v.most * 0.97, near: !v.homing && dial.goal * v.unit < NEAREST * 1.06, push: 0 } : { near: this.plan.floors[this.chosen].here && v.spanGoal < this.usual() * 1.06, push: 0 }; }
  through(f, go) { const g = this.grip; g.push += Math.abs(Math.log(f)); if (g.push >= THROUGH) { this.grip = null; go(); } }
  squeeze(f, x, y) {
    const v = this.view, g = this.grip; if (!g || f === 1) return;
    if (!this.over) { if (f < 1 && this.plan.floors[this.chosen].here && v.spanGoal * f < this.usual()) { if (g.near) this.through(f, () => this.study()); else this.zoom(this.usual()); } else this.zoom(v.spanGoal * f); return; }
    const { dial } = this.game; if (f > 1 && dial.goal > v.most * 0.999) { if (g.far) this.through(f, () => this.tower()); return; } if (f < 1 && !v.homing && dial.goal * v.unit < NEAREST * 1.01) { if (g.near) this.through(f, () => this.cancel()); return; }
    const was = v.spanGoal; v.free(); v.turned(f, performance.now()); const k = was / v.spanGoal - 1; if (k) v.pan((x - v.cx) * k, (y - v.cy) * k);
  }
  // Whether the hero is in the picture.
  sees() { const p = this.view.heroAt(); return !!p && p[0] > 0 && p[0] < this.view.w && p[1] > 0 && p[1] < this.view.h; }
  // Back into the game, as the dial goes. It is seen from above then, wherever it was seen from before.
  back() { this.scrolled = true; this.onBack?.(); this.cancel(); this.scrolled = false; }
  // With fingers it is as with any map: one moves about on the slab, or turns the rack, and two come closer and turn it. With a mouse:
  // Drag to turn, the wheel comes closer. Over the slab a drag goes round it, one with the right button or Shift moves about on it. A press that goes nowhere picks what is under it.
  hands() {
    const at = new Map(); let apart = 0, angle = 0, turned = 0, far = 0, slide = false, still = 5, lone = true; this.floors.addEventListener('contextmenu', (e) => e.preventDefault()); this.floors.addEventListener('dblclick', (e) => { if (this.over && !e.target.closest('button')) this.study(); }); const gap = () => { const [a, b] = [...at.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, aim = () => { const [a, b] = [...at.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    this.floors.addEventListener('wheel', (e) => { e.preventDefault(); if (this.over) { this.nearer(Math.exp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY); return; } if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { this.view.spin(e.deltaX * 0.004); return; } this.climb(Math.exp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.003))); }, { passive: false });
    this.floors.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; this.floors.setPointerCapture?.(e.pointerId); if (!at.size) { far = 0; still = e.pointerType === 'touch' ? 10 : 5; slide = e.button === 2 || e.shiftKey || e.pointerType === 'touch'; } at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size > 1) { apart = gap(); angle = aim(); turned = 0; far = 99; this.hold(); } });
    this.floors.addEventListener('pointermove', (e) => {
      if (!at.size && e.pointerType === 'mouse') { const p = this.flagAt(e.clientX, e.clientY); this.view.light(p); this.floors.style.cursor = p ? 'pointer' : ''; }
      const was = at.get(e.pointerId); if (!was) return; const dx = e.clientX - was[0], dy = e.clientY - was[1]; at.set(e.pointerId, [e.clientX, e.clientY]); far += Math.hypot(dx, dy);
      if (at.size > 1) {
        const now = gap(), to = aim(), by = to - angle - 2 * Math.PI * Math.round((to - angle) / (2 * Math.PI)); angle = to; turned += by; if (apart > 24 && now > 24) { const [a, b] = [...at.values()], was = this.over; this.squeeze(apart / now, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); if (this.box && this.grip && was) this.view.pan(-dx / 2, -dy / 2); if (this.box && this.grip && Math.abs(turned) > 0.16) this.view.spin(by); } apart = now;
      } else if (far <= still || !lone) return; else if (this.over && slide) { this.view.free(); this.view.pan(-dx, -dy); } else if (e.pointerType === 'touch') this.view.spin(-dx * SPIN, dy * 0.003); else this.view.spin(-dx * 0.008, dy * 0.005);
    });
    const up = (e) => { if (!at.delete(e.pointerId)) return; apart = 0; this.grip = null; lone = !at.size; if (e.type === 'pointerup' && far <= still && e.button !== 2 && !e.shiftKey) { const p = this.flagAt(e.clientX, e.clientY, e.pointerType === 'touch' ? 14 : 4); if (p) { this.go(p); return; } const i = this.view.pick(e.clientX, e.clientY); if (i >= 0) this.visit(i); } }; this.floors.addEventListener('pointerup', up); this.floors.addEventListener('pointercancel', up);
  }
}
