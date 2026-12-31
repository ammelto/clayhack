// The great things on a level: a column, a winding stair and a tower. The finished sculpture has them, so the slab has them while it is played on, and they are the same ones.
//   center:column:<kind>:<style>:<part>     the post that holds up the roof of a room there (STYLES in view/sculpture/styles.js), from the same outline, cut in four
//   center:stair:<kind>:<game>:<part>       steps that wind up round a pillar, as in the turret of a castle
//   center:tower:<kind or class>:<game>:<part>     a tower as the people of that place build, in the colours their villages have in this game (bespoke.js)
// Each is set down a part at a time as the level gets known (view/centers.js), and every part has a flat foot at y = 0. What waits for the next part is scored on top and has slip on it. part: a number, or `all`.
import { SHAFTS, STYLES } from '../../view/sculpture/styles.js';
import { OF, ROOFS, block, dice, recipeOf } from './bespoke.js';
import { at, ball, bit, disc, hoop, many, put, rod, slab } from './bits.js';
import { DARK, PALE, SHADE, coiled, door, drawn, laid, luck, one, pane, round } from './house.js';
import { WOOD } from './ornament.js';
import { PI, TAU, atan2, cl, cos, floor, hypot, max, min, saw, sin, smax } from './shapes.js';

const WET = 0xb3a294, scored = (x, z) => { const g = (v) => max(0, cos(v * 60)) ** 3; return 0.014 * max(g(x * 0.8 + z * 0.6), g(x * 0.6 - z * 0.8)); };
// The top of a part that something is going to stand on: h high, w to each side.
const ready = (h, w) => ({ top: (x, y, z) => (y > h - 0.045 && hypot(x, z) < w ? scored(x, z) : 0), paint: (x, y, z) => (y > h - 0.03 && hypot(x, z) < w - 0.03 ? WET : PALE) });

// What is pressed into the top of a column, since that is what is seen of it from above: a groove along the edge, and thumbs' marks round the middle, as many as the place has. w: how far it is to the edge, square: whether that is straight.
const pressed = (h, w, many, square) => {
  const mark = (x, z) => { const d = hypot(x, z), rim = square ? max(Math.abs(x), Math.abs(z)) : d, t = (saw((atan2(z, x) / TAU) * many) - 0.5) * (TAU / many) * 0.5 * w, r = d - 0.5 * w, leaf = 1 - hypot(r / (0.24 * w), t / ((0.6 * w) / many)); return { leaf, rim: 1 - Math.abs(rim - 0.84 * w) / 0.03 }; }, near = (y) => y > h - 0.06;
  return { top: (x, y, z) => { if (!near(y)) return 0; const { leaf, rim } = mark(x, z); return 0.05 * cl(leaf * 1.6) + 0.02 * cl(rim * 1.5); }, paint: (x, y, z) => (near(y) && mark(x, z).leaf > 0.12 ? SHADE : PALE) };
}, petals = (kind, style) => 5 + ((kind.length + style * 2) % 4);

