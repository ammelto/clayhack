// The sculptors' workshop. The tower (rack.js) stands on its floor, against the back wall, and their table (table.js) in front of that. The kiln is on the left,
// and their clay, pots and tools are all round. It is as wide as the tower needs it to be, and as high.
//
// It is built like a set for the stage: a wall is only there for whoever is on the inner side of it, with everything that belongs to it. So the camera can go
// round the table without a wall ever coming between.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { lump } from '../models/bodies/lump.js';
import * as shelf from '../models/shelf.js';
import { BOARD } from './rack.js';
import { DESK, swap } from './table.js';
import { SIZE, SQUARE, flat } from './tablet.js';

export const SIDES = { back: [0, 0, 1], left: [1, 0, 0], right: [-1, 0, 0], front: [0, 0, -1] };      // the way each wall faces
const BEHIND = 4.2, ROOM = 13.5, BEFORE = 13, LEAST = 32, OVER = 14, PAST = 12, DUSK = 12, STOREY = 15, BOARDS = 3.4, TILE = 2.6;      // from the tower to the back wall, on the right of it, and from the table to the front wall. LEAST: the lowest the walls are, and OVER how far they go past the tower. PAST: how far the walls and the floor go on past the corners, where they are lost in the dark, as the walls are DUSK below their tops. STOREY: from one row of windows to the next
const PLASTER = 0x54767c, STONE = 0x6f6470, WOOD = 0x7a5234;
const LOW = [[['bags', -2.45, 0.05, 0.95], ['block', 1.6, -0.12, 0.85], ['bucket-glaze', 3.4, 2.4, 0.72]], [['bucket-slip', -3.35, 0.6, 0.72], ['block', -1.25, 0.1, 0.85], ['bags', 1.5, -0.05, 0.95]]];      // which, how far from the middle, how it is turned and how big
const FIGURES = ['kitten', 'gnome leader', 'newt', 'floating eye', 'little dog'];      // trials, not yet fired

// Where the table is, in the sizes of the small slabs: [x0, x1, z0, z1].
export function deskAt(work) { const [x, z] = flat(0, 0); return [work.x + x + DESK.x0 * SQUARE, work.x + x + DESK.x1 * SQUARE, work.z + z + DESK.z0 * SQUARE, work.z + z + DESK.z1 * SQUARE]; }
// How big the room is, and what is where in it. Each thing: which model, where, how it is turned, how big, and the walls it goes with. A wall in
// brackets only counts for whoever looks at the slab on the table: it would be in the way.
export function shopOf(rack, work) {
  const [d0, d1, , d3] = deskAt(work), hearth = Math.min(rack.x0 - 4.7, d0 - 4.6), x0 = hearth - 8.6, x1 = Math.max(rack.x1, d1) + ROOM, z0 = rack.z0 - BEHIND, z1 = d3 + BEFORE, y0 = rack.y0, y1 = Math.max(y0 + LEAST, rack.y1 + OVER), things = [], put = (name, x, y, z, turn = 0, size = 1, ...walls) => things.push({ name: `shop-${name}`, x, y: y0 + y, z, turn, size, walls });
  const right = x1 - 6.4, L = Math.PI / 2, mid = (z0 + z1) / 2;
  // On the left the fire, and what goes into it.
  put('kiln', hearth, 0, z0 + 4.4, 0.3, 1.12, 'back', '(left)'); put('logs', x0 + 0.5, 0, z0 + 11.4, L, 1.1, 'left'); put('kiln-door', hearth - 5.7, 0, z0 + 0.1, 0, 1.1, 'back'); put('bucket-slip', hearth - 2.2, 0, z0 + 11, 0.4, 0.95);
  // On the right clay, pots and tools.
  put('shelf-glazed', right, 5.6, z0, 0, 1, 'back'); put('shelf-raw', right, 9.2, z0, 0, 1, 'back'); put('tools', right, 13.8, z0, 0, 1, 'back'); put('bags', right + 1.6, 0, z0 + 1.8, -0.1, 1.15, 'back'); put('bucket-glaze', right - 2.9, 0, z0 + 2.2, 0.8, 1, 'back'); put('block', x1 - 1.9, 0, z0 + 6.2, -L, 1.1, 'right');
  // The wheel, where whoever sits at it has the light from the window, and stools at it and at the table.
  put('wheel', x1 - 6, 0, work.z + 2.6, -0.5, 1.15); put('stool', x1 - 7.8, 0, work.z + 6.3, 0.5, 1.05); put('stool', d0 + 3.4, 0, d3 + 1.9, 1.3, 1.05); put('bucket-slip', x1 - 1.6, 0, work.z + 5.4, 2, 0.8, 'right');
  put('window', x0, 9.2, mid + 1, L, 1.35, 'left'); put('apron', x0, 6, mid + 8, L, 1.15, 'left'); put('broom', x0 + 0.1, 0, mid + 11.6, L, 1.15, 'left'); put('window', x1, 9.2, mid + 1, -L, 1.35, 'right'); put('shelf-bare', x1, 5.8, mid - 7.5, -L, 1, 'right');
  put('door', -7, 0, z1 - 0.15, Math.PI, 1.15, 'front'); put('window', 4, 8.6, z1, Math.PI, 1.35, 'front'); put('shelf-raw', x1 - 7, 6.4, z1, Math.PI, 1, 'front'); put('bags', x1 - 7, 0, z1 - 1.8, Math.PI, 1.1, 'front');
  for (let y = 23; y < y1 - y0 - DUSK - 3; y += STOREY) for (const x of [hearth, right]) put('window', x, y, z0, 0, 1.35, 'back');      // the taller the tower, the more light it needs
  // On the low boards of the tower, more of it.
  rack.boards.forEach((x, i) => { const o = LOW[i % LOW.length]; for (const [name, dx, turn, size] of o) put(name, x + dx, BOARD, 0, turn, size); });
  FIGURES.forEach((name, i) => things.push({ statue: name, x: x1 - 0.85, y: y0 + 5.8, z: mid - 7.5 + (i - 2) * 1.75, turn: -L, size: 1.5, walls: ['right'] }));
  return { x0, x1, y0, y1, z0, z1, things, kiln: [hearth - 4.2, hearth + 4.2, y0, y0 + 10, z0, z0 + 9.4], fire: new THREE.Vector3(hearth + 1.4, y0 + 2.6, z0 + 9) };
}

