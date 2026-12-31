// The camera, after the light: a macro lens on a tabletop set. A band of it is sharp and what is before and behind goes soft, the corners are a little darker, and there is a fine grain in it.
// It is clayLens of the clay kit (claymation/post, MIT, Copyright (c) 2026 Narinthon Yangngam), but for the buffers it works in. Only the scene needs one that has a depth and takes four samples of every dot, for
// smooth edges. All that is done to the picture after that is done to whole dots, in two plain ones by turns: to draw each of those steps four times over looks the same, and took longer than the scene.
import * as THREE from 'three';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const TILT = {
  uniforms: { tDiffuse: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uRes: { value: new THREE.Vector2(1, 1) }, uFocus: { value: 0.5 }, uBand: { value: 0.18 }, uBlur: { value: 2.5 } }, vertexShader: VERTEX,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform vec2 uDir; uniform vec2 uRes; uniform float uFocus; uniform float uBand; uniform float uBlur;
    varying vec2 vUv;
    void main(){
      float d = max(abs(vUv.y - uFocus) - uBand, 0.0);
      float r = clamp(d * 4.0, 0.0, 1.0) * uBlur;
      if (r <= 0.0) { gl_FragColor = texture2D(tDiffuse, vUv); return; }      // in the sharp band all 17 would be the same dot
      vec2 stp = uDir / uRes * r * (uRes.y / 720.0) * 0.75;
      // A Gaussian (sigma 1.95 steps, reaching 5.2 steps) taken in 17 taps. With fewer, wider taps a small bright
      // spot in the blurred band, such as the highlight on a bead eye, breaks up into a grid of dots.
      vec4 sum = vec4(0.0); float wsum = 0.0;
      for (int i = -8; i <= 8; i++) {
        float x = float(i) * 0.65;
        float w = exp(-x * x / 7.605);
        sum += texture2D(tDiffuse, vUv + stp * x) * w; wsum += w;
      }
      gl_FragColor = sum / wsum;
    }`,
};
const FINISH = {
  uniforms: { tDiffuse: { value: null }, uVignette: { value: 0.28 }, uGrain: { value: 0.035 }, uSeed: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } }, vertexShader: VERTEX,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uVignette; uniform float uGrain; uniform float uSeed; uniform vec2 uRes;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed) * 43758.5453); }
    float luma(vec4 c){ return dot(c.rgb, vec3(0.299, 0.587, 0.114)); }
    // Dark clay in front of bright paper keeps steps along its edge: the samples are averaged as light, before the tone
    // curve. So look which way an edge runs and average along it (the short form of FXAA, by Timothy Lottes).
    vec4 smoothed(){
      vec2 px = 1.0 / uRes; vec4 m = texture2D(tDiffuse, vUv);
      float a = luma(texture2D(tDiffuse, vUv + px * vec2(-0.5, -0.5))), b = luma(texture2D(tDiffuse, vUv + px * vec2(0.5, -0.5)));
      float c = luma(texture2D(tDiffuse, vUv + px * vec2(-0.5, 0.5))), d = luma(texture2D(tDiffuse, vUv + px * vec2(0.5, 0.5))), l = luma(m);
      float lo = min(l, min(min(a, b), min(c, d))), hi = max(l, max(max(a, b), max(c, d)));
      if (hi - lo < max(0.04, hi * 0.1)) return m;
      vec2 dir = vec2((c + d) - (a + b), (a + c) - (b + d));
      dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((a + b + c + d) * 0.03, 0.008)), -4.0, 4.0) * px;
      vec4 near = 0.5 * (texture2D(tDiffuse, vUv - dir * 0.1667) + texture2D(tDiffuse, vUv + dir * 0.1667));
      vec4 far = 0.5 * near + 0.25 * (texture2D(tDiffuse, vUv - dir * 0.5) + texture2D(tDiffuse, vUv + dir * 0.5));
      float f = luma(far); return f < lo || f > hi ? near : far;
    }
    void main(){
      vec4 c = smoothed();
      vec2 q = vUv - 0.5; q.x *= uRes.x / uRes.y;
      c.rgb *= 1.0 - uVignette * smoothstep(0.35, 1.05, length(q));
      c.rgb += (h(floor(vUv * uRes)) - 0.5) * uGrain;
      gl_FragColor = c;
    }`,
};

// The passes, one after the other, the last of them onto the page. The first draws the scene. It has as much of EffectComposer (three.js) as is needed here.
class Passes {
  constructor(renderer) {
    const buffer = (more) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...more }); Object.assign(this, { renderer, passes: [], w: 4, h: 4, scene: buffer({ depthBuffer: true, samples: 4 }), plain: [buffer(), buffer()] });
  }
  addPass(pass) { this.insertPass(pass, this.passes.length); }
  insertPass(pass, i) { this.passes.splice(i, 0, pass); pass.setSize(this.w, this.h); }
  setSize(w, h) { Object.assign(this, { w, h }); for (const o of [this.scene, ...this.plain, ...this.passes]) o.setSize(w, h); }
  render() {
    const { renderer: r, plain: [a, b] } = this, had = r.getRenderTarget(), on = this.passes.filter((p) => p.enabled); let from = this.scene, to = a;
    on.forEach((p, i) => { p.renderToScreen = i === on.length - 1; p.render(r, to, from, 0, false); if (p.needsSwap) { from = to; to = to === a ? b : a; } }); r.setRenderTarget(had);
  }
}

// focus: how high in the picture the sharp band is, from 0 (at the bottom) to 1. band: how wide it is. blur: 0 for no blur at all. Call setSize after the size of the renderer has changed. frame: another grain for each.
export function clayLens(renderer, scene, camera, look = {}) {
  const composer = new Passes(renderer), size = new THREE.Vector2(), h = new ShaderPass(TILT), v = new ShaderPass(TILT), f = new ShaderPass(FINISH); v.uniforms.uDir.value.set(0, 1);
  for (const p of [new RenderPass(scene, camera), h, v, new OutputPass(), f]) composer.addPass(p);
  const set = ({ focus, band, blur, vignette, grain } = {}) => {
    for (const p of [h, v]) { const u = p.uniforms; if (focus != null) u.uFocus.value = focus; if (band != null) u.uBand.value = band; if (blur != null) { u.uBlur.value = blur; p.enabled = blur > 0; } }      // two full screens of nothing otherwise
    if (vignette != null) f.uniforms.uVignette.value = vignette; if (grain != null) f.uniforms.uGrain.value = grain;
  };
  const setSize = () => { renderer.getSize(size).multiplyScalar(renderer.getPixelRatio()); composer.setSize(size.x, size.y); for (const p of [h, v, f]) p.uniforms.uRes.value.copy(size); };
  set({ focus: 0.45, band: 0.16, blur: 2.5, vignette: 0.28, grain: 0.03, ...look }); setSize();
  return { composer, set, setSize, render(frame = 0) { f.uniforms.uSeed.value = (frame % 101) * 0.731; composer.render(); } };
}