// ---- the column ----
export const COLUMN = { high: 1.8, wide: 0.46, cuts: [0, 0.2, 0.54, 0.86, 1] };      // high: from foot to head, as it is modelled. cuts: where its four parts meet
const THICK = 3.5, soft = (r) => min(COLUMN.wide, r < 0.34 ? r : 0.34 + (r - 0.34) * 0.55);      // how much stouter it is than in the sculpture, where it is as high as a room
function column(P, kind, style, n) {
  const S = STYLES[kind][style], { high, cuts } = COLUMN, [y0, y1] = [cuts[n] * high, cuts[n + 1] * high], h = y1 - y0, last = n === cuts.length - 2, p = S.p || SHAFTS[S.base], crib = S.base === 'works' ? { h: 0.072, w: 0.22 } : p.crib;
  if (!crib) {
    const out = (y, a) => soft(THICK * p(cl((y + y0) / high), a, 1.3)); let wide = 0, head = 1; for (let i = 0; i <= 40; i++) for (let a = 0; a < TAU; a += 0.2) wide = max(wide, out((h * i) / 40, a)); for (let a = 0; a < TAU; a += 0.2) head = min(head, out(h, a)); const { top, paint } = last ? pressed(h, head, petals(kind, style), false) : ready(h, head);
    put(P, PALE, bit((x, y, z) => 0.62 * smax(hypot(x, z) - out(cl(y, 0, h), atan2(z, x)), max(y - h, -y) + top(x, y, z), 0.022), -wide, 0, -wide, wide, h, wide), { detail: last ? 56 : 40, paint }); return;
  }
  // Laid in courses: one block, or four, or two bars one way and two the other. They get wider at the foot and at the head.
  const all = max(6, Math.round(high / max(0.115, crib.h * 1.5))), ch = high / all, list = [], tone = []; let wide = 0;
  for (let k = 0; k < all; k++) {
    const y = (k + 0.5) * ch - y0; if (y < 0 || y >= h) continue; const up = all - 1 - k, w = min(0.27, crib.w * 1.2) * (1 + (crib.wild || 0) * 3 * (luck(k, 5) - 0.5)) + (k === 0 ? 0.07 : up === 0 ? 0.075 : up === 1 ? 0.035 : 0), turn = (luck(k, 2) - 0.5) * (crib.jit || 0.04) * 1.6 + k * (crib.spin || 0), H = ch / 2 - 0.003;
    const lay = (x, z, a, b) => { list.push(at(slab(0, 0, 0, a, H, b, min(0.03, H * 0.6)), [x * cos(turn) + z * sin(turn), y, z * cos(turn) - x * sin(turn)], { y: turn })); tone.push(luck(k, x + z)); }; wide = max(wide, w * 1.42);
    if (crib.one || up === 0) lay(0, 0, w, w); else for (const o of [-1, 1]) { const t = crib.bars ? 0.33 : 0.485, f = crib.bars ? 0.62 : 0.5; if (k % 2) lay(o * w * f, 0, w * t, w); else lay(0, o * w * f, w, w * t); }
  }
  const head = max(...list.map((b) => b.b[4])), { top, paint } = last ? pressed(head, wide / 1.42, petals(kind, style), true) : ready(head, wide); put(P, PALE, list.map((b) => bit((x, y, z) => b.f(x, y, z) + top(x, y, z), ...b.b)), { k: 0.008, detail: last ? 56 : 42, paint });
}
// How high each part of a column begins: where it is laid in courses the joints are where the courses are.
export const seats = COLUMN.cuts.slice(0, -1).map((t) => t * COLUMN.high);

// ---- the winding stair ----
export const STAIR = { step: 0.076, round: 11, each: 7, out: 0.44, newel: 0.135, foot: 0.09, parts: 3 };      // step: how high one is, round: how many to a round, each: how many to a part
const wallsOf = (kind) => (OF[kind] || OF.quest).walls, SKIN = { brick: (b, R) => laid(b, round(R), { h: 0.095, w: (TAU * R) / 5, edge: 0.03, deep: 0.018 }), stone: (b, R) => laid(b, round(R), { h: 0.14, w: (TAU * R) / 4, edge: 0.045, deep: 0.022 }), loaf: (b, R) => laid(b, round(R), { h: 0.18, w: (TAU * R) / 3, edge: 0.07, deep: 0.026 }), coil: (b) => coiled(b, 0.1, 0.03), drawn: (b) => drawn(b, 6, 0.02, { twist: 1.2 }) };
function stair(P, kind, game, n) {
  const { step, round: all, each, out, newel, foot, parts } = STAIR, o = recipeOf(`own:${OF[kind] ? kind : 'quest'}:${game}:tower`), way = o.side, h = each * step, last = n === parts - 1, r = dice(+game * 7 + n), a0 = PI * 0.15 + (n * each * TAU) / all;
  // Each step is a wedge let into the pillar, thick at its root, and rests on the one before it.
  const steps = many(each, (i) => { const y = (n ? 0 : foot) + (i + 1) * step, a = (a0 + ((i + 0.5) * TAU) / all) * way, half = (PI / all) * 1.12, far = out * (0.985 + 0.03 * r()); return bit((x, q, z) => { const d = hypot(x, z), t = saw((atan2(x, z) - a) / TAU + 0.5) * TAU - PI, deep = 0.2 - 0.1 * cl(d / far); return 0.8 * smax(max(d - far, (Math.abs(t) - half) * max(d, 0.06)), max(q - y, y - deep - q), 0.02); }, -out - 0.02, y - 0.21, -out - 0.02, out + 0.02, y, out + 0.02); });
  const high = h + (n ? 0 : foot), post = bit((x, y, z) => max(hypot(x, z) - newel, max(y - high, -y)), -newel, 0, -newel, newel, high, newel), { top, paint } = last ? { top: () => 0, paint: null } : ready(high, newel), skinned = SKIN[wallsOf(kind)[+game % wallsOf(kind).length]](post, newel);
  put(P, PALE, [bit((x, y, z) => skinned.f(x, y, z) + top(x, y, z), ...skinned.b), ...steps.map((s) => bit((x, y, z) => max(s.f(x, y, z), -y), ...s.b.map((v, i) => (i === 1 ? max(0, v) : v)))), n === 0 && disc(0, foot / 2, 0, out + 0.05, foot / 2, 0.03)], { k: 0.016, detail: 40, melt: 0.014, ...(paint && { paint }) });
  // A rail on the outside, on short posts, so that nobody falls off, and a ball where it ends.
  const spot = (i) => { const a = (a0 + ((i + 0.5) * TAU) / all) * way; return [sin(a) * (out - 0.045), (n ? 0 : foot) + (i + 1) * step, cos(a) * (out - 0.045)]; }, rail = many(each, (i) => [spot(i)]).map(([x, y, z]) => [x, y + 0.135, z]);
  P.trim(o.hue, [...many(each - 1, (i) => rod(rail[i], rail[i + 1], 0.024)), ...(last ? [ball(...rail.at(-1), 0.045)] : [])]); P.trim(SHADE, many(each, (i) => (i % 2 ? [] : [rod([spot(i)[0], spot(i)[1] - 0.02, spot(i)[2]], rail[i], 0.02)])));
  // At the top the pillar ends in a lamp.
  if (last) { put(P, PALE, disc(0, high + 0.02, 0, newel + 0.045, 0.03, 0.02), { detail: 44 }); put(P, 0xf6cf58, ball(0, high + 0.12, 0, 0.085), { detail: 44 }); P.trim(DARK, hoop(0, high + 0.12, 0, 0.088, 0.018)); P.trim(0xf6cf58, ball(0, high + 0.215, 0, 0.032));      // the knob is as light as the lamp, or from above it would be an eye
  }
}
export const stairSeats = many(STAIR.parts, (n) => [n ? STAIR.foot + n * STAIR.each * STAIR.step : 0]);