// Something big with something drawn on it: `mark` changes diffuseColor by the place vMap, on a wall x to the right and y up from the floor. It is lost in the
// dark outside of the room: `u` has the edges of that.
function drawn(name, color, opts, u, mark = '') {
  const m = clay(color, { boil: 0, ...opts }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { compile(s, r); Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap; varying vec3 vRoom; uniform mat4 uHome;\nvoid main() {\nvMap = position; vRoom = (uHome * modelMatrix * vec4(position, 1.0)).xyz;'); swap(s, 'fragmentShader', '#include <fog_fragment>', `#include <fog_fragment>\n#ifdef USE_FOG\n{ vec2 o = max(uRoom.xz - vRoom.xz, vRoom.xz - uRoom.yw); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(smoothstep(0.0, ${(PAST - 1).toFixed(1)}, max(o.x, o.y)), smoothstep(uTop - ${DUSK.toFixed(1)}, uTop - 0.5, vRoom.y))); }\n#endif`); swap(s, 'fragmentShader', 'void main() {', 'varying vec3 vMap; varying vec3 vRoom; uniform vec4 uRoom; uniform float uTop;\nfloat band(float v, float step, float half_){ float w = fwidth(v), d = abs(mod(v, step) - 0.5 * step); return smoothstep(0.5 * step - half_ - w, 0.5 * step - half_ + 0.5 * w, d) * (1.0 - smoothstep(0.2, 0.5, w / step)); }\nfloat sHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }\nvoid main() {'); swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `{ ${mark} }\n#include <roughnessmap_fragment>`); };
  m.customProgramCacheKey = () => name; return m;
}

const specOf = (t) => (t.statue ? { kind: 'statue', name: t.statue, letter: '?', color: 7 } : { kind: 'prop', name: t.name });
// Have all of it made, before anyone comes to look.
export function furnish() { const rack = { x0: -5, x1: 5, y0: 0, y1: 0, z0: SIZE.z0, boards: [0, 0] }; for (const t of shopOf(rack, new THREE.Vector3()).things) shelf.get(specOf(t)); }

export class Shop {
  // changed() is called when something more has been put in it.
  constructor(changed) {
    this.changed = changed; this.g = new THREE.Group(); this.own = []; this.walls = new Map(); this.things = []; this.key = null;
    const u = this.u = { uRoom: { value: new THREE.Vector4() }, uTop: { value: 0 }, uHome: { value: new THREE.Matrix4() } };      // x0, x1, z0, z1, and the way back from where all of it has been moved to (passage.js)
    this.plaster = drawn('plaster', PLASTER, { scale: 0.9, prints: 0.5, detail: 1.6, shine: 0.1 }, u, `float low = 1.0 - smoothstep(${BOARDS.toFixed(2)} - 0.02, ${BOARDS.toFixed(2)} + 0.02, vMap.y); float seam = band(vMap.x, 1.3, 0.05); diffuseColor.rgb *= mix(1.0, 0.62 * (0.92 + 0.16 * sHash(vec2(floor(vMap.x / 1.3 + 0.5), 3.0))) * (1.0 - 0.45 * seam), low);`);
    this.stone = drawn('tiles', STONE, { scale: 1.2, prints: 0.6, shine: 0.25 }, u, `vec2 t = floor(vMap.xz / ${TILE.toFixed(2)} + 0.5); diffuseColor.rgb *= (0.88 + 0.22 * sHash(t)) * (1.0 - 0.4 * max(band(vMap.x, ${TILE.toFixed(2)}, 0.06), band(vMap.z, ${TILE.toFixed(2)}, 0.06)));`);
    this.wood = drawn('trim', WOOD, { scale: 1.6, prints: 0.6, shine: 0.3 }, u);
    this.fire = new THREE.PointLight(0xff8a3c, 0, 17, 1.4);      // it is always somewhere: the number of lamps never changes
  }
  // Around a tower and a table. It stays as it is when they are no bigger or smaller.
  fit(rack, work) {
    const room = shopOf(rack, work), key = [room.x0, room.x1, room.y0, room.y1].map((v) => v.toFixed(3)).join(); if (key === this.key) return; this.clear(); this.key = key; this.room = room;
    const { x0, x1, y0, y1, z0, z1 } = room; this.u.uRoom.value.set(x0, x1, z0, z1); this.u.uTop.value = y1; const w = x1 - x0, d = z1 - z0, h = y1 - y0, add = (into, geo, mat, casts = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = casts; into.add(m); this.own.push(m); return m; };
    add(this.g, new THREE.PlaneGeometry(w + 2 * PAST, d + 2 * PAST).rotateX(-Math.PI / 2), this.stone).position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
    for (const [name, n] of Object.entries(SIDES)) {
      const g = new THREE.Group(), long = (n[0] ? d : w) + 2 * PAST; g.position.set(n[0] > 0 ? x0 : n[0] < 0 ? x1 : (x0 + x1) / 2, y0, n[2] > 0 ? z0 : n[2] < 0 ? z1 : (z0 + z1) / 2); g.rotation.y = Math.atan2(n[0], n[2]); this.g.add(g); this.walls.set(name, g);
      add(g, new THREE.PlaneGeometry(long, h).translate(0, h / 2, 0), this.plaster); for (const [a, b, out] of [[0, 0.55, 0.22], [BOARDS - 0.12, BOARDS + 0.2, 0.26]]) add(g, lump(-long / 2, long / 2, a, b, -0.1, out, 0.08, { step: 0.4 }), this.wood);
    }
    for (const t of room.things) {
      const spec = specOf(t), put = (model) => { if (this.room !== room) return; const o = model.clone(); o.position.set(t.x, t.y, t.z); o.rotation.y = t.turn; o.scale.multiplyScalar(t.size); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); this.things.push([o, t.walls]); this.g.add(o); this.changed(); }, have = shelf.get(spec, put); if (have) put(have);
    }
    this.fire.position.copy(room.fire); this.changed();
  }
  // Leave out the walls that `eye` is behind. over: whether it looks at the slab on the table.
  face(eye, over = false) {
    const r = this.room; if (!r) return; const seen = { back: eye.z > r.z0, front: eye.z < r.z1, left: eye.x > r.x0, right: eye.x < r.x1 }; for (const [name, g] of this.walls) g.visible = seen[name]; for (const [o, walls] of this.things) o.visible = walls.every((w) => seen[w] ?? (!over || seen[w.slice(1, -1)]));
  }
  // The fire in the kiln, at a pose of the clock.
  burn(frame) { this.fire.intensity = 26 * (1 + 0.1 * Math.sin(frame * 1.9) + 0.07 * Math.sin(frame * 0.8 + 2)); }
  clear() { for (const m of this.own) m.geometry.dispose(); this.own = []; this.things = []; this.walls.clear(); this.g.clear(); this.key = this.room = null; }
}
