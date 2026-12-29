// The level as NetHack would draw it on a terminal, in the player's own symbol set and colours (options symset, roguesymset,
// S_..., glyph, boulder). An extra to the clay, for those who read letters better. Reads State; never changes it.
import { COLS, ROWS } from '../protocol.js';

const INK = ['#7d86b8', '#ef6a5c', '#5fc27a', '#c9945a', '#7f9dff', '#d77fd0', '#55c4cf', '#d6d1da', '#8f8a96', '#ffa04d', '#9be35f', '#ffe066', '#9dbdff', '#ff9ed6', '#8cf0ee', '#ffffff'];
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
export class TextMap {
  // pick(square, look) is told of clicks. look: it was the other button.
  constructor(box, pick) {
    this.box = box; this.page = document.createElement('pre'); box.replaceChildren(this.page); this.on = false;
    const at = (e) => { const r = this.page.getBoundingClientRect(), x = 1 + Math.floor((e.clientX - r.left) / r.width * (COLS - 1)), y = Math.floor((e.clientY - r.top) / r.height * ROWS); return x > 0 && x < COLS && y >= 0 && y < ROWS ? { x, y } : null; };
    this.page.onclick = (e) => { const s = at(e); if (s) pick(s, false); }; this.page.oncontextmenu = (e) => { e.preventDefault(); const s = at(e); if (s) pick(s, true); };
  }
  show(on) { this.on = on; this.box.hidden = !on; }
  draw(state, aim = null) {
    if (!this.on) return; const page = document.createDocumentFragment(), me = state.hero, eye = aim || me; let run = null, style = null;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 1; x < COLS; x++) {
        const c = state.cell(x, y), t = c?.text, here = eye?.x === x && eye.y === y, who = state.creatureAt(x, y), ch = t?.ch || ' ';
        const cls = [here && (aim ? 'aim' : 'me'), c?.aim && 'fits', who?.pet && 'pet'].filter(Boolean).join(' '), color = ch === ' ' && !cls ? '' : t?.tint != null ? hex(t.tint) : t ? INK[t.color] : '', now = `${cls}|${color}`;
        if (now !== style) { run = document.createElement('span'); if (cls) run.className = cls; if (color) run.style.color = color; page.append(run); style = now; } run.append(ch);
      }
      page.append('\n'); style = null;
    }
    this.page.replaceChildren(page); const w = this.page.scrollWidth; if (eye && w > this.box.clientWidth) this.box.scrollLeft = (eye.x / COLS) * w - this.box.clientWidth / 2;
  }
}
