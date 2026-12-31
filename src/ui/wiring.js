// The inside of the box on the kiln, behind its door: all of NetHack's own options, for whoever wants them (game/wiring.js says what they are). Each is a plate that lies in the box and slides along under the two rails: a switch that is thrown with one press, or a little
// wheel that NetHack asks about first. One turns through what they are about on the lower rail. The plates are buttons of the page that lie unseen over the clay, as everywhere (kilnbox.js); here is how they look.
import { wideOf } from '../view/strokes.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const DEEP = -1.17, CAP = 0.7, BIG = 0.43, SMALL = 0.35, SIDE = 0.55, TOP = 1.45, LOW = 1.6, STEP = 1.32, wide = (t, s) => wideOf(t) * s * CAP;      // DEEP: how far back the plates lie. In squares of the box: the letters, how much there is beside a plate, how high the rails are, and from one plate to the next
const PALE = { ink: '#33231f', rim: '#fffaf0' }, SOFT = { ink: '#6d5a50', rim: '#fffaf0' }, RUST = { ink: '#8a3a14', rim: '#fff3e2' }, RAIL = { ink: '#1d1a26', rim: '#e6edf4' }, BARE = { ink: '#e9dcc4', rim: '#1c1822' };
const YES = { y: 'Yes', n: 'No', q: 'Stop', a: 'All' };
const fold = (text, room, size) => { const out = []; let line = ''; for (const w of text.split(/\s+/)) { const next = line ? `${line} ${w}` : w; if (line && wide(next, size) > room) { out.push(line); line = w; } else line = next; } if (line) out.push(line); return out; };
const wordsOf = (r) => `${r.text}${r.now ? ', as it is now' : ''}${r.value ? `: ${r.value}` : ''}${r.under ? ` (${r.under})` : ''}`;
const short = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}...` : t);

export class WiringPanel {
  // root: what lies over the window. wires: Wiring. enter(): begins to ask a game. left(): the door is shut again.
  constructor(root, { wires, enter, left }) {
    Object.assign(this, { wires, enter, left, group: 0, rows: [], made: new Map() }); wires.changed = () => this.show(); const box = this.box = el('section', 'wiring'); box.hidden = true; box.setAttribute('aria-label', 'More options');
    this.title = el('h2', 'sr', 'More options'); this.list = el('div', 'ways-in'); this.list.tabIndex = -1; const b = (text, go) => { const e = el('button', '', text); e.type = 'button'; e.onclick = go; return e; };
    this.prev = b('The group before', () => this.turn(-1)); this.next = b('The next group', () => this.turn(1)); this.back = b('Back', () => wires.back()); this.done = b('Done', () => this.send()); this.shut = b('Close the box', () => this.close()); this.field = el('input'); this.field.type = 'text'; this.field.autocomplete = 'off'; this.field.spellcheck = false;
    this.field.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); this.send(); } }; box.append(this.title, this.shut, this.list, this.field, this.prev, this.next, this.back, this.done); root.append(box); this.list.addEventListener('scroll', () => this.view?.wake(), { passive: true });
    for (const e of ['pointerover', 'focusin']) box.addEventListener(e, (ev) => this.point(ev.target)); box.addEventListener('pointerleave', () => this.point(null));
    box.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); this.out(); } else if (!this.asked && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); this.turn(e.key === 'ArrowLeft' ? -1 : 1); } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const all = [...this.list.querySelectorAll('button')], i = all.indexOf(document.activeElement); if (all.length) { e.preventDefault(); all[Math.max(0, Math.min(all.length - 1, i + (e.key === 'ArrowUp' ? -1 : 1)))].focus(); } } });
  }
  get on() { return !this.box.hidden; }
  open() { if (this.on) return; this.box.hidden = false; this.group = 0; this.asked = null; this.fill([], 'More options'); const no = this.enter(); if (no) this.fill([{ plain: no }], 'More options'); this.shut.focus({ preventScroll: true }); }
  close() { if (!this.on) return; this.box.hidden = true; this.asked = null; this.left(this.wires.leave()); }
  // Escape goes one step back: from a question to the list, and from there out of the box.
  out() { if (this.asked) this.wires.back(); else this.close(); }
  turn(by) { const n = this.wires.now?.groups?.length; if (!n) return; this.group = (this.group + by + n) % n; this.list.scrollTop = 0; this.show(true); }
  // What there is to see now.
  show(turned = false) {
    const { now } = this.wires; if (!now || !this.on) return; const said = (now.said || []).map((t) => ({ plain: t })), had = this.asked ? this.from : document.activeElement?.dataset?.name, high = this.asked ? this.high || 0 : this.list.scrollTop;
    if (now.groups) {
      const note = this.note?.(); this.asked = null; const g = now.groups[this.group %= now.groups.length]; this.fill([...said, ...(note ? [{ plain: note }] : []), ...g.rows.map((r) => ({ name: r.name, text: r.about || r.name, under: r.about ? r.name : '', value: r.value, flips: r.flips, on: r.on, go: () => { this.from = r.name; this.high = this.list.scrollTop; this.wires.set(r); } }))], 'More options', g.name);
      if (!turned) { this.list.scrollTop = said.length ? 0 : high; const e = had && this.rows.find((r) => r.name === had)?.e; if (e) e.focus({ preventScroll: true }); } this.view?.wake(); return;
    }
    const { ask, about } = now; this.asked = ask; this.picked = new Map(); const head = about ? about.about || about.name : 'More options', line = (i) => i.text.replace(/\s{2,}/g, '  ').trim(); let rows = [];
    if (ask.kind === 'menu') { if (ask.title) rows.push({ plain: ask.title }); for (const i of ask.items) { if (i.pick && ask.how !== 'none') { if (i.selected && ask.how === 'any') this.picked.set(i.index, -1); rows.push({ name: `${i.index}`, text: line(i), now: ask.how === 'one' && (i.selected || (!!about?.value && line(i).toLowerCase() === about.value.toLowerCase())), pick: true, flips: ask.how === 'any', get on() { return this.of.has(i.index); }, of: this.picked, go: () => this.pick(i) }); } else if (i.text.trim()) rows.push({ plain: line(i), head: i.heading }); } }
    else if (ask.kind === 'text') rows = ask.lines.filter((l) => l.trim()).map((plain) => ({ plain }));
    else if (ask.kind === 'key') { rows.push({ plain: ask.query || '' }); if (ask.choices) for (const c of ask.choices) if (c > ' ') rows.push({ name: c, text: YES[c] || c, pick: true, go: () => this.wires.reply({ key: c }) }); }
    else rows.push({ plain: ask.query || '' });
    const types = ask.kind === 'line' || (ask.kind === 'key' && !ask.choices); this.types = types; this.list.scrollTop = 0; this.fill([...said, ...rows], head); if (types) { this.field.value = ask.kind === 'line' && about && !/^\(/.test(about.value) ? about.value : ''; this.field.maxLength = ask.kind === 'key' ? 1 : 200; this.field.focus({ preventScroll: true }); this.field.select(); } else (this.list.querySelector('button') || this.done).focus({ preventScroll: true }); this.list.scrollTop = 0;
  }
  pick(i) { if (this.asked?.how === 'one') { this.wires.reply({ picks: [{ index: i.index, count: -1 }] }); return; } if (this.picked.has(i.index)) this.picked.delete(i.index); else this.picked.set(i.index, -1); for (const r of this.rows) if (r.flips) r.e.setAttribute('aria-checked', r.on); this.view?.wake(); }
  send() { const a = this.asked; if (!a) return; const v = this.field.value; this.wires.reply(a.kind === 'line' ? { text: v } : a.kind === 'key' ? { key: v || '\x1b' } : a.kind === 'menu' && a.how === 'any' ? { picks: [...this.picked].map(([index, count]) => ({ index, count })) } : a.kind === 'menu' ? { picks: null } : {}); }
  // The same plates again, as after a switch has been thrown: only what has changed on them is made anew (pose), and the rest lies where it was. false if they are others.
  same(rows, title, group) {
    const folded = this.folded(rows); if (this.asked || !group || group !== this.named || title !== this.said || this.back.hidden === false || folded.length !== this.rows.length || folded.some((r, i) => r.name !== this.rows[i].name || r.plain !== this.rows[i].plain)) return false;
    folded.forEach((r, i) => { const old = this.rows[i]; if (r.plain != null) return; Object.assign(old, { on: r.on, value: r.value, go: r.go }); old.e.onclick = r.go; old.e.textContent = wordsOf(r); if (r.flips) old.e.setAttribute('aria-checked', r.on); }); this.view?.wake(); return true;
  }
  folded(rows) { return rows.flatMap((r) => (r.plain != null ? fold(r.plain, this.room - 0.2, SMALL).map((plain) => ({ ...r, plain })) : [r])); }
  fill(rows, title, group = '') {
    if (this.same(rows, title, group)) return; this.named = group; this.said = title; this.title.textContent = group ? `${title}: ${group}` : title; const out = this.rows = this.folded(rows); const { asked } = this, writes = !!asked && !!this.types && (asked.kind === 'line' || asked.kind === 'key');
    this.list.replaceChildren(...out.map((r) => { const e = r.e = el(r.plain != null ? 'p' : 'button', '', r.plain ?? wordsOf(r)); if (r.plain != null) return e; e.type = 'button'; e.dataset.name = r.name; e.onclick = r.go; if (r.flips) { e.setAttribute('role', 'switch'); e.setAttribute('aria-checked', r.on); } return e; }));
    this.field.hidden = !writes; this.prev.hidden = this.next.hidden = !group; this.back.hidden = !asked; this.done.hidden = !asked || (asked.kind === 'menu' && asked.how !== 'any') || (asked.kind === 'key' && !!asked.choices) || asked.kind === 'text'; this.lay();
  }
  get room() { return (this.view?.w || 10.4) - SIDE * 2 - 0.3; }
  // Everything there is in the box, on the way it goes. view: the box in the room (view/kiln.js).
  lay() {
    const v = this.view; this.made.clear(); if (!v || !v.inside) return; v.onto = v.inside; v.empty(v.inside); v.spots = v.spots.filter(([e]) => !this.box.contains(e)); if (!this.on) { v.onto = v.face; return; } const { w, h } = v, z = DEEP;
    const rail = (y, rows) => v.put({ kind: 'prop', name: 'kiln-rail', cols: w - 0.8, rows }, { x: w / 2, y, z }), bit = (e, text, x, wd, main) => { const g = v.put({ kind: 'prop', name: main ? 'kiln-tab-main' : 'kiln-tab', cols: wd }, { x, y: h - LOW / 2 - 0.12, z: z + 0.62 }); v.cut(text, { x: 0, y: 0, z: 0.21, w: wd - 0.2, size: text.length > 1 ? 0.42 : 0.7, into: g, ...PALE }); v.over(e, x - wd / 2 - 0.1, h - LOW / 2 - 0.75, wd + 0.2, 1.25, z + 0.8); };
    rail(TOP / 2 + 0.12, TOP - 0.25); rail(h - LOW / 2 - 0.12, LOW - 0.25); v.cut(this.said, { x: w / 2, y: TOP / 2 + 0.12, z: z + 0.63, w: w - 3, size: 0.56, ...RAIL }); v.put('spellbook-shut', { x: w - 0.95, y: 0.8, z: z + 0.66, s: 1.2 }); v.over(this.shut, w - 1.6, 0.15, 1.3, 1.3, z + 0.7);
    if (this.named) { bit(this.prev, '<', 1.3, 1.3); bit(this.next, '>', w - 1.3, 1.3); v.cut(this.named, { x: w / 2, y: h - LOW / 2 - 0.12, z: z + 0.63, w: w - 4.4, size: 0.46, ...RAIL }); } if (!this.back.hidden) bit(this.back, 'Back', this.done.hidden ? w / 2 : w / 2 - 1.5, 2.4); if (!this.done.hidden) bit(this.done, 'Done', w / 2 + 1.5, 2.4, true);
    const writes = !this.field.hidden, high = h - TOP - LOW - (writes ? 1.7 : 0); this.high0 = high; v.over(this.list, SIDE, TOP, w - SIDE * 2, high, z + 0.2); if (writes) { const y = h - LOW - 0.85; v.put({ kind: 'prop', name: 'kiln-way', cols: w - SIDE * 2 }, { x: w / 2, y, z }); v.over(this.field, SIDE + 0.3, y - 0.5, w - SIDE * 2 - 0.6, 1, z + 0.3); }
    for (const name of ['kiln-way-on', 'kiln-way-off']) v.put(name, { z: -9, into: v.inside }).visible = false;      // so that both are there before a switch is thrown
    v.onto = v.face; v.settle(); this.sized(); this.pose(); v.wake();
  }
  // How high a plate is on the page, now that it is known how big the box is there.
  sized() { if (!this.on || !this.high0) return; const px = this.px = this.list.clientHeight / this.high0 || 30; this.box.style.setProperty('--step', `${STEP * px}px`); this.box.style.setProperty('--line', `${0.62 * px}px`); this.box.style.setProperty('--ends', `${0.14 * px}px`); this.field.style.fontSize = `${Math.max(16, 0.5 * px)}px`; }
  // The plates that can be seen, wherever the list has been scrolled to.
  pose() {
    const v = this.view; if (!this.on || !v?.inside || !this.px) return; const from = this.list.scrollTop / this.px, end = TOP + this.high0;
    for (const r of this.rows) {
      const half = (r.plain != null ? 0.62 : STEP) / 2, y = TOP + r.e.offsetTop / this.px + half - from, there = y > TOP - half - 0.1 && y < end + half + 0.1, sign = `${r.on} ${r.value}`; let m = this.made.get(r); if (!there) { if (m) m.g.visible = false; continue; } if (m && m.sign !== sign) { v.empty(m.g); m.g.removeFromParent(); m = null; } if (!m) { m = { g: this.plate(r), sign }; this.made.set(r, m); }
      m.g.visible = true; m.g.position.set(v.w / 2, -y, DEEP + (this.near === r.e ? 0.12 : 0));
    }
  }
  plate(r) {
    const v = this.view, w = v.w - SIDE * 2, left = -w / 2; if (r.plain != null) { const g = v.put({ name: 'ware-none' }, { into: v.inside }); v.cut(r.plain, { x: 0, y: 0, z: 0.03, w: w - 0.1, size: r.head ? BIG : SMALL, align: 'left', into: g, ...BARE }); return g; }
    const g = v.put({ kind: 'prop', name: 'kiln-way', cols: w }, { into: v.inside }), at = r.pick && !r.flips ? left + 0.45 : left + 1.65, room = w / 2 - at - 0.25, cut = (t, y, size, o = {}, x = at, wd = room) => v.cut(t, { x: x + wd / 2, y, z: 0.29, w: wd, size, align: 'left', into: g, ...PALE, ...o });
    if (r.flips) v.put(r.on ? 'kiln-way-on' : 'kiln-way-off', { x: left + 0.85, y: 0, z: 0.17, into: g }); else if (!r.pick) v.put('kiln-wheel', { x: left + 0.85, y: 0, z: 0.17, into: g });
    if (!r.under) { const own = r.now ? 1.1 : 0; cut(r.text, 0, BIG, r.now ? RUST : {}, at, room - own); if (own) cut('now', 0, SMALL, { ...RUST, align: 'right' }, at + room - own, own); return g; } cut(r.text, -0.24, BIG); const own = wide(r.under, SMALL) + 0.1; cut(r.under, 0.29, SMALL, SOFT, at, Math.min(own, room)); if (r.value) { const left2 = room - own - 0.3, t = short(r.value, Math.max(4, Math.floor(left2 / 0.19))); if (left2 > 0.8) cut(t, 0.29, SMALL, { ...RUST, align: 'right' }, at + own + 0.3, left2); }
    return g;
  }
  point(e) { const near = e?.closest?.('.ways-in > button') || null; if (near === this.near) return; this.near = near; this.view?.wake(); }
}
