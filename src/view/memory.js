// What the clay of a level remembers: feet that went over it, blows, a rock that was thrown, a boulder that was pushed, a blast, somebody who sank into it.
// No three.js here, so it can be tested alone. src/view/worked.js presses it into the tiles.
//
//   - It is only ever for show, and it only knows what the player saw happen: nothing here comes from the engine.
//   - A mark is a dent in the floor tile, or clay of another colour rubbed into it. Nothing lies on a floor.
//   - Clay is soft, so marks close up again: not with the clock but with the hero's steps. Who stands still sees nothing change.
//   - The dents in a creature do not close up. They stay in it for as long as the game lasts, and in the body it leaves behind.
//
// A mark is { kind, x, z, turn, w, l, deep, color, mix, seed, born }: w and l are half its width and length in squares, turn is the way it points.
export const KINDS = ['boot', 'paw', 'drag', 'gouge', 'groove', 'crater', 'smear', 'pad', 'pit', 'thud', 'splash', 'nick', 'smudge'];      // worked.js goes by their place in this list
// How many of the hero's steps each one lasts.
export const LIFE = { boot: 60, paw: 45, drag: 45, gouge: 80, groove: 150, crater: 260, smear: 180, pad: 45, pit: 120, thud: 140, splash: 160, nick: 70, smudge: 45 };
// These shape the ground itself. All the others are pressed into it, however deep it lies there by then.
export const GROUND = ['groove', 'crater'];
const PRINTS = ['boot', 'paw', 'pad'];
export const MOST = 1400, LEVELS = 40;

// What touches the floor as a creature gets about: 'feet', its 'belly', or null for whoever flies or floats, and whoever is only sensed.
export const gaitOf = (who) => { const { moves = 'feet' } = who.steed || who; return who.detected || moves === 'air' ? null : moves; };
const BULK = [0.6, 0.8, 1, 1.25, 1.5, 1.7, 1.7, 1.9], bulk = (who) => BULK[(who.steed || who).size] ?? 1;
const DEEP = { boot: 0.022, paw: 0.017, pad: 0.013 };
// How deep a thing that was thrown goes in, by its heft (scripts/gen-tables.c). Only what is as heavy as a rock leaves a pit. There are few steps to
// it, so that a pit says no more about a thing than the thing itself does.
export const pitOf = (heft = 0) => (heft < 10 ? 0 : heft < 60 ? 0.032 : heft < 300 ? 0.05 : 0.08);

// A footprint that something heavy has rolled over, the way of `turn`.
function smudged(m, turn) {
  const s = Math.sin(m.turn - turn), c = Math.cos(m.turn - turn), long = Math.hypot(m.l * c, m.w * s), l = long * 2.3, on = l - long;
  return { ...m, kind: 'smudge', turn, x: m.x + Math.sin(turn) * on, z: m.z + Math.cos(turn) * on, w: Math.hypot(m.w * c, m.l * s), l, deep: m.deep * 0.9 };
}

export class Memory {
  constructor() { this.levels = new Map(); this.hurt = new Map(); this.blank(); }
  blank() { this.marks = []; this.bodies = new Map(); this.now = 0; this.version = (this.version || 0) + 1; this.seeds = 0; }
  forget() { this.levels.clear(); this.hurt.clear(); this.place = null; this.blank(); }
  // The hero goes to another level, or comes back to one. `place` is any name for it that is its own.
  enter(place) {
    if (place != null && place === this.place) return; if (this.place != null && (this.marks.length || this.bodies.size)) { for (const b of this.bodies.values()) b.cast = null; this.levels.delete(this.place); this.levels.set(this.place, { marks: this.marks, bodies: this.bodies, now: this.now }); if (this.levels.size > LEVELS) this.levels.delete(this.levels.keys().next().value); }
    this.blank(); this.place = place ?? null; const old = this.levels.get(place); if (old) { this.marks = old.marks; this.bodies = old.bodies; this.now = old.now; }
  }
  // The blows a creature has taken so far, a list to add to. Each is as aim.js gives them.
  blows(key) { let l = this.hurt.get(key); if (!l) this.hurt.set(key, l = []); return l; }
  // Somebody died on this square: the way they were turned, and the dents they had. It is about the last one only, whatever corpse was there before.
  // cast: their clay itself, kept only while the hero is on the level.
  fell(key, sq, name, turn, cast = null) { this.bodies.set(sq, { name, turn, cast, blows: this.hurt.get(key) || [], id: this.fallen = (this.fallen || 0) + 1 }); this.hurt.delete(key); }
  // What is known of the corpse that lies there, or null. A kobold zombie leaves the corpse of a kobold.
  body(sq, name) { const b = this.bodies.get(sq); return b && (b.name === name || b.name.startsWith(`${name} `)) ? b : null; }
  add(kind, x, z, o = {}) { this.seeds = (this.seeds + 1) % 997; this.marks.push({ kind, x, z, turn: 0, w: 0.1, l: 0.1, deep: 0.03, color: null, mix: 0, seed: this.seeds, born: this.now, ...o }); if (this.marks.length > MOST) this.marks.splice(0, this.marks.length - MOST); this.version++; }
  // How much of a mark is left, 1 to 0. It stays as it was for a while, and then goes.
  left(m) { if (!LIFE[m.kind]) return 1; const p = (this.now - m.born) / LIFE[m.kind]; return p <= 0 ? 1 : p >= 1 ? 0 : 1 - p * p; }
  // The hero took a step: everything closes up a little.
  tick() { this.now++; if (!this.marks.length) return; this.marks = this.marks.filter((m) => this.left(m) > 0); this.version++; }

