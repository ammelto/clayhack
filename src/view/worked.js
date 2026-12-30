// Clay that has been worked. It gives the tiles of the map three things their shared shapes cannot have:
//   - what the clay remembers (memory.js): dents, and other clay rubbed in. They are drawn from above into two pictures of the whole level,
//     and a floor tile looks up its own part of them, bends its surface that far and is coloured by it. So a dent is in the tile, not on it.
//   - how wet or dry it is, near water and lava: dark and shiny, or pale and cracked.
//   - the marks of the tool each part of the dungeon was made with (`tool` in themes.js), on its walls: along their sides and over their tops.
import * as THREE from 'three';
import { COLS, ROWS } from '../protocol.js';
import { GROUND, KINDS, damp } from './memory.js';

const FINE = 40, ROUGH = 32;      // points to a square, of the dents and of the colours
export const TOOLS = ['none', 'thumb', 'brush', 'comb', 'pick', 'wire', 'claw'];
const wet = new Float32Array(COLS * ROWS * 2), floats = (data, w, h, format) => { const t = new THREE.DataTexture(data, w, h, format, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const nothing = floats(new Uint16Array(4), 1, 1, THREE.RGBAFormat);
// All of it for one level. While the hero is on the stairs there are two to be seen (Ground in terrain.js), and each has its own.
export const wear = () => ({ uDents: { value: nothing }, uStains: { value: nothing }, uDamp: { value: floats(new Uint16Array(wet.length), COLS, ROWS, THREE.RGFormat) }, uTool: { value: 0 } });
export const worked = wear();
export const useTool = (name, u = worked) => { u.uTool.value = Math.max(0, TOOLS.indexOf(name)); };
export function soak(cells, u = worked) { const t = u.uDamp.value, half = t.image.data; damp(cells, COLS, ROWS, wet); for (let i = 0; i < wet.length; i++) half[i] = THREE.DataUtils.toHalfFloat(wet[i]); t.needsUpdate = true; }

// ---- The pictures.
const NOISE = /* glsl */`
float wHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y) * 2.0 - 1.0; }
`;
// Each mark is a square of the picture, half as big again as the mark, so that there is room for the clay that was pushed out around it.
const VERT = /* glsl */`
attribute vec4 aPlace; attribute vec4 aLook; attribute vec4 aColor; attribute vec2 aLayer; varying vec2 vP; varying vec4 vLook; varying vec4 vColor; varying vec2 vLayer;
void main(){
  vLayer = aLayer; vP = position.xy * 1.6; vLook = aLook; vColor = aColor; vec2 p = vP * aPlace.zw; float s = sin(aLook.x), c = cos(aLook.x);
  vec2 at = aPlace.xy + vec2(p.x * c + p.y * s, -p.x * s + p.y * c);
  gl_Position = vec4((at.x + 0.5) / ${COLS}.0 * 2.0 - 1.0, (at.y + 0.5) / ${ROWS}.0 * 2.0 - 1.0, 0.0, 1.0);
}`;
// far(p): how far outside the mark a point is, less than 0 inside; about 1 is as far as its middle is from its edge.
const FAR = /* glsl */`${NOISE}
varying vec2 vP; varying vec4 vLook; varying vec4 vColor;      // vLook: turn, kind, how deep, seed
float oval(vec2 p, vec2 at, vec2 r){ return length((p - at) / r) - 1.0; }
float far(vec2 p){
  float kind = vLook.y, seed = vLook.w;
  if (kind < 0.5) return min(oval(p, vec2(0.0, 0.34), vec2(1.0, 0.66)), oval(p, vec2(0.0, -0.62), vec2(0.8, 0.38)));
  if (kind < 1.5) return min(oval(p, vec2(0.0, -0.3), vec2(0.9, 0.62)), min(oval(p, vec2(-0.55, 0.62), vec2(0.4, 0.4)), oval(p, vec2(0.55, 0.62), vec2(0.4, 0.4))));
  if (kind < 2.5 || (kind > 3.5 && kind < 4.5)) return abs(p.x + 0.16 * wNoise(vec2(p.y * 1.7, seed))) - 1.0;
  if (kind < 3.5) return length(vec2(p.x * (1.35 + 0.35 * p.y), p.y)) - 1.0;
  float a = atan(p.y, p.x), r = length(p); vec2 way = vec2(cos(a), sin(a));
  if (kind > 11.5) return length(vec2(p.x * (1.1 + 0.3 * p.y) + 0.14 * wNoise(vec2(p.y * 1.4, seed)), p.y)) - 1.0 + 0.22 * wNoise(vec2(p.x * 3.5, seed));      // a footprint rubbed along: streaks
  if (kind > 10.5) return length(vec2(p.x * (1.3 + 0.6 * p.y), p.y)) - 1.0;
  if (kind > 9.5) {      // a splash: ragged, with tongues, and drops that went further
    float wet = r / (0.64 + 0.15 * wNoise(way * 1.5 + seed) + 0.17 * wNoise(way * 4.5 + seed)) - 1.0;
    for (int i = 0; i < 8; i++) { float t = float(i) * 0.785 + 0.5 * wHash(vec2(seed, float(i))) + seed; wet = min(wet, length(p - vec2(cos(t), sin(t)) * (0.95 + 0.42 * wHash(vec2(t, 1.0)))) / (0.07 + 0.11 * wHash(vec2(t, 2.0))) - 1.0); }
    return wet;
  }
  if (kind > 8.5) return r / (0.92 + 0.13 * wNoise(way * 1.9 + seed)) - 1.0;
  if (kind > 6.5) return r / (kind < 7.5 ? 0.95 + 0.07 * wNoise(way * 1.8 + seed) : 0.94 + 0.12 * wNoise(way * 2.6 + seed)) - 1.0;
  if (kind < 5.5) return r / (0.78 + 0.2 * wNoise(way * 2.2 + seed) + 0.08 * wNoise(way * 6.0 + seed)) - 1.0;
  float blot = r / (0.62 + 0.3 * wNoise(way * 1.6 + seed) + 0.12 * wNoise(way * 4.0 - seed)) - 1.0;
  for (int i = 0; i < 4; i++) { float t = float(i) * 1.7 + seed; blot = min(blot, length(p - vec2(cos(t), sin(t)) * (0.95 + 0.25 * wHash(vec2(t, 1.0)))) / (0.09 + 0.1 * wHash(vec2(t, 2.0))) - 1.0); }
  return blot;
}`;
// How high the clay is comes in two layers, and is the sum of both (uneven): red is the ground as something big has shaped it, green what was pressed
// into that. In each, what comes later covers what was there: a footprint only other footprints, so that one in a groove is a dent in the groove. What
// shapes the ground is drawn twice, the second time to wipe the green one clean. vLayer says how much of a layer a mark covers: the colour that comes
// out is that, and the alpha is how high, which `blend` makes into layer = layer * (1 - cover) + height * cover.
const DENT = /* glsl */`${FAR}
varying vec2 vLayer;
void main(){
  float d = far(vP), kind = vLook.y, blot = max(step(5.5, kind) * step(kind, 6.5), step(9.5, kind) * step(kind, 10.5)), ends = (kind > 1.5 && kind < 2.5) || (kind > 3.5 && kind < 4.5) ? smoothstep(1.25, 0.9, abs(vP.y)) : 1.0;
  float in_ = 1.0 - smoothstep(kind > 4.5 ? -0.9 : -0.55, 0.05, d), rim = exp(-pow((d - 0.2) / 0.17, 2.0));
  if ((kind > 2.5 && kind < 3.5) || (kind > 8.5 && kind < 9.5) || kind > 11.5) rim *= 0.6 + 1.1 * smoothstep(-0.2, 0.9, vP.y);      // a heel, or a stone, piles the clay up in front of it
  float h = (-in_ + (blot > 0.5 ? 0.15 : 0.42) * rim) * vLook.z, cover = (1.0 - smoothstep(0.25, 0.5, d)) * ends;
  if (blot > 0.5) cover *= 0.75;
  gl_FragColor = vec4(vLayer * cover, 0.0, vLayer.y > 0.5 && kind > 3.5 && kind < 5.5 ? 0.0 : h);
}`;
const STAIN = /* glsl */`${FAR}
void main(){
  float d = far(vP), kind = vLook.y, much = kind > 5.5 ? 1.0 - smoothstep(-0.12, 0.1, d) : (1.0 - smoothstep(-0.75, 0.3, d + 0.25 * wNoise(vP * 5.0 + vLook.w)));
  much *= vColor.a * (0.8 + 0.2 * wNoise(vP * 4.0 + vLook.w * 3.0)); gl_FragColor = vec4(vColor.rgb * much, much);
}`;

// What is drawn into the picture of the dents, in order: [which mark, red, green].
export const layers = (marks) => marks.flatMap((m, i) => (GROUND.includes(m.kind) ? [[i, 1, 0], [i, 0, 1]] : [[i, 0, 1]]));

export class Pictures {
  constructor(renderer, most, u = worked) {
    this.renderer = renderer; const max = Math.min(4096, renderer.capabilities.maxTextureSize), fit = (n, format, type) => { const k = Math.min(n, max / COLS), t = new THREE.WebGLRenderTarget(Math.floor(COLS * k), Math.floor(ROWS * k), { format, type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); return t; };
    this.dents = fit(FINE, THREE.RGBAFormat, THREE.HalfFloatType); this.stains = fit(ROUGH, THREE.RGBAFormat, THREE.HalfFloatType);
    const g = this.shape = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, n] of [['aPlace', 4], ['aLook', 4], ['aColor', 4], ['aLayer', 2]]) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(most * 2 * n), n));
    // Whoever treads on a mark presses their own over it: what comes later covers what was there.
    const over = (fragmentShader, blend = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, ...blend });
    this.dent = over(DENT, { blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); this.stain = over(STAIN); this.mesh = new THREE.Mesh(g, this.dent); this.mesh.frustumCulled = false; this.scene = new THREE.Scene(); this.scene.add(this.mesh); this.camera = new THREE.Camera(); this.seen = -1;
    u.uDents.value = this.dents.texture; u.uStains.value = this.stains.texture;
  }
  // Draws them again if anything has changed. Says whether it had to.
  draw(memory) {
    if (memory.version === this.seen) return false; this.seen = memory.version; const { aPlace, aLook, aColor, aLayer } = this.shape.attributes, marks = memory.marks, drawn = layers(marks), c = new THREE.Color(), r = this.renderer, was = { target: r.getRenderTarget(), color: r.getClearColor(new THREE.Color()), alpha: r.getClearAlpha() }; let stained = false;
    drawn.forEach(([n, red, green], i) => { const m = marks[n], again = green && GROUND.includes(m.kind); aLayer.setXY(i, red, green); const k = memory.left(m); aPlace.setXYZW(i, m.x, m.z, m.w, m.l); aLook.setXYZW(i, m.turn, KINDS.indexOf(m.kind), m.deep * k, m.seed % 61); if (m.color != null) { c.set(m.color); stained = true; } aColor.setXYZW(i, c.r, c.g, c.b, m.color != null && !again ? m.mix * Math.min(1, k * 1.6) : 0); });
    this.shape.instanceCount = drawn.length; for (const a of [aPlace, aLook, aColor, aLayer]) a.needsUpdate = true; this.mesh.visible = marks.length > 0;
    r.setClearColor(0, 0); for (const [target, material] of [[this.dents, this.dent], [this.stains, this.stain]]) { if (target === this.stains && !stained && !this.stained) continue; this.mesh.material = material; r.setRenderTarget(target); r.clear(true, false, false); r.render(this.scene, this.camera); }
    this.stained = stained; r.setRenderTarget(was.target); r.setClearColor(was.color, was.alpha); return true;
  }
}

