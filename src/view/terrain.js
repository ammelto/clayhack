// The dungeon floor, walls, furniture and the things lying about.
import * as THREE from 'three';
import { COLS, ROWS } from '../protocol.js';
import { terrainFor } from '../models/registry.js';
import * as shelf from '../models/shelf.js';

const hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
// How each of NetHack's passing symbols is shown: which model, and which way it is turned.
const Q8 = Math.PI / 4;
function effect(t) {
  const s = t.sym, at = (name, turn = 0, more) => ({ spec: { kind: 'effect', name, color: t.color }, turn, ...more });
  if (s === 'S_vbeam') return at('beam'); if (s === 'S_hbeam') return at('beam', Math.PI / 2); if (s === 'S_lslant') return at('beam', Q8, { long: 1.42 }); if (s === 'S_rslant') return at('beam', -Q8, { long: 1.42 });
  if (s === 'S_digbeam') return at('dust'); if (s === 'S_flashbeam') return at('flash'); if (/boom/.test(s)) return { spec: { kind: 'object', name: 'boomerang', cls: 'weapon', color: 3 }, turn: /left/.test(s) ? 0 : 2.4, lift: 0.45 };
  if (/^S_ss/.test(s)) return at('spark', +s.at(-1) * 0.4); if (s === 'S_goodpos') return at('spot'); if (s === 'S_expl_mc') return at('burst'); if (/expl/.test(s)) return at('blast', s.charCodeAt(7) + s.charCodeAt(8));
  // Parts of a swallower go round from the top left, row by row, leaving out the hero in the middle.
  if (t.part !== undefined) { const i = t.part < 4 ? t.part : t.part + 1, dx = (i % 3) - 1, dy = Math.floor(i / 3) - 1; return at('gullet', Math.atan2(-dx, -dy), { long: 1, wide: dx && dy ? 1.25 : 1 }); }
  return at('cloud', 1);
}
// Each part of the dungeon has clay of its own: what its walls and floors are multiplied by.
const base = (want, have) => { const a = new THREE.Color(want), b = new THREE.Color(have); return [a.r / b.r, a.g / b.g, a.b / b.b]; }, WALL = 0x8f82b0, FLOOR = 0xd6b48c, PLAIN = [1, 1, 1];
const PLACES = {
  main: {}, mines: { wall: base(0xa67c52, WALL), floor: base(0xb99468, FLOOR) }, gehennom: { wall: base(0xb0523f, WALL), floor: base(0x8d6a66, FLOOR) }, ludios: { wall: base(0xd0a83e, WALL) }, sokoban: { wall: base(0x5c94ba, WALL), floor: base(0xcfcbb8, FLOOR) },
  'Astral Plane': { wall: base(0xd9d2ee, WALL), floor: base(0xe9e2f0, FLOOR) }, Fire: { wall: base(0xc0502c, WALL), floor: base(0x9a5a48, FLOOR) }, Earth: { wall: base(0x8c6a48, WALL), floor: base(0xa98258, FLOOR) }, Air: {}, Water: { floor: base(0xb9d8e6, FLOOR) },
};
// How high the top of the furniture is: whoever or whatever is on that square is on top of it, not inside it.
const TOP = { S_altar: 0.5, S_throne: 0.41, S_sink: 0.44, S_fountain: 0.26, S_grave: 0.08, S_upstair: 0.42, S_brupstair: 0.42 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), E = new THREE.Euler(), C = new THREE.Color();

// Copies of one tile share its clay, so shift the finger marks along for each: no two tiles look stamped out.
function ownMarks(material) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey;
  material.onBeforeCompile = (s, r) => { compile(s, r); s.vertexShader = s.vertexShader.replace('vClayPos = position;', 'vClayPos = position;\n#ifdef USE_INSTANCING\nvClayPos += instanceMatrix[3].xyz * 1.7;\n#endif'); };
  material.customProgramCacheKey = () => key.call(material) + 'tiles';
}

