// The light of the imagination. While the game is played everything is seen in the sculptor's head, as in the old clay films: they were lit by a few low lamps and taken very slowly, so that what is bright bleeds
// a little warmth into what is round it, no shadow is quite black but as blue as an evening, and the edge of the set is lost in a haze. The class, the stairs, the kiln and the finished sculpture are real, and
// are seen as they are. It is a pass between the scene and the lens. `amount` says how much of it there is, from 0 (awake) to 1, and with 0 it is skipped and costs nothing.
// What is in the middle, where the hero is, keeps its colours: NetHack tells things apart by them. It never makes clay lighter than it is, only the dark deeper: the marks in light clay are lost first.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

export const FALL = 1.8;      // how long it takes to fall into it, or to wake up, in seconds
export const LAMP = 0.08;    // how much stronger the hero's own light is in it
const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', quarter = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false });

// What is brighter than plain clay in the light (flames, and where they fall close by), at a quarter of the size, and then that smeared out to the sides and up and down.
const BRIGHT = /* glsl */`uniform sampler2D tDiffuse; uniform vec2 uPixel; varying vec2 vUv;
  void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) c += min(texture2D(tDiffuse, vUv + uPixel * (vec2(i & 1, i >> 1) * 2.0 - 1.0)).rgb, 4.0); c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.7, 3.6, l), 1.0); }`;
const SMEAR = /* glsl */`uniform sampler2D tDiffuse; uniform vec2 uBy; varying vec2 vUv;
  void main(){ vec3 c = vec3(0.0); float all = 0.0; for (int i = -8; i <= 8; i++) { float x = float(i) / 8.0, w = exp(-x * x * 3.2); c += texture2D(tDiffuse, vUv + uBy * x).rgb * w; all += w; } gl_FragColor = vec4(c / all, 1.0); }`;
const LOOK = /* glsl */`uniform sampler2D tDiffuse, tGlow; uniform float uAmount, uAspect, uGlow, uDusk, uMist, uPool; uniform vec2 uMid; uniform vec3 uShade, uLamp, uHaze; varying vec2 vUv;
  void main(){
    vec3 c = texture2D(tDiffuse, vUv).rgb, was = c; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec2 q = (vUv - uMid) * vec2(uAspect, 1.0); float r = length(q * vec2(0.8, 1.0)), rim = smoothstep(0.3, 0.92, r);
    // The shadows are blue like the evening, and never quite black: at the edge, that is. A brown door by the hero is to stay brown. The lights are warm.
    float low = 1.0 - smoothstep(0.0, 0.3, l), high = smoothstep(0.22, 0.95, l);
    c *= clamp(pow(max(l, 0.004) / 0.3, 0.2), 0.62, 1.0);
    float dusk = low * uDusk * mix(0.12, 0.62, rim); c = mix(c, mix(c, vec3(l), 0.35) * uShade * 2.0, dusk) + uShade * dusk * 0.012; c *= mix(vec3(1.0), uLamp, high * 0.4);
    // A pool of lamplight round the hero, which runs out into the dusk.
    c *= mix(mix(vec3(1.0), uLamp, 0.3), mix(vec3(1.0), uShade * 2.0, 0.45) * 0.62, rim * uPool);
    // The brightest clay is held back a little, all its colours alike, so that its marks stay.
    float top = max(c.r, max(c.g, c.b)), over = max(top - 0.55, 0.0); c *= (top - over + over / (1.0 + 0.45 * over)) / max(top, 0.001);
    // Haze. It only ever lies at the edge, most of it far off, and keeps still.
    c = mix(c, uHaze, smoothstep(0.45, 1.05, r) * uMist * (0.4 + 0.25 * vUv.y));
    vec3 g = texture2D(tGlow, vUv).rgb * uLamp * vec3(1.0, 0.72, 0.5) * uGlow; c += g / (1.0 + 1.6 * l);      // less where it is light already, so that nothing is lost in it
    gl_FragColor = vec4(mix(was, c, uAmount), 1.0);
  }`;

