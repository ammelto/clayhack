// What hands and tools did to the clay of the finished sculpture. A level is a hand wide there and has as much on it as it had in play, so none of it can be made of points: it is drawn dot by dot, as a
// slant and a shade, and is as fine from near by as it was in the game (slab.js). Every point of the clay says in `work` what was done to it there:
//
//   [u, v, n, 0]              n from 1: a tile or a block of wall, with stamp n - 1 pressed into it (press.js), and where on the stamp this is
//   [x, z, -g, far]           g from 1 to 6: the skin of a slab, worked as in play: 1 in the sculptor's own way (models/form/finish.js), the others as whatever it is made to look like. x, z: which square, far: how far it is to the nearest floor, or 0 where it was dug
//   [much, size, -20 - n, 0]  a rock face or a wall that is built of the same blocks as the walls of the levels in it: n is the first of the stamps of its rows, size how high two of them are
//   [much, 0, -8, 0]          a road, paved with flat stones
//   [much, way, -10 - g, 0]   the land, and rock: worked in the way g wherever it lies flat, and where it is steep, laid up in coils that were drawn down with the thumbs. way: how that is turned
import * as THREE from 'three';
import { MARKS, hands } from '../../models/form/finish.js';
import { GRAINS } from '../heaps.js';
import { SQUARE } from '../tablet.js';
import { BRIGHT, DEEP, STAMP } from './press.js';

export const SKIN = -1, ROAD = -8, landOf = (kind) => -(10 + (GRAINS[kind] ?? 0)), faceOf = (n) => -(20 + n);
export const COPY = 3;      // how many copies of a block there are, one stamp after another: heads first, then feet

