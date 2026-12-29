// Something to read, carved in clay. What the hero reads in passing comes up beside the game, and goes when the player does the next thing. A whole page
// of it stays until the player carries on. Either way the words themselves are there too, for whoever does not read them from a picture.
import { pageOfWords } from '../game/reading.js';
import { canDraw } from '../view/icons.js';
import { ON_FLOOR } from '../game/carvings.js';
import { breakout, carve } from '../view/reading.js';
import { hot } from './hot.js';
import { el } from './gather.js';

export class Reading {
  // tile(): the tile the hero stands on, as terrain.js has it, or null while there is none.
  constructor(root, { tile = () => null } = {}) { this.root = root; this.tile = tile; this.box = el('div'); this.box.id = 'reading'; this.box.setAttribute('aria-hidden', 'true'); root.append(this.box); this.turn = 0; }      // the messages have the same words, and are read out
  // What there was to read in the messages of a turn. Only the last of it: there is one place to look at.
  heard(readings) {
    const last = readings.findLast((r) => r.words.some((w) => w.trim())); if (!last || !canDraw()) return; this.close(); const t = this.turn, put = (c) => { if (c && t === this.turn) this.box.replaceChildren(c); };
    const slab = () => carve(last, innerWidth <= 700 ? 250 : 440, put).catch(console.warn);
    // The hero may still be on the way there, or the tile on the bench. If it does not come, a plain slab does.
    const look = (tries) => { if (t !== this.turn) return; const tile = ON_FLOOR.has(last.on) && this.tile(); if (tile) put(breakout(tile, { on: last.on, text: last.words.join(' ').trim() }, 330)); else if (ON_FLOOR.has(last.on) && tries) this.soon = setTimeout(() => look(tries - 1), 120); else slab(); };
    this.soon = setTimeout(() => look(12), 60);
  }
  close() { this.turn++; clearTimeout(this.soon); if (this.box.firstChild) this.box.replaceChildren(); }

  // A page in place of the plain card, or null if it is not one.
  page(ask, done) {
    const it = canDraw() && pageOfWords(ask); if (!it) return null; this.close();
    const box = el('section', 'readpage'), roll = el('div', 'roll'), words = el('p', 'unseen', it.words.join('\n').trim()), ok = hot(el('button', 'btn main', 'Carry on'), ' '); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', it.from || 'Something to read'); roll.tabIndex = 0; roll.append(words); ok.type = 'button'; ok.onclick = done;
    if (it.from) box.append(el('p', 'label', it.from)); box.append(roll, ok); carve(it, Math.min(640, innerWidth - 20), (c) => { if (!c) { words.className = 'plain'; return; } c.setAttribute('aria-hidden', 'true'); roll.prepend(c); }).catch((e) => { console.warn(e); words.className = 'plain'; });
    const by = (n) => { roll.scrollBy(0, n); return true; }; return { box, open: { key: (k) => { if (k === 'j' || k === 'k') by(k === 'j' ? 60 : -60); else if (/^[\r\x1b ]$/.test(k)) done(); return true; }, arrow: (n) => (/up/i.test(n) ? by(-60) : /down/i.test(n) ? by(60) : false), click: done } };
  }
}
