// From the dream to what is really there, and back. When the hero dies nobody imagines the dungeon any more: from where they lie the dream blows away over the floor, out past the edge of the map, and what it leaves behind
// is the clay on the table, as the map shows it (tower.js): plain daylight, no lamps, and the brighter dough of a slab in the hand. If they go on, the dream comes in again from all sides as a fog, closes over the hero last, and
// is gone. While it is on its way the place is drawn twice, once each way, and this pass between the scene and the lens puts the two together. It goes by where things are, not by where they are in the picture.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';
const FPS = 12;      // as everything here is posed (stage.js)

export const OUTWARD = 1.7, INWARD = 1.6;      // how long it takes to blow away, and to come back, in seconds
const EDGE = 3.2, { max, min } = Math, soft = (t) => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); };      // EDGE: how far past the last square it has to go until nothing of the fog is left, in squares

// How far from the hero the edge of the dream is, in squares, when `gone` of it has gone (0 to 1), and there are `far` squares to see. It starts off slowly from the hero, and is as slow when it gets back to them.
export const edgeAt = (gone, far) => -EDGE + (far + 2 * EDGE) * (0.35 * gone + 0.65 * gone * gone);
// The light on the table: that of the map. The lamp stays where it is, so that no shadow jumps.
export const TABLE = { key: [0xffecd2, 2.35], fill: [0xeeeaff, 0xc4aca4, 1.25], rim: [0xffe2bc, 0.6], air: 0x8a6a4c, vignette: 0.2 };

const LOOK = /* glsl */`uniform sampler2D tDiffuse, tReal, tDepth; uniform mat4 uBack; uniform vec3 uEye, uHeart, uMist, uGlint; uniform float uEdge, uFar, uTime, uThick; varying vec2 vUv;
  float h(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
  float curls(vec3 p){ p += 0.7 * noise(p * 0.7 + 3.0); return 0.55 * noise(p) + 0.3 * noise(p * 2.1 + 7.0) + 0.15 * noise(p * 4.3 + 1.0); }
  // How far beyond the edge a place is: under 0 it is awake.
  float beyond(vec3 p){ return min(length(p.xz - uHeart.xz), uFar) + 2.0 * (curls(vec3(p.xz * 0.6, uTime * 0.35)) - 0.5) - uEdge; }
  void main(){
    vec4 at = uBack * vec4(vec3(vUv, texture2D(tDepth, vUv).r) * 2.0 - 1.0, 1.0); vec3 p = at.xyz / at.w, to = normalize(p - uEye);
    float e = beyond(p); vec3 c = mix(texture2D(tReal, vUv).rgb, texture2D(tDiffuse, vUv).rgb, smoothstep(-0.35, 0.35, e));
    // The fog is thickest at the edge, and comes in over the walls and the slab. One looks through some of it before one gets to what is there. Where it curls towards the light it is pale, and in its folds violet.
    float clear = 1.0, bright = 0.0, folds = 0.0; for (int i = 0; i < 8; i++) {
      vec3 q = p - to * (float(i) + 0.4 * h(vec3(gl_FragCoord.xy, 1.0))) * 0.42; float b = min(length(q.xz - uHeart.xz), uFar) - uEdge, w = b < 0.0 ? 0.7 + 1.1 * uThick : 1.1 + 0.9 * uThick; float bank = exp(-b * b / (w * w)), high = 1.0 - smoothstep(1.3, 3.0, q.y);
      vec2 o = q.xz - uHeart.xz; float turn = 0.5 * sin(uTime * 0.7 + 0.45 * length(o)) + 0.12 * uEdge, cs = cos(turn), sn = sin(turn); vec3 s = vec3(cs * o.x - sn * o.y, q.y * 1.4 - uTime * 0.55, sn * o.x + cs * o.y) * 0.8; float k = curls(s), d = bank * high * smoothstep(0.6 - 0.2 * uThick, 0.86 - 0.08 * uThick, k + 0.12 * bank); clear *= 1.0 - d * mix(0.28, 0.34, uThick); bright += d * clear; folds += d * clear * smoothstep(0.45, 0.75, k);
    }
    c = mix(c, mix(uMist * 0.55, uMist * 1.15 + vec3(0.12, 0.08, 0.0), clamp(folds / max(bright, 0.01), 0.0, 1.0)), 0.86 * (1.0 - clear));
    // Glints in it: a few points that come and go.
    vec3 g = floor(p * 5.0), o = fract(p * 5.0) - 0.5; float seed = h(g + 11.0), on = step(0.955, seed) * exp(-e * e / (1.6 + 2.0 * uThick)) * pow(max(0.0, sin(uTime * 5.0 + seed * 900.0)), 3.0); c += uGlint * on * smoothstep(0.42, 0.0, length(o));
    gl_FragColor = vec4(c, 1.0);
  }`;

