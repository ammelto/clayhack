// What the hero knows of the world, built from engine events. No three.js here.
import { COLS, HERO } from '../protocol.js';

const key = (x, y) => y * COLS + x;

export const TRAP = /trap|pit|hole|land_mine|web|board|portal|vibrating|teleporter/;

export class State {
  constructor() {
    this.cells = new Map();        // square -> { x, y, terrain, thing, stood }   stood: someone stands here, and thing lies under them
    this.creatures = new Map();    // creature key -> { key, id, name, x, y, ... }
    this.at = new Map();           // square -> creature key
    this.status = {}; this.looks = {}; this.conditions = []; this.moods = {}; this.messages = []; this.place = ''; this.style = ''; this.cursor = null; this.gear = null; this.shots = []; this.here = null; this.spare = 0;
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
      case 'atfeet': {      // a new cell, not the old one changed: that may still have to be shown first
        const c = this.cell(e.x, e.y); if (!c || c.thing?.kind === 'effect' || !this.creatureAt(e.x, e.y) || JSON.stringify(c.thing) === JSON.stringify(e.thing)) return {};
        const cell = { ...c, thing: e.thing }; this.cells.set(key(e.x, e.y), cell); return { cell };
      }
      case 'clear': { const gone = [...this.creatures.keys()]; this.cells.clear(); this.creatures.clear(); this.at.clear(); if (e.style) this.style = e.style; return { cleared: gone }; }
      case 'status': this.status[e.field] = e.value; this.looks[e.field] = e.look || null; return {};
      case 'conditions': this.conditions = e.list; this.moods = e.looks || {}; return {};
      case 'level': this.place = e.name; return {};
      case 'message': this.messages.push(e.text); if (this.messages.length > 200) this.messages.shift(); return {};
      case 'gear': this.gear = e; return {};
      case 'shots': this.shots = e.items; return {};
      case 'here': this.here = { level: e.level, hidden: e.hidden }; return {};
      case 'cursor': this.cursor = { x: e.x, y: e.y }; return {};
      default: return {};
    }
  }

  applyCell({ x, y, terrain, thing, who, aim, text }) {
    const k = key(x, y), old = this.cells.get(k), out = {};
    // A creature or an object hides the floor. If NetHack does not say what is under it, keep what was there.
    const kept = old && !old.terrain.guess && (!old.terrain.unknown || thing?.kind === 'effect') ? old.terrain : null;
    const cell = { x, y, terrain: terrain || kept || this.guess(x, y), thing: thing || null };
    if (thing?.kind === 'effect' && old) cell.under = old.thing?.kind === 'effect' ? old.under : old.thing;
    if (who || (thing?.kind === 'effect' && old?.stood)) cell.stood = true; if (aim) cell.aim = true; cell.text = text || old?.text;
    this.cells.set(k, cell); out.cell = cell;

    const before = this.at.get(k); if (who?.hero && who.female !== undefined) this.female = who.female;      // not always told: a steed is drawn in place of its rider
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
      if (prev && prev.name !== who.name) out.was = prev.name;
      this.creatures.set(id, now); this.at.set(k, id);
    } else if (before !== undefined && thing?.kind !== 'effect') this.leave(before, k, out);      // a beam passes over; whoever is there still is
    return out;
  }
  // Something stands on a square never seen bare: suppose it is like its neighbours. NetHack will correct it.
  // Floors that have been seen count first. With none about, go by what was supposed next to it: a boulder pushed along a new
  // hallway has only the hero's own square to go by, and that was under the boulder a moment ago. `sure`: there was a floor to go by.
  guess(x, y) {
    const seen = {}, supposed = {}, tints = {}; let walls = 0, lit = 0; const vote = (n, sym) => { n[sym] = (n[sym] || 0) + 1; };
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = i || j ? this.cell(x + i, y + j)?.terrain : null, s = c?.sym || ''; if (!c || (c.guess && !c.sure)) continue; const n = c.guess ? supposed : seen; if (c.tint != null) tints[s] = c.tint;
      if (/corr$/.test(s)) { vote(n, 'S_corr'); lit += s === 'S_litcorr' ? 1 : -1; } else if (/room$/.test(s)) vote(n, 'S_room'); else if (/^S_(air|cloud|water|pool|lava|ice)$/.test(s)) vote(n, s); else if (/wall$|corn$/.test(s) && s !== 'S_lavawall') walls++;
    }
    const sure = Object.keys(seen).length ? seen : supposed, n = { ...sure };
    if (n.S_room || !n.S_corr) n.S_room = (n.S_room || 0) + walls;      // walls speak for a room, but hallways run along the outside of them too
    let best = 'S_room'; for (const s of Object.keys(n)) if (n[s] > (n[best] || 0)) best = s;
    if (best === 'S_corr' && lit > 0) best = 'S_litcorr'; const tint = tints[best];
    return { sym: best, color: 7, guess: true, ...(Object.keys(sure).length && { sure: true }), ...(tint != null && { tint }) };      // the player's own colour goes on under things too
  }
  // Once a turn is all in, guess again with everything that is known now, outwards from what has been seen, so that no two
  // guesses hold each other up. Returns the squares that changed.
  settle() {
    let left = [...this.cells.values()].filter((c) => c.terrain.guess); const was = new Map(left.map((c) => [c, c.terrain])); for (const c of left) c.terrain = { sym: 'S_room', guess: true };
    for (;;) { const now = left.map((c) => [c, this.guess(c.x, c.y)]).filter(([, t]) => t.sure); if (!now.length) break; for (const [c, t] of now) c.terrain = t; left = left.filter((c) => !c.terrain.sure); }
    for (const c of left) c.terrain = this.guess(c.x, c.y);
    return [...was].filter(([c, t]) => t.sym !== c.terrain.sym || t.tint !== c.terrain.tint).map(([c]) => c);
  }
  // The square no longer shows this creature. It may turn up somewhere else later in the same turn.
  leave(id, k, out) { this.at.delete(k); const c = this.creatures.get(id); if (c && key(c.x, c.y) === k) (out.left ||= []).push(id); }
  forget(id) { this.creatures.delete(id); }
}
