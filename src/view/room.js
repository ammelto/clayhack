// A room of the clay centre: painted block walls, a tiled floor, and whatever is put in it. The sculptors' workshop (shop.js), where the tower stands, is one, and
// so is the classroom of the title (classroom.js). Sizes are those of the small slabs (tablet.js).
//
// It is built like a set for the stage: a wall is only there for whoever is on the inner side of it, with everything that belongs to it. So the camera can go
// anywhere without a wall ever coming between.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clay } from 'claymation/kit';
import { lump } from '../models/bodies/lump.js';
import * as shelf from '../models/shelf.js';
import { plaque, wipe } from './plaque.js';
import { NOISE, swap } from './table.js';

export const SIDES = { back: [0, 0, 1], left: [1, 0, 0], right: [-1, 0, 0], front: [0, 0, -1] };      // the way each wall faces
export const BENCH = 4.6;      // how high a table is
const PAST = 12, DUSK = 12, BLOCK = [2.5, 1.25], TILE = 2.6, SKIRT = 0.7;      // PAST: how far the walls and the floor go on past the corners, where they are lost in the dark, as the walls are DUSK below their tops. BLOCK: how wide and high the blocks of the walls are
const PAINT = 0xe6ddca, STONE = 0x8d8790, RUBBER = 0x5d6678, STEEL = 0x7f93ad, BOARD = 0xb98452, CANVAS = 0xeee0cb;