const GLSL = /* glsl */`
uniform sampler2DArray uStamps; varying vec4 vWork; varying vec3 vFacing;
float wHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float wNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x), mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x), f.y) * 2.0 - 1.0; }
float wSoft(float t){ t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
// One tool, brought down again and again: rows of short strokes, no two quite alike.
float wStrokes(vec2 p, vec2 size, float way, float loose, float wide, float deep){ vec2 g = p / size; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 c = floor(g), o = (g - c - 0.5 - 0.3 * (vec2(wHash(c), wHash(c + 7.0)) - 0.5)) * size; float t = way + loose * (wHash(c + 3.0) - 0.5), u = o.x * cos(t) + o.y * sin(t), v = o.y * cos(t) - o.x * sin(t), l = size.y * 0.36; u = max(0.0, abs(u) - l * 0.55); return -deep * (0.6 + 0.4 * wHash(c + 11.0)) * (1.0 - wSoft(sqrt(u * u * 0.35 + v * v) / wide)); }
// The same ways as in play: the sculptor's own, tufts drawn with a needle, the marks of a pick, a crust that cracked, rows of thumbs, sackcloth, and raked waves.
float handDone(vec2 p){ return 1.0; }
float wWay(int way, vec2 p){
  if (way == 0 && uHand > 0.5) return handFlat(p, vec2(1.0), length(fwidth(p)) * 0.5);
  if (way == 1) return wStrokes(p, vec2(0.2, 0.34), 1.5708, 1.1, 0.045, 0.05) + wStrokes(p + vec2(0.1, 0.2), vec2(0.27, 0.41), 1.5708, 1.5, 0.05, 0.035);
  if (way == 2) return wStrokes(p, vec2(0.46, 0.4), 1.05, 0.7, 0.07, 0.065) + 0.02 * wNoise(p * 2.3);
  if (way == 3) { vec2 g = p / 0.85, c = floor(g); float a = 9.0, b = 9.0; vec2 me = c; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 n = c + vec2(i, j); float d = length(g - n - 0.15 - 0.7 * vec2(wHash(n), wHash(n + 5.0))); if (d < a) { b = a; a = d; me = n; } else if (d < b) b = d; } return -0.09 * (1.0 - wSoft((b - a) / 0.13)) + 0.03 * wHash(me + 2.0); }
  if (way == 4) { float row = floor(p.y / 0.3), x = p.x / 0.36 + 0.5 * mod(row, 2.0) + 0.2 * wHash(vec2(row, 1.0)), n = floor(x); vec2 o = vec2((x - n - 0.5) * 0.36, (fract(p.y / 0.3) - 0.42) * 0.3); return -0.06 * max(0.0, 1.0 - dot(o, o) / 0.028) + 0.015 * wHash(vec2(n, row)); }
  if (way == 5) { vec2 g = p * 4.4, c = floor(g), o = fract(g) - 0.5; bool over_ = mod(c.x + c.y, 2.0) < 0.5; float a = over_ ? o.y : o.x, b = over_ ? o.x : o.y; return 0.03 * (1.0 - 4.0 * a * a) * (1.0 - 1.6 * b * b) - 0.015; }
  float y = p.y + 0.3 * sin(p.x * 0.8 + 0.6 * wNoise(p * 0.3)) + 0.22 * wNoise(p * 0.5), l = abs(fract(y / 0.3) - 0.5) * 2.0; return -0.05 * wSoft((l - 0.35) / 0.6);
}
// A finger drawn along, and the next one beside it.
float wSmear(float along, float across, float seed){ float row = floor(across), v = fract(across) - 0.5, u = along / 3.1 + 0.62 * row + 0.5 * wHash(vec2(row, seed)), t = fract(u), n = floor(u); return -(1.0 - 4.0 * v * v) * wSoft((t - 0.25 * v * v) / 0.16) * wSoft((1.0 - t) / 0.75) * (0.75 + 0.5 * wHash(vec2(n, row + seed))); }
// Coils, laid one over another round a hill, each drawn down over the one below it by a thumb, press beside press. p: along it and up.
float wCoils(vec2 p){
  p.y += 0.1 * wNoise(vec2(p.x * 0.55, p.y * 0.4 + 7.0)) + 0.03 * wNoise(p * 2.7); float y = p.y / 0.19, k = floor(y), t = fract(y) * 2.0 - 1.0, x = p.x / (0.17 + 0.05 * wHash(vec2(k, 2.0))) + 7.0 * wHash(vec2(k, 5.0)), c = floor(x), o = (fract(x) - 0.5 + 0.22 * (wHash(vec2(c, k)) - 0.5)) * 2.0;
  float thumb = max(0.0, 1.0 - o * o * 1.1 - (t + 0.45) * (t + 0.45) * 1.3); return -0.035 * (1.0 - sqrt(max(0.0, 1.0 - t * t * 0.97))) * (1.0 - 0.55 * thumb) - 0.026 * thumb * (0.6 + 0.6 * wHash(vec2(c, k + 9.0)));
}
vec4 wStamp(vec2 uv, float n, vec2 dx, vec2 dy){ vec4 s = textureGrad(uStamps, vec3(uv, n), dx, dy); return vec4(s.gba * s.gba * ${BRIGHT.toFixed(1)}, (s.r - 0.502) * ${DEEP.toFixed(2)}); }
// Courses of blocks on a wall. p: along it and up, in blocks.
vec4 wCourse(vec2 p, float first){ float row = floor(p.y), low = mod(row, 2.0); vec2 q = p + vec2(0.37 * row, 0.0), c = floor(q); return wStamp(q - c, first + ${COPY.toFixed(1)} * low + floor(wHash(c) * ${COPY.toFixed(1)}), dFdx(p), dFdy(p)); }
// Clay that lies flat: the marks of a tool, as far as there are any (much), and under them the strokes of the fingers that smoothed it (more). size: how wide a square is.
vec4 wLies(vec2 p, int way, float much, float more, float size){
  float seen = 1.0 - smoothstep(0.1, 0.34, length(fwidth(p))), h = 0.0; if (seen * more <= 0.0) return vec4(1.0, 1.0, 1.0, 0.0); if (much > 0.0) h += much * wWay(way, p);
  vec2 q = vec2(p.x * 0.866 + p.y * 0.5, p.y * 0.866 - p.x * 0.5); q.y += 1.1 * wNoise(p * 0.17 + 3.0) + 0.12 * wNoise(p * 0.7); h = (h + 0.03 * more * wSmear(q.x, q.y / 0.54, 1.0)) * seen; return vec4(vec3(1.0 + clamp(h * 4.5, -0.3, 0.1)), h * 1.2 * size);
}
// rgb: how much more or less of each colour there is. a: how much higher the clay is.
vec4 worked(vec3 at){
  float n = vWork.z; if (abs(n) < 0.5) return vec4(1.0, 1.0, 1.0, 0.0);
  if (n > 0.0) { vec4 s = wStamp(vWork.xy, n - 1.0, dFdx(vWork.xy), dFdy(vWork.xy)); s.a *= ${(1.25 * SQUARE).toFixed(4)}; return s; }
  if (n < -19.5) {
    vec3 f = abs(normalize(vFacing)); float side = 1.0 - smoothstep(0.6, 0.85, f.y), much = vWork.x * side, k = 2.0 / max(0.05, vWork.y), first = -n - 20.0; if (much < 0.01) return vec4(1.0, 1.0, 1.0, 0.0); float a = smoothstep(0.35, 0.65, f.x / (f.x + f.z + 1e-4)); vec2 px = vec2(at.z, at.y / 0.72) * k, pz = vec2(at.x, at.y / 0.72) * k;
    vec4 s = mix(wCourse(pz, first), wCourse(px, first), a); return vec4(mix(vec3(1.0), s.rgb, much), s.a * much * 1.1 / k);
  }
  if (n < -9.5) {
    vec3 f = abs(normalize(vFacing)); float up = smoothstep(0.55, 0.8, f.y), much = vWork.x, c = cos(vWork.y), s = sin(vWork.y); vec2 p = at.xz / ${(SQUARE * 1.8).toFixed(3)}; vec4 lies = up * much > 0.0 ? wLies(vec2(c * p.x - s * p.y, s * p.x + c * p.y), int(-n + 0.5) - 10, up * much, up * much, ${(1.8 * SQUARE).toFixed(3)}) : vec4(1.0, 1.0, 1.0, 0.0); if (up >= 1.0) return lies;
    float near = (1.0 - smoothstep(0.03, 0.09, length(fwidth(at)))) * much * (1.0 - up), h = near * mix(wCoils(at.xy), wCoils(at.zy), smoothstep(0.3, 0.7, f.x / (f.x + f.z + 1e-4))); return vec4(lies.rgb * (1.0 + clamp(h * 9.0, -0.4, 0.0) + 0.08 * near), h + lies.a);
  }
  if (n < -6.5) {
    vec2 p = at.xz / 0.17, c = floor(p), me = c; float a = 9.0, b = 9.0, much = vWork.x * (1.0 - smoothstep(0.2, 0.6, length(fwidth(p)))); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 m = c + vec2(i, j); float d = length(p - m - 0.22 - 0.56 * vec2(wHash(m), wHash(m + 5.0))); if (d < a) { b = a; a = d; me = m; } else if (d < b) b = d; }
    float gap = 1.0 - wSoft((b - a) / 0.3); return vec4(vec3(1.0 - much * (0.42 * gap + 0.2 * (wHash(me + 3.0) - 0.4))), -0.022 * much * gap * gap);
  }
  return wLies(vWork.xy, int(-n + 0.5) - 1, wSoft((vWork.w - 0.7) / 0.6), wSoft((vWork.w - 0.2) / 0.3), ${SQUARE.toFixed(3)});
}`;

