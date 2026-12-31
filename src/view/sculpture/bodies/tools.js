// What all the places are made with (index.js): how a room is hollowed out of the clay and how its mouth is cut, the ways that lead to it, and what stands about. A floor, f, is { u, v, turn, F, wide,
// yard, cut, doors, wall, floor, accents, moss }: where it is, how high, how far it goes to each side, on which side its doors are, and its colours.
import { band, board, boxed, cl, curve, drum, fuse, gate, less, mix, noise3, rod, set, slab, times, torn, twice } from '../../../models/form/solid.js';
import { PORCH, T } from '../builds.js';
import { cone, pitched, tint } from '../halls/bits.js';
import { BACK, FRONT, HIGH } from '../measures.js';
import { DOOR } from '../storey.js';

const { abs, atan2, cos, floor, hypot, max, min, sign, sin, PI } = Math;
export const G = -0.35, SLATE = 0x5d6a80, EARTH = 0x7a5f48;      // how deep everything goes into the ground
// Something that is made as it lies on a floor, whose clay begins at 0.
export const at = (f, form, dy = 0) => set(form, [f.u, f.F + dy, f.v], { turn: f.turn });
const span = (a, b, y0, y1, z0, z1, o) => slab(min(a, b), max(a, b), y0, y1, z0, z1, o);

// ---- hollows ----
// What a room or a court takes up: nothing of the body may be in there. Its own rock and ceiling are cut with the floor (storey.js), a little inside of this.
export const hollow = (f) => (f.yard ? at(f, slab(-f.wide, f.wide, 0.03, 3.4, BACK, FRONT, { r: 0.02 })) : at(f, slab(-f.wide - 0.05, f.wide + 0.05, 0, HIGH + 0.03, BACK - 0.06, FRONT + 0.12, { r: 0.03 })));
const doorways = (f, all = f.doors) => all.map((z) => at(f, board(gate(z, 0.08, DOOR.wide, DOOR.leg + DOOR.wide), min(f.cut * (f.wide - 0.12), f.cut * (f.wide + T + 0.15)), max(f.cut * (f.wide - 0.12), f.cut * (f.wide + T + 0.15)), { along: 'x', r: 0.01 })));
const over = (f) => at(f, span(f.cut * (f.wide + T), f.cut * (f.wide + T + PORCH + 0.02), 0.12, 1.7, BACK + 0.04, FRONT + 0.5, { r: 0.05 }));
export function line({ a, b, w }) { const L = hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L; return { L, w, where: (x, z) => [(x - a[0]) * ux + (z - a[2]) * uz, abs((x - a[0]) * uz - (z - a[2]) * ux)], high: (t) => mix(a[1], b[1], cl(t / L)), box: (more, y0, y1) => [min(a[0], b[0]) - abs(uz) * more - 0.1, y0, min(a[2], b[2]) - abs(ux) * more - 0.1, max(a[0], b[0]) + abs(uz) * more + 0.1, y1, max(a[2], b[2]) + abs(ux) * more + 0.1] }; }
const above = (way) => { const l = line(way), W = l.w + 0.14; return boxed((x, y, z) => { const [t, q] = l.where(x, z), h = l.high(t); return max(q - W, -t - 0.05, t - l.L - 0.05, (h + 0.02 - y) * 0.8, (y - h - 1.55) * 0.8); }, l.box(W, way.a[1], way.b[1] + 1.6)); };
// Everything that has to stay clear so that one can walk here.
export const freeOf = ({ floors, place, turret }) => [...floors.flatMap((f) => [hollow(f), ...(turret && !f.yard ? [] : [...doorways(f), over(f)])]), ...place.flights.map(above), ...place.pads.map((p) => slab(p.u - p.w, p.u + p.w, p.y + 0.02, p.y + 1.6, p.v - p.d, p.v + p.d, { r: 0.05 })), slab(place.walk[0] - 0.34, place.walk[0] + 0.34, 0.05, 1.6, place.walk[1], place.walk[2] + 0.4, { r: 0.03 })];

