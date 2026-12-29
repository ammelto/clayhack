// Nobody walks through a boulder that rolls. In NetHack one goes after the other, but the set shows a whole turn at once, so two ways that
// cross would meet in the middle. The boulder has gone first: whoever comes after it waits a moment. No three.js here, so it can be tested alone.
import { FPS, ROLL } from './stir.js';

export const CLEAR = 0.7;      // how far apart their middles stay. Nobody on a square of their own is ever nearer to a boulder's way than this.
const MOST = 4, along = (from, dx, dy, p) => { const q = Math.min(1, Math.max(0, p)); return { x: from.x + dx * q, y: from.y + dy * q }; };

// How near they come in any pose from now on, if whoever it is starts at `start` and takes `last` seconds. `unseen`: they are not there until then.
export function nearest({ from, to, last, unseen }, start, rolls, now) {
  let near = Infinity; const end = Math.max(start + last, ...rolls.map((r) => r.at + ROLL)) + 1 / FPS;
  for (let t = now; t < end; t += 1 / FPS) {
    if (unseen && t < start) continue; const me = along(from, to.x - from.x, to.y - from.y, last ? (t - start) / last : 1);
    for (const r of rolls) { const b = along(r.from, r.dx, r.dy, (t - r.at) / ROLL); near = Math.min(near, Math.hypot(me.x - b.x, me.y - b.y)); }
  }
  return near;
}
// When they should start instead of at `start`, so that they keep clear of every boulder: then, some poses later, or, when one is about to be where
// they still are, so long ago that they are there already. `begun`: they are on their way, and it is too late to wait.
export function startFor(way, start, rolls, now, begun = false) {
  const others = rolls.filter((r) => r.to.x !== way.to.x || r.to.y !== way.to.y); if (!others.length) return start;      // it may come to rest where they are: a giant does not mind
  const tries = [start]; if (!begun) for (let n = 1; n <= MOST; n++) tries.push(start + n / FPS); if (!way.unseen) tries.push(now - way.last);
  let best = start, most = -Infinity; for (const t of tries) { const near = nearest(way, t, others, now); if (near >= CLEAR) return t; if (near > most + 1e-6) { most = near; best = t; } } return best;
}
