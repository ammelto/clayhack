import { describe, expect, it } from 'vitest';
import { play } from './player.mjs';
import { everything } from './everything.mjs';
import { Director } from '../src/game/director.js';
import { Host } from '../src/engine/host.js';
import { decode } from '../src/engine/glyphs.js';
import { build, modelKey } from '../src/models/registry.js';
import tables from '../src/data/tables.json';

describe('everything in NetHack', () => {
  it('reaches the screen: every object, every creature, every trap and fixture', async () => {
    const { crashes, objects, creatures, syms } = await everything();
    expect(crashes).toEqual([]); expect(objects).toEqual([]); expect(creatures).toEqual([]);
    // Vibrating squares and most portals belong to one level each, but can be wished for all the same. Trapped doors and chests show only when detected.
    expect(tables.symbols.filter(([i, s]) => ((i >= 49 && i <= 71) || (i >= 33 && i <= 41)) && !syms.has(s)).map(([, s]) => s)).toEqual([]);
  }, 180000);
  it('has a shape for every tile number the engine can send', () => {
    const cells = [], host = Object.create(Host.prototype); let glyph = 0; host.glyphInfo = (p) => (p ? { glyph, flags: 0, color: 7, sym: 0, ch: ' ' } : { glyph: 0, flags: 0, color: 0, sym: 0, ch: ' ' }); host.emit = (t, e) => cells.push(e);
    const made = new Map(), bad = [];
    for (glyph = 0; glyph < tables.maxGlyph; glyph++) {
      if (decode(glyph).kind === 'symbol') continue;      // these come with a symbol of their own; the models' test has them all
      cells.length = 0; host.shim_print_glyph(3, 1, 1, 1, 0); const { who, thing, terrain } = cells[0];
      if (!who && !thing) { if (!terrain.unknown) bad.push(glyph); continue; }
      const spec = who ? { kind: 'creature', name: who.name, letter: who.letter, color: who.color } : ['object', 'corpse', 'statue'].includes(thing.kind) ? thing : null; if (!spec) { if (!['unseen', 'warning', 'effect'].includes(thing.kind)) bad.push(glyph); continue; }
      // A corpse or statue is the creature again, lying down or in stone, so build some. ALL=1 builds every one.
      const key = modelKey(spec); if (made.has(key)) continue; if (!process.env.ALL && /^(corpse|statue)/.test(key) && who === null && glyph % 9) { made.set(key, 1); continue; }
      let n = 0; build(spec).traverse((m) => { if (m.isMesh && m.geometry.attributes.position.count) n++; }); made.set(key, n); if (!n) bad.push(`${glyph} ${key}`);
    }
    expect(bad).toEqual([]); expect(made.size).toBeGreaterThan(1300);
  }, 300000);
  // Plays these commands in debug mode; an aim says where to point when NetHack asks for a place.
  const follow = async (plan, seed) => {
    const d = new Director(), syms = new Set(), said = []; let n = 0, now = null, to = null;
    const log = await play((ask, m) => {
      d.take(m.events); for (const e of m.events) if (e.t === 'message') said.push(e.text); const cells = [...d.state.cells.values()]; for (const c of cells) syms.add(c.terrain.sym);
      if (ask.kind === 'command') { now = plan[n++]; if (!now) return null; if (now.aim) to = now.aim(cells, d.state); return { key: now.key }; }
      if (ask.kind === 'line') return { text: now.text ?? null }; if (ask.kind === 'position') { const at = to; to = null; return at ? { x: at.x, y: at.y } : { key: '\x1b' }; } if (ask.kind === 'menu') return { picks: null };
      return { key: /direction/i.test(ask.query || '') ? now.to || 'l' : /zap/.test(ask.query || '') ? 'e' : /^Die/.test(ask.query || '') ? 'n' : ask.choices?.includes('y') ? 'y' : '\x1b' };
    }, { options: { role: 'Valkyrie', race: 'human', align: 'neutral', playmode: 'debug', pettype: 'none' }, seed });
    expect(log.crash).toBeNull(); return { syms, said };
  };
  it('marks the stairs to another branch, once they have been used', async () => {
    const down = (i) => ({ key: '_', aim: (cells) => cells.filter((c) => c.terrain.sym === 'S_dnstair')[i] }), use = [{ key: '>' }, { key: '<' }, { key: 'h' }, { key: 'l' }], all = new Set();
    for (const level of ['2', '3', '4']) for (const i of [0, 1]) for (const s of (await follow([{ key: '\x16', text: level }, { key: '\x06' }, down(i), ...use], 5)).syms) all.add(s);
    expect([...all]).toContain('S_brdnstair');
  }, 60000);
  it('lowers a drawbridge', async () => {
    // NetHack mirrors the castle at will, but always sets the hero down on the bridge's side.
    let r; const near = (cells, state) => { const b = cells.find((c) => /dbridge/.test(c.terrain.sym)), me = [...state.creatures.values()].find((c) => c.hero); return { x: b.x + (me.x < b.x ? -5 : 5), y: b.y }; }, walk = { key: '_', aim: near };
    for (let seed = 1; seed < 25; seed++) {
      r = await follow([{ key: '\x17', text: 'wand of opening' }, { key: '\x16', text: 'castle' }, { key: '\x06' }, walk, walk, walk, { key: 'z', to: 'l' }, { key: 'z', to: 'h' }, { key: 's' }], seed);
      if ([...r.syms].some((s) => /S_.odbridge/.test(s))) break;
    }
    expect([...r.syms].some((s) => /S_.odbridge/.test(s)), r.said.slice(-8).join(' / ')).toBe(true);
  }, 60000);
});
