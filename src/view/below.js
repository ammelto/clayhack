// The land far below the dungeon is lived in, and now and then somebody works on it: a hand comes out of the dark, pulls a hill higher, or presses one
// flat and leaves something new there. It is only a backdrop. What lives where goes by the place alone (belowFor in themes.js), and a hand only
// looks for a spot that no known square covers, so neither says anything about what has not been found. Seen from above only: from inside there
// is a floor in the way.
import * as THREE from 'three';
import { COLS, ROWS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { propNamed } from '../models/registry.js';
import { TAKES, takeAt } from './stir.js';
import { LAND, belowFor, hash } from './themes.js';

const FIRST = [9, 8], EVERY = [26, 30];      // seconds until a hand comes: at least, and up to how much more
const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), ease = (t) => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
// What a hand does, by the second. Each returns { at: [x, y, z] from the top of the hill, wide, tall: the hill, new: how much there is of what it leaves }.
const ACTS = {
  // Takes hold of the side of a hill and pulls it up.
  pull: { hand: 'hand-grab', long: 3.9, at: (t) => { const come = 1 - ease(part(t, 0, 0.8)), go = ease(part(t, 2.7, 3.7)), grip = ease(part(t, 0.8, 1.1)), up = ease(part(t, 1.2, 2.3)), slack = t > 2.6 ? 1 : 0; return { at: [-0.55 - 9 * (come + go), -0.55 + 0.75 * up - 0.6 * go, 0.25], wide: 1 - 0.14 * grip * (1 - 0.5 * slack), tall: 1 + 0.08 * grip + 0.75 * up - 0.12 * slack, new: 0 }; } },
  // Presses it flat with a finger, three times, and draws something up out of it.
  poke: { hand: 'hand-point', tilt: -1.05, long: 4.4, at: (t) => {
    const come = 1 - ease(part(t, 0, 0.7)), go = ease(part(t, 3.4, 4.3)), n = Math.min(3, Math.max(0, Math.floor((t - 0.7) / 0.5) + (((t - 0.7) % 0.5) > 0.2 ? 1 : 0))), beat = t > 0.7 && t < 2.2 ? Math.abs(Math.cos(((t - 0.7) / 0.5) * Math.PI)) : 1, up = part(t, 2.4, 3.1);
    return { at: [0.1 * n - 0.1 + 3 * (come + go), 0.02 - 0.05 * n + 0.45 * beat * (t < 2.2 ? 1 : 0) + 0.5 * ease(up) + 1.5 * go - 2.5 * (come + go), 0.3 + 0.35 * ease(up) + 7 * (come + go)], wide: 1 + 0.05 * n, tall: 1 - 0.13 * n, new: up >= 1 ? 1 : up > 0 ? 1.12 * ease(up) : 0 };
  } },
};

export class Below {
  constructor(terrain) { this.terrain = terrain; this.root = new THREE.Group(); this.homes = new Map(); this.reset(); }
  reset() { for (const h of this.homes.values()) this.root.remove(h.g); this.homes.clear(); this.made = new Map(); this.shaped = new Map(); this.stop(); this.next = null; this.turns = 0; this.version = (this.version || 0) + 1; }
  stop() { if (this.job?.o) this.root.remove(this.job.o); this.job = null; }
  // What is on this hill, whoever put it there.
  on(i, j) { return this.made.get(`${i},${j}`) || belowFor(i, j, this.terrain.theme, COLS, ROWS); }
  // Where a hill stands and how big it is. One with something on it is lower and flatter, to carry it.
  hill(i, j) {
    const { seed } = this.terrain.theme, s = 0.85 + 0.4 * hash(i, j, seed + 1), home = this.on(i, j), by = this.shaped.get(`${i},${j}`) || { wide: 1, tall: 1 };
    return { x: (i + (hash(i, j, seed + 2) - 0.5) * 0.6) * LAND, y: -1.7 + 0.45 * hash(i, j, seed + 3) + (home ? 0.12 : 0), z: (j + (hash(i, j, seed + 4) - 0.5) * 0.6) * LAND, turn: hash(i, j, seed + 5) * 6.28, wide: s * by.wide * (home ? 1.12 : 1), tall: s * by.tall * (home ? 0.62 : 1), home };
  }
  // How high its top is, for things to stand on.
  static top(h, bed) { return h.y + h.tall * ({ spires: -0.32, cubes: 0.02, puffs: 0.06 }[bed] ?? 0.09); }

