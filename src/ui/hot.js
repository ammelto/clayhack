// The key that does the same as a button, written on it. They show in first person, where the mouse is busy looking round.
import { settings } from '../settings.js';
import { hotkey } from './controls/schemes.js';

export function cap(text) { const k = document.createElement('kbd'); k.className = 'hot'; k.textContent = text; k.setAttribute('aria-hidden', 'true'); return k; }
// `key` is NetHack's. `answering`: it answers a menu or a question, so a letter is just that letter.
export function hot(button, key, answering = true) {
  button.querySelector('.hot')?.remove(); const text = key && hotkey(key, settings.get('controls'), answering); if (text && text !== button.textContent) button.append(cap(text)); return button;
}
