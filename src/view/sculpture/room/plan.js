// The treasure of a finished game by the numbers: which building it stands in (halls/), and where in it the hero stands, whatever they slew, and what they won. Every great deed adds to the building
// (deeds); all the rest that was won makes the treasure finer (rich). Everything here is plain numbers, so a worker can cut the clay of it (cut.js), and the layout can leave room for it.
//
//   Plan { who, deeds, rich, grade, rainbow, vows, ... } what planOf gives. It stands on the ground, y = 0, from `back` to `front`, as wide as `wide` to each side, and is `tall` high.
//   F: how high the floor of its court is.  hx, hz: where the hero stands, on so many `rings` with the radius R0, and how `big` they are.
//   spots: [[x, y, z, turn]] a place for each of the slain.  prizes: one for each great deed.  small: one for each other thing they achieved, and for each part of the dungeon they were in.
import { DEEDS, buildingOf } from '../halls/index.js';
import { aroundOf, extent, insideOf, pick, placesOf } from '../halls/places.js';
import { gapOf } from '../halls/raise.js';
import { cl, fr, n3, sm } from '../relief.js';
import { HARD, gradeOf, richOf } from './worth.js';

export { HARD };

const { PI, abs, atan2, floor, hypot, max, min, sin, sqrt } = Math, MOST = 150;      // so many of the slain are shown at the most: the rest are told of on the tally
const SIZES = [0.5, 0.44, 0.38, 0.31];      // how high they are: the fewer, the larger
export const PRIZE = 0.46, dice = (seed) => { let s = (abs(floor(seed)) % 2147483000) + 11; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; for (let i = 0; i < 5; i++) r(); return r; };
export const sortOf = (vows) => { const has = (k) => vows.includes(k), [peace, plant, bare, mute] = ['pacifist', 'vegetarian', 'nudist', 'illiterate'].map(has); return { peace, plant, bare, mute, garden: peace && plant, wild: bare && mute, all: peace && plant && bare && mute, any: vows.length > 0 }; };

// won: what game/earned.js gives. as: how fine it is to be, whatever was won (scripts/card-art.js).
export function planOf(won, as = null) {
  const count = (list) => list?.length || 0, who = won.role || 'valkyrie', deeds = min(count(won.rooms), DEEDS), rainbow = deeds === DEEDS, vows = rainbow ? [...won.vowed] : [], kept = sortOf(vows), rich = as ?? richOf(won), grade = gradeOf(rich), mix = (p, r) => p + (r - p) * rich;
  const { all, box, courts, hero: [hx, hz], ledges, shelves, sign } = buildingOf(who, deeds), court = courts[0], F = court.y, burst = won.end === 'burst', stands = won.how === 'died' ? won.end : won.posed ? 'glazed' : null, big = won.how === 'died' ? [1.15, 1.3, 1.45][grade] : mix(1.2, 1.7), rings = burst ? 1 : 1 + min(3, floor(won.xl / 7)), R0 = burst ? 0.62 : big * 0.42 + 0.12 + rings * 0.05;
  const near = ([x, , z], r) => hypot(x - hx, z - hz) < R0 + r, hid = ([x, y, z]) => stands && z < hz && abs(x - hx) < big * 0.36 && y + 0.2 < F + big - 0.25 * (hz - z), seen = (rows) => rows.map((l) => l.filter((q) => !hid(q))).filter((l) => l.length);      // nothing stands right behind the hero
  // What they did stands on the shelves of the building, the great deeds first and larger; where there are too few, at the back of the court.
  const prizes = pick(seen(placesOf(all, shelves, { step: 0.52, high: PRIZE })), deeds).map((q) => [...q, 0.6]); if (prizes.length < deeds) for (const q of aroundOf(all, court, -0.34, { floor: F, step: 0.55, high: PRIZE, wide: 0.15, to: 2.4 })) if (prizes.length < deeds && !near(q, 0.2) && !hid(q) && prizes.every((p) => hypot(p[0] - q[0], p[2] - q[2]) > 0.5)) prizes.push([...q, 0.6]);
  const few = max(0, count(won.cups) - deeds) + count(won.clays), small = pick(seen(placesOf(all, shelves, { step: 0.27, high: 0.24, taken: prizes })), few); for (let k = 0; k < 3 && small.length < few; k++) for (const q of aroundOf(all, court, -0.2 - 0.27 * k, { floor: F, step: 0.29, high: 0.24, wide: 0.09, to: 2.6, shift: (k % 2) * 0.5 })) if (small.length < few && !near(q, 0.12) && !hid(q) && [...prizes, ...small].every((p) => hypot(p[0] - q[0], p[2] - q[2]) > (p[3] ? 0.36 : 0.24))) small.push(q);
  // What they slew stands wherever the building has a ledge for it, and when that is full, on the ground round the court. Nobody stands before the stone with the name.
  const need = min(MOST, (kept.peace ? max(36, count(won.slain)) : count(won.slain)) + count(won.gone)), taken = [...prizes, ...small], [size, rows] = SIZES.map((s) => [s, seen(placesOf(all, ledges, { step: max(0.35, s * 1.12), high: s * 1.03, taken }))]).find(([s, l]) => s === SIZES.at(-1) || l.flat().length >= need), spots = pick(rows, need), top = max(0, ...spots.map((s) => s[1])); for (let k = 0; k < 9 && spots.length < need; k++) for (const q of aroundOf(all, court, (court.step ?? 0.2) + 0.28 + 0.4 * k, { floor: 0, from: 0.9, shift: (k % 2) * 0.5 })) { if (spots.length >= need) break; if (q[2] > sign.z - 0.75 && abs(q[0] - sign.x) < sign.wide / 2 + (rainbow ? 1.45 : 0.4)) continue; if (spots.every((p) => hypot(p[0] - q[0], p[2] - q[2]) > 0.3 || p[1] > 0.4)) spots.push(q); }
  const turned = spots.map(([x, y, z]) => [x, y, z, cl((hx - x) * 0.07, -0.4, 0.4)]), far = (i, s) => max(...turned.map((q) => s * q[i]), 0);
  return { who, deeds, seed: won.seed || 7, rich, grade, rainbow, vows, kept, F, hx, hz, stands, burst, big, rings, R0, size, need, spots: turned, top, prizes: prizes.map((q) => q.slice(0, 3)), small, sign, more: max(0, deeds - 1) / 7, wide: max(-box[0], box[3], far(0, 1) + 0.25, far(0, -1) + 0.25), tall: box[4], front: max(box[5], sign.z, far(2, 1)) + 0.3, back: box[2] - 0.15 };
}

