// Lava, water and cloud that move. Squares of one liquid join into one surface: everything here goes by where on the map a point is,
// so there are no seams. It moves in steps, twelve times a second, like everything else on the set.
// The basin of a fountain is the exception: it stands alone, and goes by where in the fountain a point is.
import { PERIOD, TONGUES } from '../models/bodies/spout.js';

export const flow = { time: { value: 0 }, glow: { value: 1 } };

// How high the surface is, w being the place on the map. Lava also has bubbles that swell and burst.
const SURFACE = /* glsl */`
uniform float uFlow; uniform float uGlowing; varying vec3 vFlow;
float flowHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float flowBubble(vec2 w){
  float h = 0.0; vec2 cell = floor(w * 0.9);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    vec2 c = cell + vec2(float(i), float(j)); float a = flowHash(c); float t = fract(uFlow * (0.16 + 0.12 * a) + a * 7.0);
    vec2 at = (c + 0.25 + 0.5 * vec2(flowHash(c + 3.1), flowHash(c + 8.7))) / 0.9; float r = 0.2 * smoothstep(0.35, 0.92, t) * step(t, 0.95), d = length(w - at);
    if (r > 0.02 && d < r) h = max(h, sqrt(r * r - d * d) * 0.75);
  }
  return h;
}
float flowSwell(vec2 w){ return 0.5 * sin(w.x * 1.7 + uFlow * 1.1) * cos(w.y * 1.4 - uFlow * 0.8) + 0.3 * sin(w.x * 3.1 - w.y * 2.3 + uFlow * 1.7); }
`;
// Where a drop of a fountain comes down, the water stands up in a lip, which goes out as a ring and sinks as the next ones land.
const gl = (v) => v.toFixed(4), RINGS = /* glsl */`
float flowRing(vec2 w, vec2 at, float ahead){
  float d = length(w - at), first = fract(uFlow / ${gl(PERIOD)} + ahead + 0.001), h = 0.0;
  for (int i = 0; i < 2; i++) { float t = (first + float(i)) * 0.5, off = (d - 0.018 - 0.105 * t) / (0.011 + 0.007 * t); h = max(h, exp(-off * off) * (1.0 - t) * (1.0 - t)); }
  return h;
}
float flowRings(vec2 w){ float h = 0.0; ${TONGUES.map((r) => `h = max(h, flowRing(w, vec2(${gl(r.x)}, ${gl(r.z)}), ${gl(r.ahead)}));`).join(' ')} return h * (1.0 - smoothstep(0.29, 0.325, length(w))); }
`;
const HEIGHT = { lava: 'flowSwell(w.xz * 0.8) * 0.03 + flowBubble(w.xz)', water: 'flowSwell(w.xz) * 0.035', lavawall: 'flowSwell(w.xz + w.y) * 0.05', waterwall: 'flowSwell(w.xz + w.y) * 0.06', air: 'flowSwell(w.xz) * 0.05', cloud: 'flowSwell(w.xz * 0.7) * 0.07', basin: 'flowRings(w.xz) * 0.016' };
const LAVA = /* glsl */`
{ vec3 p = vec3(vFlow.xz, vFlow.y * 1.4); float t = uFlow;
  vec2 warp = vec2(clayNoise(vec3(p.xy * 1.1 + p.z, t * 0.10)), clayNoise(vec3(p.xy * 1.1 + 9.0, t * 0.10 + 5.0)));
  float n = clayNoise(vec3(p.xy * 1.35 + warp * 1.1 + vec2(t * 0.10, t * 0.06), t * 0.09 + p.z)), m = clayNoise(vec3(p.xy * 3.4 - warp * 0.8 - vec2(t * 0.05, -t * 0.08), t * 0.13));
  float k = n + 0.25 * m, skin = smoothstep(-0.08, 0.16, k), vein = 1.0 - smoothstep(0.0, 0.10, abs(k + 0.10)), heat = 1.0 - skin;
  vec3 hot = mix(vec3(1.0, 0.30, 0.02), vec3(0.80, 0.075, 0.006), smoothstep(-0.55, -0.1, k));
  diffuseColor.rgb = mix(hot * 0.30, vec3(0.085, 0.022, 0.018), skin);
  flowGlow = uGlowing * (hot * heat * 0.62 + vec3(1.0, 0.40, 0.03) * vein * 0.40 + vec3(0.05, 0.006, 0.0));
  flowH += skin * 0.035 + flowBubble(vFlow.xz) * 0.8; }`;
