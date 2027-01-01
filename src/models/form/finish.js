// The hand of the sculptor. The shapes are the same for all thirteen heroes, and each miniature has a surface of its own (`finish` in view/sculptor.js): that is all they differ in, so it is only
// drawn, and a model is sculpted once for all of them.
//
// No mark is strewn about. Each is laid over the last, row by row round the form, as somebody works their way along a figure, and turned to run the way the form runs below it.
// None is finer than a fingertip is wide, but for the print of a thumb and the hairs of a brush, which are only there from close by.
import * as THREE from 'three';

// For each: how far apart its marks are, round the form and down it, how far each reaches, in squares, how square it is (1) or round (0), and how far it may be turned. Those without cover all of it in one go.
// soft: how much of that a figure or a building gets. It is only a trace of how the clay was handled: the shape is what is to be seen, and it has to look the same from all thirteen.
// clay: how much larger and how much deeper all of it is in the bare clay that a level is dug into (view/slab.js), and in that of the finished sculpture, and how much further apart: thumbs that lay over each other there would look like scales. There it is the sculptor's own way of working a large piece, seen from far off. Floors and walls have none: what is
//       theirs is how they are laid (ways.js), and marks on top of that were only noise.
export const FINISHES = {
  thumbed: { soft: 0.18, clay: [3.3, 0.55, 1.5], every: [0.13, 0.12], reach: [0.112, 0.118] },               // pressed on a bit at a time with the ball of a thumb, some presses firmer than others
  burnished: { soft: 0.17, clay: [3, 0.95], every: [0.17, 0.32], reach: [0.14, 0.28] },               // rubbed with the back of a spoon in long strokes: a dull sheen that goes from stroke to stroke
  scored: { soft: 0.145, clay: [3.6, 0.8], every: [0.17, 0.2], reach: [0.14, 0.19] },                   // a fork drawn down the form, one short pull beside the other
  coiled: { soft: 0.21, clay: [2.8, 0.7] },                                                            // built up of rolled coils, and not rubbed quite smooth
  hacked: { soft: 0.13, clay: [3, 0.7], every: [0.19, 0.17], reach: [0.2, 0.13], square: 0.8, turn: 2.6 },  // cut flat with a knife, each cut at a slant of its own
  dragged: { soft: 0.11, clay: [2.4, 0.7], every: [0.22, 0.24], reach: [0.19, 0.21] },                 // three fingers swept across the clay, this way and that, as on the wall of a cave
  sponged: { soft: 0.26, clay: [3.6, 0.85] },                                              // dabbed with a wet sponge: soft, and without any shine
  paddled: { soft: 0.125, clay: [3, 0.7], every: [0.18, 0.12], reach: [0.115, 0.095], square: 1 },    // beaten flat with a paddle, plate over plate, as armour is
  brushed: { soft: 0.22, clay: [3, 1.3], every: [0.27, 0.105], reach: [0.25, 0.085], square: 0.5 },  // slip laid on with a broad brush, round the form
  pinched: { soft: 0.115, clay: [2.8, 0.6], every: [0.13, 0.13], reach: [0.082, 0.09] },                // nipped up between finger and thumb
  fletched: { soft: 0.145, clay: [3.2, 0.9], every: [0.17, 0.22], reach: [0.125, 0.21], square: 0.6 },  // cuts slanting to both sides of a line, as the vanes on an arrow
  combed: { soft: 0.145, clay: [3.3, 0.9], every: [0.23, 0.115], reach: [0.145, 0.145] },               // a comb turned on its end: waves behind waves
  swirled: { soft: 0.21, clay: [3.6, 0.8] },                                                           // a finger that never left the clay
};
const NAMES = Object.keys(FINISHES), hand = { value: 0 }, every = { value: new THREE.Vector2(1, 1) }, reach = { value: new THREE.Vector4() }, flat = { value: new THREE.Vector3(3, 1, 1) }, soft = { value: 0.2 };
let used;
export const useFinish = (name) => { used = name; hand.value = NAMES.indexOf(name) + 1; const f = FINISHES[name]; { const [size, deep, apart = 1] = f?.clay || [3, 1]; flat.value.set(size, deep, apart); } soft.value = f?.soft || 0.2; if (f?.every) { every.value.set(...f.every); reach.value.set(...f.reach, f.square || 0, f.turn || 0); } };
// For what somebody else made than whoever is at work, as on the shelf of the title, where all thirteen have a hero: it has their surface while it is drawn, and then things are as they were.
export const MORE = 3;      // how much more of it they have than in play: here they stand still, side by side, and it tells one sculptor from the next
export function madeBy(o, name) { let was; o.traverse((m) => { if (m.isMesh && m.geometry.attributes.handled) { m.onBeforeRender = () => { was = used; useFinish(name); soft.value *= MORE; }; m.onAfterRender = () => useFinish(was); } }); return o; }
const is = (name) => `uHand < ${NAMES.indexOf(name) + 1}.5`;      // asked in the order they are in above