// The court as something to ask: how far a place is from its edge, how deep the treasure lies there, and how far it is to the nearest wall.
export function shapeOf(p) {
  const { deeds, more, F, hx, hz, R0, rainbow: full } = p, b = buildingOf(p.who, deeds), { all, courts } = b, court = courts[0], inside = insideOf(court), [x0, z0, x1, z1] = extent(court), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, w = (x1 - x0) / 2, d = (z1 - z0) / 2, gap = (x, y, z) => gapOf(all, x, y, z);
  // Every deed after the first puts more on the floor. With all eight there is no floor to be seen.
  const mounds = !deeds ? [] : [[-0.6, -0.12, 0.8, 0.4, 0, 'gold'], [0.6, -0.12, 0.75, 0.36, 0, 'gem'], [-0.78, -0.45, 0.62, 0.32, 0.12, 'gem'], [0.78, -0.45, 0.62, 0.32, 0.18, 'gold'], [-0.38, -0.72, 0.7, 0.4, 0.28, 'gem'], [0.38, -0.72, 0.7, 0.42, 0.34, 'gold'], [-0.76, 0.36, 0.7, 0.26, 0.45, 'gold'], [0.76, 0.36, 0.7, 0.26, 0.5, 'gem'], [-0.42, 0.72, 0.7, 0.18, 0.62, 'gem'], [0.42, 0.72, 0.7, 0.18, 0.68, 'gold']].map(([u, v, ...o]) => [mx + u * w, mz + v * d, ...o]);
  // It never lies before a prize or a cup so that it is hidden.
  const low = [...p.prizes, ...p.small].filter(([x, y, z]) => y < F + 0.7 && inside(x, z) > -1.2), under = (x, z) => { let m = 9; for (const [a, y, c] of low) { const d = hypot(x - a, z - c - cl(z - c, 0, 0.9)); if (d < 2.2) m = min(m, max(0, y - F) + 0.05 + 0.4 * max(0, d - 0.26)); } return m; };
  const field = (x, z) => {
    let h = 0, kind = 'gold', best = 0; for (const [u, v, R1, high, from, k] of mounds) { const g = cl((more - from) * 4 + (from ? 0 : 0.75)); if (g <= 0) continue; const size = (0.7 + 0.45 * more) * (full ? 1.12 : 1) * sqrt(g), D = hypot(x - u, z - v) / (R1 * size); if (D >= 1) continue; const e = high * size * g * Math.pow(1 - D * D, 1.25) * (1 + 0.22 * n3(x * 2.6, z * 2.6, u, 2)); h += e; if (e > best) { best = e; kind = k; } }
    if (full) h = max(h, 0) + 0.13 + 0.03 * cl(n3(x * 1.7, z * 1.7, 4, 2), -1, 1);
    // It laps at the foot of what the hero stands on, and never stands so high in front of them that they are hidden. At the edge it runs out in a slope.
    const near = hypot(x - hx, z - hz) - R0, most = min(full ? 0.8 : 0.6, 0.13 + 0.4 * max(0, near)), flat = 0.16 + 0.12 * max(0, abs(x - hx) - 1) + 0.8 * (1 - sm(hz - 0.55, hz + 0.75, z)), e = inside(x, z); return { h: min(h, most, flat, under(x, z)) * (full ? sm(-0.06, 0.02, e) * (0.5 + 0.5 * sm(0, 0.4, e)) : sm(0, 0.16, e - 0.02)), kind };
  };
  const lies = (x, z) => inside(x, z) > -0.06 && hypot(x - hx, z - hz) > R0 + 0.01;
  // A kaleidoscope: eight mirrored slices round the hero, each the image of the one beside it. It says which colour of the rainbow (types.js) lies where.
  const kaleido = (x, z) => { const D = hypot(x - hx, z - hz), t = abs(fr((atan2(z - hz, x - hx) / (2 * PI)) * 8) - 0.5) * 2, v = D * 1.9 + 1.7 * t + 0.35 * sin(t * 6.3 + D * 3); return ((floor(v) % 8) + 8) % 8; };
  return { building: b, deeds, court, inside, box: [x0, z0, x1, z1], gap, field, lies, kaleido, F, raise: (x, z, k = 0.7) => (deeds && inside(x, z) > 0 ? field(x, z).h * k : 0) };
}