// ---- The tiles.
// How far up or down the clay is at a point of the picture of the dents. A tile is only so thick.
export const UNEVEN = 'float uneven(vec2 dents){ return max(dents.r + dents.g, -0.17); }';
const SHARED = /* glsl */`${UNEVEN}
uniform sampler2D uDents; uniform sampler2D uStains; uniform sampler2D uDamp; uniform float uTool; varying vec3 vMap; varying vec3 vFace;
vec2 onMap(vec3 p){ return vec2((p.x + 0.5) / ${COLS}.0, (p.z + 0.5) / ${ROWS}.0); }
`;
// Looks up a dent softly: red is the ground, green what is pressed into it. Straight lines from point to point would show as facets from close by.
const SOFT = /* glsl */`
vec2 dentAt(vec2 uv){
  vec2 size = vec2(textureSize(uDents, 0)), p = uv * size - 0.5, i = floor(p), f = p - i, f2 = f * f, f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, lo = (i - 0.5 + w1 / a) / size, hi = (i + 1.5 + w3 / b) / size;
  return (texture2D(uDents, lo).rg * a.x + texture2D(uDents, vec2(hi.x, lo.y)).rg * b.x) * a.y + (texture2D(uDents, vec2(lo.x, hi.y)).rg * a.x + texture2D(uDents, hi).rg * b.x) * b.y;
}
// Clay that dried too fast: plates with cracks between them. How near a crack is, 1 in it.
float cracked(vec2 p){
  p += 0.12 * vec2(clayNoise(vec3(p * 2.3, 1.0)), clayNoise(vec3(p * 2.3, 9.0))); vec2 c = floor(p); float a = 9.0, b = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = c + vec2(float(i), float(j)); float d = length(g + 0.15 + 0.7 * vec2(clayHash(vec3(g, 3.0)), clayHash(vec3(g, 7.0))) - p); if (d < a) { b = a; a = d; } else b = min(b, d); }
  return 1.0 - smoothstep(0.02, 0.11, b - a);
}
// What a tool left on the side of a wall: u along it, v up it.
float bowlAt(float r){ return r < 1.0 ? (1.0 - r * r) * (1.0 - r * r) : 0.0; }
float tooled(float u, float v, float top){
  if (uTool < 0.5) return 0.0;
  if (uTool < 1.5) { vec2 p = vec2(u * 3.1, v * 2.9), c = floor(p); float h = 0.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = c + vec2(float(i), float(j)), d = p - g - 0.3 - 0.4 * vec2(clayHash(vec3(g, 1.0)), clayHash(vec3(g, 2.0))); h = min(h, -bowlAt(length(d * vec2(1.25, 1.0)) / 0.62) * step(0.35, clayHash(vec3(g, 5.0)))); } return h * 0.034; }
  if (uTool < 2.5) return 0.010 * clayNoise(vec3(u * 34.0 + 2.0 * clayNoise(vec3(u * 2.0, v * 1.5, 3.0)), v * 1.6, top)) * smoothstep(-0.5, 0.3, clayNoise(vec3(u * 1.7, v * 2.0, 5.0)));
  if (uTool < 3.5) { float k = v * 1.4, row = floor(k * 2.0), way = clayHash(vec3(row, floor(u * 0.8 + row * 0.4), 2.0)) - 0.5; return 0.010 * (0.5 + 0.5 * cos((v + u * way * 0.35) * 118.0)) * -smoothstep(-0.25, 0.25, clayNoise(vec3(u * 1.3, k * 2.2, 8.0))); }
  if (uTool < 4.5) { vec2 p = vec2(u * 4.4 + v * 1.8, v * 4.0 - u * 1.4), c = floor(p), f = p - c - 0.5; f += 0.25 * (vec2(clayHash(vec3(c, 1.0)), clayHash(vec3(c, 4.0))) - 0.5); return -0.030 * step(0.4, clayHash(vec3(c, 6.0))) * smoothstep(0.16, 0.0, abs(f.x) + 0.10 * f.y) * smoothstep(0.42, 0.15, abs(f.y)); }
  if (uTool < 5.5) return -0.012 * exp(-pow((v - 0.36) / 0.012, 2.0)) + 0.0016 * sin(v * 70.0 + 3.0 * clayNoise(vec3(u * 0.7, v, 2.0)));      // cut with a wire: one seam, and the faint ripple of the cut
  float cell = floor(u * 1.1), at = (cell + 0.25 + 0.5 * clayHash(vec3(cell, 1.0, 2.0))) / 1.1, x = (u - at) - 0.28 * (v - 0.4) * (clayHash(vec3(cell, 5.0, 2.0)) > 0.5 ? 1.0 : -1.0), g = 0.0;
  for (int i = -1; i <= 2; i++) g = max(g, smoothstep(0.02, 0.0, abs(x - 0.062 * (float(i) - 0.5))) * smoothstep(0.02, 0.2, v + 0.04 * float(i)) * smoothstep(0.72, 0.5, v - 0.05 * float(i)));
  return -0.034 * g * step(0.35, clayHash(vec3(cell, 9.0, 1.0)));
}
`;
const LOOK = {
  floor: /* glsl */`
{ vec2 uv = onMap(vMap), dampness = texture2D(uDamp, uv).rg; vec2 dents = dentAt(uv); float up = smoothstep(0.35, 0.8, vFace.y), dent = uneven(dents) * up; vec4 stain = texture2D(uStains, uv) * up;
  diffuseColor.rgb = diffuseColor.rgb * (1.0 - stain.a) + stain.rgb; dents *= up * 9.0; diffuseColor.rgb *= max(0.52, 1.0 + clamp(dents.r, -0.34, 0.12) + clamp(dents.g, -0.34, 0.12)); workedH = dent; WEATHER }`,
  wall: /* glsl */`
{ vec2 dampness = texture2D(uDamp, onMap(vMap)).rg; vec3 n = abs(vFace); float side = smoothstep(0.75, 0.45, n.y), h = tooled(n.x > n.z ? vMap.z + 40.0 : vMap.x, vMap.y, 0.0) * side; if (n.y > 0.7) h += tooled(vMap.x + 20.0, fract(vMap.z + 0.5) * 0.72, 1.0) * 0.8 * smoothstep(0.75, 0.95, n.y);
  diffuseColor.rgb *= 1.0 + clamp(h * 9.0, -0.28, 0.1); workedH = h; WEATHER }`,
};
const WEATHER = /* glsl */`
  float wetness = smoothstep(0.05, 0.75, dampness.r + 0.3 * clayNoise(vec3(vMap.xz * 2.1, vMap.y)) * dampness.r), dryness = smoothstep(0.1, 0.8, dampness.g);
  diffuseColor.rgb *= 1.0 - 0.34 * wetness; workedWet = wetness;
  if (dryness > 0.01) { vec2 q = vFace.y > 0.6 ? vMap.xz : vec2(vMap.x + vMap.z, vMap.y); float c = cracked(q * 3.4) * dryness * smoothstep(-0.5, 0.1, clayNoise(vec3(q * 1.1, 4.0)) + dryness * 0.7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))) * 1.25 + 0.03, 0.3 * dryness) * (1.0 - 0.55 * c); workedH -= 0.022 * c; }`;

