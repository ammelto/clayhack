// Gathering some of the things NetHack has listed, whatever picture they are shown in: ui/pile.js and ui/counter.js. The keys are NetHack's own for a list.
// What it needs of the picture: items(), mark(item, on), tell(), take() and leave().
import { hot } from './hot.js';

export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export const place = (e, r) => { for (const k of ['left', 'top', 'width', 'height']) e.style[k] = `${r[k]}px`; return e; };

export class Gather {
  start() { this.picked = new Map(); this.count = ''; this.on = null; }
  button(text, onClick, key = '', cls = 'btn') { const b = el('button', cls, text); b.type = 'button'; b.onclick = onClick; return hot(b, key); }
  // Gather it, or put it back. After a number, only so many. `some`: whether there can be a number.
  choose(it, on) { const n = this.count ? +this.count : -1; this.count = ''; if (n === 0 || on === false || (on === undefined && n < 0 && this.picked.has(it.index))) this.picked.delete(it.index); else this.picked.set(it.index, n); this.mark(it, this.picked.has(it.index)); this.tell(); }
  each(on) { for (const it of this.items()) this.choose(it, on ?? !this.picked.has(it.index)); }
  get chosen() { return this.picked.size ? this.picked : new Map(this.items().map((i) => [i.index, -1])); }
  key(k) {
    const list = this.items(), it = list.find((i) => i.key === k), kin = list.filter((i) => i.group && i.group === k);
    if (it) this.choose(it); else if (this.some && /\d/.test(k) && (this.count || k !== '0')) { this.count += k; this.tell(); } else if (kin.length) for (const i of kin) this.choose(i);
    else if (k === '\x1b') { if (this.count) { this.count = ''; this.tell(); } else this.leave(); } else if (k === '\r') this.take(); else if (k === ' ') { if (this.picked.size) this.take(); else this.leave(); } else if (/[.,]/.test(k)) this.each(true); else if (/[-\\]/.test(k)) this.each(false); else if (/[@~]/.test(k)) this.each(); return true;
  }
}