// ---- the tower ----
export const TOWER = { w: 0.42, storeys: [0.34, 0.62, 0.5], roof: 0.62 };
export const towerSeats = [0, 0.34, 0.96, 1.46];
function tower(P, kind, game, n) {
  const base = recipeOf(`own:${OF[kind] ? kind : 'quest'}:${game}:tower`), o = { ...base, w: TOWER.w, d: TOWER.w, h: 0.6, high: 1.25 }, W = [o.w * 1.12, o.w, o.w * 0.86][min(n, 2)], h = TOWER.storeys[min(n, 2)];
  if (n < 3) {
    const { top, paint } = ready(h, W * 0.9), body = block({ ...o }, W, 0, h, W), band = n === 0 ? null : n === 1 ? [h - 0.05, W + 0.02] : [h - 0.06, W + 0.05];
    put(P, PALE, [bit((x, y, z) => body.f(x, y, z) + top(x, y, z), ...body.b), n === 0 && (o.round ? disc(0, 0.045, 0, W * 1.12, 0.045, 0.03) : slab(0, 0.045, 0, W * 1.08, 0.045, W * 1.08, 0.035)), n === 0 && many(4, (i) => { const a = (i * PI) / 2 + PI / 4, d = o.round ? W : W * 1.36; return at(slab(0, 0.15, 0, 0.075, 0.15, 0.075, 0.04), [sin(a) * d, 0, cos(a) * d], { y: a }); })], { k: 0.02, detail: 34, melt: 0.024, paint });
    if (band) P.trim(o.round ? SHADE : WOOD, o.round ? hoop(0, band[0], 0, band[1] - 0.02, 0.034) : slab(0, band[0], 0, band[1], 0.032, band[1], 0.022));
    if (n === 0) door(P, [0, 0.05, W * 1.05 + 0.02], 0.11, 0.13, { knob: o.side }); if (n === 1) pane(P, [[-0.15, 0.32, W * (o.round ? 0.95 : 1)], [0.15, 0.32, W * (o.round ? 0.95 : 1)]], 0.062); if (n === 2) pane(P, [[0, 0.24, W]], 0.075);
    return;
  }
  ROOFS[o.roof](P, o, 0.03, TOWER.w * 0.86, TOWER.w * 0.86); put(P, PALE, o.round ? disc(0, 0.02, 0, TOWER.w * 0.86, 0.02, 0.01) : slab(0, 0.02, 0, TOWER.w * 0.86, 0.02, TOWER.w * 0.86, 0.01), { detail: 40 });
}

const NAME = /^center:(column|stair|tower):([^:]+):(\d+):(\d)$/, MAKE = { column: (P, kind, style, n) => column(P, kind, +style, n), stair, tower }, PARTS = { column: 4, stair: STAIR.parts, tower: 4 }, kept = new Map();
// The model by such a name, as those in models/scenery are, or undefined.
export function landmark(name) {
  let d = kept.get(name); if (d) return d; const m = NAME.exec(name); if (!m || +m[4] >= PARTS[m[1]] || (m[1] === 'column' ? !STYLES[m[2]]?.[+m[3]] : !OF[m[2]] && !STYLES[m[2]])) return undefined;
  kept.set(name, (d = one(name, (P) => MAKE[m[1]](P, m[2], m[3], +m[4])))); return d;
}
