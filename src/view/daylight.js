// What time of day it is where the player is, and what that does to the light in the clay class, where the finished sculpture stands (sculpture/view.js). The sun comes in low from the left in the
// morning, high at noon, and from the right in the evening. At night there is the moon, and the lamps in the dungeon itself are what one sees by. It goes by the clock of whoever is looking, and by
// the time of year. Nothing is asked and nothing is sent: where in the world that is, is only guessed at, from when the clocks change. No three.js here.
const { PI, acos, cos, max, min, tan } = Math, rad = (d) => (d * PI) / 180, DAY = 864e5;

// When the sun rises and sets, in hours on the player's clock. offset(date): how many minutes the clock is ahead of the world's.
export function sunOf(date, offset = (d) => -d.getTimezoneOffset()) {
  const y = date.getFullYear(), [jan, jul] = [0, 6].map((m) => offset(new Date(y, m, 1))), north = jul > jan, south = jan > jul, at = north ? 42 : south ? -36 : 20, summer = offset(date) > min(jan, jul) ? 1 : 0;      // where the clocks never change it is mostly warm
  const day = (new Date(y, date.getMonth(), date.getDate()) - new Date(y, 0, 1)) / DAY, lean = -23.44 * cos((2 * PI * (day + 10)) / 365), half = acos(max(-1, min(1, -tan(rad(at)) * tan(rad(lean))))) / rad(15), noon = 12.1 + summer; return { rise: noon - half, set: noon + half };
}

//   sun: its colour, how bright it is, and where it comes from. sky, ground, soft: the light from everywhere. edge, rim: the light from behind. dark: what is lost in the dark round the room.
//   lamps: how bright the lamps of the dungeon and of the treasure room are. shade: how dark the corners of the picture are. page: how much a tablet glows, so that it can still be read. pane: what is seen in the windows.
export const LOOKS = {
  night: { sun: 0x93aeff, bright: 1.2, from: [-6, 8, 4.5], sky: 0x34437a, ground: 0x2e2430, soft: 0.72, edge: 0x6f8cff, rim: 0.55, dark: 0x0d1022, lamps: 2.3, shade: 0.5, page: 0.42, pane: '-night' },
  dawn: { sun: 0xffc4a4, bright: 1.2, from: [-9, 3.6, 5.5], sky: 0x8c98c8, ground: 0x64525c, soft: 0.68, edge: 0x92a4ff, rim: 0.5, dark: 0x352c4a, lamps: 1.6, shade: 0.44, page: 0.26, pane: '-dawn' },
  morning: { sun: 0xffdcaa, bright: 2.2, from: [-8, 5, 6], sky: 0xb4c6ec, ground: 0x866e60, soft: 0.6, edge: 0xffe6c0, rim: 0.4, dark: 0x50546c, lamps: 0.95, shade: 0.36, page: 0.04, pane: '-day' },
  noon: { sun: 0xfff0d6, bright: 2.4, from: [-3, 9, 6], sky: 0xc0d0ee, ground: 0x94806f, soft: 0.68, edge: 0xffffff, rim: 0.35, dark: 0x656c80, lamps: 0.75, shade: 0.32, page: 0, pane: '-day' },
  golden: { sun: 0xffb670, bright: 2.4, from: [9, 3.8, 5.5], sky: 0x9094c4, ground: 0x705250, soft: 0.6, edge: 0x8a9cff, rim: 0.55, dark: 0x4a2c42, lamps: 1.3, shade: 0.42, page: 0.1, pane: '' },
  dusk: { sun: 0xf0a49c, bright: 1, from: [8, 4, 5], sky: 0x6670b0, ground: 0x4a3a48, soft: 0.66, edge: 0x7086ff, rim: 0.55, dark: 0x251c3e, lamps: 1.95, shade: 0.47, page: 0.34, pane: '' },
};
const COLOURS = ['sun', 'sky', 'ground', 'edge', 'dark'], mixed = (a, b, k) => [16, 8, 0].reduce((c, s) => c | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s), 0);
// How it looks at that moment: one of those, or on its way from one to the next.
export function daylight(date = new Date(), offset) {
  const { rise, set } = sunOf(date, offset), hour = date.getHours() + date.getMinutes() / 60, stops = [[rise - 1.4, 'night'], [rise - 0.3, 'dawn'], [rise + 1, 'morning'], [rise + 3, 'noon'], [set - 3, 'noon'], [set - 0.9, 'golden'], [set + 0.4, 'dusk'], [set + 1.5, 'night']];
  const n = stops.findIndex(([t]) => hour < t); if (n <= 0) return { ...LOOKS.night, name: 'night', hour }; const [[t0, a], [t1, b]] = [stops[n - 1], stops[n]], u = (hour - t0) / (t1 - t0), k = u * u * (3 - 2 * u), A = LOOKS[a], B = LOOKS[b], out = { name: k < 0.5 ? a : b, hour }; out.pane = LOOKS[out.name].pane;
  for (const key of Object.keys(A)) if (COLOURS.includes(key)) out[key] = mixed(A[key], B[key], k); else if (key === 'from') out.from = A.from.map((v, i) => v + (B.from[i] - v) * k); else if (key !== 'pane') out[key] = A[key] + (B[key] - A[key]) * k; return out;
}
