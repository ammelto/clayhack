// The sculptors' table, of planks, and what they have left lying on it. The level being played lies on it (slab.js), and behind that stands the tower (tower.js).
// Sizes and places are the map's: a square is 1 wide, and the slab's underside is on it.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import * as shelf from '../models/shelf.js';
import { BOTTOM } from './dig.js';

const TOOLS = [['table-loop-tool', 25, 27.2, 0.12, 3], ['table-water-bowl', 86.5, 4, 0.6, 2.2]];      // what lies on the table: which, where, how it is turned and how big
const NOISE = /* glsl */`
float tHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float tNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y) * 2.0 - 1.0; }
`;
const swap = (s, part, a, b) => { if (!s[part].includes(a)) throw new Error(`table: no ${a}`); s[part] = s[part].replace(a, b); };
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

// `wide` and `deep`: how big it is. changed() is called when something more has been put on it.
export function table(changed = () => {}, { wide = 300, deep = 200 } = {}) {
  const g = new THREE.Group(), top = new THREE.Mesh(new THREE.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2).translate(40, BOTTOM, 10), planks()); top.receiveShadow = true; g.add(top);
  for (const [name, x, z, turn, big] of TOOLS) { const put = (o) => { const t = o.clone(); t.name = name; t.position.set(x, BOTTOM, z); t.rotation.y = turn; t.scale.setScalar(big); t.traverse((q) => { q.castShadow = q.receiveShadow = true; }); g.add(t); changed(); }, o = shelf.get({ kind: 'prop', name }, put); if (o) put(o); }
  return g;
}
