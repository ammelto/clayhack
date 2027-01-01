// What the hour does to the light. The day is that of the game (game/clock.js), and always the same one: the sun comes in low from the left in the morning, is high at noon, and comes from the right in the
// evening. It lights the clay class on the title (title.js), the workshop (tower.js), the slab that is played on (stage.js), and the class again when the finished sculpture stands there
// (sculpture/view.js). For that the lamps are on as soon as the sun goes: three of them, as for a photograph. No three.js here.
const RISE = 6.2, SET = 18.4;

//   sun: its colour, how bright it is, and where it comes from. sky, ground, soft: the light from everywhere. edge, rim: the light from behind. dark: what is lost in the dark round the room.
//   lamps: how bright the lamps of the dungeon and of the treasure room are. shade: how dark the corners of the picture are. page: how much a tablet glows, so that it can still be read. pane: what is seen in the windows.
//   show: how bright the three lamps on the sculpture are (SHOW).
export const LOOKS = {
  night: { sun: 0x93aeff, bright: 0.62, from: [-6, 8, 4.5], sky: 0x34437a, ground: 0x2e2430, soft: 0.55, edge: 0x6f8cff, rim: 0.3, dark: 0x080a16, lamps: 2.3, shade: 0.5, page: 0.42, show: 1, pane: '-night' },
  dawn: { sun: 0xffc4a4, bright: 1.2, from: [-9, 3.6, 5.5], sky: 0x8c98c8, ground: 0x64525c, soft: 0.68, edge: 0x92a4ff, rim: 0.5, dark: 0x352c4a, lamps: 1.6, shade: 0.44, page: 0.26, show: 0, pane: '-dawn' },
  morning: { sun: 0xffdcaa, bright: 2.2, from: [-8, 5, 6], sky: 0xb4c6ec, ground: 0x866e60, soft: 0.6, edge: 0xffe6c0, rim: 0.4, dark: 0x50546c, lamps: 0.95, shade: 0.36, page: 0.04, show: 0, pane: '-day' },
  noon: { sun: 0xfff0d6, bright: 2.4, from: [-3, 9, 6], sky: 0xc0d0ee, ground: 0x94806f, soft: 0.68, edge: 0xffffff, rim: 0.35, dark: 0x656c80, lamps: 0.75, shade: 0.32, page: 0, show: 0, pane: '-day' },
  golden: { sun: 0xffb670, bright: 2.4, from: [9, 3.8, 5.5], sky: 0x9094c4, ground: 0x705250, soft: 0.6, edge: 0x8a9cff, rim: 0.55, dark: 0x4a2c42, lamps: 1.3, shade: 0.42, page: 0.1, show: 0.45, pane: '' },
  dusk: { sun: 0xf0a49c, bright: 0.9, from: [8, 4, 5], sky: 0x6670b0, ground: 0x4a3a48, soft: 0.6, edge: 0x7086ff, rim: 0.45, dark: 0x251c3e, lamps: 1.95, shade: 0.47, page: 0.34, show: 0.85, pane: '' },
};
const COLOURS = ['sun', 'sky', 'ground', 'edge', 'dark'], mixed = (a, b, k) => [16, 8, 0].reduce((c, s) => c | (Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s), 0);
// How it looks at some hour: one of those, or on its way from one to the next.
const STOPS = [[RISE - 1.4, 'night'], [RISE - 0.3, 'dawn'], [RISE + 1, 'morning'], [RISE + 3, 'noon'], [SET - 3, 'noon'], [SET - 0.9, 'golden'], [SET + 0.4, 'dusk'], [SET + 1.5, 'night']];
export function daylight(hour) { return { ...between(LOOKS, hour), hour }; }
// The same hour in the shed, where little of the sun comes in, and most of the light is that of the bulb. An evening sun would make the brown planks as red as wine.
export const shedlight = (day) => ({ ...day, sun: mixed(day.sun, 0xffecd0, 0.75), ground: mixed(day.ground, 0x6e6054, 0.75), dark: mixed(day.dark, 0x2a1f1c, 0.75) });
function between(looks, hour) {
  const n = STOPS.findIndex(([t]) => hour < t); if (n <= 0) return { ...looks.night, name: 'night' }; const [[t0, a], [t1, b]] = [STOPS[n - 1], STOPS[n]], u = (hour - t0) / (t1 - t0), k = u * u * (3 - 2 * u), A = looks[a], B = looks[b], out = { name: k < 0.5 ? a : b };
  for (const key of Object.keys(A)) out[key] = COLOURS.includes(key) ? mixed(A[key], B[key], k) : key === 'from' ? A.from.map((v, i) => v + (B.from[i] - v) * k) : key === 'pane' ? looks[out.name].pane : A[key] + (B[key] - A[key]) * k; return out;
}

// The same day on the slab that is played on. There it must always be easy to see, so it is only a tint, and where the shadows fall. The sun is never low there: a long shadow would hide a floor.
const TABLE = {
  night: { sun: 0xffc890, bright: 1.96, from: [2.2, 4.8, 2.4], sky: 0x8088dc, ground: 0x705868, soft: 0.72, edge: 0x9aaeff, rim: 0.95 },
  dawn: { sun: 0xffd2b8, bright: 2, from: [-3.4, 4.2, 2.2], sky: 0xacb0ea, ground: 0x86707c, soft: 0.78, edge: 0xffd0b4, rim: 0.8 },
  morning: { sun: 0xffe6c2, bright: 2.15, from: [-3.2, 4.4, 2.2], sky: 0xb4bcf0, ground: 0x8c7270, soft: 0.8, edge: 0xffe2ba, rim: 0.8 },
  noon: { sun: 0xfff0d8, bright: 2.2, from: [0.6, 5.2, 2.3], sky: 0xb8bce8, ground: 0x907874, soft: 0.82, edge: 0xfff0d8, rim: 0.7 },
  golden: { sun: 0xffcf98, bright: 2.15, from: [3.3, 4.2, 2.2], sky: 0xa69ede, ground: 0x8a6464, soft: 0.75, edge: 0xffc890, rim: 0.85 },
  dusk: { sun: 0xffc49a, bright: 2, from: [3.1, 4.4, 2.2], sky: 0x9090dc, ground: 0x785c6c, soft: 0.74, edge: 0xb0a8f8, rim: 0.9 },
};
export const onTable = (hour) => between(TABLE, hour);

// A room with what there is to see in its windows at some hour.
// In a shed it also comes in between the planks, and at night next to nothing does.
export const paned = (room, pane) => { if (room.gaps && pane === '-night') room.gaps *= 0.12; for (const t of room.things) if (t.name === 'shop-window') t.name += pane; return room; };

// Three lamps for something on show: the key from the front and to one side, a softer and cooler one from the other side that fills in its shadows, and one from behind that draws its edge in light. Where each stands,
// seen from the thing itself and whoever looks at it [to the right, up, to the front], its colour, and how bright it is.
export const SHOW = { key: { from: [-0.8, 1.45, 0.85], color: 0xffd6a0, much: 3.7 }, fill: { from: [1.05, 0.95, 0.75], color: 0x9fb4ff, much: 0.7 }, back: { from: [0.6, 0.95, -1.1], color: 0xffe2c0, much: 2.8 } };
