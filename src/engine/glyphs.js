// Turns NetHack's glyph numbers into names, using tables generated from the same source as the engine.
import tables from '../data/tables.json' with { type: 'json' };
import { CLASS_NAMES } from '../protocol.js';

const KINDS = ['symbol', 'monster', 'pet', 'detected', 'ridden', 'corpse', 'statue', 'object', 'unseen', 'warning', 'swallow', 'unexplored', 'nothing'];
const starts = tables.runs.map((r) => r[0]);
const symbolNames = new Map(tables.symbols.map(([i, name]) => [i, name]));

// NetHack's monster classes, in its own order: a to z, A to Z, then the odd ones. A ghost's letter is a space.
const LETTERS = '?abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@ \'&;:~]';
export const version = tables.version;
export const monsters = tables.monsters.map(([name, letter, color, size, fights]) => ({ name, letter: LETTERS[letter] || '?', color, size, fights }));      // fights: its kinds of attack, as monattk.h numbers them

export function decode(glyph) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= glyph) lo = m; else hi = m - 1; }
  const [start, kind, first] = tables.runs[lo];
  return { kind: KINDS[kind], index: kind ? first + glyph - start : 0 };
}
// NetHack has five sets of its eleven wall pieces, one after another, straight after solid stone (include/display.h).
const STONE = tables.runs.find((r) => r[1] === 0)[0], PLACES = ['main', 'mines', 'gehennom', 'ludios', 'sokoban'];
export const wallStyle = (glyph) => PLACES[Math.floor((glyph - STONE - 1) / 11)];
export const symbolName = (i) => symbolNames.get(i) || 'S_stone';
export const monster = (i) => monsters[i] || { name: 'creature', letter: '?', color: 7, size: 2 };
export const soundName = (i) => tables.sounds[i - 1] || 'thud';
export const objectName = (i) => tables.objects[i]?.[0] || 'strange object';
export const objectClass = (i) => CLASS_NAMES[tables.objects[i]?.[1]] || 'illegal';

// Symbols that flash across the map rather than being part of it: beams, explosions, a swallower's insides.
export const isEffect = (sym) => /^S_(vbeam|hbeam|lslant|rslant|digbeam|flashbeam|boom|ss\d|sw_|expl_|goodpos|poisoncloud|cloud)/.test(sym) && sym !== 'S_cloud';
