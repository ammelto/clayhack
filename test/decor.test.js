import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { build, decor, decorNamed } from '../src/models/registry.js';
import { MARKS } from '../src/models/bodies/marks.js';
import { ROOF, THEME_NAMES, decorFor, markFor, roofFor, themeFor } from '../src/view/themes.js';
import tables from '../src/data/tables.json';

// A little map: a lit room, a dark room, and a hallway with a bend between them.
const SIGN = { '-': 'S_hwall', '|': 'S_vwall', '.': 'S_room', ',': 'S_darkroom', '#': 'S_corr', '+': 'S_vodoor', '<': 'S_upstair', '^': 'S_pit', '}': 'S_pool', e: 'S_engroom', 1: 'S_tlcorn', 2: 'S_trcorn', 3: 'S_blcorn', 4: 'S_brcorn' };
const MAP = ['                                   ', ' 1------------2      1-----------2 ', ' |............|      |,,,,,,,,,,,| ', ' |..<.........+##    |,,,,,,,,,,,| ', ' |......^.....|  #   |,,,,,,,,,,,| ', ' |............|   ###+,,,,,,,,,,,| ', ' |..}}....e...|      |,,,,,,,,,,,| ', ' 3------------4      3-----------4 '];
const ROCK = { sym: 'S_stone', thing: null }, look = (rock = ROCK, things = {}) => (x, y) => { const c = MAP[y]?.[x]; return !c || c === ' ' ? rock : { sym: SIGN[c], thing: things[`${x},${y}`] || null }; };
const LEVELS = [['main', 'Dlvl:1'], ['main', 'Dlvl:2'], ['main', 'Dlvl:3'], ['main', 'Dlvl:4'], ['main', 'Dlvl:5'], ['main', 'Dlvl:6'], ['main', 'Dlvl:7'], ['main', 'Dlvl:11'], ['main', 'Dlvl:12'], ['main', 'Dlvl:13'], ['main', 'Dlvl:16'], ['main', 'Dlvl:17'], ['main', 'Dlvl:18'], ['main', 'Dlvl:22'], ['main', 'Dlvl:23'], ['main', 'Dlvl:24'], ['mines', 'Dlvl:3'], ['mines', 'Dlvl:4'], ['sokoban', 'Dlvl:5'], ['gehennom', 'Dlvl:30'], ['gehennom', 'Dlvl:31'], ['ludios', 'Fort Ludios'], ['main', 'Home 1'], ['main', 'Home 2'], ['main', 'Astral Plane'], ['main', 'Fire'], ['main', 'Air'], ['main', 'Water'], ['main', 'Earth']];
const all = (at, theme) => { const out = []; for (let y = 0; y < MAP.length; y++) for (let x = 0; x < MAP[0].length; x++) for (const d of decorFor(x, y, at, theme)) out.push({ ...d, on: at(x, y).sym, sx: x, sy: y }); return out; };
const each = (f) => { for (const [style, name] of LEVELS) f(themeFor(style, name), `${style} ${name}`); };

