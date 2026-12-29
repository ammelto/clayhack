// What the clay of a level remembers: feet that went over it, blows, a boulder that was pushed, a blast, somebody squashed.
// No three.js here, so it can be tested alone. src/view/worked.js presses it into the tiles.
//
//   - It is only ever for show, and it only knows what the player saw happen: nothing here comes from the engine.
//   - A mark is a dent in the floor tile, or clay of another colour rubbed into it. Nothing lies on a floor.
//   - Clay is soft, so marks close up again: not with the clock but with the hero's steps. Who stands still sees nothing change.
//
// A mark is { kind, x, z, turn, w, l, deep, color, mix, seed, born }: w and l are half its width and length in squares, turn is the way it points.
export const KINDS = ['boot', 'paw', 'drag', 'gouge', 'groove', 'crater', 'smear'];
// How many of the hero's steps each one lasts.
export const LIFE = { boot: 60, paw: 45, drag: 45, gouge: 80, groove: 150, crater: 260, smear: 180 };
export const MOST = 900, LEVELS = 40;

// How a creature gets about, by its letter, since that is what it looks like to the player. Whoever flies, floats or stays put leaves nothing.
const GAITS = { two: '@hoGHOTZMVLiKnYlWR', four: 'dfuqrC:', drag: 'SjPbwm' }, GAIT = new Map(Object.entries(GAITS).flatMap(([g, s]) => [...s].map((c) => [c, g])));
export const gaitOf = (who) => (who.detected ? null : GAIT.get((who.steed || who).letter) || null);
const BULK = [0.6, 0.8, 1, 1.25, 1.5, 1.7, 1.7, 1.9], bulk = (who) => BULK[(who.steed || who).size] ?? 1;

export class Memory {
  constructor() { this.levels = new Map(); this.blank(); }
  blank() { this.marks = []; this.now = 0; this.version = (this.version || 0) + 1; this.seeds = 0; this.stride = 1; }
  forget() { this.levels.clear(); this.place = null; this.blank(); }
  // The hero goes to another level, or comes back to one. `place` is any name for it that is its own.
  enter(place) {
    if (place != null && place === this.place) return; if (this.place != null && this.marks.length) { this.levels.delete(this.place); this.levels.set(this.place, { marks: this.marks, now: this.now }); if (this.levels.size > LEVELS) this.levels.delete(this.levels.keys().next().value); }
    this.blank(); this.place = place ?? null; const old = this.levels.get(place); if (old) { this.marks = old.marks; this.now = old.now; }
  }
  add(kind, x, z, o = {}) { this.seeds = (this.seeds + 1) % 997; this.marks.push({ kind, x, z, turn: 0, w: 0.1, l: 0.1, deep: 0.03, color: null, mix: 0, seed: this.seeds, born: this.now, ...o }); if (this.marks.length > MOST) this.marks.splice(0, this.marks.length - MOST); this.version++; }
  // How much of a mark is left, 1 to 0. It stays as it was for a while, and then goes.
  left(m) { const p = (this.now - m.born) / LIFE[m.kind]; return p <= 0 ? 1 : p >= 1 ? 0 : 1 - p * p; }
  // The hero took a step: everything closes up a little.
  tick() { this.now++; if (!this.marks.length) return; this.marks = this.marks.filter((m) => this.left(m) > 0); this.version++; }

  // Someone was seen to go from one square to the next.
  step(who, from, to) {
    const gait = gaitOf(who), dx = to.x - from.x, dy = to.y - from.y, far = Math.hypot(dx, dy); if (!gait || !far || far > 1.5) return; const s = bulk(who), turn = Math.atan2(dx, dy), ux = dx / far, uy = dy / far, at = (along, side) => [from.x + dx * along - uy * side, from.y + dy * along + ux * side];
    if (gait === 'drag') { this.add('drag', ...at(0.5, 0), { turn, w: 0.15 * s, l: 0.5 * far + 0.12, deep: 0.018 }); return; }
    // Left, right: two steps to a square, and the next square goes on with the other foot.
    if (gait === 'two') { for (const along of [0.28, 0.78]) { this.stride = -this.stride; this.add('boot', ...at(along, 0.1 * s * this.stride), { turn: turn - 0.12 * this.stride, w: 0.068 * s, l: 0.125 * s, deep: 0.034 }); } return; }
    for (const along of [0.2, 0.7]) for (const side of [-1, 1]) this.add('paw', ...at(along + 0.12 * side, 0.095 * s * side), { turn, w: 0.058 * s, l: 0.068 * s, deep: 0.026 });
  }
  // A blow drives whoever it lands on back: their heels dig in. dx, dy: the way it was struck.
  blow(x, y, dx, dy, who = {}) { const l = Math.hypot(dx, dy) || 1, s = bulk(who); this.add('gouge', x + (dx / l) * 0.22 + (dy / l) * 0.1 * this.side(), y + (dy / l) * 0.22 - (dx / l) * 0.1 * this.side(), { turn: Math.atan2(dx, dy) + 0.25 * this.side(), w: 0.08 * s, l: 0.17 * s, deep: 0.04 }); }
  side() { return this.seeds % 2 ? 1 : -1; }
  // Something heavy was rolled from one square to the next.
  roll(from, to) { const dx = to.x - from.x, dy = to.y - from.y; this.add('groove', (from.x + to.x) / 2, (from.y + to.y) / 2, { turn: Math.atan2(dx, dy), w: 0.27, l: 0.5 * Math.hypot(dx, dy) + 0.1, deep: 0.07 }); }
  // A blast, with its middle here: a wide shallow hollow, and its colour burnt in.
  blast(x, y, color) { this.add('crater', x, y, { turn: this.seeds, w: 1.35, l: 1.35, deep: 0.11, color, mix: 0.86 }); }
  // Somebody was squashed here, and some of their clay stays in the floor.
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
