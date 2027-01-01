// A room of the clay centre: painted block walls, a tiled floor, and whatever is put in it. The sculptors' workshop (shop.js), where the tower stands, is one, and
// so is the classroom of the title (classroom.js). A shed (shed.js) is one as well, of planks: a room says so with `built: 'planks'`. Sizes are those of the small slabs (tablet.js).
//
// It is built like a set for the stage: a wall is only there for whoever is on the inner side of it, with everything that belongs to it. So the camera can go
// anywhere without a wall ever coming between.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clay } from 'claymation/kit';
import { lump } from '../models/bodies/lump.js';
import * as shelf from '../models/shelf.js';
import { kept } from './keeps.js';
import { plaque, wipe } from './plaque.js';
import { BENCH, PLY, specOf } from './specs.js';
import { NOISE, swap } from './table.js';

export { BENCH, specOf };
export const SIDES = { back: [0, 0, 1], left: [1, 0, 0], right: [-1, 0, 0], front: [0, 0, -1] };      // the way each wall faces
const PART = 3.2;      // how wide and deep a board is at the most that a part of a finished piece stands on
const PAST = 12, DUSK = 12, BLOCK = [2.5, 1.25], TILE = 2.6, SKIRT = 0.7;      // PAST: how far the walls and the floor go on past the corners, where they are lost in the dark, as the walls are DUSK below their tops. BLOCK: how wide and high the blocks of the walls are
const PLANK = 1.8, BOARDS = 2.3, LEAKS = 3;      // how wide the planks of a shed are, in its walls and in its floor, and in how many places the rain may come in
const PAINT = 0xe6ddca, STONE = 0x8d8790, RUBBER = 0x5d6678, STEEL = 0x7f93ad, BOARD = 0xb98452, CANVAS = 0xeee0cb, WEATHERED = 0x8d7968, TRODDEN = 0x74655c;

