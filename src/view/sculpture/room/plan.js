// The treasure room by the numbers: a theatre under a great arch, with what the hero slew in the rows, the hero in the middle, and what they won on the floor before them. What was won makes it
// larger and finer (rich); the levels of the dungeon make it stronger (n). Everything here is plain numbers, so a worker can cut the clay of it (cut.js) and the layout can leave room for it.
//
//   Plan { n, rich, high, grade, rooms, rainbow, vows, ... } what planOf gives. It is as wide as `wide` to each side, from `back` to `front`, and `tall` high, and it stands on the ground: y = 0.
//   F is how high its floor is. H: from there to the top. zA: where the arch stands. Zf: the front edge of the floor. a, up, hs, d: half the width of the arch, how high it rises from the ledge, how high
//   the ledge is, and how deep the vault goes. rows: [{ rad, y }] the seats, from the top. spots: [[x, y, z, row, how far round]] a place for each of the slain.
import { BACK as Z0, FRONT as Z1, HALF as X } from '../measures.js';
import { cl, fr, n3, sm } from '../relief.js';

const { PI, abs, atan2, cos, floor, hypot, max, min, round, sign, sin, sqrt, tan } = Math, log = (v) => Math.log10(max(1, v));
export const SEAT = 0.31, ROSE = 0.085, dice = (seed) => { let s = (abs(floor(seed)) % 2147483000) + 11; const r = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; for (let i = 0; i < 5; i++) r(); return r; };
// How hard each is to earn. The hardest stands at the back in the middle, and the rest go out from it to both sides.
export const HARD = ['puzzle', 'mine', 'grotto', 'heroes', 'forge', 'vampire', 'library', 'heaven'];
export const sortOf = (vows) => { const has = (k) => vows.includes(k), [peace, plant, bare, mute] = ['pacifist', 'vegetarian', 'nudist', 'illiterate'].map(has); return { peace, plant, bare, mute, garden: peace && plant, wild: bare && mute, all: peace && plant && bare && mute, any: vows.length > 0 }; };
// The rooms run round the wall from the right (0) to the left (1), with a seam between one and the next.
export function segments(rooms) {
  const by = [...rooms].sort((p, q) => HARD.indexOf(q.type) - HARD.indexOf(p.type)), n = by.length; if (n === 1) return { list: by, ends: [0, 1] }; if (n === 2) return { list: [by[1], by[0]], ends: [0, 0.5, 1] };
  const right = [], left = []; by.slice(1).forEach((q, i) => (i % 2 ? right : left).push(q)); const mid = n < 5 ? 0.36 : 0.24, side = (1 - mid) / 2, ends = [0]; right.forEach(() => ends.push(ends.at(-1) + side / right.length)); ends.push(ends.at(-1) + mid); left.forEach(() => ends.push(ends.at(-1) + side / left.length)); ends[n] = 1; return { list: [...right.reverse(), by[0], ...left], ends };
}

