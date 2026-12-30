// How far along the game a thing belongs: 0 is early, 1 is late. Early things are heavy and warm, later ones more intricate and uneasy: one number sets both.
// It belongs to the thing itself, so a gnome is the same gnome wherever it is met. Only the hero moves along it.
import { monsters } from '../engine/glyphs.js';

const EARLY = 3, LATE = 20;      // NetHack's difficulty of a gnome, and of a red dragon
const hard = new Map(); for (const { name, difficulty } of monsters) hard.set(name, Math.max(difficulty, hard.get(name) ?? 0));      // a were has two forms of one name: they are one creature
export const lateOf = (name) => Math.min(1, Math.max(0, ((hard.get(name) ?? EARLY) - EARLY) / (LATE - EARLY)));

// Which of NetHack's nine rank titles goes with a level of experience, from 0 (xlev_to_rank in botl.c).
export const RANKS = 9;
export const rankOf = (level) => (level <= 2 ? 0 : level <= 30 ? Math.floor((level + 2) / 4) : 8);
// The hero's place, one step for each title. It sets their shape only: their mood is the player's own.
export const lateOfHero = (level) => rankOf(level) / (RANKS - 1);
