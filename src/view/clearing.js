// Room in the picture. Pages have things lying over the dungeon, and what one has to point at in it must not be under them (ways.js). All of it is in pixels of the picture, with y down.
const LEAST = 0.4, STEP = 0.04, ROUNDS = 50, RIM = 16, SOFTER = 0.7, WORTH = 0.7;      // LEAST: how small things may get to fit, as a part of their size. RIM: what is no nearer to the edge than this lies loose in the picture, and one can go round it. WORTH: how much smaller they get rather than cover what they stand round. ROUNDS: how often they may make way for each other

// What is left of a picture this wide and high round a point in it, once all that lies over it is taken off: { left, top, right, bottom, loose }. Each of the covers along the edge takes away the side that costs the least, and never the point itself. loose: those that lie further in, like the compass over the bench.
export function clearing(wide, high, covers, [x, y], edge = 8) {
  const inside = (c) => c.left > RIM && c.top > RIM && c.right < wide - RIM && c.bottom < high - RIM, room = { left: 0, top: 0, right: wide, bottom: high }, size = (r) => (r.right - r.left) * (r.bottom - r.top);
  for (const c of covers.filter((c) => !inside(c)).sort((a, b) => (b.right - b.left) * (b.bottom - b.top) - (a.right - a.left) * (a.bottom - a.top))) {
    if (c.left >= room.right || c.right <= room.left || c.top >= room.bottom || c.bottom <= room.top) continue;
    const ways = [c.top > y && { ...room, bottom: c.top }, c.bottom < y && { ...room, top: c.bottom }, c.left > x && { ...room, right: c.left }, c.right < x && { ...room, left: c.right }].filter(Boolean).sort((a, b) => size(b) - size(a)); if (ways.length) Object.assign(room, ways[0]);
  }
  return { left: room.left + edge, top: room.top + edge, right: room.right - edge, bottom: room.bottom - edge, loose: covers.filter(inside).map((c) => ({ left: c.left - edge, top: c.top - edge, right: c.right + edge, bottom: c.bottom + edge })) };
}

// How much of its size all of it may keep to fit in there, if it is pressed in from the sides where it sticks out. What sticks out is the nearest to the eye and looks smaller further in, so it is not as much as it seems (SOFTER).
export function share(spots, room) {
  const part = (at, low, high, from, to) => { const first = Math.min(...spots.map((s) => s[at] - s[low])), last = Math.max(...spots.map((s) => s[at] + s[high])); return (Math.min(last, to) - Math.max(first, from)) / (last - first || 1); };
  return Math.max(LEAST, Math.min(1, part('x', 'left', 'right', room.left, room.right), part('y', 'up', 'down', room.top, room.bottom))) ** SOFTER;
}
// Moves what does not fit, and nothing else. spots: { x, y, left, right, up, down }, where the middle of each belongs and how far it reaches from there; reach(x, y), if it has one, says how far that is when it is somewhere else: what is low in the picture is close to the eye and looks bigger. body: a box that they stand round, which they keep off as long as there is room.
// Whoever is above, below or beside another stays so. most: how big they may be, as a part of their size. If there is no room for all of them, they get smaller still, and come closer together. Gives { size, at: [[x, y], ...] }.
export function arrange(spots, room, body = null, most = share(spots, room)) {
  let last = null; const mid = body ? [(body.left + body.right) / 2, (body.top + body.bottom) / 2] : [(room.left + room.right) / 2, (room.top + room.bottom) / 2];
  for (const round of body ? [body, null] : [null]) for (let size = most; size >= (round ? Math.max(LEAST, most * WORTH) : LEAST) - 1e-6; size -= STEP) { last = settle(spots, room, round, size, mid); if (last.fits) return last; }
  return last;
}
function settle(spots, room, body, size, mid) {
  const pull = 0.5 + size / 2, all = spots.map((s) => ({ x: mid[0] + (s.x - mid[0]) * pull, y: mid[1] + (s.y - mid[1]) * pull, l: s.left * size, r: s.right * size, u: s.up * size, d: s.down * size, s })), near = 0.5;
  // How big each is where it has got to. Says whether that is any more than was thought.
  const measure = () => { let more = false; for (const a of all) if (a.s.reach) { const m = a.s.reach(a.x, a.y); for (const [k, v] of [['l', m.left], ['r', m.right], ['u', m.up], ['d', m.down]]) { if (v * size > a[k] + near) more = true; a[k] = v * size; } } return more; }; measure();
  // What sticks out at one side is pressed back in, and the rest with it, less and less towards the other side: so they keep their order.
  const press = (axis, low, high, from, to) => { const at = all.map((a) => a[axis]), first = Math.min(...at), span = Math.max(...at) - first || 1, over = Math.max(0, ...all.map((a) => a[axis] + a[high] - to)); for (const a of all) a[axis] -= (over * (a[axis] - first)) / span; const back = all.map((a) => a[axis]), last = Math.max(...back), wide = last - Math.min(...back) || 1, under = Math.max(0, ...all.map((a) => from - (a[axis] - a[low]))); for (const a of all) a[axis] += (under * (last - a[axis])) / wide; };
  press('x', 'l', 'r', room.left, room.right); press('y', 'u', 'd', room.top, room.bottom); measure();
  // How far a has to go to be clear of a box, and which way: the shorter one, on the side where it belongs. straight: it belongs right above or below, and does not go round.
  const off = (a, b, bx, by, straight) => { const w = a.s.x >= bx ? b.right - (a.x - a.l) : (a.x + a.r) - b.left, h = a.s.y >= by ? b.bottom - (a.y - a.u) : (a.y + a.d) - b.top; return w <= near || h <= near ? null : w < h && !straight ? [a.s.x >= bx ? w : -w, 0] : [0, a.s.y >= by ? h : -h]; }, boxOf = (b) => ({ left: b.x - b.l, right: b.x + b.r, top: b.y - b.u, bottom: b.y + b.d });
  let fits = false;
  for (let n = 0; n < ROUNDS && !fits; n++) {
    fits = true;
    for (let i = 0; i < all.length; i++) {
      const a = all[i]; if (body) { const o = off(a, body, mid[0], mid[1], a.s.x > body.left && a.s.x < body.right); if (o) { a.x += o[0]; a.y += o[1]; fits = false; } }
      for (const c of room.loose || []) { const o = off(a, c, (c.left + c.right) / 2, (c.top + c.bottom) / 2); if (o) { a.x += o[0]; a.y += o[1]; fits = false; } }
      for (let j = i + 1; j < all.length; j++) { const b = all[j], o = off(a, boxOf(b), b.s.x, b.s.y); if (o) { a.x += o[0] / 2; a.y += o[1] / 2; b.x -= o[0] / 2; b.y -= o[1] / 2; fits = false; } }
    }
    for (const a of all) { const x = Math.max(room.left + a.l, Math.min(room.right - a.r, a.x)), y = Math.max(room.top + a.u, Math.min(room.bottom - a.d, a.y)); if (Math.abs(x - a.x) > near || Math.abs(y - a.y) > near) fits = false; a.x = x; a.y = y; }
    if ((fits || n % 5 === 4) && measure()) fits = false;
  }
  return { fits, size, at: all.map((a) => [a.x, a.y]) };
}