describe('decor', () => {
  it('makes no difference on walls between solid rock and a place nobody has been', () => each((t, n) => { expect(all(look(ROCK), t), n).toEqual(all(look(null), t)); }));
  it('puts nothing beside a hallway, whose sides are the clay it is dug into', () => each((t, n) => { for (const at of [look(null), look()]) expect(all(at, t).filter((d) => d.on === 'S_corr'), n).toEqual([]); }));
  it('stands only on a wall, never on a floor', () => each((t, n) => { for (const d of all(look(), t)) expect(/wall|corn/.test(d.on), `${n}: ${d.model} on ${d.on}`).toBe(true); }));
  it('works patterns into the floor tile itself, no higher than a plain one', () => {
    const tile = (form) => new THREE.Box3().setFromObject(build({ kind: 'terrain', sym: 'S_room', variant: 0, form })), plain = tile('slab');
    for (const m of Object.keys(MARKS)) { const b = tile(`slab/${m}/c8503c`); expect(b.max.y, m).toBeLessThan(plain.max.y + 0.02); expect(b.max.x, m).toBeLessThan(0.55); }
    each((t) => { let n = 0; for (let y = 1; y < 20; y++) for (let x = 1; x < 79; x++) if (markFor(x, y, t)) n++; if (t.motif) { expect(MARKS[t.motif], t.motif).toBeTruthy(); expect(n).toBeGreaterThan(60); } else expect(n).toBe(0); });
  });
  it('presses clay in slopes that the mesh can show, so no pattern has jagged edges', () => {
    const pressed = Object.entries(MARKS).filter(([, m]) => m.press || m.tint); expect(pressed.length).toBeGreaterThan(7);
    for (const [name, m] of pressed) for (const v of [0, 1, 2]) for (const [f, most] of [[m.press, 0.85], [m.tint, 0.75]]) if (f) {
      const cell = 1 / (m.detail || 30); let steep = 0, low = 1, high = 0; for (let x = -0.45; x < 0.45; x += 0.01) for (let z = -0.45; z < 0.45; z += 0.01) { const h = f(x, z, v); low = Math.min(low, h); high = Math.max(high, h); steep = Math.max(steep, Math.abs(f(x + cell, z, v) - h), Math.abs(f(x, z + cell, v) - h)); }
      expect(low, name).toBeGreaterThanOrEqual(0); expect(high, name).toBeLessThanOrEqual(1); expect(steep, `${name} ${v}`).toBeLessThan(most); expect(steep, `${name} ${v}`).toBeGreaterThan(0.05);
    }
  });
  it('has a roof over all that has been seen from inside, which says nothing of what lies there or of what nobody has seen', () => each((t, n) => {
    const things = {}; for (let y = 0; y < MAP.length; y++) for (let x = 0; x < MAP[0].length; x++) things[`${x},${y}`] = { kind: 'object', name: 'dagger' };
    for (let y = 0; y < MAP.length; y++) for (let x = 0; x < MAP[0].length; x++) {
      const at = look(), r = roofFor(x, y, at, t), sym = at(x, y).sym; expect(roofFor(x, y, look(ROCK, things), t), n).toEqual(r); expect(roofFor(x, y, look(null), t), n).toEqual(r);
      expect(r.length > 0, `${n} ${sym}`).toBe(!!t.roof && !/stone|upstair/.test(sym)); for (const d of r) expect(decorNamed(d.model), d.model).toBeTruthy();
    }
    expect(!!t.roof, n).toBe(!/Air|Astral|Water|Fire/.test(n));
  }));
  it('keeps the roof above the tallest heads and lets no light be lost under it', () => {
    for (const d of decor.filter((o) => /^roof/.test(o.name))) { expect(d.overhead, d.name).toBe(true); const b = new THREE.Box3().setFromObject(build({ kind: 'decor', name: d.name })); expect(ROOF + b.min.y, d.name).toBeGreaterThan(1.2); expect(b.max.x - b.min.x > 1 || /beam/.test(d.name), d.name).toBe(true); }
  });
  it('gives way to anything that is really there', () => each((t, n) => {
    const things = {}; for (let y = 0; y < MAP.length; y++) for (let x = 0; x < MAP[0].length; x++) things[`${x},${y}`] = { kind: 'object', name: 'dagger' };
    expect(all(look(ROCK, things), t), n).toEqual([]);
  }));
  it('never makes a dark room look lit', () => each((t, n) => { for (const d of all(look(), t)) if (d.sx >= 21) { expect(d.light, n).toBe(0); expect(d.model).not.toMatch(/^(torch|lantern)$/); } }));
  it('makes neighbouring levels differ, and has torches', () => {
    for (let n = 1; n < 25; n++) { const pick = (t) => [t.kind, t.accent, t.motif].join(); expect(pick(themeFor('main', `Dlvl:${n}`))).not.toBe(pick(themeFor('main', `Dlvl:${n + 1}`))); }
    const seen = new Set(); each((t) => { for (const d of all(look(), t)) seen.add(d.model); }); expect([...seen]).toContain('torch');
  });
  it('has a model for everything the themes ask for, none of them named like a real thing', () => {
    const asked = new Set(['puffs', 'torch-out', 'lantern-out', 'trim-shop', 'trim-temple', 'trim-throne']); for (const n of THEME_NAMES) { const t = themeFor(n, n); for (const m of [...t.hang, ...t.top, t.corner]) if (m) asked.add(m); if (t.roof) asked.add(`roof-${t.roof}`); if (t.beams) asked.add('roof-beam'); }
    expect([...asked].filter((m) => !decorNamed(m))).toEqual([]); expect([...new Set(THEME_NAMES.flatMap((n) => themeFor(n, n).marks))].filter((m) => !MARKS[m])).toEqual([]); expect(decor.map((d) => d.name).filter((m) => !asked.has(m))).toEqual([]);
    const real = new Set(tables.objects.map((o) => o[0])); expect([...asked].filter((m) => real.has(m))).toEqual([]);
  });
  it('changes only with the squares right around it', () => { const t = themeFor('main', 'Dlvl:2'); for (let y = 1; y < 7; y++) for (let x = 1; x < 34; x++) { const at = look(); expect(decorFor(x, y, (a, b) => (Math.abs(a - x) < 2 && Math.abs(b - y) < 2 ? at(a, b) : null), t)).toEqual(decorFor(x, y, at, t)); } });
});
