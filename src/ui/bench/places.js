// Where everything on the bench is, in squares: x right, y up, from a corner of its own. No page and no three.js.
//
//   { w, h, left, top }      how much room it takes, and where x = 0, y = 0 is in that, from its top left
//   parts: [{ id, prop, x, y, z, s, turn, hit: [x, y, w, h] }]      what can be picked up. hit: from the part's own place, its top left corner, y down
//   still: [{ prop, cols, x, y, z, s }]                             what is only there to hold it together
//   lip: { x0, x1, y, z, h, size }                                 clay that the name of what is pointed at is cut into (etch.js)
//   slips: { x, y, w, big }                                        where what ails the hero is stood up, on slips of clay
//   sign: { x, y, z, w, s, size, hit }                             a slip that lies there while there is something to do just here, with the words for it
//   compass: { x, y, z, s }                                        there only while the camera is turned, to put it back
import { FACE, MID, WIDE } from '../../models/props/bench.js';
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
export const WORKED = { bag: { at: -0.84, mouth: { y: -0.86, z: 0.3, high: 0.3 } }, fire: { at: -1.2, mouth: { y: -0.94, z: 0.3, high: 0.22 } }, cast: { knead: 0x8557c2, flat: true } };
const PROP = { bag: 'carried-sack', fire: 'carried-quiver', cast: 'carried-book', kick: 'carried-boots', search: 'carried-lens', map: 'carried-map', settings: 'carried-key' }, ORDER = Object.keys(PROP);

// A bench along the bottom, with a heart for life and a star for power at the end of it, and the kit beside them. On a phone it is short and in the corner, with the kit rolled up on it, which opens above.
// mini: the player would rather have a small one (settings: bar). It is three quarters as big: all of it with a mouse (index.js), but for the words, which are a little bigger on it, to be read. Fingers do not get
// smaller: on a phone only what is there all the time does, with more room between, and the kit opens as large as ever.
// armed: something is readied, or the belt is open. On a phone the quiver then stands on the bench too, beside the bag, and not only in the kit that is rolled up: what is left in it is wanted all the time.
export function bench({ small, open, mini, armed = false }) {
  const n = ORDER.length, W = 1.5, q = small && mini ? 0.75 : 1, more = small && mini ? 0.2 : 0, big = !small && mini ? 1.15 : 1, M = small ? 1.3 * q : 1, C = WIDE * 2 * M, T = small ? 16.6 : C + n * W, S = small ? T / n / W : 1, base = 3 * M - 3, up = small ? base + 0.2 + 3 * S : 0, all = !small || open, top = all ? up : base, held = armed ? 1.75 * q + more : 0, long = small ? 4.9 * q + more * 2.5 + held : n * W, from = T - C - long, over = 1.3 * big, side = small ? 0 : 0.3, at = (i) => (small ? (i + 0.5) * W * S : C + (i + 0.5) * W);      // side: the heart hangs over the end of the bench a little. At the other end it goes on past the edge of the window
  const one = (id, i) => ({ id, meter: `bench-${id}`, mini, x: from + (i + 0.5) * WIDE * M, y: base, z: 0.1, s: M, hit: [(-WIDE / 2) * M, 0, WIDE * M, 3 * M], count: { x0: -0.68, x1: 0.68, y: MID - 0.15, z: FACE + 0.012, h: 1.2, size: 0.82 } });
  const bag = () => ({ id: 'bag', prop: PROP.bag, x: from + C + 1.05 * q + more, y: base + 0.02, z: 0.1, s: 1.2 * q, hit: [-1.05 * q - more, -0.3 * q, 2 * q + more * 1.8, 3.9 * q] }), quiver = () => ({ id: 'fire', prop: PROP.fire, count: BELLY, x: from + C + 2.95 * q + more * 2, y: base + 0.02, z: 0.1, s: 1.2 * q, hit: [-0.9 * q - more * 0.5, -0.3 * q, 1.8 * q + more, 3.9 * q] }), rolled = () => ({ id: 'kit', prop: 'kit-roll', x: from + C + 2.15 * q + more * 2 + held, y: 1.28 * q - 3, z: 0, s: 0.86 * q, turn: Math.PI / 2, hit: [-0.1 * q - more * 0.2, -1.6 * q, 2.85 * q + more * 0.7, 2.9 * q], rolls: true });
  return { w: T + side * 1.7, h: top + over + 3.02, left: side, top: top + over, 
    still: [...(small ? [] : [{ prop: 'kit-pocket', x: T + 0.62, y: up, z: 0, s: S }]), ...['health', 'power'].map((id, i) => ({ prop: `bench-${id}-well`, x: from + (i + 0.5) * WIDE * M, y: base, z: 0, s: M })), ...(small ? [{ prop: 'bench-edge', cols: long / M, x: T - long / 2, y: base, z: 0, s: M }] : []), ...(all ? ORDER.map((id, i) => ({ prop: 'kit-pocket', x: at(i), y: up, z: 0, s: S })) : [])],
    parts: [one('health', 0), one('power', 1), ...(all ? ORDER.map((id, i) => ({ id, prop: PROP[id], x: at(i), y: up + 0.02, z: 0.1, s: 0.98 * S, hit: [(-W / 2) * S, 0, W * S, 3 * S], ...(id === 'fire' && { count: BELLY }) })) : [bag(), ...(armed ? [quiver()] : [])]), ...(small ? [rolled()] : [])],
    lip: all ? { x0: 0.1, x1: T - 0.1, y: up - 2.62 * S, z: 0.425 * S, h: 0.7 * S, size: (big > 1 ? 0.64 : 0.56) * S } : null, slips: { ...(small ? { x: 0.1, y: -2.55, w: from - 0.75 } : { x: 0.15, y: top + 0.4 * big, w: T - 5.9 * big }), big },
    compass: { x: T - 4.85 * big, y: top + 0.62 * big, z: 0.1, s: 0.95 * big },
    sign: { x: T - 2.1 * big, y: top + 0.36 * big, z: 0.1, w: 4 * big, size: 0.46 * big, s: big, ...(big > 1 && { hit: [-2 * big, -0.55 * big, 4 * big, 1.1 * big] }) } };
}
