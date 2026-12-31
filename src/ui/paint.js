// The colours and styles a player asks for with NetHack's own hilite_status and menucolor rules.
// NetHack's sixteen colours, dark enough to carry white words. 8 means none.
const PAINT = ['#3a3440', '#b3372c', '#2f7a3c', '#7d5527', '#3158b4', '#94398f', '#1f7580', '#6b6670', '', '#b8500f', '#3f7d18', '#866300', '#4a6fd0', '#b83f86', '#1c7a7a', '#554f5c'];
// The same colour, for words that are cut into clay. Nothing, when there is none.
export const inkOf = (look) => (look?.color !== undefined && PAINT[look.color]) || '';
export function paint(el, look) {
  el.classList.toggle('look', !!look && (look.color !== undefined || !!look.inverse)); for (const k of ['bold', 'dim', 'italic', 'underline', 'blink']) el.classList.toggle(k, !!look?.[k]);
  el.style.background = look?.color !== undefined ? PAINT[look.color] : look?.inverse ? '#3a2a35' : ''; return el;
}