// Every square that shows one kind of tile, drawn in one go.
class Tiles {
  constructor(scene, mesh) {
    ownMarks(mesh.material);
    this.mesh = new THREE.InstancedMesh(mesh.geometry, mesh.material, COLS * ROWS); this.mesh.count = 0;
    this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.slots = new Map(); this.squares = [];
    scene.add(this.mesh);
  }
  put(sq, matrix, color) {
    let i = this.slots.get(sq); if (i === undefined) { i = this.mesh.count++; this.slots.set(sq, i); this.squares[i] = sq; }
    this.mesh.setMatrixAt(i, matrix); this.mesh.setColorAt(i, color); this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
  take(sq) {
    const i = this.slots.get(sq); if (i === undefined) return;
    const last = --this.mesh.count, moved = this.squares[last];
    if (i !== last) { this.mesh.getMatrixAt(last, M); this.mesh.setMatrixAt(i, M); this.mesh.getColorAt(last, C); this.mesh.setColorAt(i, C); this.squares[i] = moved; this.slots.set(moved, i); }
    this.slots.delete(sq); this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true;
  }
}

export class Terrain {
  constructor(stage) { this.stage = stage; this.scene = stage.scene; this.tiles = new Map(); this.squares = new Map(); this.known = new Map(); this.place = 'main'; }

  // Go somewhere else: every square seen so far changes its clay.
  enter(place) {
    if (!PLACES[place] || place === this.place) return; this.place = place; this.stage.place(place);
    for (const sq of [...this.squares.keys()]) this.clear(sq); for (const cell of this.known.values()) this.draw(cell);
  }

  reset() { this.known.clear(); for (const sq of [...this.squares.keys()]) this.clear(sq); }
  clear(sq) {
    const have = this.squares.get(sq); if (!have) return;
    for (const t of have.tiles) this.tiles.get(t)?.take(sq);
    for (const o of have.props) this.scene.remove(o);
    this.squares.delete(sq);
  }

  // `fly` is { dx, dy } while an object is in the air.
  set(cell, fly = null) {
    this.known.set(cell.y * COLS + cell.x, cell); if (cell.terrain.style && (cell.terrain.style !== 'main' || !/^[A-Z]/.test(this.place))) this.enter(cell.terrain.style); this.draw(cell, fly);
    const front = this.known.get((cell.y + 1) * COLS + cell.x); if (front) this.draw(front);      // it may need to duck, or stand up again
  }
  // Where a creature's feet go. Things that swim sit down in the water.
  height(x, y, swims) { const s = this.known.get(y * COLS + x)?.terrain.sym; return TOP[s] ?? (swims && /pool|water|lava$/.test(s) ? -0.18 : 0); }
  // A wall between the camera and a floor is cut low, so nobody hides behind it.
  low(x, y) { const n = this.known.get((y - 1) * COLS + x); return !!n && n.terrain.sym !== 'S_stone' && !terrainFor(n.terrain.sym).raised; }

  draw(cell, fly) {
    const { x, y, terrain, thing } = cell, sq = y * COLS + x, sig = `${fly ? `${fly.dx},${fly.dy}` : ''}|${terrain.sym}|${terrain.color}|${thing ? `${thing.kind}:${thing.name}:${thing.color}:${thing.pile}:${thing.part ?? ''}` : ''}|${terrainFor(terrain.sym).raised ? this.low(x, y) : ''}`;
    if (this.squares.get(sq)?.sig === sig) return;
    this.clear(sq); this.stage.dirty = true;
    if (terrain.unknown || terrain.sym === 'S_stone') { if (!thing) return; }
    const have = { sig, tiles: [], props: [] }; this.squares.set(sq, have);
    const def = terrainFor(terrain.sym);
    if (terrain.sym !== 'S_stone') {
      if (def.tile) this.lay(sq, x, y, terrain, def, have);
      else { this.lay(sq, x, y, { sym: 'S_room', color: 7 }, terrainFor('S_room'), have); this.stand(sq, sig, { kind: 'terrain', sym: terrain.sym, color: terrain.color }, x, y, have); }
    }
    if (/engr/.test(terrain.sym)) this.stand(sq, sig, { kind: 'effect', name: 'writing', color: 0 }, x, y, have, { turn: (hash(x, y, 9) - 0.5) * 0.6 });
    if (thing?.kind === 'effect' && cell.under) this.thing(sq, sig, cell.under, x, y, have);
    if (thing) this.thing(sq, sig, thing, x, y, have, fly);
  }