// won: what game/earned.js gives. levels: how many the hero saw.
export function planOf(won, levels = 1) {
  const count = (list) => list?.length || 0, finds = won.finds.reduce((s, f) => s + f.many, 0), rooms = won.rooms.map(({ type, k }) => ({ type, k })), NR = rooms.length, rainbow = NR >= HARD.length, vows = rainbow ? [...won.vowed] : [], kept = sortOf(vows);
  const q = cl(0.34 * sqrt(count(won.slain) / 80) + 0.2 * (log(won.gold) / 4.8) + 0.16 * sqrt(count(won.cups) / 22) + 0.1 * (count(won.items) / 14) + 0.08 * (count(won.rosettes) / 7) + 0.07 * sqrt(won.gems / 45) + 0.05 * min(1, finds / 4)), rich = max(cl((q - 0.2) / 0.75), (NR - 1) / 7), high = 1 + round(rich * 2), grade = rich < 0.3 ? 0 : rich < 0.72 ? 1 : 2, mix = (p, r) => p + (r - p) * rich;
  const n = min(8, max(min(levels, 4), Math.ceil(levels / 5))), H = 1.5 * high, o = 0.045 * (n + high - 1), zA = Z1 + 0.13 + 0.035 * n, A = mix(1.5, 3.95), Zf = zA + A, W = X + 0.6 + o, steps = 1 + round(rich * 3), WORD = mix(0.2, 0.32) + 0.15, foot = 0.05 * n, base = 0.13 * steps + 0.02 + WORD + foot, F = base + 0.05;
  const thick = min(0.2 * H + 0.1, 0.16 + 0.042 * n), a = X - 0.06 - 0.05 * n, hs = 0.27 * H, Hc = H - thick, d = zA - Z0 - 0.14, out = 0.18 * steps + 0.04;
  const burst = won.end === 'burst', stands = won.how === 'died' ? won.end : won.posed ? 'glazed' : null, big = won.how === 'died' ? [0.95, 1.15, 1.3][grade] : mix(0.85, 1.5), rings = burst ? 1 : 1 + min(5, floor(won.xl / 5)), R0 = burst ? 0.62 : big * 0.45 + 0.14 + rings * 0.05;
  const p = { seed: won.seed || 7, n, rich, high, grade, rooms, more: max(0, NR - 1) / 7, rainbow, vows, kept, H, F, o, zA, A, Zf, W, steps, WORD, foot, thick, a, hs, Hc, d, up: Hc - hs, ribs: 3 + n, rib: 0.045 + 0.011 * n, stands, burst, big, rings, R0, hx: 0, hz: zA + A * (burst ? 0.3 : mix(0.4, 0.33)), size: mix(0.28, 0.32), wide: W + 0.14 + out, front: Zf + out, back: Z0 - 0.35, tall: F + H };

  // The rows go round like the seats of a theatre, each as much higher than the last as what stands on it is tall, so that nothing hides anything.
  const { arch, roof } = shapeOf(p), size = p.size, sag = 0.72, xe = a - 0.12, Rb = (xe * xe + sag * sag) / (2 * sag), zc = zA - d + 0.4 + Rb, P0 = mix(0.26, 0.56), cupRows = count(won.cups) > 10 ? 2 : 1, gap = burst ? 0.34 : big * 0.5 + mix(0.12, 0.38), slope = tan(0.3), need = kept.peace ? max(36, count(won.slain)) + count(won.gone) : count(won.slain) + count(won.gone);
  let tiers = 1, spots = []; const yOf = (k) => P0 + 0.2 * cupRows + k * size * 0.93, radOf = (k) => Rb - (tiers - 1 - k) * SEAT;
  for (; tiers <= 8; tiers++) {
    spots = []; for (let k = 0; k < tiers; k++) { const rad = radOf(k), end = Math.asin(min(1, xe / rad)), many = floor((rad * end) / 0.33); for (const s of [-1, 1]) for (let i = 0; i <= many; i++) { const t = (gap + 0.17 + i * 0.33) / rad; if (t > end) break; const x = s * rad * sin(t), z = zc - rad * cos(t), y = yOf(k); if (abs(x) > xe - 0.1 || (z < zA + 0.1 && (y + size + 0.04 > roof(x, z) || y + size + (zA + 0.12 - z) * slope > arch(x)))) continue; spots.push([x, y, z, k, s * t]); } }
    if (spots.length >= need) break;
  }
  tiers = min(tiers, 8); const top = min(tiers - 1, max(0, ...spots.map((s) => s[3]))), rows = []; for (let k = top; k >= 0; k--) rows.push({ rad: radOf(k) - SEAT / 2, y: yOf(k) }); for (let j = 1; j <= cupRows; j++) rows.push({ rad: radOf(0) - SEAT / 2 - 0.27 * j, y: P0 + 0.2 * (cupRows - j) });
  // Every row is filled evenly from the middle out, and the rows share alike.
  spots.sort((s, t) => s[3] - t[3] || abs(s[0]) - abs(t[0])); const by = Array.from({ length: tiers }, (_, k) => spots.filter((s) => s[3] === k)); spots = []; for (let i = 0; by.some((b) => b[i]); i++) for (const b of by) if (b[i]) spots.push(b[i]);
  return Object.assign(p, { need: min(need, spots.length), spots: spots.slice(0, need), top, crown: yOf(top), xe, zc, P0, cupRows, gap, rows, inner: rows.at(-1).rad });
}

