// Something to read, carved in clay. What the hero reads in passing comes up beside the game, and goes when the player does the next thing. A whole page
// of it stays until the player carries on. Either way the words themselves are there too, for whoever does not read them from a picture.
import { pageOfWords, readingsIn } from '../game/reading.js';
import { canDraw } from '../view/icons.js';
import { carve } from '../view/reading.js';
import { hot } from './hot.js';
import { el } from './gather.js';

export class Reading {
  constructor(root) { this.root = root; this.box = el('div'); this.box.id = 'reading'; this.box.setAttribute('aria-hidden', 'true'); root.append(this.box); this.turn = 0; }      // the messages have the same words, and are read out
  // From the messages of a turn. Only the last of them: there is one place to look at.
  heard(messages) { const last = readingsIn(messages).at(-1); if (!last || !canDraw()) return; this.close(); const t = this.turn; this.soon = setTimeout(() => carve(last, Math.min(440, innerWidth - 28), (c) => { if (c && t === this.turn) this.box.replaceChildren(c); }).catch(console.warn), 60); }
  close() { this.turn++; clearTimeout(this.soon); if (this.box.firstChild) this.box.replaceChildren(); }

  // A page in place of the plain card, or null if it is not one.
  page(ask, done) {
    const it = canDraw() && pageOfWords(ask); if (!it) return null; this.close();
    const box = el('section', 'readpage'), roll = el('div', 'roll'), words = el('p', 'unseen', it.words.join('\n').trim()), ok = hot(el('button', 'btn main', 'Carry on'), ' '); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', it.from || 'Something to read'); roll.tabIndex = 0; roll.append(words); ok.type = 'button'; ok.onclick = done;
    if (it.from) box.append(el('p', 'label', it.from)); box.append(roll, ok); carve(it, Math.min(640, innerWidth - 20), (c) => { if (!c) { words.className = 'plain'; return; } c.setAttribute('aria-hidden', 'true'); roll.prepend(c); }).catch((e) => { console.warn(e); words.className = 'plain'; });
    const by = (n) => { roll.scrollBy(0, n); return true; }; return { box, open: { key: (k) => { if (k === 'j' || k === 'k') by(k === 'j' ? 60 : -60); else if (/^[\r\x1b ]$/.test(k)) done(); return true; }, arrow: (n) => (/up/i.test(n) ? by(-60) : /down/i.test(n) ? by(60) : false), click: done } };
  }
}