// The stack of all the stamps of a sculpture. set(first, bytes) puts one of them in it, and show() sends them to the graphics card.
export class Stamps {
  constructor(many) { const data = new Uint8Array(STAMP * STAMP * 4 * Math.max(1, many)); for (let i = 0; i < data.length; i += 4) data.set([128, 128, 128, 128], i); const t = (this.texture = new THREE.DataArrayTexture(data, STAMP, STAMP, Math.max(1, many))); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; }
  set(first, bytes) { this.texture.image.data.set(bytes, first * STAMP * STAMP * 4); }
  show() { this.texture.needsUpdate = true; }
  dispose() { this.texture.dispose(); }
}
const swap = (s, part, a, b) => { if (!s[part].includes(a)) throw new Error(`worked: no ${a}`); s[part] = s[part].replace(a, b); };
// Clay on which all of that is to be seen. m: any clay of the kit's. uniform: { value: the texture of the stamps }
export function worked(m, uniform) {
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (s) => {
    was(s); Object.assign(s.uniforms, hands, { uStamps: uniform }); swap(s, 'vertexShader', '#include <common>', '#include <common>\nattribute vec4 work; varying vec4 vWork; varying vec3 vFacing;'); swap(s, 'vertexShader', '#include <begin_vertex>', '#include <begin_vertex>\nvWork = vec4(work.xy, work.z, work.w) * vec4(vec2(1.0 / 256.0), 1.0, 1.0 / 256.0); vFacing = normal;');
    swap(s, 'fragmentShader', '#include <common>', '#include <common>\nprecision highp sampler2DArray;'); swap(s, 'fragmentShader', 'float clayH;', 'float clayH; vec4 clayWork = worked(vClayPos); diffuseColor.rgb *= clayWork.rgb;'); swap(s, 'fragmentShader', 'float clayTone = ', 'clayH += clayWork.a;\nfloat clayTone = '); swap(s, 'fragmentShader', 'void main() {', `${MARKS}${GLSL}\nvoid main() {`);
  }; m.customProgramCacheKey = () => `${key}-worked`; return m;
}
