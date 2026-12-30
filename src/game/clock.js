// What time it is in the clay class. A game is one day of it. The class comes in early in the morning, while the player chooses who to be, and the further down the hero gets the later it is. When the
// game is over the finished sculpture stands there in the evening, or at night if they got far. It has nothing to do with the player's own clock, and a shared link shows the hour it was. No three.js here.
export const OPENING = 6.8;      // when the class comes in (view/title.js)

// [how far down, the hour there, the hour when all is done for whoever got that far]. The deepest level there is is about 50, and the planes come after it.
const DAY = [[1, 8, 17.5], [5, 10, 18.1], [10, 12.5, 18.8], [20, 15.5, 19.7], [30, 17.6, 20.8], [50, 19.6, 22.3], [60, 20.6, 23.2]], PLANES = 60;

// How far a hero got, from the levels they have been to (atlas.js). Only ever more: going back up does not turn the clock back. Levels off the way down, like those of Sokoban, count a little.
export function farOf(atlas) {
  let deep = 1, many = 0; for (const { name } of atlas?.levels?.values() || []) { many++; const m = /^Dlvl:(\d+)/.exec(name || ''); if (m) deep = Math.max(deep, +m[1]); else if (/^(Astral Plane|Water|Fire|Air|Earth)$/.test(name)) deep = PLANES; } return Math.min(PLANES, deep + 0.25 * Math.max(0, many - deep));
}
const at = (far, k) => { const n = DAY.findIndex(([d]) => far < d); if (n < 0) return DAY.at(-1)[k]; if (!n) return DAY[0][k]; const a = DAY[n - 1], b = DAY[n]; return a[k] + ((b[k] - a[k]) * (far - a[0])) / (b[0] - a[0]); };
export const hourOf = (atlas) => at(farOf(atlas), 1);      // while it is being played
export const closing = (atlas) => at(farOf(atlas), 2);      // when it is over
