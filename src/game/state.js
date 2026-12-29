// What the hero knows of the world, built from engine events. No three.js here.
import { COLS, HERO } from '../protocol.js';

const key = (x, y) => y * COLS + x;

export const TRAP = /trap|pit|hole|land_mine|web|board|portal|vibrating|teleporter/;

export class State {
  constructor() {
    this.cells = new Map();        // square -> { x, y, terrain, thing }
    this.creatures = new Map();    // creature key -> { key, id, name, x, y, ... }
    this.at = new Map();           // square -> creature key
    this.status = {}; this.looks = {}; this.conditions = []; this.moods = {}; this.messages = []; this.place = ''; this.cursor = null; this.gear = null; this.here = null; this.spare = 0;
  }
  cell(x, y) { return this.cells.get(key(x, y)); }
  creatureAt(x, y) { return this.creatures.get(this.at.get(key(x, y))); }
  get hero() { return this.creatures.get(HERO); }

  // Applies one event. Returns what changed on the map, for the view: { cell?, moved?, came?, left? }
  apply(e) {
    switch (e.t) {
      case 'cell': return this.applyCell(e);
      case 'underfoot': {
        const c = this.cell(e.x, e.y), trap = c && TRAP.test(c.terrain.sym); if (!c || (e.terrain ? c.terrain.sym === e.terrain.sym : !trap)) return {};
        c.terrain = e.terrain || this.guess(e.x, e.y); return { cell: c };
      }
      case 'clear': { const gone = [...this.creatures.keys()]; this.cells.clear(); this.creatures.clear(); this.at.clear(); return { cleared: gone }; }
      case 'status': this.status[e.field] = e.value; this.looks[e.field] = e.look || null; return {};
      case 'conditions': this.conditions = e.list; this.moods = e.looks || {}; return {};
      case 'level': this.place = e.name; return {};
      case 'message': this.messages.push(e.text); if (this.messages.length > 200) this.messages.shift(); return {};
      case 'gear': this.gear = e; return {};
      case 'here': this.here = { level: e.level, hidden: e.hidden }; return {};
      case 'cursor': this.cursor = { x: e.x, y: e.y }; return {};
      default: return {};
    }
  }

  applyCell({ x, y, terrain, thing, who, aim, text }) {
    const k = key(x, y), old = this.cells.get(k), out = {};
    // A creature or an object hides the floor. If NetHack does not say what is under it, keep what was there.
    const cell = { x, y, terrain: terrain || (old?.terrain.guess ? this.guess(x, y) : null) || old?.terrain || this.guess(x, y), thing: thing || null };
    if (thing?.kind === 'effect' && old) cell.under = old.thing?.kind === 'effect' ? old.under : old.thing;
    if (aim) cell.aim = true; cell.text = text || old?.text;
    this.cells.set(k, cell); out.cell = cell;

    const before = this.at.get(k);
    if (who) {
      let id = who.id;
      if (!id) {     // unknown: the same one stays itself while it stands still
        const b = this.creatures.get(before); id = b && b.loose && b.name === who.name ? before : `loose${++this.spare}`;
      }
      const prev = this.creatures.get(id);
      if (before !== undefined && before !== id) this.leave(before, k, out);
      const now = { ...who, key: id, loose: !who.id, x, y };
      if (prev && (prev.x !== x || prev.y !== y)) {
        const pk = key(prev.x, prev.y); if (this.at.get(pk) === id) this.at.delete(pk);
        out.moved = { from: { x: prev.x, y: prev.y }, who: now };
      } else if (!prev) out.came = now; else out.changed = now;
      this.creatures.set(id, now); this.at.set(k, id);
    } else if (before !== undefined && thing?.kind !== 'effect') this.leave(before, k, out);      // a beam passes over; whoever is there still is
    return out;
  }
  // Something stands on a square never seen bare: suppose it is like its neighbours. NetHack will correct it.
  guess(x, y) {
    const n = {}, tints = {}; let best = 'S_room'; const vote = (sym, w) => { n[sym] = (n[sym] || 0) + w; if (n[sym] > (n[best] || 0)) best = sym; };
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = this.cell(x + i, y + j)?.terrain, s = c?.sym || ''; if (c?.guess) continue; if (c?.tint != null) tints[s] = c.tint;
      if (/corr$/.test(s)) vote('S_corr', 1); else if (/room|wall$|corn$/.test(s) && !/S_lavawall/.test(s)) vote('S_room', 1); else if (/^S_(air|cloud|water|pool|lava|ice)$/.test(s)) vote(s, 1);
    }
    const tint = tints[best]; return { sym: best, color: 7, guess: true, ...(tint != null && { tint }) };      // the player's own colour goes on under things too
  }
  // Once a turn is all in, guess again with everything that is known now. Returns the squares that changed.
  settle() {
    const out = [];
    for (const c of this.cells.values()) if (c.terrain.guess) { const t = this.guess(c.x, c.y); if (t.sym !== c.terrain.sym || t.tint !== c.terrain.tint) { c.terrain = t; out.push(c); } }
    return out;
  }
  // The square no longer shows this creature. It may turn up somewhere else later in the same turn.
  leave(id, k, out) { this.at.delete(k); const c = this.creatures.get(id); if (c && key(c.x, c.y) === k) (out.left ||= []).push(id); }
  forget(id) { this.creatures.delete(id); }
}
