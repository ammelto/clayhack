import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Atlas, KINDS } from '../src/game/atlas.js';
import { DOORS, LANDS, meadow } from '../src/game/meadow.js';
import { FRONT, HIGH, LOW, STOREY, WING, blockOf, brim, carved, cellOf, face, falls, hollowOf, hollowed, lid, plug, ridge, segmentOf, side, strata, turf, way } from '../src/models/bodies/block.js';
import { COLS, ROWS } from '../src/protocol.js';
import { themeFor } from '../src/view/themes.js';

const theme = themeFor('main', 'Dlvl:1'), floors = [{ col: 0, row: 1 }, { col: 0, row: 2 }, { col: 1, row: 3 }], b = blockOf(floors), tint = strata(b, () => new THREE.Color(0x8f82b0));
const level = (x0, y0, x1, y1) => { const squares = new Uint8Array(COLS * ROWS); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) squares[y * COLS + x] = KINDS.indexOf(x === x0 || x === x1 || y === y0 || y === y1 ? 'wall' : 'floor'); return { squares, items: new Uint8Array(COLS * ROWS) }; };
const box = (g) => { g.computeBoundingBox(); return g.boundingBox; }, sound = (g) => [...g.attributes.position.array, ...g.attributes.normal.array, ...g.attributes.color.array].every(Number.isFinite);
// How much of a sheet faces the way it should: its triangles, and the light on them.
const facing = (g, want) => { const p = g.attributes.position, n = g.attributes.normal, i = g.index.array, v = (k) => new THREE.Vector3().fromBufferAttribute(p, k); let good = 0, all = 0; for (let t = 0; t < i.length; t += 3) { const [a, c, d] = [v(i[t]), v(i[t + 1]), v(i[t + 2])], f = c.clone().sub(a).cross(d.clone().sub(a)), size = f.length(), to = want(a); if (size < 1e-9 || !to) continue; all++; if (f.dot(to) > 0 && new THREE.Vector3().fromBufferAttribute(n, i[t]).dot(to) > -0.2) good++; } return good / all; };

