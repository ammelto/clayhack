// The worlds on the floors of the finished sculpture (world.js), drawn. From far off they are lumps, cut together with the floor. Nearer by they are the pieces the sculptors set down in the game, but
// lighter copies of them: there are hundreds to a level, and most are no bigger than a fingernail. All that is the same is drawn in one go.
import * as THREE from 'three';
import { finished } from '../../models/form/finish.js';
import { sceneryNamed } from '../../models/registry.js';
import * as shelf from '../../models/shelf.js';
import { fired, glazed } from './cave.js';
import { isWet } from './glaze.js';

const FROM = [0, 75, 230], MANY = [Infinity, 10, 3], CELLS = [0, 8, 17], LARGE = 2.1;      // from how many dots to a unit each sort of copy is drawn, on how many floors at once, how many cells across a piece they are thinned out to, and how many times as many a building of the land has (lore.js), which is that much larger
const C = new THREE.Color(), M = new THREE.Matrix4(), V = new THREE.Vector3(), N = new THREE.Vector3(), NM = new THREE.Matrix3();

// A copy of a model with less in it, in one mesh: all points in one cell of a grid become one. It keeps the marks of the sculptor's hand (models/form/finish.js). dye: 1 where it takes the colour that goes with each copy: what is of the clay of the slab, or its leaves.
// What is liquid in it, a pond or lava, comes last and is a group of its own, for the second of the two clays it is drawn in.
export function lighter(model, cells, dyed) {
  model.updateMatrixWorld(true); const list = []; model.traverse((m) => { if (m.isMesh && m.visible) list.push(m); }); const box = new THREE.Box3(), pos = [], normal = [], color = [], dye = [], hand = [], index = [], pool = []; for (const m of list) box.expandByObject(m); const step = Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z) / cells;
  list.forEach((m, which) => {
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, h = g.attributes.handled, own = m.material.color || C.set(0xffffff), into = isWet(m.material) ? pool : index, leaf = dyed === 'leaves' && own.g > own.r * 1.05, dyes = dyed === 'leaves' ? leaf : dyed && !which, at = new Map(), to = new Uint32Array(p.count), sums = [], first = pos.length / 3; NM.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < p.count; i++) {
      V.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); N.fromBufferAttribute(n, i).applyMatrix3(NM).normalize(); const key = `${Math.floor((V.x - box.min.x) / step)},${Math.floor((V.y - box.min.y) / step)},${Math.floor((V.z - box.min.z) / step)}`; let k = at.get(key); if (k === undefined) { at.set(key, (k = sums.length)); sums.push([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); }
      const s = sums[k]; to[i] = k; s[0] += V.x; s[1] += V.y; s[2] += V.z; s[3] += N.x; s[4] += N.y; s[5] += N.z; s[6] += c ? c.getX(i) : 1; s[7] += c ? c.getY(i) : 1; s[8] += c ? c.getZ(i) : 1; s[9]++; if (h) { N.fromBufferAttribute(h, i).applyMatrix3(NM); s[10] += N.x; s[11] += N.y; s[12] += N.z; s[13] += h.getW(i); }
    }
    for (const s of sums) { const k = s[9], l = Math.hypot(s[3], s[4], s[5]) || 1; pos.push(s[0] / k, s[1] / k, s[2] / k); normal.push(s[3] / l, s[4] / l, s[5] / l); color.push(...(leaf ? [s[6] / k, s[7] / k, s[8] / k] : [(s[6] / k) * own.r, (s[7] / k) * own.g, (s[8] / k) * own.b])); dye.push(dyes ? 1 : 0); const f = Math.hypot(s[10], s[11], s[12]); hand.push(...(f ? [s[10] / f, s[11] / f, s[12] / f, s[13] / k] : [0, 1, 0, 0])); }
    const had = new Set(), many = g.index ? g.index.count : p.count; for (let i = 0; i < many; i += 3) { const [a, b, d] = [0, 1, 2].map((k) => to[g.index ? g.index.getX(i + k) : i + k]); if (a === b || b === d || a === d) continue; const key = [a, b, d].sort((x, y) => x - y).join(); if (had.has(key)) continue; had.add(key); into.push(a + first, b + first, d + first); }
  });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); out.setAttribute('dye', new THREE.Float32BufferAttribute(dye, 1)); out.setAttribute('handled', new THREE.Float32BufferAttribute(hand, 4)); out.setIndex([...index, ...pool]); if (pool.length) { out.addGroup(0, index.length, 0); out.addGroup(index.length, pool.length, 1); } return out;
}
// Fired clay, or glaze, of which only what is of the slab's own clay takes the colour that goes with each copy.
function dyed(m) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s) => { was(s); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float dye;').replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvColor *= mix(vec3(1.0), instanceColor, dye);\n#endif'); }; m.customProgramCacheKey = () => `${key}-town`; return m;
}