  // A foot, or whatever else someone stands on, has come down here. actors.js knows where: under the doll.
  tread(who, { kind, w, l }, x, z, turn) { this.add(kind, x, z, { turn, w, l, deep: DEEP[kind] * Math.sqrt(bulk(who)) }); }
  // Someone goes along on their belly. The furrow grows behind them as they go: give it back what it returned, until they stop.
  drag(mark, w, from, to) {
    const dx = to.x - from.x, dz = to.z - from.z, l = Math.hypot(dx, dz); if (l < 0.02) return mark; if (!mark || !this.marks.includes(mark)) { this.add('drag', from.x, from.z, { w, deep: 0.014 }); mark = this.marks.at(-1); }
    Object.assign(mark, { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2, turn: Math.atan2(dx, dz), l: l / 2 + 0.06 }); this.version++; return mark;
  }
  // Something heavy was thrown, and came down here.
  pit(x, z, turn, w, l, heft) { const deep = pitOf(heft); if (deep) this.add('pit', x, z, { turn, w, l, deep }); }
  // It came down on the way there, and went on. The clay is heaped up in front of the dent, on the side it was going to. w: half as wide as the thing.
  thud(x, z, turn, w, heft) { const deep = Math.min(0.11, pitOf(heft) * 2.7); if (deep) this.add('thud', x, z, { turn, w, l: w * 1.15, deep }); }
  // What was wet has burst here: its colour is in the clay, with stray drops round about.
  splash(x, z, turn, color, size = 1) { this.add('splash', x, z, { turn, w: 0.56 * size, l: 0.64 * size, deep: 0.012, color, mix: 0.86 }); }
  // Something sharp struck the clay: a shard, or the point of an arrow.
  nick(x, z, turn, w = 0.035, l = 0.075) { this.add('nick', x, z, { turn, w, l, deep: 0.022 }); }
  // A blow drives whoever it lands on back: their heels dig in. dx, dy: the way it was struck.
  blow(x, y, dx, dy, who = {}) { const l = Math.hypot(dx, dy) || 1, s = bulk(who); this.add('gouge', x + (dx / l) * 0.22 + (dy / l) * 0.1 * this.side(), y + (dy / l) * 0.22 - (dx / l) * 0.1 * this.side(), { turn: Math.atan2(dx, dy) + 0.25 * this.side(), w: 0.08 * s, l: 0.17 * s, deep: 0.034 }); }
  side() { return this.seeds % 2 ? 1 : -1; }
  // Something heavy is rolled from one place to the next. As with drag(), what it gives back is the groove so far.
  roll(from, to, mark = null) {
    const dx = to.x - from.x, dy = to.y - from.y; if (!mark || !this.marks.includes(mark)) { this.add('groove', from.x, from.y, { w: 0.27, deep: 0.07 }); mark = this.marks.at(-1); }
    Object.assign(mark, { x: (from.x + to.x) / 2, z: (from.y + to.y) / 2, turn: Math.atan2(dx, dy), l: 0.5 * Math.hypot(dx, dy) + 0.1 }); this.rub(mark); this.version++; return mark;
  }
  // The footprints that were there before this groove are rubbed out along it: what is left of each is longer, a little shallower, and lies the way the groove
  // goes. They come after it in the list, or it would cover them, and before all that was pressed into it since.
  rub(groove) {
    const at = this.marks.indexOf(groove), s = Math.sin(groove.turn), c = Math.cos(groove.turn), rubbed = [];
    const under = (m) => { const x = m.x - groove.x, z = m.z - groove.z; return Math.abs(x * c - z * s) < groove.w && Math.abs(x * s + z * c) < groove.l * (m.kind === 'smudge' ? 1.25 : 1); };      // its ends fade out as far as that: what is rubbed already must not go with them
    const kept = this.marks.slice(0, at).filter((m) => { if (!(m.kind === 'smudge' || PRINTS.includes(m.kind)) || !under(m)) return true; rubbed.push(m); return false; }); if (!rubbed.length) return;
    this.marks = [...kept, groove, ...rubbed.map((m) => (m.kind === 'smudge' ? m : smudged(m, groove.turn))), ...this.marks.slice(at + 1)];
  }
  // A blast, with its middle here: a wide shallow hollow, and its colour burnt in.
  blast(x, y, color) { this.add('crater', x, y, { turn: this.seeds, w: 1.35, l: 1.35, deep: 0.11, color, mix: 0.86 }); }
  // Somebody sank into the floor here, and some of their clay stays in it.
  smear(x, y, color, who = {}) { const s = Math.min(1.25, bulk(who)); this.add('smear', x, y, { turn: this.seeds * 2.4, w: 0.36 * s, l: 0.33 * s, deep: 0.012, color, mix: 0.6 }); }
}

// How wet and how dry the clay is on every square, 0 to 1, from the water and lava that have been seen: a flat list of [wet, dry] pairs.
const SOAK = 2.3, BAKE = 2.6;
export function damp(cells, cols, rows, out = new Float32Array(cols * rows * 2)) {
  out.fill(0); const spread = (x, y, r, way) => { const n = Math.ceil(r); for (let j = Math.max(0, y - n); j <= Math.min(rows - 1, y + n); j++) for (let i = Math.max(0, x - n); i <= Math.min(cols - 1, x + n); i++) { const o = (j * cols + i) * 2 + way, v = 1 - Math.hypot(i - x, j - y) / r; if (v > out[o]) out[o] = v; } };
  for (const { x, y, sym } of cells) if (/^S_(pool|water)$/.test(sym)) spread(x, y, SOAK, 0); else if (sym === 'S_fountain') spread(x, y, 1.5, 0); else if (/^S_lava(wall)?$/.test(sym)) spread(x, y, BAKE, 1);
  return out;
}
export const liquid = (sym) => /^S_(pool|water|fountain|lava|lavawall)$/.test(sym || '');