describe('the block', () => {
  it('has room for every floor, clay to spare below, and never gets thin', () => {
    expect(b).toMatchObject({ col0: 0, col1: 1, row0: 1, row1: 4 }); expect(blockOf([]).row1).toBe(4); expect(blockOf([{ col: 0, row: 1 }, { col: 0, row: 50 }]).row1).toBe(51); expect(b.x1 - b.x0).toBeCloseTo(2 * WING);
    for (const f of floors) { expect(cellOf(b, f.col * WING, -f.row * STOREY + 0.5)).toEqual([f.col, f.row]); expect(cellOf(b, f.col * WING, -f.row * STOREY - 0.2)).toEqual([f.col, f.row]); }
  });
  it('is dug only as far as the hero has seen', () => {
    const small = hollowOf(level(38, 9, 44, 14)), all = hollowOf(level(1, 0, 78, 20)); expect(hollowOf(level(5, 5, 4, 4))).toBeNull(); expect(small.r - small.l).toBeLessThan(1.7); expect(all.r - all.l).toBeGreaterThan(8); expect(small.back).toBeGreaterThan(all.back); expect(all.r).toBeLessThan(WING / 2);
  });
  it('faces the right way everywhere, so that nothing is seen through', () => {
    const l = level(20, 4, 60, 16), h = hollowOf(l), z = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), mid = new THREE.Vector3((h.l + h.r) / 2, 0.45, 0), land = meadow(3, b, [0, 1], WING);
    const parts = { open: [face(b, 0, 1, tint, { hollow: h }), () => z], shut: [face(b, 0, 4, tint, { thumb: true }), () => z], inside: [hollowed(b, 0, 1, tint, h), (p) => (p.z < FRONT - 0.15 ? new THREE.Vector3(Math.max(h.l + 0.8, Math.min(h.r - 0.8, p.x)) - p.x, mid.y - p.y, 0.2) : null)], plug: [plug(b, 0, 1, tint, h), (p) => (p.z > FRONT ? z : null)], floor: [carved(l.squares, theme, h), (p) => (p.z > FRONT - 0.18 ? new THREE.Vector3(0, 0.2, 1) : up)], way: [way(b, { x: -1, y: -2.4 }, { x: 2, y: -2.95 }, { tint }), () => z], left: [side(b, -1, tint), () => new THREE.Vector3(-1, 0, 0)], right: [side(b, 1, tint), () => new THREE.Vector3(1, 0, 0)], grass: [turf(b, land), (p) => (p.x > b.x0 + 0.2 && p.x < b.x1 - 0.2 && p.z < b.z1 - 0.2 && p.z > b.z0 + 0.2 ? up : null)], falls: [falls(b, land), () => new THREE.Vector3(land.flow, 0, 0)] };
    for (const [name, [g, want]] of Object.entries(parts)) { expect(sound(g), name).toBe(true); expect(facing(g, want), name).toBeGreaterThan(0.97); }
  });
  it('has light on all of it, even where a sheet closes to a point', () => {
    for (const l of [level(20, 4, 60, 16), level(38, 9, 41, 11)]) { const h = hollowOf(l); for (const g of [plug(b, 0, 1, tint, h), hollowed(b, 0, 1, tint, h), lid(b, tint)]) { const n = g.attributes.normal; for (let k = 0; k < n.count; k++) expect(Math.hypot(n.getX(k), n.getY(k), n.getZ(k))).toBeCloseTo(1, 3); } }
  });
  it('comes apart into pieces, each as tall as its levels, that fit back together', () => {
    // As view/journey.js cuts it to put a level in.
    const piece = (row0, row1) => ({ ...b, row0, row1, y0: row1 === b.row1 ? b.y0 : -row1 * STOREY - LOW, y1: row0 === b.row0 ? b.y1 : (1 - row0) * STOREY - LOW }), all = [piece(1, 1), piece(2, 2), piece(3, b.row1)], land = meadow(3, b, [0, 1], WING), up = new THREE.Vector3(0, 1, 0); expect(all[0].y0).toBeCloseTo(all[1].y1); expect(all[1].y0).toBeCloseTo(all[2].y1); expect(all[1].y1 - all[1].y0).toBeCloseTo(STOREY);
    for (const c of all) { const g = box(face(c, 0, c.row0, tint)); expect(g.max.y).toBeLessThan(c.y1 + 0.06); expect(g.min.y).toBeGreaterThan(c.y0 - 0.06); expect(sound(side(c, 1, tint)) && sound(falls(c, land, false))).toBe(true); const top = lid(c, tint); expect(sound(top)).toBe(true); expect(facing(top, () => up)).toBeGreaterThan(0.97); expect(box(top).max.y).toBeCloseTo(c.y1, 0); }
  });
  it('squeezes clay out where two stacks are pressed together, and it can be rubbed flat', () => {
    const z = new THREE.Vector3(0, 0, 1), x = WING / 2, full = ridge(b, x, b.y0 + 0.1, b.y1 - 0.12, tint, () => 1), flat = ridge(b, x, b.y0 + 0.1, b.y1 - 0.12, tint, () => 0), most = box(full); expect(sound(full) && sound(flat)).toBe(true); expect(facing(full, () => z)).toBeGreaterThan(0.97);
    expect(most.max.z).toBeGreaterThan(FRONT + 0.15); expect(box(flat).max.z).toBeLessThan(FRONT + 0.04); expect(Math.max(most.max.x - x, x - most.min.x)).toBeLessThan(0.45);      // it stays out of the hollows on either side
  });
  it('has a whole back wall, however little has been dug', () => {
    for (const l of [level(2, 8, 9, 12), level(38, 9, 41, 11), level(20, 4, 60, 16)]) { const h = hollowOf(l), g = hollowed(b, 0, 1, tint, h), p = g.attributes.position, i = g.index.array, v = (k) => new THREE.Vector3().fromBufferAttribute(p, k); let wrong = 0; for (let t = 0; t < i.length; t += 3) { const [a, c, d] = [v(i[t]), v(i[t + 1]), v(i[t + 2])], n = c.clone().sub(a).cross(d.clone().sub(a)); if (Math.max(a.z, c.z, d.z) < h.back + 0.07 && n.z < 0) wrong += n.length() / 2; } expect(wrong).toBeLessThan(0.002); }
  });
  it('leaves the mouth of a hollow open, and no more than that', () => {
    const l = level(20, 4, 60, 16), h = hollowOf(l), g = face(b, 0, 1, tint, { hollow: h }), p = g.attributes.position, i = g.index.array; let least = Infinity;
    for (const k of i) { const x = p.getX(k), y = p.getY(k) + STOREY; least = Math.min(least, Math.max(h.l - x, x - h.r, -0.3 - y, y - HIGH)); } expect(least).toBeGreaterThan(-0.14); expect(i.length).toBeLessThan(face(b, 0, 1, tint).index.array.length);
  });
  it('scoops rooms out of the floor, and leaves the rest', () => {
    const l = level(20, 4, 60, 16), h = hollowOf(l), g = box(carved(l.squares, theme, h, { fine: false })); expect(g.max.y).toBeLessThan(0.15); expect(g.min.x).toBeLessThan(h.l); expect(g.max.x).toBeGreaterThan(h.r); expect(g.max.z).toBeGreaterThan(FRONT);
  });
});

