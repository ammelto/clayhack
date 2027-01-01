// Where everything on the bench is, in squares: x right, y up, from a corner of its own. No page and no three.js.
//
//   { w, h, left, top }      how much room it takes, and where x = 0, y = 0 is in that, from its top left
//   high: how much of that is always covered.   flat: it is so wide that it must be looked at from far off, or its ends would be seen from the side
//   parts: [{ id, prop, x, y, z, s, turn, hit: [x, y, w, h] }]      what can be picked up. hit: from the part's own place, its top left corner, y down
//   still: [{ prop, cols, x, y, z, s }]                             what is only there to hold it together
//   lip: { x0, x1, y, z, h, size }                                 clay that the name of what is pointed at is cut into (etch.js)
//   slips: { x, y, w, big }                                        where what ails the hero is stood up, on slips of clay
//   sign: { x, y, z, w, s, size, hit }                             a slip that lies there while there is something to do just here, with the words for it
//   compass: { x, y, z, s }                                        there only while the camera is turned, to put it back
import { FACE, FOOT, MID, WIDE } from '../../models/props/bench.js';
import { BELLY } from '../../models/props/quiver.js';

export const NAMES = { bag: 'Bag', fire: 'Fire', cast: 'Cast', search: 'Search', kick: 'Kick', map: 'Map', settings: 'Settings', camera: 'Look from the south', kit: 'Your kit', here: '', health: 'Health', power: 'Power' };
// There is no thing for all the other commands: they are written on the tablet beside the bench (words.js).
// What it looks like while what it opens is open.
export const OPEN = { bag: 'carried-sack-open', fire: 'carried-quiver', cast: 'carried-book-open' };
// Those that show more than one state of the hero, by what index.js tells of it: the models for it, shut and open. fire: what is readied, { by, stage }; kick: the boots, { by }; bag: the burden, { stage }.
export const SHOWN = {
  fire: ({ by, stage } = {}) => [1, 2].map((rows) => ({ name: PROP.fire, rows, ...(stage && { by, cols: stage }) })), kick: ({ by } = {}) => [1, 2].map(() => ({ name: PROP.kick, ...(by && { by }) })),
  bag: ({ stage } = {}) => [PROP.bag, OPEN.bag].map((name) => ({ name, ...(stage && { cols: stage }) })),
};
// Those that are worked from the one into the other in the clay, pose by pose. at: how high up the fingers take hold. mouth: what is open in the one and shut in the other. knead: the colour of the lump
// that is made of the one, for the other to be made of, and flat: that is a pat with round corners, for what is flat itself (view/work.js).
export const WORKED = { bag: { at: -0.84, mouth: { y: -0.86, z: 0.3, high: 0.3 } }, fire: { at: -1.2, mouth: { y: -0.68, z: 0.3, high: 0.22 } }, cast: { knead: 0x8557c2, flat: true } };
const PROP = { bag: 'carried-sack', fire: 'carried-quiver', cast: 'carried-book', kick: 'carried-boots', search: 'carried-lens', map: 'carried-map', settings: 'carried-key' }, ORDER = Object.keys(PROP);