export class Waking extends Pass {
  // draw(target): draws the place as it really is.
  constructor(camera, draw) {
    super(); this.camera = camera; this.draw = draw; this.enabled = false; this.real = null; this.w = this.h = 4; const v = (value) => ({ value });
    this.look = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: LOOK,
      uniforms: { tDiffuse: v(null), tReal: v(null), tDepth: v(null), uBack: v(new THREE.Matrix4()), uEye: v(new THREE.Vector3()), uHeart: v(new THREE.Vector3()), uMist: v(new THREE.Color(0.58, 0.47, 0.95)), uGlint: v(new THREE.Color(2.2, 1.9, 1.3)), uEdge: v(0), uFar: v(20), uTime: v(0), uThick: v(0) } }); this.quad = new FullScreenQuad(this.look);
  }
  // gone: how much of the dream has. back: it is on its way in. heart: where the hero is. far: how many squares there are to see. Returns whether there is anything to do.
  set({ gone, back, heart, far, time }) {
    const u = this.look.uniforms; this.enabled = gone > 0 && gone < 1; if (!this.enabled) { this.drop(); return false; } u.uHeart.value.copy(heart); u.uFar.value = far; u.uEdge.value = edgeAt(gone, far); u.uTime.value = Math.floor((time % 600) * FPS) / FPS;
    const thick = back ? 1 : 0.12; u.uThick.value += (thick - u.uThick.value) * 0.12; if (this.fresh) { u.uThick.value = thick; this.fresh = false; } return true;
  }
  // The second picture is as big as the first, so it is only there while it is needed.
  drop() { this.fresh = true; this.real?.depthTexture.dispose(); this.real?.dispose(); this.real = null; }
  setSize(w, h) { this.w = w; this.h = h; this.real?.setSize(w, h); }
  render(renderer, write, read) {
    this.real ||= new THREE.WebGLRenderTarget(this.w, this.h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(this.w, this.h) }); this.draw(this.real);
    const u = this.look.uniforms, c = this.camera; u.tDiffuse.value = read.texture; u.tReal.value = this.real.texture; u.tDepth.value = this.real.depthTexture; u.uEye.value.setFromMatrixPosition(c.matrixWorld); u.uBack.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse);
    renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.drop(); this.look.dispose(); this.quad.dispose(); }
}

// What is really there does not move: it is solid clay. This is what time it was when the dream began to go, for all that the clay itself shows of time: how a flame licks, how water runs, the finger marks that change from pose to pose.
export class Halt {
  constructor() { this.clocks = []; this.at = null; this.frame = 0; }
  // From now on it is this late, until off().
  on(frame) { if (this.at) return; this.at = this.clocks.map((c) => c.value); this.frame = frame; }
  off() { this.at = null; }
  // For as long as draw() takes it is as late as it was then. boil: gives all the clay the marks of a pose (claykit.js).
  hold(draw, frame, boil) { if (!this.at) { draw(); return; } const now = this.clocks.map((c) => c.value); this.clocks.forEach((c, i) => { c.value = this.at[i] ?? c.value; }); boil(this.frame); try { draw(); } finally { this.clocks.forEach((c, i) => { c.value = now[i]; }); boil(frame); } }
}

// Calls draw() with the place lit as it really is, and puts back all that it changed. set: the three lamps (claySet). lamps: whatever else shines there. clay: how real the clay is (worked.js).
export function awake({ scene, set: { key, fill, rim }, lamps, clay }, draw) {
  const all = [key, fill, rim, ...lamps], was = all.map((l) => [l.intensity, l.color.getHex(), l.groundColor?.getHex()]), { fog } = scene, dark = [scene.background.getHex(), fog.color.getHex(), fog.near, fog.far];
  for (const l of lamps) l.intensity = 0; for (const [l, [color, much]] of [[key, TABLE.key], [rim, TABLE.rim]]) { l.color.set(color); l.intensity = much; } fill.color.set(TABLE.fill[0]); fill.groundColor.set(TABLE.fill[1]); fill.intensity = TABLE.fill[2];
  scene.background.set(TABLE.air); fog.color.set(TABLE.air); fog.near *= 1.5; fog.far *= 1.8; clay.value = 1;
  try { draw(); } finally { all.forEach((l, i) => { l.intensity = was[i][0]; l.color.setHex(was[i][1]); l.groundColor?.setHex(was[i][2]); }); scene.background.setHex(dark[0]); fog.color.setHex(dark[1]); [, , fog.near, fog.far] = dark; clay.value = 0; }
}
