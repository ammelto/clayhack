// What a treasure room is worth, and how the rooms won in one game share it. The server that makes the cards of shared runs (server/card.js) asks this too, so there is nothing here but numbers.
const { max, min, sqrt } = Math, count = (list) => list?.length || 0, log = (v) => Math.log10(max(1, v)), cl = (v) => max(0, min(1, v));
// How hard each is to earn. The hardest stands at the back in the middle, and the rest go out from it to both sides.
export const HARD = ['puzzle', 'mine', 'grotto', 'heroes', 'forge', 'vampire', 'library', 'heaven'];
// The rooms run round the wall from the right (0) to the left (1), with a seam between one and the next.
export function segments(rooms) {
  const by = [...rooms].sort((p, q) => HARD.indexOf(q.type) - HARD.indexOf(p.type)), n = by.length; if (n === 1) return { list: by, ends: [0, 1] }; if (n === 2) return { list: [by[1], by[0]], ends: [0, 0.5, 1] };
  const right = [], left = []; by.slice(1).forEach((q, i) => (i % 2 ? right : left).push(q)); const mid = n < 5 ? 0.36 : 0.24, side = (1 - mid) / 2, ends = [0]; right.forEach(() => ends.push(ends.at(-1) + side / right.length)); ends.push(ends.at(-1) + mid); left.forEach(() => ends.push(ends.at(-1) + side / left.length)); ends[n] = 1; return { list: [...right.reverse(), by[0], ...left], ends };
}

// How rich a game has made it, from 0 to 1, by all that was won; and how fine it is for that: 0 rough, 1 good, 2 the best.
export function richOf(won) {
  const finds = won.finds.reduce((s, f) => s + f.many, 0), q = cl(0.34 * sqrt(count(won.slain) / 80) + 0.2 * (log(won.gold) / 4.8) + 0.16 * sqrt(count(won.cups) / 22) + 0.1 * (count(won.items) / 14) + 0.08 * (count(won.rosettes) / 7) + 0.07 * sqrt(won.gems / 45) + 0.05 * min(1, finds / 4));
  return max(cl((q - 0.2) / 0.75), (won.rooms.length - 1) / 7);
}
export const gradeOf = (rich) => (rich < 0.3 ? 0 : rich < 0.72 ? 1 : 2);