describe('a piece of the block, for the corner', () => {
  const tone = new THREE.Color(0x8f82b0), empty = { squares: new Uint8Array(COLS * ROWS), items: new Uint8Array(COLS * ROWS) };
  it('is as wide as what has been seen, never a crumb, and stays the same for a few steps', () => {
    const small = segmentOf(level(38, 9, 44, 14), tone), all = segmentOf(level(1, 0, 78, 20), tone), wide = ({ b }) => b.x1 - b.x0; expect(wide(small)).toBeGreaterThan(4); expect(wide(all)).toBeGreaterThan(wide(small)); expect(wide(all)).toBeLessThan(WING + 0.5);
    expect(segmentOf(level(37, 9, 43, 14), tone).b).toEqual(small.b); expect(Number.isFinite(wide(segmentOf(empty, tone)))).toBe(true);
  });
  it('has all that was seen inside its hollow', () => { for (const [x0, y0, x1, y1] of [[1, 0, 79, 20], [70, 15, 79, 20], [1, 1, 5, 4]]) { const { b: p, hollow: h } = segmentOf(level(x0, y0, x1, y1), tone), at = (x) => (x - (COLS - 1) / 2) * 0.1; expect(h.l).toBeLessThan(at(x0)); expect(h.r).toBeGreaterThan(at(x1)); expect(h.back).toBeLessThan((y0 - (ROWS - 1) / 2) * 0.1); expect(p.x0).toBeLessThan(h.l); expect(p.x1).toBeGreaterThan(h.r); expect(p.z0).toBeLessThan(h.back); } });
  it('is open above the level, and shut everywhere else', () => {
    const l = level(20, 4, 60, 16), { b: p, hollow: h, tint: t } = segmentOf(l, tone), up = new THREE.Vector3(0, 1, 0), top = brim(p, t, h), front = face(p, 0, 0, t, { hollow: h }); expect(sound(top) && sound(front) && sound(side(p, 1, t))).toBe(true); expect(facing(front, () => new THREE.Vector3(0, 0, 1))).toBeGreaterThan(0.97); expect(facing(top, (a) => (a.z < p.z1 - 0.2 && a.z > p.z0 + 0.2 && a.x > p.x0 + 0.2 && a.x < p.x1 - 0.2 ? up : null))).toBeGreaterThan(0.97);
    const mid = (g, y) => { const a = g.attributes.position; let most = -Infinity; for (let k = 0; k < a.count; k++) if (a.getX(k) > h.l + 0.4 && a.getX(k) < h.r - 0.4 && a.getZ(k) > h.back + 0.4) most = Math.max(most, a.getY(k)); return most < y; };
    expect(mid(top, -0.15)).toBe(true); expect(box(front).min.y).toBeLessThan(-1); expect(box(side(p, -1, t)).max.y).toBeCloseTo(p.y1, 0);
  });
});

describe('the meadow', () => {
  const top = (cols) => ({ x0: (cols[0] - 0.5) * WING, x1: (cols[1] + 0.5) * WING, z0: -3.4, z1: 1.25 }), make = (seed, cols = [0, 0]) => meadow(seed, top(cols), cols, WING);
  it('is the same for a game every time, and different for others', () => {
    expect(make(5).things).toEqual(make(5).things); const seen = Array.from({ length: 80 }, (_, i) => make(i * 977)); expect(new Set(seen.map((m) => m.land)).size).toBe(Object.keys(LANDS).length); expect(new Set(seen.map((m) => m.door.style)).size).toBe(DOORS.length); expect(new Set(seen.map((m) => m.door.x.toFixed(2))).size).toBeGreaterThan(60); expect(new Set(seen.map((m) => m.flow)).size).toBe(2);
  });
  it('keeps the way in on dry land, clear, and in sight', () => {
    for (let s = 0; s < 200; s++) { const m = make(s), d = m.door; expect(m.wet(d.x, d.z), `${s}`).toBeGreaterThan(0.3); expect(Math.abs(d.x)).toBeLessThan(WING / 2 - 0.8); expect(m.things.length).toBeGreaterThan(8); for (const t of m.things) { expect(m.wet(t.x, t.z)).toBeGreaterThan(0); expect(Math.hypot(t.x - d.x, t.z - d.z)).toBeGreaterThan(0.6); } }
  });
  it('gets wider with the block, and what was there stays', () => { for (let s = 0; s < 40; s++) { const a = make(s), c = make(s, [0, 1]); expect(c.door).toEqual(a.door); expect(c.land).toBe(a.land); expect(c.things.filter((t) => a.things.some((o) => o.x === t.x && o.z === t.z)).length).toBeGreaterThan(a.things.length * 0.6); } });
  it('goes with a saved game', () => { const a = new Atlas(); expect(new Atlas(structuredClone(a.save())).seed).toBe(a.seed); expect(Number.isFinite(new Atlas({ levels: [] }).seed)).toBe(true); });
});
