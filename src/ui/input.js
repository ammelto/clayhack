// The keyboard, turned into the keys NetHack knows. What they mean in each control scheme is in controls/schemes.js. Arrows and the number pad walk; Shift runs.
const DIRECTION = { ArrowLeft: 'h', ArrowDown: 'j', ArrowUp: 'k', ArrowRight: 'l', Home: 'y', PageUp: 'u', End: 'b', PageDown: 'n' };
const PAD = { Numpad7: 'y', Numpad8: 'k', Numpad9: 'u', Numpad4: 'h', Numpad5: '.', Numpad6: 'l', Numpad1: 'b', Numpad2: 'j', Numpad3: 'n' };

// With NetHack's number_pad option on, digits walk and letters are commands.
const DIGIT = { h: '4', j: '2', k: '8', l: '6', y: '7', u: '9', b: '1', n: '3', '.': '.', s: 's' }; let digits = false;
export const useDigits = (on) => { digits = on; }; export const digitsOn = () => digits;
export const walk = (k) => (digits ? DIGIT[k.toLowerCase()] ?? k : k);

export function gameKey(e) {
  if (e.metaKey || e.isComposing) return null;
  const d = DIRECTION[e.key] || PAD[e.code];
  if (d) return walk(e.shiftKey ? d.toUpperCase() : d);
  if (e.key === 'Escape') return '\x1b';
  if (e.key === 'Enter') return '\r';
  if (e.key === ' ') return ' ';
  if (e.key.length !== 1) return null;
  if (e.ctrlKey) { const c = e.key.toUpperCase().charCodeAt(0); return c >= 64 && c < 96 ? String.fromCharCode(c - 64) : null; }
  return e.altKey ? null : e.key;
}
