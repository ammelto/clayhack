// What the great deeds are, and how rich a game was. The server that makes the cards of shared runs (server/card.js) asks this too, so there is nothing here but numbers.
const { max, min, sqrt } = Math, count = (list) => list?.length || 0, log = (v) => Math.log10(max(1, v)), cl = (v) => max(0, min(1, v));
// From the easiest to the hardest.
export const HARD = ['puzzle', 'mine', 'grotto', 'heroes', 'forge', 'vampire', 'library', 'heaven'];
// How rich a game has made it, from 0 to 1, by all that was won; and how fine it is for that: 0 rough, 1 good, 2 the best.
export function richOf(won) {
  const finds = won.finds.reduce((s, f) => s + f.many, 0), q = cl(0.34 * sqrt(count(won.slain) / 80) + 0.2 * (log(won.gold) / 4.8) + 0.16 * sqrt(count(won.cups) / 22) + 0.1 * (count(won.items) / 14) + 0.08 * (count(won.rosettes) / 7) + 0.07 * sqrt(won.gems / 45) + 0.05 * min(1, finds / 4));
  return max(cl((q - 0.2) / 0.75), (won.rooms.length - 1) / 7);
}
export const gradeOf = (rich) => (rich < 0.3 ? 0 : rich < 0.72 ? 1 : 2);