// The room as something to ask: how high the arch is over a place, which segment that belongs to, how deep the treasure lies there.
export function shapeOf(p) {
  const { a, up, hs, d, zA, Zf, W, F, hx, hz, R0, rainbow, more } = p, seg = p.rooms.length ? segments(p.rooms) : null, NS = seg ? seg.list.length : 1, full = rainbow;
  const arch = (x) => (abs(x) >= a ? 0 : hs + up * sqrt(1 - (x / a) ** 2)), roof = (x, z) => { const q = Math.pow((abs(x) / a) ** 4 + (max(0, zA - z) / d) ** 4, 0.25); return q >= 1 ? 0 : hs + up * sqrt(1 - q * q); }, segU = (u) => { let i = 0; while (i < NS - 1 && u > seg.ends[i + 1]) i++; return i; }, rowZ = (rad, x) => p.zc - sqrt(max(0, rad * rad - x * x));
  // The foot of the wall, from the right to the left, with its length.
  const line = [], len = [0]; for (let j = 0; j <= 2000; j++) { const t = (PI * j) / 2000; line.push([a * sign(cos(t)) * sqrt(abs(cos(t))), d * sqrt(max(0, sin(t)))]); if (j) len.push(len[j - 1] + hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1])); }
  const long = len[2000], wall = (s) => { let lo = 0, hi = 2000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] < s) lo = m; else hi = m; } const f = (s - len[lo]) / max(1e-9, len[hi] - len[lo]); return [line[lo][0] + (line[hi][0] - line[lo][0]) * f, line[lo][1] + (line[hi][1] - line[lo][1]) * f]; }, along = (t) => len[round((cl(t, 0, PI) / PI) * 2000)] / long;
  // Straight cuts from where each seam comes down the wall to the front edge, so that every segment reaches the front: which one a place is in, which is the next, and how far off that is.
  const cuts = seg ? seg.ends.slice(1, -1).map((e) => { const [x, back] = wall(e * long), z = zA - back, dx = (W + 0.1) * (1 - 2 * e) - x, dz = Zf + 0.05 - z, l = hypot(dx, dz); return [x, z, dx / l, dz / l]; }) : [];
  const wedge = (x, z) => { let i = 0, e = 9, j = 0; cuts.forEach(([x1, z1, u, v], k) => { const off = (x - x1) * v - (z - z1) * u; if (off < 0) i = k + 1; if (abs(off) < e) { e = abs(off); j = off < 0 ? k : k + 1; } }); return { i, j, e }; };

  // Every room won after the first puts more on the floor. With all eight there is no floor to be seen.
  const mounds = !seg ? [] : [[-2.35, hz + 0.05, 0.9, 0.42, 0, 'gold'], [2.4, hz + 0.05, 0.8, 0.36, 0, 'gem'], [-3.75, zA + 1.5, 0.75, 0.4, 0.1, 'gem'], [3.75, zA + 1.5, 0.75, 0.42, 0.14, 'gold'], [-1.35, zA + 0.5, 0.75, 0.42, 0.28, 'gem'], [1.4, zA + 0.5, 0.75, 0.42, 0.34, 'gold'], [-3.2, Zf - 0.75, 0.8, 0.26, 0.45, 'gold'], [3.2, Zf - 0.75, 0.8, 0.26, 0.5, 'gem'], [-1.7, Zf - 0.7, 0.8, 0.18, 0.62, 'gem'], [1.7, Zf - 0.7, 0.8, 0.18, 0.68, 'gold'], [-W + 0.35, Zf - 0.75, 0.7, 0.26, 0.75, 'gem'], [W - 0.35, Zf - 0.75, 0.7, 0.26, 0.75, 'gold']];
  const field = (x, z) => {
    let h = 0, kind = 'gold', best = 0; for (const [x1, z1, R, high, from, k] of mounds) { const g = cl((more - from) * 4 + (from ? 0 : 0.75)); if (g <= 0) continue; const size = (0.7 + 0.45 * more) * (full ? 1.12 : 1) * sqrt(g), D = hypot(x - x1, z - z1) / (R * size); if (D >= 1) continue; const v = high * (full && abs(x1) > 2 ? 1.75 : 1) * size * g * Math.pow(1 - D * D, 1.25) * (1 + 0.22 * n3(x * 2.6, z * 2.6, x1, 2)); h += v; if (v > best) { best = v; kind = k; } }
    if (full) h = max(h, 0) + 0.13 + 0.03 * cl(n3(x * 1.7, z * 1.7, 4, 2), -1, 1);
    // It laps at the foot of what the hero stands on, and never stands so high in front of them that they are hidden. At the front edge it runs out in a slope.
    const near = hypot(x - hx, z - hz) - R0, most = min(full ? 0.95 : 0.62, 0.13 + 0.4 * max(0, near)), low = 0.16 + (full ? 0.2 : 0.12) * max(0, abs(x) - 1) + 0.95 * (1 - sm(hz - 0.55, hz + 0.75, z)), edge = min(W + 0.12 - abs(x), Zf + 0.05 - z); return { h: min(h, most, low) * (full ? 0.5 + 0.5 * sm(0, 0.4, edge) : sm(0, 0.16, edge - 0.02)), kind };
  };
  const lies = (x, z) => hypot(x - hx, z - hz) > R0 + 0.01 && (abs(x) < p.xe ? z > min(rowZ(p.inner, x) - 0.02, zA + 0.3) : z > zA + 0.12);
  // A kaleidoscope: eight mirrored slices round the hero, each the image of the one beside it. It says which colour of the rainbow (types.js) lies where.
  const kaleido = (x, z) => { const D = hypot(x - hx, z - hz), t = abs(fr((atan2(z - hz, x - hx) / (2 * PI)) * 8) - 0.5) * 2, v = D * 1.9 + 1.7 * t + 0.35 * sin(t * 6.3 + D * 3); return ((floor(v) % 8) + 8) % 8; };
  return { seg, NS, arch, roof, segU, rowZ, long, wall, along, cuts, wedge, field, lies, kaleido, raise: (x, z, k = 0.7) => (seg ? field(x, z).h * k : 0), F };
}
