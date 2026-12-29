// Hot air. A pass between the scene and the lens: over lava the picture shimmers and swims, and the glow spreads beyond its edges.
// The same pass makes everything sway under water, and when nothing is quite what it seems.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/addons/postprocessing/Pass.js';

const SHADER = {
  uniforms: { tDiffuse: { value: null }, tHeat: { value: null }, uTime: { value: 0 }, uAspect: { value: 1 }, uHeat: { value: 1 }, uSway: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse, tHeat; uniform float uTime, uAspect, uHeat, uSway; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y) * 2.0 - 1.0; }
    void main(){
      vec2 q = vec2(vUv.x * uAspect, vUv.y), by = vec2(0.0); float here = texture2D(tHeat, vUv).r, above = here, near = 0.0;
      // Heat rises: a place is hot when there is lava at it or a little way below it.
      for (int i = 1; i <= 6; i++) above = max(above, texture2D(tHeat, vUv - vec2(0.0, float(i) * 0.014)).r * (1.0 - float(i) / 7.0));
      for (int i = 0; i < 16; i++) { float a = float(i) * 2.4, r = 0.075 * sqrt((float(i) + 0.5) / 16.0); near += texture2D(tHeat, vUv + vec2(cos(a) / uAspect, sin(a)) * r).r; }
      near /= 16.0;
      by += above * uHeat * 0.0032 * vec2(noise(q * vec2(34.0, 22.0) - vec2(0.0, uTime * 2.6)), 0.6 * noise(q * vec2(30.0, 26.0) + vec2(9.0, -uTime * 2.2)));
      by += here * uHeat * 0.0035 * vec2(sin(q.y * 38.0 + uTime * 1.5 + 2.0 * noise(q * 7.0 + uTime * 0.2)), cos(q.x * 33.0 - uTime * 1.2 + 2.0 * noise(q * 6.0 - uTime * 0.2)));
      by += uSway * vec2(sin(q.y * 17.0 + uTime * 1.5), 0.7 * cos(q.x * 14.0 - uTime * 1.2));
      vec4 c = texture2D(tDiffuse, clamp(vUv + vec2(by.x / uAspect, by.y), 0.001, 0.999));
      c.rgb += vec3(1.0, 0.30, 0.05) * near * (1.0 - 0.9 * here) * uHeat * (0.16 + 0.03 * sin(uTime * 2.3));
      gl_FragColor = c;
    }`,
};

export class Heat extends Pass {
  constructor(camera) {
    super(); this.camera = camera; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0); this.pairs = new Set(); this.sway = 0; this.strength = 1; this.solid = false;
    this.mask = new THREE.WebGLRenderTarget(4, 4); this.white = new THREE.MeshBasicMaterial({ color: 0xffffff }); this.black = new THREE.MeshBasicMaterial({ color: 0 }); this.walls = new Set(); this.material = new THREE.ShaderMaterial({ ...SHADER, uniforms: THREE.UniformsUtils.clone(SHADER.uniforms) }); this.quad = new FullScreenQuad(this.material); this.enabled = false;
  }
  // Follow a mesh of hot things, drawn in instances. Or, not hot, of walls: from inside, nobody sees the glow through them (`solid`).
  watch(mesh, hot = true) { const twin = new THREE.InstancedMesh(mesh.geometry, hot ? this.white : this.black, 1); twin.instanceMatrix = mesh.instanceMatrix; twin.count = 0; twin.visible = false; twin.frustumCulled = false; this.scene.add(twin); (hot ? this.pairs : this.walls).add([mesh, twin]); }
  // Whether there is anything to do this time. When not, the pass is skipped and costs nothing.
  ready(time) {
    let hot = false; for (const [mesh, twin] of this.pairs) { twin.count = mesh.count; twin.visible = mesh.visible && mesh.count > 0; hot ||= twin.visible; }
    this.hot = hot && this.strength > 0; for (const [mesh, twin] of this.walls) { twin.count = mesh.count; twin.visible = this.solid && mesh.visible && mesh.count > 0; }
    this.material.uniforms.uTime.value = time % 600; return (this.enabled = this.hot || this.sway > 0);
  }
  setSize(w, h) { this.mask.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2)); this.material.uniforms.uAspect.value = w / h; }
  render(renderer, write, read) {
    const u = this.material.uniforms; renderer.setRenderTarget(this.mask); if (this.hot) renderer.render(this.scene, this.camera); else renderer.clear();
    u.tDiffuse.value = read.texture; u.tHeat.value = this.mask.texture; u.uHeat.value = this.hot ? this.strength : 0; u.uSway.value = this.sway;
    renderer.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(renderer);
  }
  dispose() { this.mask.dispose(); this.material.dispose(); this.white.dispose(); this.black.dispose(); this.quad.dispose(); }
}