const WATER = /* glsl */`
{ vec3 p = vec3(vFlow.xz, vFlow.y * 1.3); float t = uFlow;
  vec2 warp = vec2(clayNoise(vec3(p.xy * 1.6 + p.z, t * 0.22)), clayNoise(vec3(p.xy * 1.6 + 6.0, t * 0.22 + 4.0)));
  float n = clayNoise(vec3(p.xy * 2.6 + warp * 0.9 + vec2(t * 0.16, -t * 0.10), t * 0.25 + p.z)), line = 1.0 - smoothstep(0.02, 0.13, abs(n));
  diffuseColor.rgb = mix(diffuseColor.rgb * 0.72, diffuseColor.rgb * 1.12, smoothstep(-0.6, 0.6, n + warp.x * 0.5));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.92, 0.98), line * 0.34);
  flowH += n * 0.03 + line * 0.012; }`;
// Deep blue, paler where a ring stands up, and darker against the stone.
const BASIN = /* glsl */`
{ float ring = flowRings(vFlow.xz), n = clayNoise(vec3(vFlow.xz * 9.0, uFlow * 0.5));
  diffuseColor.rgb *= (0.86 + 0.16 * n) * (1.0 - 0.3 * smoothstep(0.24, 0.33, length(vFlow.xz)));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.86, 0.97), smoothstep(0.05, 0.9, ring) * 0.5);
  flowH += ring * 0.012 + n * 0.002; }`;
const LOOK = { basin: BASIN, lava: LAVA, lavawall: LAVA, water: WATER, waterwall: WATER, air: WATER, cloud: '' };

// Makes a clay material flow. For tiles drawn in instances that lie still on the map, and for the basin of a fountain.
export function flowing(material, kind) {
  if (material.userData.flows) return; material.userData.flows = kind; const compile = material.onBeforeCompile, key = material.customProgramCacheKey, surface = kind === 'basin' ? SURFACE + RINGS : SURFACE;
  material.onBeforeCompile = (s, r) => {
    compile(s, r); s.uniforms.uFlow = flow.time; s.uniforms.uGlowing = flow.glow;
    const put = (part, a, b) => { if (!s[part].includes(a)) throw new Error(`liquid: no ${a}`); s[part] = s[part].replace(a, b); };
    put('vertexShader', 'void main() {', `${surface}\nvoid main() {`);
    put('vertexShader', 'vClayPos = position;', `vec3 w = position;\n${kind === 'basin' ? '' : '#ifdef USE_INSTANCING\nw = (instanceMatrix * vec4(position, 1.0)).xyz;\n#endif\n'}vFlow = w; vClayPos = w; transformed.y += smoothstep(0.02, 0.14, position.y) * (${HEIGHT[kind]});`);
    put('fragmentShader', 'void main() {', `${surface}\nvoid main() {\nfloat flowH = 0.0; vec3 flowGlow = vec3(0.0);`);
    put('fragmentShader', '#include <metalnessmap_fragment>', `${LOOK[kind]}\n#include <metalnessmap_fragment>`);
    put('fragmentShader', 'normal, clayH);', 'normal, clayH + flowH);');
    put('fragmentShader', '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += flowGlow;');
  };
  material.customProgramCacheKey = () => `${key.call(material)}flow:${kind}`; if (kind.startsWith('lava')) { material.roughness = 0.6; material.sheen = 0; material.clearcoat = 0; } if (kind.startsWith('water')) material.roughness = 0.3;
}

// Sets the water going in a model that stands in the dungeon. It gets clay of its own for that: the same model on the tower or in the hall is on show, and stands still.
const running = new WeakMap();
export function run(o) {
  o.traverse((m) => {
    const kind = m.userData.liquid, from = m.material; if (!kind) return; let own = running.get(from);
    if (!own) { own = from.clone(); own.onBeforeCompile = from.onBeforeCompile; own.customProgramCacheKey = from.customProgramCacheKey; flowing(own, kind); running.set(from, own); } m.material = own;
  });
  return o;
}