// What anything needs that is to have the marks on it: these, and MARKS, which wants the clayHash and clayNoise of the kit's clay.
export const hands = { uHand: hand, uHandEvery: every, uHandReach: reach, uHandClay: flat, uHandSoft: soft };
export const MARKS = /* glsl */`
uniform float uHand; uniform vec2 uHandEvery; uniform vec4 uHandReach; uniform vec3 uHandClay; uniform float uHandSoft; float handTone, handGloss;
float handGroove(float x, float every, float wide){ float d = abs(fract(x / every) - 0.5) * 2.0; return smoothstep(1.0 - wide, 1.0, d); }      // 1 in the middle of a groove
// One mark: u round the form and v up it from its middle, in squares, r how far out, 1 at its rim. What comes back is how high the clay is there, how light, and how much it shines.
vec3 handMark(float u, float v, float r, vec3 id, float pixel){
  float a = clayHash(id + 77.1), b = clayHash(id + 9.7) - 0.5, seen = 1.0 - smoothstep(0.012, 0.03, pixel);
  if (${is('thumbed')}) {
    float firm = 0.35 + 0.9 * a, bowl = (1.0 - r * r) * firm, whorl = length(vec2(u, v * 0.55 + 0.04)) * 620.0, print = sin(whorl + 5.0 * b) * (1.0 - smoothstep(0.0008, 0.0028, pixel)) * smoothstep(0.9, 0.35, r) * smoothstep(0.55, 0.8, a);
    return vec3(-0.027 * bowl + 0.007 * firm * smoothstep(0.62, 1.0, r) + 0.0008 * print, 0.35 - 0.95 * bowl, 0.0);
  }
  if (${is('burnished')}) return vec3(u * b * 0.15 + 0.7 * u * u - 0.012, 0.8 * b, 0.8 + 0.4 * b);
  if (${is('scored')}) { float x = u * cos(b * 0.6) + v * sin(b * 0.6), cut = handGroove(x + 0.02 * a, 0.047, 0.7) * seen; return vec3(-0.0115 * cut, 0.2 - 0.75 * cut, 0.0); }
  if (${is('hacked')}) { float t = clayHash(id + 21.3) - 0.5; return vec3(-0.008 + u * b * 0.34 + v * t * 0.34, 1.1 * b, 0.15); }
  if (${is('dragged')}) { float x = u * cos(b * 2.2) + v * sin(b * 2.2), z = v * cos(b * 2.2) - u * sin(b * 2.2), t = min(1.0, abs(fract((x + 1.9 * z * z * sign(b)) / 0.088 + 0.5) - 0.5) * 2.0), low = 1.0 - t * t; return vec3(-0.021 * low, 0.5 - 0.8 * low, 0.0); }
  if (${is('paddled')}) { float lip = smoothstep(0.62, 0.9, r); return vec3(-0.012 + 0.016 * lip + u * b * 0.06, 0.1 + 0.6 * b + 0.5 * lip, 0.2); }
  if (${is('brushed')}) { float hair = clayNoise(vec3(v * 95.0, u * 5.0, id.x * 3.0 + id.y * 7.0 + id.z)) * (1.0 - smoothstep(0.004, 0.012, pixel)), lip = smoothstep(0.55, 0.86, r); return vec3(0.0016 * hair + 0.0075 * lip * lip - 0.002, 0.22 * hair + 0.45 * b + 0.3 * lip, 0.15); }
  if (${is('pinched')}) { float x = u * cos(b * 1.5) + v * sin(b * 1.5), nip = exp(-x * x / 0.00022) * (1.0 - r * r), side = exp(-pow((abs(x) - 0.042) / 0.022, 2.0)) * (1.0 - r * r); return vec3(0.024 * nip - 0.018 * side, 0.7 * nip - 0.8 * side, 0.0); }
  if (${is('fletched')}) { float cut = handGroove(v + abs(u) * 0.85 + 0.03 * a, 0.062, 0.55) * smoothstep(0.004, 0.02, abs(u)) * seen, line = (1.0 - smoothstep(0.004, 0.016, abs(u))) * seen; return vec3(-0.0085 * max(cut, line), 0.15 - 0.55 * max(cut, line), 0.0); }
  float cut = handGroove(length(vec2(u, v + 0.045)), 0.053, 0.6) * seen; return vec3(-0.0085 * cut - 0.012 * r, 0.2 - 0.55 * cut, 0.0);      // combed
}
// The hands that go over all of it in one go. False: this one makes marks.
bool handAllOver(vec3 p, vec3 n, float pixel, out float h){
  h = 0.0; float seen = 1.0 - smoothstep(0.012, 0.03, pixel);
  if (uHand > ${NAMES.indexOf('coiled') + 0.5} && ${is('coiled')}) {
    float side = smoothstep(0.93, 0.7, abs(n.y)), t = abs(fract((p.y + 0.02 * clayNoise(p * 2.6) + 0.006 * clayNoise(p * 9.0)) / 0.092) - 0.5) * 2.0, low = t * t * t * t, rubbed = 0.45 + 0.55 * smoothstep(-0.5, 0.3, clayNoise(p * 4.0 + 5.0)); handTone = (0.2 - 0.9 * low) * side * rubbed; h = -0.02 * low * side * rubbed; return true;
  }
  if (uHand > ${NAMES.indexOf('sponged') + 0.5} && ${is('sponged')}) {
    float grain = clayNoise(p * 24.0) * 0.6 + clayNoise(p * 41.0 + 3.0) * 0.4 * seen, hole = smoothstep(0.3, 0.7, clayNoise(p * 17.0 + 9.0)); handGloss = -1.0; handTone = 0.6 * grain - 1.1 * hole; h = (0.007 * grain - 0.016 * hole) * (1.0 - smoothstep(0.014, 0.034, pixel)); return true;
  }
  if (uHand > ${NAMES.indexOf('swirled') + 0.5}) {
    vec3 q = p * 2.7; q += 0.45 * vec3(clayNoise(q + 4.0), clayNoise(q + 14.0), clayNoise(q + 24.0)); float f = clayNoise(q) * 4.4, wide = fwidth(f), t = abs(fract(f) - 0.5) * 2.0, cut = smoothstep(0.35, 1.0, t) * (1.0 - smoothstep(0.16, 0.42, wide)); handTone = 0.2 - 0.75 * cut; handGloss = 0.25; h = -0.0125 * cut; return true;
  }
  return false;
}
// How much of any of it is to be seen from so far off. pixel: how much of the clay one dot on the screen covers; what is finer than that is left out, or it would crawl.
float handSeen(float pixel){ return uHand < 0.5 ? 0.0 : 1.0 - smoothstep(0.03, 0.075, pixel); }
// How high the clay of a figure is at p, in squares. n: which way the form faces.
float handHeight(vec3 p, vec3 n, float pixel){
  handTone = 0.0; handGloss = 0.0; float h; if (handAllOver(p, n, pixel, h)) return h;
  vec3 up = vec3(0.0, 0.94, -0.34), down = normalize(up - n * dot(up, n) + 1e-4), over = cross(n, down), S = uHandEvery.xyx, at = p / S, now = vec3(0.0); float row = floor(at.y), bare = 1.0;
  for (int j = -1; j <= 1 && bare > 0.01; j++) {      // from the top one down, until there is nothing left to be covered. The same mark is always on top, from wherever one asks
    float y = row + float(j), on = mod(y, 2.0) * 0.5; vec2 c = floor(at.xz - on);
    for (int i = 8; i >= 0 && bare > 0.01; i--) {
      vec3 g = vec3(c.x + mod(float(i), 3.0) - 1.0, y, c.y + floor(float(i) / 3.0) - 1.0), d = p - (g + vec3(on, 0.0, on) + 0.5) * S; if (abs(dot(d, n)) > S.x * 1.05) continue;      // that one is on another side
      d -= (vec3(clayHash(g + 3.1), clayHash(g + 31.7), clayHash(g + 57.3)) - 0.5) * vec3(0.36, 0.24, 0.36) * S;
      float turn = (clayHash(g + 63.9) - 0.5) * uHandReach.w, c1 = cos(turn), s1 = sin(turn), a1 = dot(d, over), b1 = dot(d, down), u = a1 * c1 + b1 * s1, v = b1 * c1 - a1 * s1, w = abs(dot(d, n)) / S.x; vec2 k = abs(vec2(u, v) / uHandReach.xy); if (w > 0.75 || max(k.x, k.y) > 1.0) continue;
      float r = mix(length(k), pow(pow(k.x, 6.0) + pow(k.y, 6.0), 1.0 / 6.0), uHandReach.z), lies = (1.0 - smoothstep(mix(0.8, 0.9, uHandReach.z), 1.0, r)) * (1.0 - smoothstep(0.5, 0.75, w)); if (lies > 0.0) { now += bare * lies * handMark(u, v, r, g, pixel); bare *= 1.0 - lies; }
    }
  }
  handTone = now.y; handGloss = now.z; return now.x;
}
// The same for the clay itself, where it lies flat. p: a place on the map, x to the right and y towards whoever works there. much: how deep the marks were before it was gone over, and will be. handDone: whether the hand has been at a place yet, from 0 to 1, which whoever draws the clay has to say.
float handDone(vec2 p);
float handFlat(vec2 p, vec2 much, float pixel){
  float size = uHandClay.x, deep = size * uHandClay.y; vec2 q = vec2(p.x, -p.y) / size; pixel /= size; handTone = 0.0; handGloss = 0.0; float h; if (handAllOver(vec3(q, 0.37), vec3(0.0, 0.0, 1.0), pixel, h)) return h * deep * mix(much.x, much.y, handDone(p));
  vec2 every = uHandEvery * uHandClay.z, at = q / every; float now = 0.0, row = floor(at.y), bare = 1.0;
  for (int j = -1; j <= 1 && bare > 0.01; j++) {
    float y = row + float(j), on = mod(y, 2.0) * 0.5, c = floor(at.x - on);
    for (int i = 1; i >= -1 && bare > 0.01; i--) {
      vec3 g = vec3(c + float(i), y, 5.0); vec2 m = (g.xy + vec2(on, 0.0) + 0.5 + (vec2(clayHash(g + 3.1), clayHash(g + 31.7)) - 0.5) * vec2(0.36, 0.24)) * every, d = q - m; float turn = (clayHash(g + 63.9) - 0.5) * uHandReach.w, c1 = cos(turn), s1 = sin(turn), u = d.x * c1 + d.y * s1, v = d.y * c1 - d.x * s1; vec2 k = abs(vec2(u, v) / uHandReach.xy); if (max(k.x, k.y) > 1.0) continue;
      float r = mix(length(k), pow(pow(k.x, 6.0) + pow(k.y, 6.0), 1.0 / 6.0), uHandReach.z), lies = 1.0 - smoothstep(mix(0.8, 0.9, uHandReach.z), 1.0, r); if (lies > 0.0) { now += bare * lies * handMark(u, v, r, g, pixel).x * mix(much.x, much.y, handDone(vec2(m.x, -m.y) * size)); bare *= 1.0 - lies; }
    }
  }
  return now * deep;
}
`;

