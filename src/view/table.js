// The sculptors' table, of planks, and what they have left lying on it. The level being played lies on it (slab.js). It stands in their workshop (shop.js), and
// behind it, on the floor, stands the tower (rack.js). Sizes and places are the map's: a square is 1 wide, and the slab's underside is on the table.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { lump } from '../models/bodies/lump.js';
import * as shelf from '../models/shelf.js';
import { BOTTOM, EDGE } from './dig.js';

// How high the table is, and its edges. The slab lies well in from the back, where the sculptors can reach all of it from their stool, and there is room for
// another in front of it (journey.js).
export const TALL = 46, DESK = { x0: -22.5, x1: 101.5, z0: EDGE.z0 - 15, z1: EDGE.z1 + 44.4 };
const THICK = 4.5, LEG = 5.5, INSET = 3;
// What lies on the table: which, where, how it is turned and how big. Only the loop tool is where the second slab goes.
export const TOOLS = [['table-loop-tool', 25, 27.2, 0.12, 3], ['table-water-bowl', 91, 0, 0.6, 2.6], ['table-brush-jar', -12, -6, 0.4, 3], ['table-rolling-pin', -11.5, 30, 1.45, 3], ['table-lump', 92, 27, -0.3, 3], ['table-cutter', 91.5, 50, 0.5, 2.6]];
// On the map somebody has been at work since the last time (tower.js). What changes with each step of that: something else was taken up and put down, or is needed now. null: put away.
// A step is a room or so that is found, so there are never two of them close together, and nothing changes for whoever only shuts the map and opens it again. It goes by what is known of the level and by nothing else.
const CHUNK = 80, STEPS = [
  { 'table-loop-tool': [15, 27.6, -0.4, 3], 'table-scraps': [4.5, 27.4, 0.3, 3.2] }, { 'table-sponge': [63.5, 27.4, 0.5, 2.6] }, { 'class-tools': [74, 27.8, 0.25, 2.8] },
  { 'table-loop-tool': [66, -7, 0.1, 3], 'class-balls': [15, 28, 0.6, 2.4] }, { 'table-sponge': [6, -6.6, 1.9, 2.6], 'table-scraps': [63, 27.4, 2.2, 3.2] }, { 'class-tools': [13, -7, -0.2, 2.8], 'class-balls': null, 'table-loop-tool': [17, 27.4, 0.5, 3] },
];
export const MOST = STEPS.length, stepOf = (level) => { let n = 0; if (level) for (const k of level.squares) if (k) n++; return Math.min(MOST, Math.floor(n / CHUNK)); };
// All that lies there after so many steps, as in TOOLS.
export const leftAt = (step) => { const all = new Map(TOOLS.map(([name, ...at]) => [name, at])); for (const s of STEPS.slice(0, step)) for (const [name, at] of Object.entries(s)) if (at) all.set(name, at); else all.delete(name); return [...all].map(([name, at]) => [name, ...at]); };
export const NOISE = /* glsl */`
float tHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float tNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y) * 2.0 - 1.0; }
`;
export const swap = (s, part, a, b) => { if (!s[part].includes(a)) throw new Error(`table: no ${a}`); s[part] = s[part].replace(a, b); };
// Planks, 6.5 squares wide, with a dark joint between them, which fades when it gets too thin to draw. They are drawn on: one big sheet is enough.
function planks() {
  const m = clay(0x9a6a42, { scale: 1.6, prints: 0.6, shine: 0.4, boil: 0 }), compile = m.onBeforeCompile; m.color.multiplyScalar(0.75);
  m.onBeforeCompile = (s, r) => {
    compile(s, r); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap;\nvoid main() {\nvMap = position;'); swap(s, 'fragmentShader', 'void main() {', `varying vec3 vMap;${NOISE}\nvoid main() {\nfloat joint = 0.0, plain = 1.0 - smoothstep(0.05, 0.3, fwidth(vMap.z));`);
    swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `{ float z = vMap.z + 260.0, n = floor(z / 6.5), wide = fwidth(vMap.z), near = 1.0 - smoothstep(0.05, 0.3, wide); joint = smoothstep(3.14 - wide, 3.22 + 0.5 * wide, abs(mod(z, 6.5) - 3.25)) * (1.0 - 0.75 * smoothstep(0.2, 1.2, wide)); diffuseColor.rgb *= (0.9 + 0.2 * abs(sin(n * 12.9)) + 0.07 * near * sin(z * 11.0 + 3.0 * tNoise(vec2(vMap.x * 0.15 + n * 7.0, z * 0.4)))) * (1.0 - 0.62 * joint); }\n#include <roughnessmap_fragment>`);
    swap(s, 'fragmentShader', 'normal, clayH);', 'normal, clayH - 0.05 * joint * plain);');
  };
  m.customProgramCacheKey = () => 'planks'; return m;
}

// The floor of the workshop as it is seen in the game, over the edge of the table: far down and in the dark, but there.
function below() {
  const m = clay(0x6f6470, { scale: 0.3, prints: 0.6, shine: 0.2, boil: 0 }), compile = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    compile(s, r); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap;\nvoid main() {\nvMap = position;'); swap(s, 'fragmentShader', 'void main() {', 'varying vec3 vMap;\nvoid main() {');
    swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', '{ vec2 q = abs(mod(vMap.xz, 26.0) - 13.0); diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(12.3, 12.7, max(q.x, q.y)); }\n#include <roughnessmap_fragment>');
    swap(s, 'fragmentShader', '#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix(', 'fogFactor = min(fogFactor, 0.72);\n\tgl_FragColor.rgb = mix('));
  };
  m.customProgramCacheKey = () => 'below'; return m;
}

// changed() is called when something more has been put on it. floor: with the floor under it, for whoever does not have a whole workshop.
export function table(changed = () => {}, { floor = false } = {}) {
  const g = new THREE.Group(), wood = planks(), { x0, x1, z0, z1 } = DESK, under = BOTTOM - TALL, add = (...box) => { const m = new THREE.Mesh(lump(...box), wood); m.castShadow = m.receiveShadow = true; g.add(m); return m; }, coarse = { step: 1 };
  add(x0, x1, BOTTOM - THICK, BOTTOM, z0, z1, 0.9, { step: 1.6, flat: true });
  for (const x of [x0 + INSET, x1 - INSET - LEG]) { for (const z of [z0 + INSET, z1 - INSET - LEG]) add(x, x + LEG, under, BOTTOM - THICK + 0.3, z, z + LEG, 1, coarse); add(x + 1.2, x + LEG - 1.2, under + 9, under + 13, z0 + INSET + 2, z1 - INSET - 2, 0.8, coarse); add(x + 1.2, x + LEG - 1.2, BOTTOM - THICK - 5, BOTTOM - THICK + 0.3, z0 + INSET + 2, z1 - INSET - 2, 0.6, coarse); }
  for (const z of [z0 + INSET + 1.2, z1 - INSET - LEG + 1.2]) add(x0 + INSET + 2, x1 - INSET - 2, BOTTOM - THICK - 5, BOTTOM - THICK + 0.3, z, z + 3.1, 0.6, coarse);
  if (floor) { const f = new THREE.Mesh(new THREE.PlaneGeometry(500, 400).rotateX(-Math.PI / 2).translate(40, under, 10), below()); f.name = 'below'; g.add(f); }
  // Lay out what is there after so many steps. A model that is still being made goes where it belongs by then.
  const things = new Map(); let now = new Map(); const place = (name) => { const t = things.get(name), at = now.get(name); if (!t) return; t.visible = !!at; if (at) { const [x, z, turn, big] = at; t.position.set(x, BOTTOM, z); t.rotation.y = turn; t.scale.setScalar(big); } changed(); };
  g.userData.lay = (step) => {
    now = new Map(leftAt(step).map(([name, ...at]) => [name, at])); for (const name of things.keys()) place(name);
    for (const name of now.keys()) if (!things.has(name)) { things.set(name, null); const put = (o) => { const t = o.clone(); t.name = name; t.traverse((q) => { q.castShadow = q.receiveShadow = true; }); g.add(t); things.set(name, t); place(name); }, o = shelf.get({ kind: 'prop', name }, put); if (o) put(o); }
  };
  g.userData.lay(0); return g;
}
