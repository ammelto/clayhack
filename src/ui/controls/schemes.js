// What each key means. Two schemes: 'clayhack', for hands used to other games, and 'classic', which is NetHack's own keys.
// Plain functions and no page, so all of it can be tested.
import { digitsOn, gameKey, walk } from '../input.js';

// The eight ways to go, clockwise from up the map. A step is a place in this ring, counted from straight ahead.
export const RING = ['k', 'u', 'l', 'n', 'j', 'b', 'h', 'y'];
const DIGITS = ['8', '9', '6', '3', '2', '1', '4', '7'], WASD = { w: 0, d: 2, s: 4, a: 6 }, ARROWS = { ArrowUp: 0, ArrowRight: 2, ArrowDown: 4, ArrowLeft: 6 };
export const DELTA = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
export const ahead = (step, facing) => (step + (facing ?? 0) + 8) % 8;
// The key NetHack wants for a step. `facing` is which way is up in the picture, or nothing when that is up the map.
export const stepKey = (step, run, facing) => { const k = RING[ahead(step, facing)]; return walk(run ? k.toUpperCase() : k); };
// Which of the eight a push or a distance points to: x to the right, y down.
export const sector = (x, y) => (Math.round(Math.atan2(x, -y) / (Math.PI / 4)) + 8) % 8;
export const asksWay = (ask) => ask?.kind === 'key' && /direction/i.test(ask.query || '');
// What NetHack says it can be, where it does: "In what direction do you want to dig? [hjk>]". Which of the eight ways, and which of up and down; all of them where it says nothing.
export function waysIn(query) {
  const list = /\[([^\]]+)\]\s*$/.exec(query || '')?.[1]; if (!list) return { ways: RING.map((_, i) => i), more: ['.', '<', '>'] };
  return { ways: RING.map((_, i) => i).filter((i) => list.includes(RING[i]) || list.includes(DIGITS[i])), more: ['.', '<', '>'].filter((k) => list.includes(k)) };
}
// The key for each of the eight steps, from straight on, as it is written on the keyboard. A slanting one is two keys at once as well, but one is easier to hit.
export const wayKeys = (scheme) => RING.map((_, i) => (scheme === 'clayhack' && 'WDSA'[i / 2]) || walk(RING[i]).toUpperCase());

// The letter on a key, whatever Alt or the keyboard's language makes of it.
const letter = (e) => (/^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : '');
export const wasd = (e) => WASD[letter(e)];

// What a key press asks for, or null if it is not for the game:
//   { do: 'key', key }           send NetHack this key
//   { do: 'walk', step, run, pair }   pair: two of these held together make a diagonal
//   { do: 'here' | 'bag' | 'settings' }
// `now` is { scheme, kind, way, facing, open, half }: the kind of ask, whether it wants a direction, which way is straight ahead,
// whether a dialog is up, and whether a command is half typed.
export function read(e, { scheme, kind = 'command', way = false, facing = null, open = false, half = false }) {
  if (e.metaKey || e.isComposing) return null;
  const command = kind === 'command' && !open, modern = scheme === 'clayhack', plain = !e.ctrlKey && !e.altKey;
  if (e.key === 'Escape' && command && !half) return { do: 'settings' };
  if (command || way || kind === 'position') {
    if (modern && plain && wasd(e) !== undefined) return { do: 'walk', step: wasd(e), run: e.shiftKey, pair: true };
    if (modern && plain && e.key in ARROWS) return { do: 'walk', step: ARROWS[e.key], run: e.shiftKey, pair: true };
    if (facing !== null && e.ctrlKey && !e.altKey && command && !digitsOn() && RING.includes(letter(e))) return { do: 'key', key: String.fromCharCode(RING[ahead(RING.indexOf(letter(e)), facing)].charCodeAt(0) - 96) };      // NetHack's rush
    if (facing !== null && !e.ctrlKey) {      // with the camera gone round, what is up the map as a rule is straight ahead
      const k = gameKey(e), step = ARROWS[e.key] ?? (k ? (digitsOn() ? DIGITS.indexOf(k) : RING.indexOf(k.toLowerCase())) : -1);
      if (step >= 0) return { do: 'walk', step, run: !digitsOn() && k !== k.toLowerCase() };
    }
  }
  if (modern) {
    if (e.altKey && !e.ctrlKey && letter(e)) return { do: 'key', key: e.shiftKey ? letter(e).toUpperCase() : letter(e) };
    if (command && plain) {
      if (e.key === ' ') return { do: 'key', key: 's' }; if (e.key === 'Tab' && !e.shiftKey) return { do: 'bag' }; if (e.key === 'Enter') return { do: 'here' };
    }
  }
  const key = gameKey(e); return key === null ? null : { do: 'key', key };
}
// Keys that only begin a command: a count, or how to do the next one.
export const begins = (key) => (digitsOn() ? /^[nmFgG5-]$/ : /^[mFgG0-9]$/).test(key);

// What to press for a key of NetHack's, in words. `answering` is for menus and questions, where every letter is
// itself. test/controls.test.js presses each of them to see that it does what it says.
const NAMED = { '\x1b': 'Esc', '\r': 'Enter', ' ': 'Space', '\t': 'Tab' };
export function hotkey(key, scheme, answering = false) {
  if (NAMED[key]) return NAMED[key]; if (key < ' ') return `Ctrl+${String.fromCharCode(key.charCodeAt(0) + 64)}`; if (answering || !/[a-z]/i.test(key)) return key;
  const up = key.toUpperCase(), shift = key === up ? 'Shift+' : ''; if (scheme !== 'clayhack') return shift + up;
  return key === 'i' ? 'Tab' : key === 's' ? 'Space' : key.toLowerCase() in WASD ? `Alt+${shift}${up}` : shift + up;
}

// The short list in the settings: [what, how].
export function keysFor(scheme, touch) {
  const modern = scheme === 'clayhack';
  if (touch) return [
    ['Walk, fight, push', 'Push with a thumb, anywhere'], ['Go there, open', 'Tap'], [modern ? 'What can I do there?' : 'Look', 'Touch and hold'], ['Use what is at my feet', 'Tap the hero'], ['Search for ten turns', 'Hold Search'],
    ['Closer, further, the map', 'Pinch'], ['Walk behind the hero', 'Pinch as close as it goes'], ['Go round the hero', 'Twist or slide two fingers'], ['All of the messages', 'Tap your health'],
  ];
  return [
    ['Walk', modern ? 'W A S D or arrows, two at once for a diagonal' : 'Arrows, number pad, or h j k l y u b n'], ['Run', 'Shift and a walk key'], ['Fight, push, open', 'Walk into it, or click it'],
    ['Go round the hero', 'Drag'], ['Closer, further', 'The wheel'], ['Walk behind the hero', 'The wheel, as close as it goes'],
    [modern ? 'What can I do there?' : 'Look', 'Right-click'], ...(modern ? [['What can I do here?', 'Enter']] : []),
    ['Wait and search', modern ? 'Space' : 's'], ['Bag', modern ? 'Tab or i' : 'i'], ['The whole dungeon', 'Ctrl+O, Map, or as far out as it goes'], ['Any command', modern ? '/ or #, and its name' : '#, and its name'], ...(modern ? [['The commands w a s d', 'Alt and the letter']] : []), ['Settings', 'Esc'],
  ];
}