// Something big with something drawn on it: `mark` changes diffuseColor by the place vMap, on a wall x to the right and y up from the floor. `bump` is how far it goes
// in there. It is lost in the dark outside of the room: `u` has the edges of that.
export function drawn(name, color, opts, u, mark = '', bump = '') {
  const m = clay(color, { boil: 0, ...opts }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { compile(s, r); Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap; varying vec3 vRoom; uniform mat4 uHome;\nvoid main() {\nvMap = position; vRoom = (uHome * modelMatrix * vec4(position, 1.0)).xyz;'); swap(s, 'fragmentShader', '#include <fog_fragment>', `#include <fog_fragment>\n#ifdef USE_FOG\n{ vec2 o = max(uRoom.xz - vRoom.xz, vRoom.xz - uRoom.yw); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(smoothstep(0.0, ${(PAST - 1).toFixed(1)}, max(o.x, o.y)), smoothstep(uTop - ${DUSK.toFixed(1)}, uTop - 0.5, vRoom.y))); }\n#endif`); swap(s, 'fragmentShader', 'void main() {', 'varying vec3 vMap; varying vec3 vRoom; uniform vec4 uRoom; uniform float uTop;\nfloat band(float v, float step, float half_){ float w = fwidth(v), d = abs(mod(v, step) - 0.5 * step); return smoothstep(0.5 * step - half_ - w, 0.5 * step - half_ + 0.5 * w, d) * (1.0 - smoothstep(0.2, 0.5, w / step)); }\nfloat sHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }\nfloat joint = 0.0;\nvoid main() {'); swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `{ ${mark} }\n#include <roughnessmap_fragment>`); if (bump) swap(s, 'fragmentShader', 'normal, clayH);', `normal, clayH - ${bump} * joint);`); };
  m.customProgramCacheKey = () => name; return m;
}
// The canvas that clay is worked on, with the marks of all that has been worked on it.
function canvas(u) {
  const m = clay(CANVAS, { scale: 1.4, prints: 0.35, detail: 0.6, shine: 0.1, boil: 0 }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { compile(s, r); Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap; uniform mat4 uHome;\nvoid main() {\nvMap = (uHome * modelMatrix * vec4(position, 1.0)).xyz;'); swap(s, 'fragmentShader', 'void main() {', `varying vec3 vMap;${NOISE}\nvoid main() {`); swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', '{ vec2 p = vMap.xz; float a = tNoise(p * 0.55) + 0.5 * tNoise(p * 1.7 + 9.0) + 0.22 * tNoise(p * vec2(7.0, 5.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.17, 0.09), 0.5 * smoothstep(0.5, 1.25, a)); }\n#include <roughnessmap_fragment>'); };
  m.customProgramCacheKey = () => 'canvas'; return m;
}
// These are the same in every room, so they are made once.
let stuff = null;
const materials = () => (stuff ||= { ply: clay(0xb39a7c, { scale: 1.2, prints: 0.4, shine: 0.25, boil: 0 }), steel: clay(STEEL, { scale: 2, prints: 0.4, shine: 0.6, boil: 0 }), board: clay(BOARD, { scale: 1.6, prints: 0.6, shine: 0.3, boil: 0 }), white: clay(0xf2eee4, { scale: 2, prints: 0.3, shine: 0.5, boil: 0 }), wire: clay(STEEL, { scale: 2, prints: 0, shine: 0.4, boil: 0 }), tube: new THREE.MeshBasicMaterial({ color: 0xfffbea, fog: false }) });

// Furniture that is made to measure, with its middle at x = 0, z = 0 and its feet at y = 0. Each is a list of [shape, what it is made of].
const S = { step: 0.45 };
export const FURNITURE = {
  // A table to work at: w from side to side, d from front to back.
  table({ w, d }) {
    const x = w / 2, z = d / 2, out = [[lump(-x, x, BENCH - 0.26, BENCH, -z, z, 0.1, { step: 0.3, flat: true }), 'canvas'], [lump(-x + 0.05, x - 0.05, BENCH - 0.62, BENCH - 0.24, -z + 0.05, z - 0.05, 0.08, S), 'board']];
    for (const a of [-1, 1]) { for (const b of [-1, 1]) { const px = a * (x - 0.55), pz = b * (z - 0.45); out.push([lump(px - 0.2, px + 0.2, 0, BENCH - 0.6, pz - 0.2, pz + 0.2, 0.08, S), 'steel']); } const px = a * (x - 0.55); out.push([lump(px - 0.13, px + 0.13, 0.9, 1.2, -z + 0.45, z - 0.45, 0.08, S), 'steel']); }
    out.push([lump(-x + 0.55, x - 0.55, 0.92, 1.18, -0.14, 0.14, 0.08, S), 'steel']); return out;
  },
  // As many of them as it takes, pushed together.
  tables({ w, d }) {
    const nx = Math.ceil(w / 9), nz = Math.ceil(d / 5.4), out = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) for (const [geo, of] of FURNITURE.table({ w: w / nx - 0.03, d: d / nz - 0.03 })) out.push([geo.translate((i + 0.5) * (w / nx) - w / 2, 0, (j + 0.5) * (d / nz) - d / 2), of]); return out;
  },
  // What something big is carried on.
  board({ w, d }) { return [[lump(-w / 2, w / 2, 0, 0.24, -d / 2, d / 2, 0.08, { step: 0.4, flat: true }), 'ply']]; },
  // Steel posts with boards on them, for what has to dry. boards: how high the top of each is.
  rack({ w, d, high, boards }) {
    const x = w / 2, z = d / 2, out = [], P = 0.15; for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([lump(a * x - P, a * x + P, 0, high, b * z - P, b * z + P, 0.07, S), 'steel']);
    for (const y of boards) { out.push([lump(-x + P, x - P, y - 0.2, y, -z + 0.05, z - 0.05, 0.07, { step: 0.3, flat: true }), 'board']); for (const b of [-1, 1]) out.push([lump(-x, x, y - 0.42, y - 0.18, b * z - 0.1, b * z + 0.1, 0.06, S), 'steel']); for (const a of [-1, 1]) out.push([lump(a * x - 0.1, a * x + 0.1, y - 0.42, y - 0.18, -z, z, 0.06, S), 'steel']); }
    return out;
  },
  // A light that hangs from the ceiling, w long. Nobody ever sees the ceiling.
  lamp({ w }) { const x = w / 2, out = [[lump(-x, x, 0.1, 0.42, -0.42, 0.42, 0.1, S), 'white'], ...[-0.2, 0.2].map((z) => [lump(-x + 0.2, x - 0.2, -0.08, 0.14, z - 0.1, z + 0.1, 0.09, S), 'tube'])]; for (const a of [-1, 1]) out.push([lump(a * (x - 0.6) - 0.04, a * (x - 0.6) + 0.04, 0.4, 24, -0.04, 0.04, 0.03, { step: 6 }), 'wire']); return out; },
};
export const specOf = (t) => (t.statue ? { kind: 'statue', name: t.statue, letter: '?', color: 7 } : t.creature ? { kind: 'creature', name: t.creature, letter: '@', color: 7, ...(t.level && { level: t.level }) } : t.object ? { kind: 'object', name: t.object, cls: t.cls || 'tool', color: t.color ?? 6 } : t.sym ? { kind: 'terrain', sym: t.sym, color: 7, variant: t.variant || 0 } : { kind: 'prop', name: t.name });
// Have all of it made, before anyone comes to look.
export function prepare(room) { for (const t of room.things) if (!t.make && !t.sign) shelf.get(specOf(t)); }

export class Room {
  // changed() is called when something more has been put in it.
  constructor(changed) {
    this.changed = changed; this.g = new THREE.Group(); this.own = []; this.walls = new Map(); this.things = []; this.room = null;
    const u = this.u = { uRoom: { value: new THREE.Vector4() }, uTop: { value: 0 }, uHome: { value: new THREE.Matrix4() } }, [bw, bh] = BLOCK.map((v) => v.toFixed(2));      // x0, x1, z0, z1, and the way back from where all of it has been moved to (passage.js)
    this.plaster = drawn('blocks', PAINT, { scale: 1.1, prints: 0.35, detail: 1.3, shine: 0.25 }, u, `float row = floor(vMap.y / ${bh}), x = vMap.x + mod(row, 2.0) * 0.5 * ${bw}; joint = max(band(vMap.y, ${bh}, 0.045), band(x, ${bw}, 0.045)); diffuseColor.rgb *= (0.955 + 0.06 * sHash(vec2(floor(x / ${bw}), row))) * (1.0 - 0.2 * joint);`, '0.05');
    this.stone = drawn('tiles', STONE, { scale: 1.2, prints: 0.6, shine: 0.25 }, u, `vec2 t = floor(vMap.xz / ${TILE.toFixed(2)} + 0.5); diffuseColor.rgb *= (0.88 + 0.22 * sHash(t)) * (1.0 - 0.4 * max(band(vMap.x, ${TILE.toFixed(2)}, 0.06), band(vMap.z, ${TILE.toFixed(2)}, 0.06)));`);
    this.canvas = canvas(u); this.rubber = drawn('trim', RUBBER, { scale: 1.6, prints: 0.6, shine: 0.3 }, u);
  }
  // room: { x0, x1, y0, y1, z0, z1, things }. Each thing is a model (name, creature, object, statue or sym), a piece of FURNITURE (make) or a card with words on it (sign: lines, w, h, paper), and has x, y, z,
  // turn, size, and the walls it goes with. placed(o, t) is called with each as it is put in.
  raise(room, placed = () => {}) {
    this.clear(); this.room = room; const { x0, x1, y0, y1, z0, z1 } = room; this.u.uRoom.value.set(x0, x1, z0, z1); this.u.uTop.value = y1; const w = x1 - x0, d = z1 - z0, h = y1 - y0, M = materials(), add = (into, geo, mat, casts = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = casts; into.add(m); this.own.push(m); return m; };
    add(this.g, new THREE.PlaneGeometry(w + 2 * PAST, d + 2 * PAST).rotateX(-Math.PI / 2), this.stone).position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
    for (const [name, n] of Object.entries(SIDES)) {
      const g = new THREE.Group(), long = (n[0] ? d : w) + 2 * PAST; g.position.set(n[0] > 0 ? x0 : n[0] < 0 ? x1 : (x0 + x1) / 2, y0, n[2] > 0 ? z0 : n[2] < 0 ? z1 : (z0 + z1) / 2); g.rotation.y = Math.atan2(n[0], n[2]); this.g.add(g); this.walls.set(name, g);
      add(g, new THREE.PlaneGeometry(long, h).translate(0, h / 2, 0), this.plaster); add(g, lump(-long / 2, long / 2, 0, SKIRT, -0.1, 0.16, 0.08, { step: 0.4 }), this.rubber);
    }
    for (const t of room.things) {
      const put = (o) => { o.position.set(t.x, t.y, t.z); o.rotation.y = t.turn || 0; o.scale.multiplyScalar(t.size ?? 1); this.things.push([o, t.walls || []]); this.g.add(o); placed(o, t); this.changed(); };
      if (t.make) { const g = new THREE.Group(), of = new Map(); for (const it of FURNITURE[t.make](t)) of.set(it[1], [...(of.get(it[1]) || []), it]); for (const [mat, l] of of) { add(g, l.length > 1 ? mergeGeometries(l.map(([geo]) => geo)) : l[0][0], mat === 'canvas' ? this.canvas : M[mat], mat !== 'tube' && mat !== 'wire'); if (l.length > 1) for (const [geo] of l) geo.dispose(); } put(g); continue; }
      if (t.sign) { const p = plaque(t.sign, t.w, t.h, { paper: t.paper || '#f7f1e0', size: t.big || 0.42, align: 'center', middle: true, fine: 150 }), g = new THREE.Group(); p.rotation.set(t.lean || 0, 0, t.tilt || 0); g.add(p); put(g); continue; }
      const come = (model) => { if (this.room !== room) return; const o = model.clone(); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); put(o); }, have = shelf.get(specOf(t), come); if (have) come(have);
    }
    this.changed();
  }
  // Leave out the walls that `eye` is behind. over: whether it only looks at the table (shop.js), when a wall in brackets counts as well.
  // near: how close to a wall that is already so.
  face(eye, over = false, near = 0) {
    const r = this.room; if (!r) return; const seen = { back: eye.z > r.z0 + near, front: eye.z < r.z1 - near, left: eye.x > r.x0 + near, right: eye.x < r.x1 - near }; for (const [name, g] of this.walls) g.visible = seen[name]; for (const [o, walls] of this.things) o.visible = walls.every((w) => seen[w] ?? (!over || seen[w.slice(1, -1)]));
  }
  // Where it stands in the scene, and how big it is made.
  stand(x, y, z, k = 1) { this.g.position.set(x, y, z); this.g.scale.setScalar(k); this.g.updateMatrix(); this.u.uHome.value.copy(this.g.matrix).invert(); }
  clear() { wipe(this.g); for (const m of this.own) m.geometry.dispose(); this.own = []; this.things = []; this.walls.clear(); this.g.clear(); this.room = null; }
}