  pose(t) {
    const { terrain } = this, { stage } = terrain, show = !stage.first && terrain.known.size > 0; this.root.visible = show; if (!show) { this.stop(); return; } this.work(t);
    const cx = Math.round(stage.at.x / LAND), cz = Math.round(stage.at.z / LAND), w = Math.ceil((stage.reach || 14) / LAND) + 1, n = Math.ceil(5.5 * Math.min(1.7, stage.back || 1)), bed = terrain.theme.bed, here = `${cx},${cz},${w},${n},${this.version}`;
    if (here !== this.here) {
      this.here = here; const keep = new Set();      // the farthest hills stay bare, or what stands on them would seem to float
      for (let i = cx - w; i <= cx + w; i++) for (let j = cz - n; j <= cz + n - 1; j++) { const home = this.on(i, j); if (!home) continue; const key = `${i},${j}`; keep.add(key); if (!this.homes.has(key)) this.settle(key, i, j, home, bed); }
      for (const [key, h] of this.homes) if (!keep.has(key)) { this.root.remove(h.g); this.homes.delete(key); }
    }
    const take = takeAt(Math.round(t * 12), stage.calm ? 9 : 2);
    for (const h of this.homes.values()) { if (!h.o) continue; if (h.fresh) h.g.scale.setScalar(Math.max(0.001, h.size * (this.job?.key === h.key ? this.job.new : 1))); h.takes.forEach((m) => { m.visible = m.userData.take === (take + (h.luck > 0.5 ? 1 : 0)) % TAKES; }); if (!stage.calm) h.def.life?.(h.part, t, h.luck); }
  }
  settle(key, i, j, home, bed) {
    const g = new THREE.Group(), h = this.hill(i, j), one = { key, g, size: home.size, luck: hash(i, j, 77), def: propNamed(`below-${home.model}`), takes: [], fresh: !!home.fresh }; g.position.set(h.x, Below.top(h, bed), h.z); g.rotation.y = home.turn; g.scale.setScalar(home.size); this.root.add(g); this.homes.set(key, one);
    const put = (m) => {
      if (this.homes.get(key) !== one) return; const o = one.o = m.clone(), parts = new Map(); one.part = (name) => { if (!parts.has(name)) { const p = o.getObjectByName(name); if (p) p.rest = p.position.clone(); parts.set(name, p); } return parts.get(name); };
      // The clay of a model is shared by every copy, so it is lit up only once.
      o.traverse((q) => { if (!q.isMesh) return; q.castShadow = false; if (q.userData.take !== undefined) one.takes.push(q); if ((q.userData.glow || q.userData.take !== undefined) && !q.material.userData.lit) { q.material.userData.lit = true; q.material.emissive.set(q.material.color).lerp(new THREE.Color(0xff8a20), 0.4); q.material.emissiveIntensity = 0.7; } }); g.add(o); this.terrain.stage.dirty = true;
    }, m = shelf.get({ kind: 'prop', name: `below-${home.model}` }, put); if (m) put(m);
  }

  // ---- The hands.
  work(t) {
    const { stage } = this.terrain; if (stage.calm || stage.shot) { this.stop(); this.next = null; return; } const luck = (n) => hash(this.turns, n, this.terrain.theme.seed); this.next ??= t + FIRST[0] + FIRST[1] * luck(1);
    if (!this.job) { if (t < this.next) return; const spot = this.spot(luck(2)); if (!spot) { this.next = t + 4; this.turns++; return; } const act = luck(3) < 0.5 || !this.terrain.theme.below?.length ? 'pull' : 'poke'; this.start(act, ...spot); return; }
    const job = this.job; if (!job.o) return; job.since ??= t; const age = t - job.since, p = job.act.at(age), h = job.hill;
    if (!job.home && p.new) { job.home = true; this.made.set(job.key, { model: this.terrain.theme.below[Math.floor(luck(4) * this.terrain.theme.below.length)], turn: (luck(5) - 0.5) * 0.8, size: 1, tool: false, fresh: true }); this.version++; } job.new = p.new;
    if (age < job.act.long) { this.shaped.set(job.key, { wide: p.wide, tall: p.tall }); this.terrain.bedAt = null; }
    job.o.position.set(h.x + p.at[0], job.top + p.at[1], h.z + p.at[2]); if (age >= job.act.long) { this.stop(); this.turns++; this.next = t + EVERY[0] + EVERY[1] * luck(6); }
  }
  start(act, i, j) {
    const h = this.hill(i, j), job = this.job = { act: ACTS[act], key: `${i},${j}`, hill: h, top: Below.top(h, this.terrain.theme.bed), new: 0 }, put = (m) => { if (this.job !== job) return; const o = job.o = m.clone(); o.traverse((q) => { q.castShadow = false; }); o.position.set(h.x, -60, h.z); o.rotation.x = job.act.tilt || 0; this.root.add(o); }, m = shelf.get({ kind: 'prop', name: job.act.hand }, put); if (m) put(m);
  }
  // A bare hill in the picture with nothing known above it. A hill lies lower than the map, so it shows a little further up the picture.
  spot(luck) {
    const { stage, known, theme } = this.terrain, bare = [], cx = Math.round(stage.at.x / LAND), cz = Math.round(stage.at.z / LAND), w = Math.floor(((stage.reach || 14) - 6.5) / LAND);
    for (let i = cx - w; i <= cx + w; i++) for (let j = cz - 2; j <= cz + 1; j++) {
      const key = `${i},${j}`; if (this.on(i, j) || this.shaped.has(key)) continue; const h = this.hill(i, j), x = Math.round(h.x), y = Math.round(h.z - 1.2); let clear = true;
      for (let b = -2; b <= 2 && clear; b++) for (let a = -2; a <= 2 && clear; a++) { const c = known.get((y + b) * COLS + x + a); if (c && x + a >= 0 && x + a < COLS && !c.terrain.unknown && c.terrain.sym !== 'S_stone') clear = false; } if (clear) bare.push([i, j]);
    }
    return bare.length ? bare[Math.floor(luck * bare.length)] : null;
  }
}