// Gives a tile's clay all this. `sort` is 'floor' or 'wall'; anything else only has the finger marks shifted along for each copy, so that no two
// tiles look stamped out.
export function work(material, sort = 'plain') {
  if (material.userData.marked) return; material.userData.marked = true; const compile = material.onBeforeCompile, key = material.customProgramCacheKey, look = LOOK[sort];
  material.onBeforeCompile = (s, r) => {
    compile(s, r); const put = (part, a, b) => { if (!s[part].includes(a)) throw new Error(`worked: no ${a}`); s[part] = s[part].replace(a, b); };
    put('vertexShader', 'vClayPos = position;', `vClayPos = position;\n#ifdef USE_INSTANCING\nvClayPos += instanceMatrix[3].xyz * 1.7;\n${look ? 'vMap = (instanceMatrix * vec4(position, 1.0)).xyz; vFace = normalize(mat3(instanceMatrix) * normal);\n' : ''}#endif`);
    if (!look) return; Object.assign(s.uniforms, worked);
    put('vertexShader', 'void main() {', `${SHARED}\nvoid main() {\nvMap = position; vFace = normal;`);
    // The sides of a tile give less the further down they are. Any steeper than this, and a deep dent would fold them over themselves and leave holes.
    if (sort === 'floor') put('vertexShader', '#include <project_vertex>', 'transformed.y += uneven(texture2D(uDents, onMap(vMap)).rg) * smoothstep(0.03, 0.2, position.y);\n#include <project_vertex>');
    put('fragmentShader', 'void main() {', `${SHARED}${SOFT}\nvoid main() {\nfloat workedH = 0.0, workedWet = 0.0;`);
    put('fragmentShader', '#include <roughnessmap_fragment>', `${look.replace('WEATHER', WEATHER)}\n#include <roughnessmap_fragment>`);
    put('fragmentShader', '#include <metalnessmap_fragment>', 'roughnessFactor = mix(roughnessFactor, 0.2, 0.85 * workedWet);\n#include <metalnessmap_fragment>');
    put('fragmentShader', 'normal, clayH);', 'normal, clayH * (1.0 - 0.6 * workedWet) + workedH);');
  };
  material.customProgramCacheKey = () => key.call(material) + sort;
}
// The same clay on another level: a copy that looks up what has been done to it there.
export function elsewhere(material, sort, u) {
  work(material, sort); if (u === worked || !LOOK[sort]) return material; const m = material.clone(); m.onBeforeCompile = (s, r) => { material.onBeforeCompile(s, r); Object.assign(s.uniforms, u); }; m.customProgramCacheKey = material.customProgramCacheKey; return m;
}
