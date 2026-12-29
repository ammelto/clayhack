import { describe, expect, it } from 'vitest';
import { modelKey } from '../src/models/registry.js';
import { CLASS_NAMES } from '../src/protocol.js';
import { INSPECTIONS, inspect, partly, wayFor } from '../src/view/inspect.js';
import tables from '../src/data/tables.json';

// NetHack's generic things are what is glimpsed from afar, never what lies underfoot. A statue on the floor is a kind of its own.
const things = tables.objects.map(([name, c]) => ({ kind: 'object', name, cls: CLASS_NAMES[c], color: 7 })).filter((t) => t.name && !/^(generic|statue$)/.test(t.name)), object = (name) => wayFor(things.find((t) => t.name === name));
const numbers = (p) => Object.values(p).flat(), FRAMES = Array.from({ length: 160 }, (_, i) => i / 12);

describe('looking over what lies underfoot', () => {
  it('suits what it is', () => {
    expect(['long sword', 'plate mail', 'chest', 'apple', 'boulder', 'gold piece', 'diamond'].map(object)).toEqual(['reach', 'measure', 'knock', 'sniff', 'shove', 'gloat', 'peer']);
    expect([wayFor({ kind: 'corpse', name: 'newt' }), wayFor({ kind: 'statue', name: 'newt' }), wayFor({ kind: 'effect', name: 'beam' }), wayFor(null), wayFor(things[3], true)]).toEqual(['poke', 'mimic', null, null, 'feel']);
    for (const t of things) expect(INSPECTIONS, t.name).toContain(wayFor(t));
    expect(new Set([...things.map((t) => wayFor(t)), 'poke', 'mimic', 'feel'])).toEqual(new Set(INSPECTIONS));      // and none is there for nothing
  });
  it('gives nothing away: things that look alike are looked at alike', () => {
    const ways = new Map(); for (const t of things) { const k = modelKey(t); if (!ways.has(k)) ways.set(k, wayFor(t)); expect([t.name, wayFor(t)]).toEqual([t.name, ways.get(k)]); }
  });
  it('holds still between one gesture and the next, and never swings about', () => {
    for (const way of INSPECTIONS) {
      const at = FRAMES.map((t) => JSON.stringify(inspect(way, t))), still = JSON.stringify(inspect(way, 0));
      expect(at.filter((p) => p === still).length / at.length, way).toBeGreaterThan(0.5); expect(new Set(at).size, way).toBeGreaterThan(5);
      expect(new Set(FRAMES.map((t) => JSON.stringify(inspect(way, t, { calm: true })))).size, way).toBe(1);
      for (const t of FRAMES) for (const free of ['right', 'left']) { const p = inspect(way, t, { free }); expect(numbers(p).every(Number.isFinite), way).toBe(true); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.s).toBeGreaterThan(0.7); expect(Math.abs(p.lean)).toBeLessThan(0.7); expect(p.turn || 0).toBe(0); }
    }
  });
  it('mirrors for the other hand, only looks from the air, and eases in from rest', () => {
    const r = inspect('poke', 0), l = inspect('poke', 0, { free: 'left' }); expect(l.left).toEqual([r.right[0], -r.right[1], -r.right[2]]); expect(l.head[2]).toBe(-r.head[2]);
    const up = inspect('reach', 1, { up: true }); expect(up.right || up.left || up.y || up.s).toBeUndefined(); expect(up.head).toBeTruthy();
    const none = partly(r, 0); expect(none.s).toBe(1); for (const [k, v] of Object.entries(none)) if (k !== 's') for (const x of [v].flat()) expect(Math.abs(x)).toBe(0); expect(partly(r, 1)).toEqual(r);
  });
});