  lay(sq, x, y, terrain, def, have) {
    const variant = Math.floor(hash(x, y, 1) * def.variants), key = `${[].concat(def.sym)[0]}:${variant}`, dim = terrain.sym === 'S_darkroom' || terrain.sym === 'S_corr' ? 0.62 : 1;
    have.tiles.push(key);
    const place = () => {
      E.set((hash(x, y, 2) - 0.5) * 0.045, Math.floor(hash(x, y, 3) * 4) * Math.PI / 2 + (hash(x, y, 4) - 0.5) * 0.05, (hash(x, y, 5) - 0.5) * 0.045);
      P.set(x, (def.raised ? (this.low(x, y) ? -0.5 : -0.08) : def.sunk ? -0.32 : -0.25) + (hash(x, y, 6) - 0.5) * (def.raised ? 0.07 : 0.02), y);
      this.tiles.get(key).put(sq, M.compose(P, Q.setFromEuler(E), S), C.setRGB(...(PLACES[this.place][def.raised ? (/wall$|corn$/.test(def.sym[0]) && def.sym[0] !== 'S_lavawall' ? 'wall' : '') : def.sym[0] === 'S_room' ? 'floor' : ''] || PLAIN)).multiplyScalar((0.88 + 0.2 * hash(x, y, 7)) * dim)); this.stage.dirty = true;
    };
    if (this.tiles.has(key)) { place(); return; }
    const spec = { kind: 'terrain', sym: [].concat(def.sym)[0], color: 7, variant };
    const made = (mesh) => { if (!this.tiles.has(key)) this.tiles.set(key, new Tiles(this.scene, mesh)); if (this.squares.get(sq) === have) place(); };
    const m = shelf.get(spec, made); if (m) made(m);
  }

  stand(sq, sig, spec, x, y, have, { turn = 0, lift = 0, scale = 1, dx = 0, dz = 0, long = 1, wide = 1 } = {}) {
    const put = (model) => {
      if (this.squares.get(sq) !== have) return;
      const o = model.clone(); o.position.set(x + dx, lift + (spec.kind === 'terrain' ? 0 : TOP[this.known.get(sq)?.terrain.sym] || 0), y + dz); o.rotation.y += turn; o.scale.multiplyScalar(scale); o.scale.z *= long; o.scale.x *= wide; this.scene.add(o); have.props.push(o); this.stage.dirty = true;
    };
    const m = shelf.get(spec, put); if (m) put(m);
  }

  // Whether everything a cell shows is made already. If not, making it starts now.
  ready({ thing: t }) { return !t || !!shelf.get(t.kind === 'effect' ? effect(t).spec : t.kind === 'object' ? { kind: 'object', name: t.name, cls: t.cls, color: t.color } : { kind: 'mark', letter: '*', color: 7 }); }

  thing(sq, sig, t, x, y, have, fly) {
    const turn = (hash(x, y, 8) - 0.5) * 1.2, pick = { turn, scale: 0.95 };
    if (t.kind === 'effect') { const { spec, ...how } = effect(t), under = this.known.get(sq)?.terrain; if (under && terrainFor(under.sym).raised && !this.low(x, y)) how.lift = (how.lift || 0) + 0.45; this.stand(sq, sig, spec, x, y, have, how); return; }
    if (t.kind === 'object' && fly) { this.stand(sq, sig, { kind: 'object', name: t.name, cls: t.cls, color: t.color }, x, y, have, { lift: t.name === 'boulder' ? 0 : 0.45, turn: Math.atan2(fly.dx, fly.dy) - 0.8, scale: 0.95 }); return; }
    if (t.kind === 'object') {
      this.stand(sq, sig, { kind: 'object', name: t.name, cls: t.cls, color: t.color }, x, y, have, t.name === 'boulder' ? { turn: turn * 4 } : pick);
      if (t.pile) this.stand(sq, sig, { kind: 'object', name: 'pile', cls: 'tool', color: 3 }, x, y, have, { turn: 1, scale: 0.6, dx: 0.27, dz: -0.24 });
    } else if (t.kind === 'corpse' || t.kind === 'statue') this.stand(sq, sig, { kind: t.kind, name: t.name, letter: t.letter, color: t.color }, x, y, have, { turn: t.kind === 'corpse' ? turn : 0 });
    else {
      const letter = t.kind === 'unseen' ? '?' : t.kind === 'warning' ? '!' : '*';
      this.stand(sq, sig, { kind: 'mark', letter, color: t.kind === 'warning' ? 1 : t.color }, x, y, have, { lift: 0.1, scale: 0.8 });
    }
  }
}
