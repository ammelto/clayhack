// A long list is a ware board, as the class carries its work on: every line is a strip of clay that lies there, with whatever it is about standing on it, and the board slides along under the battens when there are more than fit.
// A strip that has been chosen has a thumb pressed into it. The list is still a list of buttons (dialogs.js), to be scrolled, pressed and read aloud, and lies unseen over the clay; here is only how it looks. What there is to do
// with all of them lies on the lower batten.
import { hang } from '../view/belt.js';
import { ObjectView, calm } from '../view/object.js';
import { wideOf } from '../view/strokes.js';
import { inkOf } from './paint.js';

const touch = matchMedia('(pointer: coarse)'), CAP = 0.7, SIZE = 0.46, SMALL = 0.35, SIDE = 0.45, GAP = 0.55, LEAST = 11, MOST = 23, wide = (t, s = SIZE) => wideOf(t) * s * CAP;      // in squares: the letters, how much board there is beside a strip, how far apart two columns are, and how wide a board is
const PALE = { ink: '#4a2616', rim: '#fff3df' }, DARK = { ink: '#2b1208', rim: '#ffd0a0' }, WOOD = { ink: '#2f1a0c', rim: '#e0b27c' };
let shared = null; const viewOf = () => (shared ||= new ObjectView({ room: 0.7 }));
export const canBoard = () => ObjectView.can;