// A bench along the bottom, with a heart for life and a star for power at the end of it, and the kit beside them. mini: the player would rather have a small one (settings: bar), three quarters as big (index.js), but
// for the words, which are a little bigger on it, to be read.
export const bench = (o) => (o.small ? phone(o) : long(o));
const meter = (id, x, y, s, mini, hit) => ({ id, meter: `bench-${id}`, mini, x, y, z: 0.1, s, hit, count: { x0: -0.68, x1: 0.68, y: MID - 0.15, z: FACE + 0.012, h: 1.2, size: 0.82 } });
const pockets = (from, y, W, S) => ORDER.map((id, i) => ({ id, prop: PROP[id], x: from + (i + 0.5) * W * S, y: y + 0.02, z: 0.1, s: 0.98 * S, hit: [(-W / 2) * S, 0, W * S, 3 * S], ...(id === 'fire' && { count: BELLY }) }));
const lip = (x0, x1, y, S, k) => ({ x0: x0 + 0.1, x1: x1 - 0.1, y: y - 2.62 * S, z: 0.425 * S, h: 0.7 * S, size: k * S });
function long({ mini }) {
  const W = 1.5, big = mini ? 1.15 : 1, C = WIDE * 2, T = C + ORDER.length * W, over = 1.3 * big, side = 0.3, all = pockets(C, 0, W, 1);      // side: the heart hangs over the end of the bench a little. At the other end it goes on past the edge of the window
  return { w: T + side * 1.7, h: over + 3.02, left: side, top: over, high: 3.02,
    still: [{ prop: 'kit-pocket', x: T + 0.62, y: 0, z: 0, s: 1 }, ...['health', 'power'].map((id, i) => ({ prop: `bench-${id}-well`, x: (i + 0.5) * WIDE, y: 0, z: 0, s: 1 })), ...all.map(({ x }) => ({ prop: 'kit-pocket', x, y: 0, z: 0, s: 1 }))],
    parts: [...['health', 'power'].map((id, i) => meter(id, (i + 0.5) * WIDE, 0, 1, mini, [-WIDE / 2, 0, WIDE, 3])), ...all], lip: lip(0, T, 0, 1, mini ? 0.64 : 0.56), slips: { x: 0.15, y: 0.4 * big, w: T - 5.9 * big, big },
    compass: { x: T - 4.85 * big, y: 0.62 * big, z: 0.1, s: 0.95 * big }, sign: { x: T - 2.1 * big, y: 0.36 * big, z: 0.1, w: 4 * big, size: 0.46 * big, s: big, ...(mini && { hit: [-2 * big, -0.55 * big, 4 * big, 1.1 * big] }) } };
}
// On a phone it may hide as little of the dungeon as it can. So there is no bench: a small heart and star stand on the tablet in the one corner, the bag and the kit, rolled up, in the other, for the thumb, and between
// them it is open. The kit opens above. wide: how many squares there are from side to side, KIT of them for the kit. y = -3 is the top of the tablet.
// mini: what is there all the time is smaller still, with more room between. Fingers do not get smaller, so the kit opens as large as ever.
// armed: something is readied, or the belt is open. The quiver then stands beside the bag too, and not only in the kit that is rolled up: what is left in it is wanted all the time.
export const KIT = 16.6;
function phone({ open, mini, armed = false, wide = KIT }) {
  const T = Math.max(KIT, wide), W = 1.5, S = KIT / ORDER.length / W, q = mini ? 0.75 : 0.92, more = mini ? 0.2 : 0.05, M = mini ? 0.84 : 0.98, step = (WIDE + 0.16) * M, held = armed ? 1.75 * q + more : 0, from = T - 4.9 * q - more * 2.5 - held, foot = FOOT * M - 3, own = -0.75, up = own + 0.3 + 3 * S, top = open ? up : own, over = 1.3;
  const stood = (id, x, w, more) => ({ id, prop: PROP[id], x, y: 2.5 * q - 3, z: 0.1, s: 1.1 * q, hit: [-w / 2, 2.5 * q - 3 - own, w, own + 3], ...more }), all = open ? pockets(T - KIT, up, W, S) : [stood('bag', from + 1.05 * q + more, 2 * q + more * 1.8), ...(armed ? [stood('fire', from + 2.95 * q + more * 2, 1.8 * q + more, { count: BELLY })] : [])];
  return { w: T, h: top + over + 3.02, left: 0, top: top + over, high: own + 3, flat: true,
    still: [...['health', 'power'].map((id, i) => ({ prop: `bench-${id}-dish`, x: (i + 0.5) * step, y: foot, z: 0, s: M })), ...(open ? all.map(({ x }) => ({ prop: 'kit-pocket', x, y: up, z: 0, s: S })) : [])],
    parts: [...['health', 'power'].map((id, i) => meter(id, (i + 0.5) * step, foot, M, true, [-step / 2, foot - own, step, own + 3])), ...all, { id: 'kit', prop: 'kit-roll', x: from + 2.15 * q + more * 2 + held, y: 0.55 * q - 3, z: 0, s: 0.86 * q, turn: Math.PI / 2, hit: [-0.1 * q - more * 0.2, 0.55 * q - 3 - own, 2.85 * q + more * 0.7, own + 3], rolls: true }],
    lip: open ? lip(T - KIT, T, up, S, 0.56) : null, slips: { x: step * 2 + 0.3, y: -2.6, w: from - step * 2 - 0.6, big: 1 }, compass: { x: T - 4.85, y: top + 0.72, z: 0.1, s: 0.95 }, sign: { x: T - 2.1, y: top + 0.52, z: 0.1, w: 4, size: 0.46, s: 1 } };
}