export class Towns {
  constructor(cave) { Object.assign(this, { cave, clay: finished(dyed(fired({ scale: 9, prints: 0.4, detail: 0.5 })), 1.3), glaze: dyed(glazed()), models: new Map(), sets: new Map(), worn: '' }); }
  // What was cut for a floor: where every piece on it is, in its own section.
  add(piece, { names, of, at, tint }) { const by = names.map(() => []); of.forEach((n, i) => by[n].push(i)); piece.world = { names, by, at, tint }; for (let i = 0; i < at.length; i += 16) M.fromArray(at, i).premultiply(piece.at).toArray(at, i); this.worn = ''; }
  // The model by that name, or null while it is being made.
  model(name) { let m = this.models.get(name); if (!m) { const leafy = name.endsWith('~'), id = leafy ? name.slice(0, -1) : name, own = sceneryNamed(id); this.models.set(name, (m = { cuts: [], made: null, dyed: leafy ? 'leaves' : !!own?.tint })); const got = (made) => { m.made = made; this.worn = ''; if (!this.cave.gone) this.cave.changed(); }, it = shelf.get({ kind: own ? 'scenery' : 'decor', name: id }, got); if (it) m.made = it; } return m; }
  // How near each floor is, and so what is drawn of its world. Says whether anything changed.
  look() {
    const { cave } = this, near = cave.pieces.filter((p) => p.world && p.dots > FROM[1]).sort((a, b) => b.dots - a.dots), count = [0, 0, 0], how = new Map(); for (const p of near) { let q = p.dots > FROM[2] ? 2 : 1; while (q && count[q] >= MANY[q]) q--; count[q]++; if (q) how.set(p, q); }
    const key = [...how].map(([p, q]) => `${p.id}:${q}`).join(); if (key === this.worn) return false; let waits = false; for (const p of [...how.keys()]) if (p.world.names.map((n) => this.model(n)).some((m) => !m.made)) { how.delete(p); waits = true; }
    // The copies are made a few at a time, and shown once the graphics card knows them. Until then those floors stay as they were cut.
    const t = performance.now(); for (const [p, q] of [...how]) for (const name of p.world.names) { const set = this.sets.get(`${name}/${q}`); if (set && cave.ready(set)) continue; const m = this.model(name); if (!m.cuts[q]) { if (!cave.hurry && performance.now() - t > 6) { how.delete(p); waits = true; break; } m.cuts[q] = lighter(m.made, CELLS[q] * (name.startsWith('own:') ? LARGE : 1), m.dyed); } if (!set) this.make(`${name}/${q}`, m.cuts[q], q, 4); if (!cave.ready(this.sets.get(`${name}/${q}`))) { how.delete(p); waits = true; } } if (waits) cave.changed();
    for (const p of cave.pieces) if (p.world) { p.built = how.has(p); cave.shut(p); }
    const want = new Map(); for (const [p, q] of how) p.world.names.forEach((name, n) => { const id = `${name}/${q}`; if (!want.has(id)) want.set(id, { name, q, list: [] }); want.get(id).list.push([p, n]); });
    for (const [id, set] of this.sets) if (!want.has(id)) set.visible = false;
    for (const [id, { name, q, list }] of want) {
      const total = list.reduce((a, [p, n]) => a + p.world.by[n].length, 0), m = this.model(name); let set = this.sets.get(id); if (set.userData.room < total) set = this.make(id, m.cuts[q], q, Math.ceil(total * 1.4) + 4);
      let k = 0; for (const [p, n] of list) for (const i of p.world.by[n]) { set.instanceMatrix.array.set(p.world.at.subarray(i * 16, i * 16 + 16), k * 16); set.setColorAt(k++, C.fromArray(p.world.tint, i * 3)); } set.count = k; set.visible = true; set.instanceMatrix.needsUpdate = set.instanceColor.needsUpdate = true;
    } this.worn = waits ? '' : key; return true;
  }
  // Room for so many copies of one of them. None is there yet.
  make(id, g, q, room) { const old = this.sets.get(id); if (old) { old.removeFromParent(); old.dispose(); } const set = new THREE.InstancedMesh(g, g.groups.length ? [this.clay, this.glaze] : this.clay, room); set.userData.room = room; set.castShadow = q > 1; set.receiveShadow = true; set.frustumCulled = false; set.visible = false; set.count = 0; this.sets.set(id, set); this.cave.root.add(set); set.setColorAt(0, C.set(0xffffff)); return set; }
  done() { for (const s of this.sets.values()) { s.removeFromParent(); s.dispose(); } for (const m of this.models.values()) for (const g of m.cuts) g?.dispose(); this.clay.dispose(); this.glaze.dispose(); }
}