// The dusk of a place: its own dark, but lighter, and on the way to violet. It adds up to about the same light wherever it is, so that no place is darker for it.
const VIOLET = new THREE.Color(0x4f66c0), WHITE = new THREE.Color(0xffffff);
export function duskOf(night, by = VIOLET) { const c = new THREE.Color(night), most = Math.max(c.r, c.g, c.b, 1e-4); c.multiplyScalar(1 / most).lerp(by, 0.75); return c.multiplyScalar(0.5 / (0.3 * c.r + 0.5 * c.g + 0.2 * c.b)); }

export class Dream extends Pass {
  constructor() {
    super(); this.enabled = false; this.amount = this.share = 0; this.far = 1; this.a = quarter(); this.b = quarter(); const make = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, uniforms: { tDiffuse: { value: null }, ...uniforms } }), v = (value) => ({ value });
    this.bright = make(BRIGHT, { uPixel: v(new THREE.Vector2()) }); this.smear = make(SMEAR, { uBy: v(new THREE.Vector2()) }); this.wide = 1; this.look = make(LOOK, { tGlow: v(null), uAmount: v(0), uAspect: v(1), uGlow: v(0.3), uDusk: v(1), uMist: v(0.3), uPool: v(1), uMid: v(new THREE.Vector2(0.5, 0.5)), uShade: v(new THREE.Color()), uLamp: v(new THREE.Color(1, 0.9, 0.74)), uHaze: v(new THREE.Color()) });
    this.quad = new FullScreenQuad(this.look); this.air({});
  }
  // What it is like for the hero there, just now: night: the dark of the place, as a colour. wet: under water. blind, dizzy. day: a place full of light. first: how far it is seen with their eyes, from 0 to 1, where the edge of the picture is not the edge of anything.
  air({ night = 0x1d1726, wet = false, blind = false, dizzy = false, day = false, first = 0 }) {
    const u = this.look.uniforms, shade = duskOf(night, wet ? new THREE.Color(0x3f8fb0) : VIOLET); u.uShade.value.copy(shade); u.uLamp.value.set(...(wet ? [0.87, 0.97, 1] : [1, 0.9, 0.74])); u.uHaze.value.copy(shade).lerp(WHITE, day ? 0.5 : 0.06).multiplyScalar(day ? 0.7 : 0.3);
    u.uDusk.value = blind ? 0.4 : day ? 0.5 : 1; u.uGlow.value = (blind ? 0.15 : dizzy ? 0.7 : 0.3) * (1 - 0.65 * first); u.uPool.value = (1 - 0.45 * first) * (day ? 0.5 : 1); u.uMist.value = (1 - 0.6 * first) * (blind ? 0.15 : 0.6);
  }
  // Towards the imagination (1) or out of it (0). now: at once. Says whether that changed anything.
  toward(goal, dt, now = false) { const was = this.share; this.share = now ? goal : was < goal ? Math.min(goal, was + dt / FALL) : Math.max(goal, was - dt / FALL); this.fade(this.far); return this.share !== was; }
  // far: how much of it is left from where it is seen (zoom.js).
  fade(far) { this.far = far; const k = this.share; this.amount = k * k * (3 - 2 * k) * far; this.enabled = this.amount > 0; }
  setSize(w, h) { const a = Math.max(1, w >> 2), b = Math.max(1, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.bright.uniforms.uPixel.value.set(1 / w, 1 / h); this.look.uniforms.uAspect.value = w / h; this.wide = w / h; }
  draw(renderer, material, from, to) { material.uniforms.tDiffuse.value = from; this.quad.material = material; renderer.setRenderTarget(to); this.quad.render(renderer); }
  render(renderer, write, read) {
    const by = this.smear.uniforms.uBy.value, far = 0.05; this.draw(renderer, this.bright, read.texture, this.a); by.set(far / this.wide, 0); this.draw(renderer, this.smear, this.a.texture, this.b); by.set(0, far); this.draw(renderer, this.smear, this.b.texture, this.a);
    const u = this.look.uniforms; u.tGlow.value = this.a.texture; u.uAmount.value = this.amount; this.draw(renderer, this.look, read.texture, this.renderToScreen ? null : write);
  }
  dispose() { for (const o of [this.a, this.b, this.bright, this.smear, this.look, this.quad]) o.dispose(); }
}
