// How the hero picks something up: down to it, up again with it in their hand, a look at it, and into the pocket it goes. Only a picture of what
// NetHack has already done: nothing waits for it. No three.js here, so it can be tested alone.
//
// pocket(t, n) is the body t seconds into picking up n things, in the terms of moves.js. trip(t, i, n) is where the ith of them is by then.
// The last one is held up. Those before it hop into the pocket one after another, while the hero is still down there.
import { path } from './moves.js';

export const MOST = 6;      // how many are seen to go. The rest are in there with them
const DOWN = 0.25, EACH = 1 / 6, HOP = 0.25, RISE = 0.2, SHOW = 0.42, TUCK = 0.27, REST = 0.15;
const grab = (n) => DOWN + (n - 1) * EACH;      // when the hand closes on the last one
export const lasts = (n) => grab(n) + SHOW + TUCK + REST;
export const RUSH = 0.17;      // when the hero walks off, whatever is still out goes home in this many seconds

// { off, home, hop, size, tall }: off: from the floor (0) to the hand (1); home: from there to the pocket; hop: how high it arcs on the way.
// `held`: the hand has closed on it. null once it is in the pocket.
export function trip(t, i, n) {
  if (i < n - 1) { const p = (t - DOWN - i * EACH) / HOP; if (p >= 1) return null; const q = Math.max(0, p); return { held: p >= 0, off: 0, home: path(q, [0, 0], [1, 1]), hop: 0.4 * q * (1 - q), size: path(q, [0, 1], [0.45, 0.85], [1, 0.2]), tall: path(q, [0, 1], [0.3, 1.2], [1, 1]) }; }
  const s = t - grab(n); if (s >= SHOW + TUCK) return null;
  return { held: s >= 0, off: path(s, [0, 0], [RISE, 1]), home: path(s, [SHOW, 0], [SHOW + TUCK, 1]), hop: 0, size: path(s, [0, 1], [RISE, 0.82], [SHOW, 0.82], [SHOW + TUCK, 0.2]), tall: path(s, [-0.06, 1], [0.06, 1.22], [RISE + 0.06, 0.92], [SHOW, 1]) };
}

// `free` is the hand that takes it. `up` is for whoever does not bend down, in the air or in the saddle: it comes up to them. A body without a
// `head` that turns tips over as a whole.
export function pocket(t, n, { free = 'right', up = false, head = true } = {}) {
  const G = grab(n), end = lasts(n), side = free === 'right' ? 1 : -1, go = (down, show, tuck) => path(t, [0, 0], [DOWN, down], [G + 0.04, down], [G + RISE, show], [G + SHOW, show], [G + SHOW + TUCK, tuck], [end, 0]);
  let dip = 0; for (let i = 0; i < n - 1; i++) dip += path(t, [DOWN + i * EACH, 0], [DOWN + (i + 0.5) * EACH, 1], [DOWN + (i + 1) * EACH, 0]);      // a scoop for each of the others
  const nod = go(-0.14, 0.12, 0.16), tip = side * go(0, 0.1, -0.16), k = up ? 0.25 : 1;
  return {
    lean: k * (go(0.5, -0.07, 0.05) + 0.07 * dip), s: 1 + k * (go(-0.22, 0.07, -0.08) - 0.04 * dip), head: [nod, 0, tip], ...(!head && { roll: tip * 0.5 }),
    [free]: [go(-0.55, -1.35, 0.3) + 0.35 * dip, side * go(-0.1, -0.35, -0.3), 0], [side > 0 ? 'left' : 'right']: [k * go(0.5, 0.1, 0), 0, 0],
  };
}