// What the marks go by, for every point of a piece: which way the form faces there, and how much of the hand it takes. eyes: where the figure's are.
//   - A fork follows a body, and not each small fold in it: so the way is that of all the clay round about, as far as a thumb is wide.
//   - A face stays simple, and nobody gets a thumb or a fork over a nose or a finger: the marks run out there. Lumps of one piece that do not touch, like two hands, are each as big as they are.
const FACE = 0.17, ROUND = 0.11, sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function handled(geometry, eyes, big = 1) {
  const P = geometry.attributes.position.array, N = geometry.attributes.normal.array, ix = geometry.index?.array, n = P.length / 3, out = new Float32Array(n * 4); if (!n) return;
  // lumps
  const up = new Uint32Array(n), root = (i) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }, boxes = new Map(); for (let i = 0; i < n; i++) up[i] = i;
  if (ix) for (let i = 0; i < ix.length; i += 3) { const p = root(ix[i]); up[root(ix[i + 1])] = p; up[root(ix[i + 2])] = p; } else up.fill(0);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < n; i++) { const q = root(i); let b = boxes.get(q); if (!b) boxes.set(q, (b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity])); for (let k = 0; k < 3; k++) { const v = P[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; } }
  for (const b of boxes.values()) { const s = [0, 1, 2].map((k) => (b[k + 3] - b[k]) / big).sort((a, c) => a - c); b.much = sm(0.16, 0.34, s[1]) * sm(0.04, 0.16, s[0]); }
  // the way of the clay round about, gathered in a coarse box of numbers and read back smoothly
  const step = ROUND * big, [w, h, d] = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 2), sum = new Float32Array(w * h * d * 3), each = (i, f) => { const x = (P[i * 3] - lo[0]) / step, y = (P[i * 3 + 1] - lo[1]) / step, z = (P[i * 3 + 2] - lo[2]) / step, a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, t = z - c; for (let k = 0; k < 8; k++) f((a + (k & 1) + w * (b + ((k >> 1) & 1) + h * (c + (k >> 2)))) * 3, (k & 1 ? u : 1 - u) * (k & 2 ? v : 1 - v) * (k & 4 ? t : 1 - t)); };
  for (let i = 0; i < n; i++) each(i, (at, k) => { sum[at] += N[i * 3] * k; sum[at + 1] += N[i * 3 + 1] * k; sum[at + 2] += N[i * 3 + 2] * k; });
  const face = eyes.length ? [0, 1, 2].map((k) => eyes.reduce((t, e) => t + e[k], 0) / eyes.length) : null, wide = face && Math.max(FACE, ...eyes.map((e) => Math.hypot(...e.map((v, k) => v - face[k])) * 2.4));
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0; each(i, (at, k) => { x += sum[at] * k; y += sum[at + 1] * k; z += sum[at + 2] * k; }); const l = Math.hypot(x, y, z) || 1, a = N[i * 3], b = N[i * 3 + 1], c = N[i * 3 + 2], k = sm(0.05, 0.6, (x * a + y * b + z * c) / l) / l;      // a thin sheet has two sides, and there it is its own way that counts
    const o = 1 - k * l; out[i * 4] = a * o + x * k; out[i * 4 + 1] = b * o + y * k; out[i * 4 + 2] = c * o + z * k; out[i * 4 + 3] = boxes.get(root(i)).much * (face ? sm(wide, wide * 1.5, Math.hypot(P[i * 3] - face[0], P[i * 3 + 1] + 0.3 * wide - face[1], P[i * 3 + 2] - face[2])) : 1);
  }
  geometry.setAttribute('handled', new THREE.BufferAttribute(out, 4));
}

