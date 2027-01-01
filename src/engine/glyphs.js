// Turns NetHack's glyph numbers into names, using tables generated from the same source as the engine.
import tables from '../data/tables.json' with { type: 'json' };
import { CLASS_NAMES } from '../protocol.js';

const KINDS = ['symbol', 'monster', 'pet', 'detected', 'ridden', 'corpse', 'statue', 'object', 'unseen', 'warning', 'swallow', 'unexplored', 'nothing'];
const starts = tables.runs.map((r) => r[0]);
const symbolNames = new Map(tables.symbols.map(([i, name]) => [i, name]));

// NetHack's monster classes, in its own order: a to z, A to Z, then the odd ones. A ghost's letter is a space.
const LETTERS = '?abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@ \'&;:~]';
const MOVES = ['air', 'feet', 'belly'];      // how a creature gets about: off the floor, on its feet, or on its belly
export const version = tables.version;
export const monsters = tables.monsters.map(([name, letter, color, size, fights, moves, difficulty]) => ({ name, letter: LETTERS[letter] || '?', color, size, fights, moves: MOVES[moves], difficulty }));      // fights: its kinds of attack, as monattk.h numbers them. difficulty: how tough NetHack says it is, from 1

export function decode(glyph) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= glyph) lo = m; else hi = m - 1; }
  const [start, kind, first] = tables.runs[lo];
  return { kind: KINDS[kind], index: kind ? first + glyph - start : 0 };
}
// Every creature has a glyph for each gender: first all the male ones, then all the female.
const FEMALE = tables.runs.filter((r) => r[1] === 1)[1][0];
export const isFemale = (glyph) => glyph >= FEMALE;
// NetHack has five sets of its eleven wall pieces, one after another, straight after solid stone (include/display.h).
const STONE = tables.runs.find((r) => r[1] === 0)[0];
export const PLACES = ['main', 'mines', 'gehennom', 'ludios', 'sokoban'];      // in the order of NetHack's enum level_walls
export const wallStyle = (glyph) => PLACES[Math.floor((glyph - STONE - 1) / 11)];
export const symbolName = (i) => symbolNames.get(i) || 'S_stone';
// How big a creature is, from tiny (0) to gigantic (7), if only its name is known.
export const sizeNamed = (name) => single.get(name)?.size ?? 2;
export const monster = (i) => monsters[i] || { name: 'creature', letter: '?', color: 7, size: 2 };
// The creature a line of NetHack's lists of the dead is about, and how many: "  3 jackals", "a newt", "the Oracle". Or null.
const ODD = { mumak: 'mumakil', djinni: 'djinn', erinys: 'erinyes', Nazgul: 'Nazgul', 'lurker above': 'lurkers above', 'Master of Thieves': 'Masters of Thieves', 'Minion of Huhetotl': 'Minions of Huhetotl', 'Wizard of Yendor': 'Wizards of Yendor' };
export const plurals = (name) => (ODD[name] ? [ODD[name]] : [name, `${name}s`, `${name}es`, name.replace(/y$/, 'ies'), name.replace(/fe?$/, 'ves'), name.replace(/man$/, 'men'), name.replace(/us$/, 'i'), name.replace(/um$/, 'a'), name.replace(/s$/, 'es'), name.replace(/(ex|ix)$/, 'ices'), name.replace(/(\w+)( hatchling)$/, '$1$2s')]);
const single = new Map(), many = new Map(); for (const m of monsters) { if (!single.has(m.name)) single.set(m.name, m); for (const p of plurals(m.name)) if (!many.has(p)) many.set(p, m); }
export function creatureIn(line) {
  const t = line.trim().replace(/ \((extinct|\w+|\d+ times)\)$/, ''), n = /^(\d+) (.*)$/.exec(t), name = (n ? n[2] : t).replace(/^(an?|the) /, ''), m = n ? many.get(name) : single.get(name) || many.get(name); if (!m) return null;
  const times = /\((once|twice|thrice|(\d+) times)\)$/.exec(line), count = n ? +n[1] : times ? { once: 1, twice: 2, thrice: 3 }[times[1]] ?? +times[2] : 1, { fights, moves, difficulty, ...who } = m; return { ...who, count };
}
export const soundName = (i) => tables.sounds[i - 1] || 'thud';
export const objectName = (i) => tables.objects[i]?.[0] || 'strange object';
export const objectHeft = (i) => tables.objects[i]?.[2] || 0;      // how hard it comes down: scripts/gen-tables.c works it out
export const objectClass = (i) => CLASS_NAMES[tables.objects[i]?.[1]] || 'illegal';

// Symbols that flash across the map rather than being part of it: beams, explosions, a swallower's insides.
export const isEffect = (sym) => /^S_(vbeam|hbeam|lslant|rslant|digbeam|flashbeam|boom|ss\d|sw_|expl_|goodpos|poisoncloud|cloud)/.test(sym) && sym !== 'S_cloud';
