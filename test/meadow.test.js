// The slab with the grass on it, at the top of the tower.
import { describe, expect, it } from 'vitest';
import { Atlas } from '../src/game/atlas.js';
import { DOORS, LANDS, meadow } from '../src/game/meadow.js';
import { turf } from '../src/models/bodies/lawn.js';
import { STOREY } from '../src/view/rack.js';
import { SIZE } from '../src/view/tablet.js';

const make = (seed) => meadow(seed, SIZE);
describe('the meadow', () => {
  it('is the same for a game every time, and different for others', () => {
    expect(make(5).things).toEqual(make(5).things); const seen = Array.from({ length: 80 }, (_, i) => make(i * 977)); expect(new Set(seen.map((m) => m.land)).size).toBe(Object.keys(LANDS).length); expect(new Set(seen.map((m) => m.door.style)).size).toBe(DOORS.length); expect(new Set(seen.map((m) => m.door.x.toFixed(2))).size).toBeGreaterThan(60); expect(new Set(seen.map((m) => m.flow)).size).toBe(2);
  });
  it('keeps the way in on dry land, clear, and on the slab', () => {
    for (let s = 0; s < 200; s++) { const m = make(s), d = m.door; expect(m.wet(d.x, d.z), `${s}`).toBeGreaterThan(0.1); expect(Math.min(d.x - SIZE.x0, SIZE.x1 - d.x, d.z - SIZE.z0, SIZE.z1 - d.z), `${s}`).toBeGreaterThan(0.6); expect(m.things.length, `${s}`).toBeGreaterThan(6); for (const t of m.things) { expect(m.wet(t.x, t.z)).toBeGreaterThan(0); expect(Math.hypot(t.x - d.x, t.z - d.z)).toBeGreaterThan(0.6); } }
  });
  it('hangs little further over the edge than the slab is thick, even where the stream runs off it, and stands clear of a slab above it', () => {
    for (let s = 0; s < 20; s++) { const g = turf(SIZE, make(s)); g.computeBoundingBox(); const b = g.boundingBox; expect(b.min.y).toBeGreaterThan(SIZE.y0 - 0.03); expect(b.max.y).toBeLessThan(STOREY / 2); expect(b.min.x).toBeGreaterThan(SIZE.x0 - 0.1); expect(b.max.z).toBeLessThan(SIZE.z1 + 0.1); expect([...g.attributes.position.array].every(Number.isFinite)).toBe(true); }
  });
  it('goes with a saved game', () => { const a = new Atlas(); expect(new Atlas(structuredClone(a.save())).seed).toBe(a.seed); expect(Number.isFinite(new Atlas({ levels: [] }).seed)).toBe(true); });
});