// Gives clay the surface of whoever is at work. big: how much bigger than a figure it is made, for a building, which stands on the slab at less than its own size.
export function finished(material, big = 1) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey, size = { value: big };
  material.onBeforeCompile = (s, r) => {
    compile(s, r); Object.assign(s.uniforms, hands, { uHandBig: size });
    const put = (part, a, b) => { if (!s[part].includes(a)) throw new Error(`finish: no ${a}`); s[part] = s[part].replace(a, () => b); };
    put('vertexShader', 'varying vec3 vClayPos;', 'varying vec3 vClayPos; varying vec3 vForm; attribute vec4 handled; varying float vHandled;'); put('vertexShader', 'vClayPos = position;', 'vForm = handled.xyz; vHandled = handled.w;\nvClayPos = position;');
    put('fragmentShader', 'float clayHeight(vec3 p){', `uniform float uHandBig; varying vec3 vForm; varying float vHandled;\n${MARKS}\nfloat handDone(vec2 p){ return 1.0; }\nfloat clayHeight(vec3 p){`);
    put('fragmentShader', 'clayH = clayHeight(vClayPos);', `clayH = clayHeight(vClayPos);
float handPixel = (length(dFdx(vClayPos)) + length(dFdy(vClayPos))) * 0.7 / uHandBig, handMuch = vHandled * handSeen(handPixel); handTone = 0.0; handGloss = 0.0;
if (handMuch > 0.004) clayH += handHeight(vClayPos / uHandBig, normalize(vForm + 1e-5), handPixel) * handMuch * uHandSoft * uHandBig;
diffuseColor.rgb *= 1.0 + 0.13 * uHandSoft * handTone * handMuch;`);
    put('fragmentShader', '#include <metalnessmap_fragment>', 'roughnessFactor = mix(roughnessFactor, handGloss > 0.0 ? 0.4 : 0.98, 0.7 * handMuch * min(1.0, abs(handGloss)));\n#include <metalnessmap_fragment>');
  };
  material.customProgramCacheKey = () => `${key.call(material)}f`;
  return material;
}