// Something big with something drawn on it: `mark` changes diffuseColor by the place vMap, on a wall x to the right and y up from the floor. `bump` is how far it goes
// in there. It is lost in the dark outside of the room: `u` has the edges of that.
// more: what the mark needs to be said before it.
export function drawn(name, color, opts, u, mark = '', bump = '', more = '') {
  const m = clay(color, { boil: 0, ...opts }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { compile(s, r); Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap; varying vec3 vRoom; uniform mat4 uHome;\nvoid main() {\nvMap = position; vRoom = (uHome * modelMatrix * vec4(position, 1.0)).xyz;'); swap(s, 'fragmentShader', '#include <fog_fragment>', `#include <fog_fragment>\n#ifdef USE_FOG\n{ vec2 o = max(uRoom.xz - vRoom.xz, vRoom.xz - uRoom.yw); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, max(smoothstep(0.0, ${(PAST - 1).toFixed(1)}, max(o.x, o.y)), smoothstep(uTop - ${DUSK.toFixed(1)}, uTop - 0.5, vRoom.y))); }\n#endif`); swap(s, 'fragmentShader', 'void main() {', 'varying vec3 vMap; varying vec3 vRoom; uniform vec4 uRoom; uniform float uTop;\nfloat band(float v, float step, float half_){ float w = fwidth(v), d = abs(mod(v, step) - 0.5 * step); return smoothstep(0.5 * step - half_ - w, 0.5 * step - half_ + 0.5 * w, d) * (1.0 - smoothstep(0.2, 0.5, w / step)); }\nfloat sHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }\nfloat joint = 0.0;\n' + more + '\nvoid main() {'); swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `{ ${mark} }\n#include <roughnessmap_fragment>`); if (bump) swap(s, 'fragmentShader', 'normal, clayH);', `normal, clayH - ${bump} * joint);`); };
  m.customProgramCacheKey = () => `room-${name}`; return m;      // three.js takes two materials with the same key for the same one, and the table has planks too (table.js)
}
// The canvas that clay is worked on, with the marks of all that has been worked on it.
function canvas(u) {
  const m = clay(CANVAS, { scale: 1.4, prints: 0.35, detail: 0.6, shine: 0.1, boil: 0 }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { compile(s, r); Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap; uniform mat4 uHome;\nvoid main() {\nvMap = (uHome * modelMatrix * vec4(position, 1.0)).xyz;'); swap(s, 'fragmentShader', 'void main() {', `varying vec3 vMap;${NOISE}\nvoid main() {`); swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', '{ vec2 p = vMap.xz; float a = tNoise(p * 0.55) + 0.5 * tNoise(p * 1.7 + 9.0) + 0.22 * tNoise(p * vec2(7.0, 5.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.17, 0.09), 0.5 * smoothstep(0.5, 1.25, a)); }\n#include <roughnessmap_fragment>'); };
  m.customProgramCacheKey = () => 'canvas'; return m;
}
// What planks look like: `grain` is what the saw and the weather left along one, 0 to 1, with a knot here and there, and `damp` how wet it is at a place of the room where the rain comes in. uLeaks: [x, z, how wide to either side, how wet it is:
// 1 while it still rains in, and after that 0, when only the edge of the stain is left].
const WOOD = `${NOISE}
uniform vec4 uLeaks[${LEAKS}]; uniform float uGaps;
float grain(float across, float along, float own){ float line = smoothstep(0.1, 0.6, tNoise(vec2(across * 6.5 + own * 41.0, along * 0.32 + own * 17.0))); vec2 cell = vec2(0.0, floor(along / 7.0)), k = vec2(mix(-0.4, 0.4, sHash(cell + own * 31.0)), (cell.y + mix(0.25, 0.75, sHash(cell + own * 53.0))) * 7.0); float r = length(vec2(across - k.x, (along - k.y) * 0.55)) / 0.3, has = step(0.6, sHash(cell + own * 77.0)); return max(line * smoothstep(0.7, 1.6, mix(9.0, r, has)), has * (1.0 - smoothstep(0.35, 0.6, r)) + 0.7 * has * (smoothstep(0.75, 0.9, r) - smoothstep(0.9, 1.1, r))); }
vec2 damp(float d, float wide, float wet){ float e = d / wide; return vec2((1.0 - smoothstep(0.82, 1.0, e)) * wet, (smoothstep(0.84, 0.97, e) - smoothstep(0.97, 1.06, e)) * step(0.01, wide)); }`;
// A wall of them, side by side and upright, no two the same, with the day showing between some of them. And a floor of them, which has been walked on for a long time, with a wet place under each leak.
const WALL = `float n = floor(vMap.x / ${PLANK.toFixed(2)}), own = sHash(vec2(n, 3.0)), across = vMap.x - (n + 0.5) * ${PLANK.toFixed(2)}, g = grain(across, vMap.y, own), gap = band(vMap.x, ${PLANK.toFixed(2)}, 0.045); joint = max(gap, 0.3 * g);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.26, 0.23), 0.45 * sHash(vec2(n, 11.0))) * (0.78 + 0.4 * own) * (1.0 - 0.6 * gap) * (1.0 - 0.26 * g);
for (int i = 0; i < ${LEAKS}; i++) { vec4 l = uLeaks[i]; vec2 s = damp(abs(vRoom.x - l.x + 0.16 * sin(vRoom.y * 0.8 + l.x) + 0.22 * tNoise(vec2(vRoom.y * 0.7, l.x))), l.z * (0.65 + 0.035 * vRoom.y) * step(vRoom.z, 1.0) * step(l.y, 0.5), l.w); diffuseColor.rgb *= (1.0 - 0.58 * s.x) * (1.0 - 0.26 * s.y); }
float day = smoothstep(-0.05, 0.3, tNoise(vec2(vMap.y * 0.24, floor(vMap.x / ${PLANK.toFixed(2)} + 0.5) * 7.3))) * step(0.45, sHash(vec2(floor(vMap.x / ${PLANK.toFixed(2)} + 0.5), 7.0))); totalEmissiveRadiance += vec3(0.72, 0.84, 1.0) * band(vMap.x, ${PLANK.toFixed(2)}, 0.012) * day * uGaps;`;
const FLOOR = `float n = floor(vMap.x / ${BOARDS.toFixed(2)}), own = sHash(vec2(n, 5.0)), g = grain(vMap.x - (n + 0.5) * ${BOARDS.toFixed(2)}, vMap.z, own), gap = band(vMap.x, ${BOARDS.toFixed(2)}, 0.05); joint = max(gap, 0.3 * g); diffuseColor.rgb *= (0.82 + 0.3 * own) * (1.0 - 0.6 * gap) * (1.0 - 0.22 * g);
for (int i = 0; i < ${LEAKS}; i++) { vec4 l = uLeaks[i]; vec2 s = damp(length(vRoom.xz - l.xy) + 0.5 * tNoise(vRoom.xz * 0.9), 2.0 * l.z, l.w); diffuseColor.rgb *= (1.0 - 0.4 * s.x) * (1.0 - 0.14 * s.y); }`;
// The places after the class: [wall, floor, foot], and for the first two their colour, what is drawn on them, how far that goes in, and how they shine.
// tent: a striped cloth that hangs in folds, over grass. gallery: white, over parquet. museum: a dark wall over light panels, and a chequered floor. hall: large blocks of warm stone, and marble.
const LATER = {
  tent: [[0xf3e6cc, 'float w = fwidth(vMap.x) * 2.0, s = smoothstep(-w, w, sin(vMap.x * 1.745)), fold = 0.5 + 0.5 * sin(vMap.x * 3.49 + 0.5 * sin(vMap.y * 0.21 + vMap.x * 0.13)); joint = 1.0 - fold; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.085, 0.055), s) * (0.80 + 0.24 * fold);', '0.16', 0.05],
    [0x7f9a52, 'float a = tNoise(vMap.xz * 0.4), b = tNoise(vMap.xz * vec2(5.0, 3.1)), c = tNoise(vMap.xz * vec2(11.0, 17.0)); joint = 0.5 + 0.5 * b + 0.4 * c; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.24, 0.11), 0.45 * smoothstep(0.25, 0.9, a)) * (0.92 + 0.22 * b + 0.16 * c);', '0.07', 0.03], 0xd9c9a4],
  gallery: [[0xf2eee6, 'diffuseColor.rgb *= 0.985 + 0.03 * tNoise(vMap.xy * 0.35);', '', 0.12],
    [0xb98a58, 'vec2 c = floor(vMap.xz / 2.4), q = fract(vMap.xz / 2.4) * 2.4; float alt = mod(c.x + c.y, 2.0), a = mix(q.x, q.y, alt), n = floor(a / 0.6), own = sHash(c + n * 7.0); joint = max(band(a, 0.6, 0.02), max(band(vMap.x, 2.4, 0.02), band(vMap.z, 2.4, 0.02))); diffuseColor.rgb *= (0.84 + 0.28 * own) * (1.0 - 0.5 * joint) * (1.0 - 0.10 * smoothstep(0.0, 0.7, tNoise(mix(vMap.xz, vMap.zx, alt) * vec2(6.0, 0.5))));', '0.03', 0.45], 0xf2eee6],
  museum: [[0xffffff, 'float y = vMap.y, up = step(5.0, y), rail = smoothstep(0.34, 0.30, abs(y - 5.0)), x = mod(vMap.x, 3.6) - 1.8, e = max(abs(x) - 1.35, abs(y - 2.7) - 1.5), panel = (1.0 - up) * smoothstep(0.11, 0.05, abs(e)); joint = panel + 0.6 * smoothstep(0.05, 0.0, abs(abs(y - 5.0) - 0.32)); vec3 cream = vec3(0.78, 0.72, 0.60), deep = vec3(0.055, 0.17, 0.165) * (0.94 + 0.1 * smoothstep(0.2, 0.6, sin(vMap.x * 2.2) * sin(y * 2.2))); diffuseColor.rgb = mix(mix(cream, deep, up), cream * 1.08, rail) * (1.0 - 0.25 * joint);', '0.07', 0.2],
    [0xe8e0d2, 'vec2 t = floor(vMap.xz / 2.6); float dark = mod(t.x + t.y, 2.0), v = smoothstep(0.02, 0.0, abs(tNoise(vMap.xz * 0.9 + t * 3.0) - 0.1)); joint = max(band(vMap.x - 1.3, 2.6, 0.02), band(vMap.z - 1.3, 2.6, 0.02)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.10, 0.11), dark) * (1.0 - 0.3 * joint) + 0.05 * v;', '0.02', 0.6], 0xd8cfbc],
  hall: [[0xe6d3b0, 'float row = floor(vMap.y / 2.6), x = vMap.x + mod(row, 2.0) * 2.6, own = sHash(vec2(floor(x / 5.2), row)); joint = max(band(vMap.y, 2.6, 0.06), band(x, 5.2, 0.06)); diffuseColor.rgb *= (0.90 + 0.14 * own) * (1.0 - 0.3 * joint) * (1.0 + 0.05 * tNoise(vMap.xy * vec2(0.5, 1.9)));', '0.07', 0.15],
    [0xf0e6d6, 'vec2 p = vMap.xz / 5.2, q = abs(fract(p) - 0.5); float d = q.x + q.y, dark = 1.0 - smoothstep(0.29, 0.30, d), line = smoothstep(0.015, 0.005, abs(d - 0.34)), v = smoothstep(0.03, 0.0, abs(tNoise(vMap.xz * 0.6) - 0.05)); joint = line; diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(0.32, 0.09, 0.07), dark), vec3(0.50, 0.33, 0.12), line) - 0.06 * v;', '0.01', 0.7], 0xcdb894],
};
// The wood of a matchstick from very close by: its fibres, which run along it, whichever way it lies (the attribute `along`). much: how plain they are to see.
function split(name, color, shine, much) {
  const m = clay(color, { scale: 1.3, prints: 0.12, detail: 0.8, shine, boil: 0 }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    compile(s, r); swap(s, 'vertexShader', 'void main() {', 'attribute vec3 along; varying vec3 vMap, vAlong;\nvoid main() {\nvMap = position; vAlong = along;'); swap(s, 'fragmentShader', 'void main() {', `varying vec3 vMap, vAlong;${NOISE}\nfloat fibre = 0.0;\nvoid main() {`);
    swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `{ vec3 a = normalize(vAlong); float l = dot(vMap, a), c = dot(vMap - a * l, vec3(1.0, 0.83, 0.61)), w = fwidth(c), g = tNoise(vec2(c * 5.0, l * 0.22)) * (1.0 - smoothstep(0.1, 0.35, w * 5.0)), f = tNoise(vec2(c * 17.0 + 3.0, l * 0.5)) * (1.0 - smoothstep(0.1, 0.4, w * 17.0)); fibre = ${much.toFixed(2)} * (0.6 * smoothstep(0.0, 0.7, g) + 0.5 * smoothstep(0.1, 0.8, f)); diffuseColor.rgb *= 1.03 - 0.24 * fibre; }\n#include <roughnessmap_fragment>`); swap(s, 'fragmentShader', 'normal, clayH);', 'normal, clayH - 0.035 * fibre);');
  };
  m.customProgramCacheKey = () => `split-${name}`; return m;
}
const along = (geo, x, y, z = 0) => { const n = geo.attributes.position.count, a = new Float32Array(3 * n); for (let i = 0; i < n; i++) a.set([x, y, z], 3 * i); geo.setAttribute('along', new THREE.BufferAttribute(a, 3)); return geo; };
// These are the same in every room, so they are made once.
let stuff = null;
const materials = () => (stuff ||= { ply: clay(0xb39a7c, { scale: 1.2, prints: 0.4, shine: 0.25, boil: 0 }), steel: clay(STEEL, { scale: 2, prints: 0.4, shine: 0.6, boil: 0 }), board: clay(BOARD, { scale: 1.6, prints: 0.6, shine: 0.3, boil: 0 }), white: clay(0xf2eee4, { scale: 2, prints: 0.3, shine: 0.5, boil: 0 }), wire: clay(STEEL, { scale: 2, prints: 0, shine: 0.4, boil: 0 }), timber: clay(0x8a6443, { scale: 1.6, prints: 0.6, shine: 0.15, boil: 0 }), plank: clay(0xc2935c, { scale: 1.4, prints: 0.6, shine: 0.15, boil: 0 }), old: clay(0xa5815c, { scale: 1.4, prints: 0.6, shine: 0.1, boil: 0 }), enamel: clay(0x3f7f78, { scale: 2, prints: 0.3, shine: 0.6, boil: 0 }), bat: clay(0xc99a78, { scale: 3, prints: 0.7, shine: 0.1, boil: 0 }), cloth: clay(0x7d3f3a, { scale: 1.1, prints: 0.25, detail: 1.2, shine: 0.05, boil: 0 }), worn: clay(0x8f6b4a, { scale: 1.4, prints: 0.6, shine: 0.12, boil: 0 }), painted: split('painted', 0x5b93c4, 0.3, 0.45), coral: split('coral', 0xd59074, 0.3, 0.45), chalk: split('chalk', 0xf0ebe0, 0.3, 0.3), walnut: split('walnut', 0x6e4630, 0.45, 0.6), gilt: split('gilt', 0xd8a848, 0.8, 0.25), ash: clay(0xd8b98e, { scale: 1.4, prints: 0.5, shine: 0.2, boil: 0 }), oak: clay(0x74492f, { scale: 1.4, prints: 0.4, shine: 0.35, boil: 0 }), marble: clay(0xefe7da, { scale: 2, prints: 0.15, shine: 0.6, boil: 0 }), brass: clay(0xd8a848, { scale: 2, prints: 0.15, shine: 0.8, boil: 0 }), velvet: clay(0x8e2a34, { scale: 1.2, prints: 0.2, shine: 0.1, boil: 0 }), sea: clay(0x2f5d62, { scale: 1.2, prints: 0.25, shine: 0.1, boil: 0 }), sun: clay(0xf0bb48, { scale: 1.4, prints: 0.3, shine: 0.15, boil: 0 }), sky: clay(0x6fa9c6, { scale: 1.4, prints: 0.3, shine: 0.15, boil: 0 }), flag: clay(0xc8503c, { scale: 1.4, prints: 0.3, shine: 0.15, boil: 0 }), match: split('match', 0xeed5aa, 0.12, 1), lolly: split('lolly', 0xdcb07a, 0.14, 1), birch: split('birch', 0xecd6ac, 0.16, 0.8), tip: clay(0xb8402e, { scale: 2.4, prints: 0.1, detail: 1.4, shine: 0.1, boil: 0 }), burnt: clay(0x3a2f2c, { scale: 2.4, prints: 0.1, detail: 1.6, shine: 0.05, boil: 0 }), glue: clay(0xe2c382, { scale: 1.6, prints: 0.1, shine: 1, boil: 0 }), cord: clay(0x3a3034, { scale: 2, prints: 0, shine: 0.3, boil: 0 }), lit: new THREE.MeshBasicMaterial({ color: 0xfff0c0, fog: false }), tube: new THREE.MeshBasicMaterial({ color: 0xfffbea, fog: false }) });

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
  // What a finished piece stands on. A small one has one board. A larger one was made in parts, each on a board that one person can carry, and those are pushed together.
  board({ w, d }) { const nx = Math.ceil(w / PART), nz = Math.ceil(d / PART), x = w / nx, z = d / nz, out = []; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) out.push([lump(-w / 2 + i * x + (i && 0.012), -w / 2 + (i + 1) * x - (i < nx - 1 && 0.012), 0, PLY, -d / 2 + j * z + (j && 0.012), -d / 2 + (j + 1) * z - (j < nz - 1 && 0.012), 0.04, { step: 0.2, flat: true }), 'ply']); return out; },
  // Steel posts with boards on them, for what has to dry. boards: how high the top of each is.
  rack({ w, d, high, boards, post = 'steel', board = 'board' }) {
    const x = w / 2, z = d / 2, out = [], P = 0.15; for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([lump(a * x - P, a * x + P, 0, high, b * z - P, b * z + P, 0.07, S), post]);
    for (const y of boards) { out.push([lump(-x + P, x - P, y - 0.2, y, -z + 0.05, z - 0.05, 0.07, { step: 0.3, flat: true }), board]); for (const b of [-1, 1]) out.push([lump(-x, x, y - 0.42, y - 0.18, b * z - 0.1, b * z + 0.1, 0.06, S), post]); for (const a of [-1, 1]) out.push([lump(a * x - 0.1, a * x + 0.1, y - 0.42, y - 0.18, -z, z, 0.06, S), post]); }
    return out;
  },
  // What the heroes stand on at the title (classroom.js): the same thing for somebody eight millimetres high. It is glued together out of matchsticks, and a board is a lolly stick, so this is in the sizes of the title, where everything real is K times as big
  // as in the workshop (desk.js). Two matches make a post, side by side where one ends and the next begins. neat: how the class does it, with long straight sticks that have been painted.
  stand({ w, d, high, boards, neat, paint = 'painted' }) {
    const x = w / 2, z = d / 2, P = 0.19, T = 0.34, deep = z - P - 0.03, far = x + (w > 12 ? 0.8 : 0.3), out = [], off = (i) => 0.13 * Math.sin(i * 2.7 + 1), wood = neat ? paint : 'match'; let i = 0;
    // Glue has run out of each joint, and no two drops of it are alike.
    const glue = (px, py, pz, r = 0.2) => { if (neat) return; const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position, own = out.length; for (let n = 0; n < p.count; n++) { const a = Math.atan2(p.getY(n), p.getX(n)), q = r * (1 + 0.2 * Math.sin(2 * a + own) + 0.12 * Math.sin(3 * a + 2 * own)); p.setXYZ(n, px + p.getX(n) * q, py + p.getY(n) * q * 1.15 - 0.2 * r * (1 - p.getY(n)), pz + p.getZ(n) * r * 0.42); } g.computeVertexNormals(); out.push([g, 'glue']); };
    const head = (px, py, pz, burnt) => out.push([new THREE.SphereGeometry(1, 18, 12).scale(0.27, 0.42, 0.27).translate(px, py, pz), burnt ? 'burnt' : 'tip']);
    const upright = (px, y0, y1, pz, lit) => { out.push([along(lump(px - P, px + P, y0, y1, pz - P, pz + P, 0.05, S), 0, 1), wood]); if (lit !== undefined) head(px, y1 + 0.18, pz, lit); };
    for (const a of [-1, 1]) for (const b of [-1, 1]) { if (neat) { upright(a * x, 0, high, b * z); continue; } for (let y = 0, n = 0; y < high - 0.5; n++) { const to = Math.min(high + 1.4 * off(i), y + 9.3 + off(i + 2)), px = a * (x + (n % 2) * 2 * P); upright(px, y, to, b * z, i++ % 3 === 1); if (to < high - 0.5) { glue(a * (x + P), to - 1.5, b * (z + P), 0.19); glue(a * (x + P), to - 0.5, b * (z + P), 0.13); y = to - 2.1; } else break; } }
    // A lolly stick, round at both ends, and the matches it lies on.
    for (const y of boards) {
      const g = lump(-far + off(i), far + off(i + 3), y - T, y, -deep, deep, 0.07, { step: 0.16, flat: true }), p = g.attributes.position, mid = (off(i) + off(i + 3)) / 2, half = far + (off(i + 3) - off(i)) / 2; for (let n = 0; n < p.count; n++) { const over = (Math.abs(p.getX(n) - mid) - (half - deep)) / deep; if (over > 0) p.setZ(n, p.getZ(n) * Math.sqrt(Math.max(0.0009, 1 - Math.min(1, over) ** 2))); } g.computeVertexNormals(); out.push([along(g, 1, 0), neat ? 'birch' : 'lolly']); i++;
      for (const a of [-1, 1]) out.push([along(lump(a * x - P, a * x + P, y - T - 2 * P, y - T + 0.01, -z + P, z - P, 0.05, S), 0, 0, 1), wood]);
      for (const b of [-1, 1]) { const cut = (i++ % 2 ? 1 : -1) * (x - 5.4), rail = (x0, x1) => out.push([along(lump(x0, x1, y - 2 * P - 0.03, y - 0.03, b * (z - 0.1) - P, b * (z - 0.1) + P, 0.05, S), 1, 0), wood]); if (neat) rail(-x + P, x - P); else { rail(-x + P, cut - 0.02); rail(cut + 0.02, x - P); glue(cut, y - 0.2, b * (z + 0.07), 0.13); for (const a of [-1, 1]) glue(a * (x - P), y - 0.26, b * (z + 0.13), 0.15); } }
    }
    const [lo, hi] = [boards[0], boards.at(-1) - 0.4], long = Math.hypot(w, hi - lo), lean = Math.atan2(hi - lo, w); for (const [x0, x1, dz] of neat ? [[-long / 2, long / 2, 0]] : [[-long / 2, 1.2, 0], [-1.2, long / 2, 2 * P]]) out.push([along(lump(x0, x1, -P, P, -P, P, 0.05, S).rotateZ(lean).translate(0, (lo + hi) / 2, -z - 2 * P - dz), Math.cos(lean), Math.sin(lean)), wood]); return out;
  },
  // A light that hangs from the ceiling, w long. Nobody ever sees the ceiling.
  lamp({ w }) { const x = w / 2, out = [[lump(-x, x, 0.1, 0.42, -0.42, 0.42, 0.1, S), 'white'], ...[-0.2, 0.2].map((z) => [lump(-x + 0.2, x - 0.2, -0.08, 0.14, z - 0.1, z + 0.1, 0.09, S), 'tube'])]; for (const a of [-1, 1]) out.push([lump(a * (x - 0.6) - 0.04, a * (x - 0.6) + 0.04, 0.4, 24, -0.04, 0.04, 0.03, { step: 6 }), 'wire']); return out; },

  // What a figure stands on, on a shelf: a bat of clay, patted flat.
  foot({ r, high }) { const k = 0.045, g = new THREE.LatheGeometry([[0, 0], [r - k, 0], [r, k], [r - 0.01, high - k], [r - k, high], [0, high]].map(([x, y]) => new THREE.Vector2(x, y)), 28), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), q = 1 + 0.018 * Math.sin(a * 3 + 1) + 0.012 * Math.sin(a * 5); p.setX(i, p.getX(i) * q); p.setZ(i, p.getZ(i) * q); } g.computeVertexNormals(); return [[g, 'bat']]; },

  // ---- of a shed ----
  // Shelves knocked together out of what there was: posts that were never cut to one length, two planks to a board, no two of them alike, and a batten across the back so that it does not lean.
  planks({ w, d, high, boards }) {
    const x = w / 2, z = d / 2, out = [], P = 0.19, off = (i) => 0.13 * Math.sin(i * 2.7 + 1); let i = 0; for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([lump(a * x - P, a * x + P, 0, high + 1.6 * off(i++), b * z - P, b * z + P, 0.06, S), 'timber']);
    for (const y of boards) { for (const [z0, z1] of [[-z + 0.06, -0.06], [0.03, z - 0.06]]) { const [a, b] = [off(i), off(i + 3)]; out.push([lump(-x - 0.14 + a, x + 0.14 + b, y - 0.24, y, z0, z1, 0.06, { step: 0.3, flat: true }), i++ % 3 ? 'plank' : 'old']); } for (const a of [-1, 1]) out.push([lump(a * x - 0.13, a * x + 0.13, y - 0.5, y - 0.22, -z + 0.1, z - 0.1, 0.05, S), 'timber']); }
    const [lo, hi] = [boards[0], boards.at(-1) - 0.3], long = Math.hypot(w, hi - lo); out.push([lump(-long / 2, long / 2, -0.2, 0.2, -0.07, 0.07, 0.05, S).rotateZ(Math.atan2(hi - lo, w)).translate(0, (lo + hi) / 2, -z - 0.24), 'old']); return out;
  },
  // A crate that fruit came in, which stands on its open side. Whatever is being worked on stands on it.
  // The end of a wall between two rooms, as one sees it from before both of them.
  pier({ w, d, high, of }) { return [[lump(-w / 2, w / 2, 0, high, -d / 2, d / 2, 0.06, { step: 0.5, flat: true }), of]]; },
  crate({ w, d, high }) {
    const x = w / 2, z = d / 2, out = [], T = 0.1, rows = Math.round(high / 0.95); for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([lump(a * (x - 0.3) - 0.17, a * (x - 0.3) + 0.17, 0, high - 0.16, b * (z - 0.3) - 0.17, b * (z - 0.3) + 0.17, 0.05, S), 'timber']);
    for (let i = 0; i < rows; i++) { const y0 = 0.06 + (i * (high - 0.2)) / rows, y1 = y0 + (high - 0.2) / rows - 0.16, mat = i % 2 ? 'old' : 'plank'; for (const s of [-1, 1]) out.push([lump(-x, x, y0, y1, s * (z - 0.08) - T, s * (z - 0.08) + T, 0.05, S), mat], [lump(s * (x - 0.08) - T, s * (x - 0.08) + T, y0, y1, -z + 0.14, z - 0.14, 0.05, S), mat]); }
    for (let i = 0; i < 3; i++) out.push([lump(-x - 0.05, x + 0.05, high - 0.18, high, -z + (i * d) / 3 + 0.02, -z + ((i + 1) * d) / 3 - 0.04, 0.05, { step: 0.3, flat: true }), i === 1 ? 'old' : 'plank']); return out;
  },
  // The largest table there is in a shed: boards across two planks on edge, on as many crates as it takes.
  // top: another wood for what one works on.
  trestle({ w, d, top }) {
    const x = w / 2, z = d / 2, out = [], n = Math.max(3, Math.round(d / 1.5)), crates = Math.max(2, Math.round(w / 8)), long = Math.min(3, d - 0.8); for (let i = 0; i < n; i++) { const off = 0.11 * Math.sin(i * 2.7 + 1); out.push([lump(-x + 0.13 + off, x - 0.13 + off, BENCH - 0.24, BENCH, -z + (i * d) / n + 0.02, -z + ((i + 1) * d) / n - 0.03, 0.06, { step: 0.4, flat: true }), top || (i % 3 ? 'plank' : 'old')]); }
    const rows = d > 9 ? [-z + long / 2 + 0.4, z - long / 2 - 0.4] : [0]; for (const at of rows) { for (const s of [-1, 1]) out.push([lump(-x + 0.5, x - 0.5, BENCH - 0.62, BENCH - 0.22, at + s * long * 0.3 - 0.11, at + s * long * 0.3 + 0.11, 0.06, S), 'timber']); for (let i = 0; i < crates; i++) for (const [geo, of] of FURNITURE.crate({ w: 2.8, d: long, high: BENCH - 0.6 })) out.push([geo.translate(-x + 2 + (i * (w - 4)) / (crates - 1), 0, at), of]); }
    return out;
  },
  // A bench to work at, at last: a top as thick as a hand, on legs that do not give, with a board below for what is heavy. boards: how high the lower one is, and the top.
  bench({ w, d, boards: [low, high], top }) {
    const x = w / 2, z = d / 2, out = [], L = 0.24; for (const a of [-1, 1]) for (const b of [-1, 1]) out.push([lump(a * (x - 0.42) - L, a * (x - 0.42) + L, 0, high - 0.3, b * (z - 0.36) - L, b * (z - 0.36) + L, 0.07, S), 'timber']);
    for (let i = 0; i < 2; i++) out.push([lump(-x, x, high - 0.36, high, -z + i * z + 0.02, -z + (i + 1) * z - 0.02, 0.08, { step: 0.3, flat: true }), top || (i ? 'plank' : 'old')]); for (const b of [-1, 1]) out.push([lump(-x + 0.5, x - 0.5, high - 0.86, high - 0.34, b * (z - 0.36) - 0.1, b * (z - 0.36) + 0.1, 0.05, S), 'old']);
    for (const a of [-1, 1]) out.push([lump(a * (x - 0.42) - 0.1, a * (x - 0.42) + 0.1, low - 0.42, low - 0.18, -z + 0.4, z - 0.4, 0.05, S), 'timber']); out.push([lump(-x + 0.3, x - 0.3, low - 0.2, low, -z + 0.62, z - 0.62, 0.06, { step: 0.3, flat: true }), 'plank']); return out;
  },
  // The same one with a cloth over it, which hangs down at the front, and is heavier where it folds.
  draped({ w, d, boards: [low, high] }) {
    const x = w / 2 - 0.3, out = FURNITURE.bench({ w, d, boards: [low, high - 0.05] }), g = lump(-x, x, high - 1.25, high, d / 2 - 0.01, d / 2 + 0.07, 0.03, { step: 0.14 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const down = (high - p.getY(i)) / 1.25; p.setZ(i, p.getZ(i) + down * (0.06 + 0.07 * Math.sin(p.getX(i) * 4.1) + 0.03 * Math.sin(p.getX(i) * 9.3 + 1))); p.setY(i, p.getY(i) + 0.05 * down * Math.sin(p.getX(i) * 2.3)); } g.computeVertexNormals();
    out.push([g, 'cloth'], [lump(-x, x, high - 0.06, high, -d / 2 + 0.1, d / 2 + 0.05, 0.025, { step: 0.3, flat: true }), 'cloth']); return out;
  },
  // What a class shows its best work on: a box, painted white, on a foot that one does not see.
  plinth({ w, d, high }) { const x = w / 2, z = d / 2; return [[lump(-x + 0.15, x - 0.15, 0, 0.3, -z + 0.15, z - 0.15, 0.04, S), 'steel'], [lump(-x, x, 0.28, high, -z, z, 0.07, { step: 0.3, flat: true }), 'white']]; },
  // ---- of the places after the class ----
  // The same for somebody who is known by now: marble, with an edge at the top and at the foot.
  podium({ w, d, high }) { const x = w / 2, z = d / 2; return [[lump(-x, x, 0, 0.5, -z, z, 0.06, S), 'marble'], [lump(-x + 0.14, x - 0.14, 0.45, high - 0.3, -z + 0.14, z - 0.14, 0.05, { step: 0.3, flat: true }), 'marble'], [lump(-x, x, high - 0.34, high, -z, z, 0.08, { step: 0.3, flat: true }), 'marble']]; },
  // Two brass posts and a rope between them, which keeps everybody at a distance, and is lower than what there is to see.
  rope({ w }) { const x = w / 2, post = (s) => new THREE.LatheGeometry([[0, 0], [0.42, 0], [0.42, 0.1], [0.12, 0.2], [0.08, 0.4], [0.08, 2.7], [0.16, 2.8], [0.17, 2.95], [0.09, 3.08], [0, 3.1]].map(([r, y]) => new THREE.Vector2(r, y)), 20).translate(s * x, 0, 0), line = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return new THREE.Vector3(u * x, 2.1 + 0.55 * u * u, 0); })); return [[post(-1), 'brass'], [post(1), 'brass'], [new THREE.TubeGeometry(line, 40, 0.09, 10), 'velvet']]; },
  // A column that goes up out of the picture, with its foot.
  column({ r, high }) { const p = [[0, 0], [1.45, 0], [1.45, 0.5], [1.3, 0.62], [1.36, 0.85], [1.2, 1.05], [1.02, 1.2], [1, 1.6], [0.86, high]], g = new THREE.LatheGeometry(p.map(([q, y]) => new THREE.Vector2(q * r, y)), 72), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), q = y > 1.3 ? 1 - 0.035 * (0.5 + 0.5 * Math.cos(18 * Math.atan2(a.getZ(i), a.getX(i)))) : 1; a.setX(i, a.getX(i) * q); a.setZ(i, a.getZ(i) * q); } g.computeVertexNormals(); return [[g, 'marble']]; },
  // A cloth that hangs from a rod, with its middle at y = 0. What it says is a card of its own.
  banner({ w, h, of }) { const g = lump(-w / 2, w / 2, -h / 2, h / 2, 0.12, 0.2, 0.03, { step: 0.25 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const down = 0.5 - p.getY(i) / h; p.setZ(i, p.getZ(i) + 0.05 * down * Math.sin(p.getX(i) * 2.6 + 1)); } g.computeVertexNormals(); return [[g, of], [lump(-w / 2 - 0.25, w / 2 + 0.25, h / 2 - 0.06, h / 2 + 0.08, 0.08, 0.22, 0.05, S), 'brass']]; },
  // Flags on a line, w long, which hangs through by `sag`. Its ends are at y = 0.
  bunting({ w, sag }) { const n = Math.round(w / 1.15), at = (u) => -sag * (1 - u * u), out = Array.from({ length: n }, (_, i) => { const u = ((i + 0.5) / n) * 2 - 1; return [new THREE.CylinderGeometry(0.56, 0.56, 0.07, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(0.9, 1, 1).translate((u * w) / 2, at(u) - 0.3, 0.1), ['flag', 'sun', 'sky'][i % 3]]; }); return [...out, [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(((i / 4 - 1) * w) / 2, at(i / 4 - 1), 0.1))), 40, 0.04, 6), 'cord']]; },
  // Lights on a line, for when it gets dark.
  festoon({ w, sag }) { const n = Math.round(w / 1.7), at = (u) => -sag * (1 - u * u), us = Array.from({ length: n }, (_, i) => ((i + 0.5) / n) * 2 - 1); return [...us.map((u) => [new THREE.SphereGeometry(0.17, 14, 10).scale(1, 1.25, 1).translate((u * w) / 2, at(u) - 0.36, 0), 'lit']), ...us.map((u) => [new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10).translate((u * w) / 2, at(u) - 0.1, 0), 'cord']), [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(((i / 4 - 1) * w) / 2, at(i / 4 - 1), 0))), 40, 0.035, 6).toNonIndexed(), 'wire']]; },
  // Small lamps on a rail, each turned to the wall.
  track({ w }) { const n = Math.max(2, Math.round(w / 2.6)), out = [[lump(-w / 2, w / 2, 0, 0.14, -0.08, 0.08, 0.04, S), 'wire']]; for (const a of [-1, 1]) out.push([lump(a * (w / 2 - 0.6) - 0.03, a * (w / 2 - 0.6) + 0.03, 0.1, 16, -0.03, 0.03, 0.02, { step: 6 }), 'wire']); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * w; out.push([new THREE.CylinderGeometry(0.17, 0.24, 0.62, 18).rotateX(0.7).translate(x, -0.3, -0.18), 'cord'], [new THREE.CircleGeometry(0.19, 18).rotateX(Math.PI / 2 + 0.7).translate(x, -0.55, -0.39), 'lit']); } return out; },
  // One bulb, on its cord, and later a shade over it. Nobody ever sees what it hangs from.
  bulb({ shade }) { const at = (list) => new THREE.LatheGeometry(list.map(([r, y]) => new THREE.Vector2(r, y)), 32); return [[at(new THREE.SplineCurve([[0, -0.52], [0.24, -0.47], [0.42, -0.28], [0.46, -0.05], [0.36, 0.2], [0.2, 0.4], [0.17, 0.52]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(28).map((p) => [Math.max(0, p.x), p.y])), 'lit'], [at([[0.2, 0.46], [0.24, 0.52], [0.24, 0.9], [0.13, 1.02], [0, 1.02]]), 'cord'], [lump(-0.045, 0.045, 0.98, 20, -0.045, 0.045, 0.035, { step: 6 }), 'cord'], ...(shade ? [[at([[1.3, -0.02], [1.34, 0.04], [0.62, 0.66], [0.26, 0.92], [0.2, 0.9], [0.24, 0.84], [0.55, 0.6], [1.3, -0.02]]), 'enamel']] : [])]; },
};
const SHADES = new Set(['tube', 'wire', 'cord', 'lit', 'enamel']);      // what throws no shadow
// Have all of it made, before anyone comes to look.
export function prepare(room) { for (const t of room.things) if (!t.make && !t.sign && !t.kept) shelf.get(t.spec || specOf(t)); }

export class Room {
  // changed() is called when something more has been put in it.
  constructor(changed) {
    this.changed = changed; this.g = new THREE.Group(); this.own = []; this.walls = new Map(); this.things = []; this.room = null; this.missing = 0;      // missing: how many things are still being sculpted
    const u = this.u = { uRoom: { value: new THREE.Vector4() }, uTop: { value: 0 }, uHome: { value: new THREE.Matrix4() }, uLeaks: { value: Array.from({ length: LEAKS }, () => new THREE.Vector4()) }, uGaps: { value: 0 } }, [bw, bh] = BLOCK.map((v) => v.toFixed(2));      // x0, x1, z0, z1, and the way back from where all of it has been moved to (passage.js)
    this.plaster = drawn('blocks', PAINT, { scale: 1.1, prints: 0.35, detail: 1.3, shine: 0.25 }, u, `float row = floor(vMap.y / ${bh}), x = vMap.x + mod(row, 2.0) * 0.5 * ${bw}; joint = max(band(vMap.y, ${bh}, 0.045), band(x, ${bw}, 0.045)); diffuseColor.rgb *= (0.955 + 0.06 * sHash(vec2(floor(x / ${bw}), row))) * (1.0 - 0.2 * joint);`, '0.05');
    this.stone = drawn('tiles', STONE, { scale: 1.2, prints: 0.6, shine: 0.25 }, u, `vec2 t = floor(vMap.xz / ${TILE.toFixed(2)} + 0.5); diffuseColor.rgb *= (0.88 + 0.22 * sHash(t)) * (1.0 - 0.4 * max(band(vMap.x, ${TILE.toFixed(2)}, 0.06), band(vMap.z, ${TILE.toFixed(2)}, 0.06)));`);
    this.canvas = canvas(u); this.rubber = drawn('trim', RUBBER, { scale: 1.6, prints: 0.6, shine: 0.3 }, u);
  }
  // What the walls, the floor and the foot of the walls are made of: { wall, floor, foot }. Nothing of any place but the class is made before there is one.
  stuff(built) {
    if (LATER[built]) { const [wall, floor, foot] = LATER[built], { u } = this, of = (kind, [color, mark, bump, shine, prints = 0.3]) => drawn(`${built}-${kind}`, color, { scale: 1.1, prints, detail: 1, shine }, u, mark, bump, NOISE); return ((this.later ||= {})[built] ||= { wall: of('wall', wall), floor: of('floor', floor), foot: drawn(`${built}-foot`, foot, { scale: 1.6, prints: 0.3, shine: 0.25 }, u) }); }
    if (built !== 'planks') return { wall: this.plaster, floor: this.stone, foot: this.rubber }; const { u } = this;
    return (this.wood ||= { wall: drawn('planks', WEATHERED, { scale: 1.1, prints: 0.45, detail: 1.1, shine: 0.1 }, u, WALL, '0.07', WOOD), floor: drawn('boards', TRODDEN, { scale: 1.2, prints: 0.5, shine: 0.15 }, u, FLOOR, '0.05', WOOD), foot: drawn('sill', 0x6f5038, { scale: 1.6, prints: 0.6, shine: 0.1 }, u) });
  }
  // ends: how far its back goes on past the corners, to the left and to the right, if another room is next to it (store.js). built: 'planks' for a shed; leaks: where the rain comes in there, [x, z, how wide to either side, how wet] (WOOD), and gaps: how much of the day shows between its planks.
  // room: { x0, x1, y0, y1, z0, z1, things, built, leaks, gaps }. Each thing is a model (name, creature, object, statue or sym), a piece of FURNITURE (make) or a card with words on it (sign: lines, w, h, paper; bare: they are cut into what is behind, or with an ink, painted on it), or a finished piece (kept: which one, keeps.js), and has x, y, z,
  // turn, size, and the walls it goes with. bare: there is no floor and there are no walls, only the things. placed(o, t) is called with each as it is put in.
  raise(room, placed = () => {}) {
    this.clear(); this.room = room; const { x0, x1, y0, y1, z0, z1 } = room; this.u.uRoom.value.set(x0, x1, z0, z1); this.u.uTop.value = y1; this.u.uLeaks.value.forEach((l, i) => l.set(...(room.leaks?.[i] || [0, 0, 0, 0]))); this.u.uGaps.value = room.gaps ?? 0; const [endL, endR] = room.ends || [PAST, PAST], w = x1 - x0, d = z1 - z0, h = y1 - y0, M = materials(), of = this.stuff(room.built), add = (into, geo, mat, casts = false) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = casts; into.add(m); this.own.push(m); return m; };
    if (!room.bare) add(this.g, new THREE.PlaneGeometry(w + endL + endR, d + 2 * PAST).rotateX(-Math.PI / 2).translate((endR - endL) / 2, 0, 0), of.floor).position.set((x0 + x1) / 2, y0, (z0 + z1) / 2);
    if (!room.bare) for (const [name, n] of Object.entries(SIDES)) {
      const g = new THREE.Group(), back = name === 'back', lo = -(n[0] ? d : w) / 2 - (back ? endL : PAST), hi = (n[0] ? d : w) / 2 + (back ? endR : PAST); g.position.set(n[0] > 0 ? x0 : n[0] < 0 ? x1 : (x0 + x1) / 2, y0, n[2] > 0 ? z0 : n[2] < 0 ? z1 : (z0 + z1) / 2); g.rotation.y = Math.atan2(n[0], n[2]); this.g.add(g); this.walls.set(name, g);
      add(g, new THREE.PlaneGeometry(hi - lo, h).translate((lo + hi) / 2, h / 2, 0), of.wall); add(g, lump(lo, hi, 0, SKIRT, -0.1, 0.16, 0.08, { step: 0.4 }), of.foot);
    }
    for (const t of room.things) {
      const put = (o) => { o.position.set(t.x, t.y, t.z); o.rotation.y = t.turn || 0; o.scale.multiplyScalar(t.size ?? 1); this.things.push([o, t.walls || [], t]); this.g.add(o); placed(o, t); this.changed(); };
      if (t.make) { const g = new THREE.Group(), of = new Map(); for (const it of FURNITURE[t.make](t)) of.set(it[1], [...(of.get(it[1]) || []), it]); for (const [mat, l] of of) { add(g, l.length > 1 ? mergeGeometries(l.map(([geo]) => geo)) : l[0][0], mat === 'canvas' ? this.canvas : M[mat], !SHADES.has(mat)); if (l.length > 1) for (const [geo] of l) geo.dispose(); } put(g); continue; }
      if (t.sign) { const p = plaque(t.sign, t.w, t.h, { paper: t.bare ? null : t.paper || '#f7f1e0', size: t.big || 0.42, align: 'center', middle: true, fine: 150, ...(t.ink && { ink: t.ink, rim: t.ink, bold: true }) }), g = new THREE.Group(); p.rotation.set(t.lean || 0, 0, t.tilt || 0); g.add(p); put(g); continue; }
      if (t.kept) { this.missing++; kept(t.kept).then((o) => { if (this.room !== room) return; this.missing--; if (o) { o.castShadow = o.receiveShadow = true; put(o); } else this.changed(); }); continue; }
      const come = (model, late) => { if (this.room !== room) return; if (late) this.missing--; const o = model.clone(); o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); put(o); }, now = shelf.get(t.spec || specOf(t), (model) => come(model, true)); if (now) come(now); else this.missing++;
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
  clear() { wipe(this.g); for (const m of this.own) m.geometry.dispose(); this.own = []; this.things = []; this.walls.clear(); this.g.clear(); this.room = null; this.missing = 0; }
}
