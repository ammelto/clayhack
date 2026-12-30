// Reads what NetHack shows when a game is over: pages of text and lists, laid out for 80 columns. earned.js makes the treasures of them, facts.js the card. No three.js here.
import { nameOf } from './tower.js';

// NetHack's pages of text: headings end in a colon and stand at the margin, what is under them is set in.
export function sections(lines) {
  const out = []; for (const l of lines) { if (!l.trim()) continue; if (/^\S.*:$/.test(l)) out.push({ head: l.slice(0, -1), lines: [] }); else { if (!out.length) out.push({ head: null, lines: [] }); out.at(-1).lines.push({ text: l }); } } return out;
}

// NetHack breaks its sentences to fit 80 columns. Put them together again.
export const together = (lines) => { const out = []; for (const l of lines) if (/^\s*[a-z]/.test(l) && out.length && !/[.:!?]\s*$/.test(out.at(-1)) && out.at(-1).trim()) out.push(`${out.pop()} ${l.trim()}`); else out.push(l); return out; };

// "Your strength was 18/50 (limit:18/100)." How strong that is, up to 1. Exceptional strength goes from 18/01 to 18/100, on the way to 19. null for any other line.
export function strength(line) {
  const m = /^\s*Your (?:strength|dexterity|constitution|intelligence|wisdom|charisma) (?:was|is) (\d+)(?:\/(\d+|\*\*))?(?: \(.*\))?\.$/.exec(line); if (!m) return null; const [, n, more] = m;
  return Math.min(1, (+n + (more ? (more === '**' ? 100 : +more) / 101 : 0)) / 25);
}

// The words on NetHack's gravestone, which it draws with punctuation, and what comes after it.
export function grave(lines) {
  const words = lines.map((l) => /\|(.*)\|/.exec(l)?.[1].trim()).filter((t) => t && !/^[*\s]+$/.test(t)), foot = lines.findLastIndex((l) => /_\)?_*$|\/\\/.test(l));
  return { words, after: together((words.length ? lines.slice(foot + 1) : lines).map((l) => l.trim()).filter(Boolean)) };
}

// The page that tells how it ended.
const LAST = /^You were level \d+ .* when you (.*)\.$/;
export const ending = ({ text = [], pages = [] }) => pages.find((p) => p.lines?.some((t) => LAST.test(t)))?.lines || text;

// All that NetHack said of a level, in one line: "Level 2: A fountain."
// The same, a line for each thing, without the name of the level. What NetHack broke over two lines is one again. slain: the names of those the hero first slew there.
export function about(f, slain = []) {
  const out = []; let open = false; for (const l of [f.note && `"${f.note}"`, f.here && `${f.you || 'You were here'}.`, ...f.lines]) { if (!l) continue; if (open) out[out.length - 1] += ` ${l.trim()}`; else out.push(l.trim()); open = !/[.!?"]$/.test(l); }
  if (slain.length) out.push(`First of their kind slain here: ${[...new Set(slain)].join(', ')}.`); return out.length ? out : ['Nothing of note.'];
}
export const tell = (f) => { const all = [f.note && `"${f.note}"`, f.here && `${f.you || 'You were here'}.`, ...f.lines].filter(Boolean); return `${nameOf(f)}${all.length ? `: ${all.join(' ')}` : ''}`; };
