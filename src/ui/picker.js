// A row of choices of which one is pressed. `row.mark(v)` shows another as chosen without choosing it.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export function chip(text, onClick) { const b = el('button', 'chip', text); b.type = 'button'; b.onclick = onClick; return b; }
export function picker(title, options, choose, now = '') {
  const row = el('div', 'field'), group = el('div', 'chips'); group.setAttribute('role', 'group'); group.setAttribute('aria-label', title); row.append(el('span', '', title), group);
  row.mark = (v) => { for (const b of group.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
  for (const [v, text] of options) { const b = chip(text, () => { row.mark(v); choose(v); }); b.dataset.v = v; group.append(b); } row.mark(now); return row;
}
export const CONTROLS = [['clayhack', 'ClayHack'], ['classic', 'Classic']], VIEWS = [['third', 'Third person'], ['first', 'First person']];