// The mouth of a room, through whatever is before it. out: how far that goes.
const mouth = (f, points, out = 0.9) => at(f, board(points, FRONT - 0.16, FRONT + out, { r: 0.03 }));
export const broad = (f, { out, side = 0.1, top = 1.32, r = 0.6 } = {}) => { const W = f.wide - side; return [mouth(f, [[-W, 0.2], [W, 0.2], ...curve(0, PI / 2, 7, (t) => [W - r + r * cos(t), top - r + r * sin(t)]), ...curve(PI / 2, PI, 7, (t) => [r - W + r * cos(t), top - r + r * sin(t)])], out)]; };
export const arcade = (f, n, { out, kind = 'round', side = 0.1, thick = 0.2, top = 1.34 } = {}) => { const W = f.wide - side, w = (2 * W + thick) / n; return times(n, (i) => mouth(f, gate(-W + w * i + (w - thick) / 2, 0.2, (w - thick) / 2, top - 0.2, kind), out)); };
// How one sees into a cave: a wide hole and a small one beside it, neither of them even, with the rock left standing between them.
export const cave = (f, { out = 1.1, seed = 1, side = 0.12, rough = 0.16 } = {}) => {
  const W = f.wide - side, e = seed % 2 ? 1 : -1, part = 0.6 + 0.08 * sin(seed * 1.7), hole = (a, b, top, k) => { const m = (a + b) / 2, w = (b - a) / 2, turn = PI - 0.1; return mouth(f, [[m + w * 0.96, 0.2], ...curve(0.1, turn, 24, (t) => { const c = cos(t), q = 1 + rough * noise3(c * 2.4, sin(t) * 2.4, seed + k, 7); return [m + sign(c) * w * abs(c) ** 0.74 * min(1, q), 0.2 + (top - 0.2) * sin(t) ** 0.8 * min(1.04, q) * (1 - 0.1 * (1 + e * c))]; }), [m - w * 0.96, 0.2]], out); };
  const cut = -W + 2 * W * part, holes = [hole(-W, cut - 0.14, 1.36, 0), hole(cut + 0.14, W, 1.05, 3)]; if (e > 0) return holes; return [hole(-W, -cut - 0.14, 1.05, 3), hole(-cut + 0.14, W, 1.36, 0)];
};

// ---- the ways ----
// Steps that are solid down to the ground, between two low walls.
export function stair(way, { rail = true } = {}) {
  const l = line(way), up = way.b[1] - way.a[1], n = max(2, Math.round(up / 0.11)), W = l.w; return boxed((x, y, z) => { const [t, q] = l.where(x, z), h = way.a[1] + (up * cl(floor((t / l.L) * n) + 1, 0, n)) / n; let d = max(y - h, q - W - 0.02, -t, t - l.L); if (rail) d = min(d, max((y - l.high(t) - 0.2) * 0.9, abs(q - W - 0.05) - 0.075, -t - 0.02, t - l.L - 0.02)); return d * 0.72; }, l.box(W + 0.15, G, way.b[1] + 0.25));
}
export function ways({ put, floors, place, turret }, colour, { fine = null, ...o } = {}) {      // fine: the marks on the walls under them
  const under = (high) => fine && Object.assign((x, y, z) => (y < high(x, z) - 0.12 ? fine(x, y, z) : 0), { laid: fine.laid, rock: fine.rock });
  const porch = floors.filter((f) => !turret || f.yard), below = (y) => porch.filter((f) => f.F < y - 1).flatMap((f) => [over(f), ...doorways(f)]);      // what lies high up leaves the ways under it free
  for (const f of porch) put(colour, less(0.05, at(f, span(f.cut * (f.wide + T - 0.06), f.cut * (f.wide + T + PORCH), G - f.F, 0.1, BACK, FRONT, { r: 0.05 })), below(f.F)), { ...o, fine: under(() => f.F + 0.1) });
  for (const p of place.pads) put(colour, less(0.05, slab(p.u - p.w, p.u + p.w, G, p.y, p.v - p.d, p.v + p.d, { r: 0.05 }), below(p.y)), { ...o, fine: under(() => p.y) }); for (const w of place.flights) { const l = line(w); put(colour, less(0.04, stair(w), below(w.a[1])), { ...o, fine: under((x, z) => l.high(l.where(x, z)[0])), rub: 0.04 }); }
  const [u, v0, v1] = place.walk; put(colour, slab(u - 0.32, u + 0.32, G, 0.05, v0, v1, { r: 0.04 }), { ...o, rub: 0.04 });
}
// The wall along the cut edge of a court, with its doors in it.
export const doorwall = (f, high = 0.8, { z0 = BACK, z1 = FRONT } = {}) => less(0.03, at(f, span(f.cut * f.wide, f.cut * (f.wide + T), G - f.F, high, z0, z1, { r: 0.05 })), doorways(f));
// The clay a court lies in: as much round it as is said for [the cut edge, the other side, behind, before].
export const bedded = (f, [cut, far, back, front], { y = 0.21, r = 0.08, top = [1, 1] } = {}) => { const a = f.cut * (f.wide + cut), b = -f.cut * (f.wide + far); const form = at(f, span(a, b, G - f.F, y, BACK - back, FRONT + front, { r, top })); return f.yard ? less(0.02, form, hollow(f)) : form; };