export class Board {
  // box: the section it is in. title: a text. rows: [{ e, text, key, thing, look, heading, plain, on() }], e being the element of each in `list`. foot: buttons for the lower batten. find: a line to write on, or null. shut: the button that puts it away.
  constructor({ box, title, list, rows, foot, find, shut }) {
    Object.assign(this, { box, list, rows, foot, find, shut, title }); this.v = viewOf(); this.made = new Map(); this.v.move = (t) => this.pose(t); box.classList.add('wareboard'); box.prepend(this.v.canvas);
    const parts = rows.map((r) => r.text.replace(/^\t+/, '').split(/ {2,}|\t+/).filter(Boolean)); this.parts = parts; const cols = []; parts.forEach((p) => { if (p.length > 1) p.slice(0, -1).forEach((t, i) => { cols[i] = Math.max(cols[i] || 0, wide(t)); }); }); this.cols = cols;
    this.keyed = rows.some((r) => r.key); this.things = rows.some((r) => r.thing); this.needs = Math.max(wide(title) * 1.12 + 1.6, ...parts.map((p) => this.indent + (p.length > 1 ? this.tab(p.length - 1) : 0) + wide(p.at(-1)) + 0.7)) + SIDE * 2;
    this.again = () => this.lay(); addEventListener('resize', this.again); list.addEventListener('scroll', () => this.v.wake(), { passive: true }); for (const e of ['pointerover', 'focusin']) box.addEventListener(e, (ev) => this.point(ev.target)); box.addEventListener('pointerleave', () => this.point(null));
  }
  get indent() { return (this.keyed ? 1.05 : 0.4) + (this.things ? 1.15 : 0); }
  tab(n) { return this.cols.slice(0, n).reduce((s, w) => s + w + GAP, 0); }
  // How big: as wide as its longest line and as high as there is room for. A phone has it from one side to the other.
  lay() {
    const small = touch.matches, unit = small ? Math.min(37, innerWidth / 10.4) : 35, room = small ? innerHeight * 0.86 : innerHeight - (parseFloat(getComputedStyle(document.body).getPropertyValue('--tablet-h')) || 110) - 34, w = small ? innerWidth / unit - 0.5 : Math.max(LEAST, Math.min(MOST, innerWidth / unit - 1, this.needs)), step = small ? 1.1 : 1, top = 1.25, shown = this.rows.filter((r) => !r.e.hidden).length;
    this.step = step; this.top = top; const most = Math.max(2, Math.floor((room / unit - top - 1.6) / step)); this.many ??= this.rows.length > most; const low = this.foot.length || this.many || this.find && !this.find.hidden ? 1.25 : 0.55, n = Math.max(this.many ? most : 1, Math.min(most, this.many ? most : shown)), h = top + n * step + 0.24 + low; Object.assign(this, { w, h, low }); this.made.clear(); this.v.lay(w, h, unit); const { v } = this;
    Object.assign(this.box.style, { width: `${w * unit}px`, height: `${h * unit}px` }); v.put({ kind: 'prop', name: 'ware-board', cols: w, rows: h - 0.3 }, { x: w / 2, y: h / 2 }); v.put({ kind: 'prop', name: 'ware-batten', cols: w, rows: top }, { x: w / 2, y: top / 2, z: 0.12 }); v.put({ kind: 'prop', name: 'ware-batten', cols: w, rows: low }, { x: w / 2, y: h - low / 2, z: 0.12 });
    this.said = null; this.say(this.title); v.put('spellbook-shut', { x: w - 0.25, y: 0.3, z: 0.75, s: 1.25 }); v.over(this.shut, w - 0.9, -0.35, 1.3, 1.3);
    v.over(this.list, SIDE, top, w - SIDE * 2, n * step + 0.24); this.list.style.setProperty('--step', `${step * unit}px`); this.list.style.setProperty('--ends', `${0.12 * unit}px`);
    let x = w - 0.75; this.bits = [...this.foot].reverse().map((b) => { const text = b.dataset.say, main = b.classList.contains('main'), wd = Math.max(main ? 2.4 : 1.7, wide(text) + 0.75), g = v.put({ kind: 'prop', name: main ? 'ware-bit-main' : 'ware-bit', cols: Math.round(wd * 5) / 5 }, { x: x - wd / 2, y: h - low / 2, z: 0.7 }); v.cut(text, { x: 0, y: 0, z: 0.3, w: wd - 0.2, into: g, ...(main ? DARK : PALE) }); v.over(b, x - wd, h - low / 2 - 0.55, wd, 1.1); x -= wd + 0.2; return { b, g }; });
    if (this.find && !this.find.hidden) { const wd = Math.max(2.4, Math.min(7, x - 0.7)); v.put({ kind: 'prop', name: 'ware-bit', cols: Math.round(wd * 5) / 5 }, { x: 0.7 + wd / 2, y: h - low / 2, z: 0.7 }); v.over(this.find, 0.85, h - low / 2 - 0.42, wd - 0.3, 0.84); this.find.style.fontSize = `${unit * 0.46}px`; }
    v.start(); v.wake();
  }
  // What the upper batten says: what this is, or how many are to be taken.
  say(text) { if (text === this.said) return; this.said = text; const { v, w, top } = this; if (this.head) this.head.removeFromParent(); this.head = v.cut(text, { x: (w - 0.9) / 2 + 0.3, y: top / 2, z: 0.76, w: w - 1.9, size: 0.52, align: 'left', ...WOOD }); }
  // The strips that can be seen, wherever the list has been scrolled to. Those that go under a batten are gone behind it.
  pose() {
    const { v, step, top, made, list } = this, u = v.unit, from = list.scrollTop / u, end = this.h - this.low; if (!step) return;
    for (const r of this.rows) {
      const y = r.e.hidden ? -9 : top + r.e.offsetTop / u + step / 2 - from, there = y > top - step / 2 - 0.02 && y < end + step / 2 + 0.02, on = !!r.on?.(), sign = `${on}:${r.count?.() || ''}`; let m = made.get(r); if (!there) { if (m) m.g.visible = false; continue; } if (m && m.sign !== sign) { m.g.removeFromParent(); m = null; } if (!m) { m = { g: this.strip(r, on), sign }; made.set(r, m); }
      const near = this.on === r.e; m.g.visible = true; m.g.position.set(this.w / 2, -y, near ? 0.12 : 0);
    }
    for (const { b, g } of this.bits || []) g.position.z = this.on === b ? 0.82 : 0.7;
  }
  strip(r, on) {
    const { v } = this, w = this.w - SIDE * 2, g = v.put({ kind: 'prop', name: r.heading || r.plain ? 'ware-none' : on ? 'ware-strip-on' : 'ware-strip', cols: Math.round(w * 4) / 4 }), left = -w / 2, inks = on ? DARK : r.look ? { ...PALE, ink: inkOf(r.look) || PALE.ink } : PALE;
    const i = this.rows.indexOf(r), bare = r.heading || r.plain, words = (t, x, room, size = SIZE, more = {}) => { const lines = size === SIZE && wide(t) > room && wide(t, SMALL) > room * 1.02 ? half(t) : [t], s = lines.length > 1 ? SMALL : size; v.cut(lines.map((text) => ({ text, head: true })), { x: x + room / 2, y: 0, z: bare ? 0.05 : 0.29, w: room, size: s, align: 'left', into: g, ...(bare ? WOOD : inks), ...more }); };
    if (r.key && !bare) v.cut(r.key, { x: left + 0.55, y: 0, z: 0.3, w: 0.8, size: 0.5, into: g, ...(on ? { ink: '#ffe9cf', rim: '#8a3a14' } : inks) });
    if (r.thing) { const spot = this.v.laid, hold = v.put({ kind: 'prop', name: 'ware-none' }, { x: left + 1.55, y: 0, z: 0.55, into: g }); hang(r.thing, 0.86, 0.95).then((o) => { if (this.v.laid === spot) { hold.add(o); v.wake(); } }).catch(() => {}); }
    const p = this.parts[i], at = left + (bare ? 0.1 : this.indent), right = w / 2 - 0.3, count = r.count?.(); p.forEach((t, n) => { const x = at + this.tab(n), room = Math.max(0.6, (n < p.length - 1 ? this.cols[n] + GAP * 0.6 : right - x - (count ? 2.2 : 0))); if (x < right) words(t, x, Math.min(room, right - x), SIZE); }); if (count) v.cut(count, { x: right - 1, y: 0, z: 0.3, w: 2, size: 0.4, align: 'right', into: g, ...inks });
    return g;
  }
  point(e) { const on = e?.closest?.('.row, .bit') || null; if (on === this.on) return; this.on = on; this.v.wake(); }
  // Something has been chosen, found or let go. seats: there are other strips now.
  tell() { this.v.wake(); }
  gone() { removeEventListener('resize', this.again); this.v.stop(); this.v.clear(); this.made.clear(); }
}
// In two lines of about the same length.
function half(text) { const words = text.split(' '); let best = [text], least = Infinity; for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(' '), words.slice(i).join(' ')], w = Math.max(wide(two[0]), wide(two[1])); if (w < least) { least = w; best = two; } } return best; }