// ---- things ----
// From here to there: a wall that is as thick as `thick`, with teeth if it has any.
export function wall([x0, z0], [x1, z1], y0, y1, thick = 0.22, { teeth = 0, r = 0.05 } = {}) { const L = hypot(x1 - x0, z1 - z0), n = max(2, Math.round(L / 0.52)), w = L / n; return set(fuse(0.02, slab(-L / 2 - thick * 0.3, L / 2 + thick * 0.3, 0, y1 - y0, -thick / 2, thick / 2, { r }), teeth && times(n, (i) => slab(-L / 2 + (i + 0.24) * w, -L / 2 + (i + 0.78) * w, y1 - y0 - 0.06, y1 - y0 + teeth, -thick / 2, thick / 2, { r }))), [(x0 + x1) / 2, y0, (z0 + z1) / 2], { turn: atan2(z0 - z1, x1 - x0) }); }
// Teeth round a roof.
export const battlement = (x0, x1, z0, z1, y, { low = 0.2, teeth = 0.24, thick = 0.24 } = {}) => { const e = thick / 2, c = [[x0 + e, z0 + e], [x1 - e, z0 + e], [x1 - e, z1 - e], [x0 + e, z1 - e]]; return fuse(0.02, c.map((p, i) => wall(p, c[(i + 1) % 4], y - 0.08, y + low, thick, { teeth }))); };
// A round tower with a crown, or a pointed roof: [[colour, form], ...].
export function tower(x, z, r, y0, y1, { stone, tile, roof = 1.1, foot = 1.14, bend = 0, out = 0.09 }) {
  const body = drum(x, z, [[r * foot, y0], [r * mix(foot, 1, 0.8), y0 + (y1 - y0) * 0.16], [r, y0 + (y1 - y0) * 0.4], [r, y1 - 0.34], [r + out, y1 - 0.16], [r + out, y1]]); if (roof) return [[stone, body], [tile, cone(x, y1, z, r + out - 0.02, roof, { bend })]];
  return [[stone, fuse(0.02, less(0.02, body, drum(x, z, [[r - 0.12, y1 - 0.12], [r - 0.12, y1 + 0.2]])), times(max(5, Math.round(r * 13)), (i, n) => { const t = (i * 2 * PI) / n; return set(slab(-0.09, 0.09, -0.06, 0.18, -0.08, 0.08, { r: 0.04 }), [x + sin(t) * (r + out - 0.09), y1, z + cos(t) * (r + out - 0.09)], { turn: t }); }))]];
}
// A house that looks to the front, before it is turned: [[colour, form], ...]. gable: its gable is in front.
export function house([x, y, z], { w = 0.4, d = 0.35, h = 0.7, roof = 0.5, turn = 0, stone, tile, lit = 0xf6c863, gable = true, chimney = 1, foot = 0.4, rows = 1 }) {
  const put = (f) => set(f, [x, y, z], { turn }), top = h + roof, win = times(rows, (i) => (h * (i + 0.35)) / rows), wide = w > 0.42 ? [-w * 0.45, w * 0.45] : [0];
  const roofed = put(gable ? gabled(-w, w, -d, d, h, top, { over: 0.09, thick: 0.12 }) : pitched(-w, w, -d, d, h, top, { over: 0.09, thick: 0.12 }));
  return [[stone, put(fuse(0.02, slab(-w, w, -foot, h, -d, d, { r: 0.04 }), gable && board([[-w, h - 0.08], [w, h - 0.08], [0, top - 0.13]], d - 0.16, d, { r: 0.02 }), chimney && slab(w * 0.42, w * 0.42 + 0.17, h - 0.1, top + 0.2, -d * 0.5, -d * 0.5 + 0.17, { r: 0.03 })))], [tile, roofed, true], [lit, put(fuse(0.01, win.flatMap((v) => wide.map((u) => board(gate(u, v, 0.085, 0.24), d - 0.12, d + 0.025, { r: 0.015 })))))]];
}
// What faces up is green, or white, and the rest is bare: a colour for a form.
export const clad = (form, rock, top, { from = 0.62, cap = null, line: high = 99, patchy = 0.5 } = {}) => { const a = [0, 0.25, 0.5, 0.75, 1].map((t) => tint(rock, top, t)), b = cap === null ? a : [0, 0.25, 0.5, 0.75, 1].map((t) => tint(rock, cap, t)); return (x, y, z) => { const n = noise3(x * 0.9, y * 0.9, z * 0.9, 6), up = form(x, y + 0.2, z) / 0.2, k = cl((up - from + 0.22 * patchy * n) / 0.22); return (y + 0.5 * n > high ? b : a)[Math.round(k * 4)]; }; };
// Rock that was pulled down with the fingers, like the edge of the land, with a ledge here and there.
export const layers = ({ deep = 0.07, every = 0.95, lean = 0.12 } = {}) => Object.assign((x, y, z) => { const v = y + lean * x + 0.5 * noise3(x * 0.4, y * 0.3, z * 0.4, 4), q = v / every - floor(v / every), c = abs(noise3(x * 1.15, y * 0.16, z * 1.15, 9)), d = abs(noise3(x * 2.4, y * 0.3, z * 2.4, 5)); return deep * (0.75 * max(0, 1 - q / 0.28) + 1.7 * max(0, 1 - c / 0.2) ** 2 + 0.55 * max(0, 1 - d / 0.25) ** 2); }, { rock: true });
// A stone for a grave, a cross or a slab with a round head; and a bare tree.
export const stoneOf = ([x, y, z], i, big = 1) => set(i % 3 === 0 ? fuse(0.02, slab(-0.06, 0.06, -0.2, 0.46, -0.055, 0.055, { r: 0.03 }), slab(-0.17, 0.17, 0.22, 0.34, -0.055, 0.055, { r: 0.03 })) : i % 3 === 1 ? board(gate(0, -0.2, 0.14, 0.52), -0.055, 0.055, { r: 0.03 }) : fuse(0.02, slab(-0.2, 0.2, -0.2, 0.1, -0.13, 0.13, { r: 0.03 }), slab(-0.1, 0.1, 0.05, 0.42, -0.09, 0.09, { r: 0.03, top: [0.5, 0.5] })), [x, y, z], { turn: 0.5 * sin(i * 2.3), lean: 0.09 * sin(i * 3.7), big });
export function bare([x, y, z], h, seed = 1) { const p = (t, a, r) => [x + sin(seed) * 0.12 * h * t + a, y + h * t, z + 0.1 * a, r]; return fuse(0.1, rod([p(-0.12, 0, 0.17 * h), p(0.18, 0.02, 0.1 * h), p(0.5, 0.07 * h, 0.085 * h), p(0.85, -0.05 * h, 0.05 * h)]), times(5, (i) => { const t = 0.38 + 0.1 * i, e = i % 2 ? 1 : -1, L = h * (0.5 - 0.06 * i); return rod([p(t, 0.05 * h, 0.07 * h), p(t + 0.12, e * L * 0.5, 0.055 * h), p(t + 0.32, e * L * 0.9, 0.04 * h)]); })); }
// A roof with its ridge to the front, open below, so that the gable of the house is seen under it.
export const gabled = (x0, x1, z0, z1, y0, y1, o = {}) => { const { thick = 0.16, over = 0.14 } = o, m = (x0 + x1) / 2; return fuse(0.01, pitched(x0, x1, z0, z1 - over - 0.12, y0, y1, { along: 'z', ...o }), less(0.02, pitched(x0, x1, z1 - 0.3, z1, y0, y1, { along: 'z', ...o }), board([[x0, y0 - 1], [x1, y0 - 1], [x1, y0 - 0.05], [m, y1 - thick - 0.05], [x0, y0 - 0.05]], z0 - 1, z1 + 1, { r: 0.02 }))); };
// Rolls of clay round the openings of an arcade, on the face of the wall, which is at z.
export const rims = (f, z, n, { kind = 'round', side = 0.1, thick = 0.2, top = 1.34 } = {}) => { const W = f.wide - side, w = (2 * W + thick) / n; return at(f, fuse(0.02, times(n, (i) => { const q = gate(-W + w * i + (w - thick) / 2, 0.2, (w - thick) / 2 + 0.03, top - 0.18, kind); return less(0.02, band(q, 0.085, z - 0.14, z + 0.045, { r: 0.035 }), slab(-W + w * i, -W + w * i + w - thick, 0.24, 0.9, z - 1, z + 1, { r: 0.01 })); }))); };
// A cypress, and a round shrub that was pressed on in lumps.
export const cypress = ([x, y, z], h = 0.8) => torn(drum(x, z, [[h * 0.07, y - 0.15], [h * 0.07, y + h * 0.1], [h * 0.19, y + h * 0.16], [h * 0.2, y + h * 0.36], [h * 0.12, y + h * 0.75], [0.03, y + h * 1.1]]), 0.02, 5, 3);
export { BACK, FRONT, HIGH, PORCH, T, twice };
