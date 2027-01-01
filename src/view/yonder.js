// What is round the title (title.js): the real workshop, in which the heroes stand on a tiny rack on somebody's bench. It is a scene of its own, in the sizes of the workshop, where everything is as big as it really is (size.js), and is seen by the same
// camera as the heroes, only that much nearer to everything. So nothing in it has to be made any other size than it has anywhere else. It is drawn first, and the rack over it.
// One looks at the heroes from very close by, as through a macro lens: whatever is nearer or further off than they are goes soft, and the more so the further (coc). What is behind the rack is all there, so there is no rim round anybody.
import * as THREE from 'three';
import { clay } from 'claymation/kit';
import { lump } from '../models/bodies/lump.js';
import { K, SPOT } from './desk.js';
import { NOISE, swap } from './table.js';

const NEAR = 0.04, FAR = 70, OPEN = 0.0135, MOST = 0.032, LAMPS = 5;      // OPEN: how wide the lens is, MOST: how soft anything gets, as a part of the height of the picture. LAMPS: as many as the stage has (stage.js), or all that is made of clay would need another program for the graphics card here
const VERTEX = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }';
// How far out of the focus something is, as the radius of the spot that a point of it makes. Below 0 it is before it.
const COC = /* glsl */`uniform sampler2D tColor, tDepth; uniform float uFocus, uOpen, uMost; varying vec2 vUv;
float coc(vec2 at) { float z = ${(NEAR * FAR).toFixed(4)} / (${FAR.toFixed(2)} - texture2D(tDepth, at).x * ${(FAR - NEAR).toFixed(4)}); return clamp(uOpen * (1.0 / uFocus - 1.0 / z), -uMost, uMost); }`;
const READY = `${COC}\nvoid main() { gl_FragColor = vec4(min(texture2D(tColor, vUv).rgb, vec3(6.0)), coc(vUv)); }`;
// Each place gathers what the spots of those round it leave on it. What is further off than it is never spreads over it by more than its own.
const GATHER = /* glsl */`uniform sampler2D tColor; uniform float uMost, uWide; varying vec2 vUv;
void main() {
  vec4 own = texture2D(tColor, vUv); vec3 sum = own.rgb; float n = 1.0, turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831, soft = uMost * 0.12;
  for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + 0.5) / 56.0) * uMost, a = turn + float(i) * 2.39996; vec4 s = texture2D(tColor, vUv + vec2(cos(a) / uWide, sin(a)) * r); float much = abs(s.a); if (s.a > own.a) much = min(much, abs(own.a) * 2.0); sum += mix(sum / n, s.rgb, smoothstep(r - soft, r + soft, much)); n += 1.0; }
  gl_FragColor = vec4(sum / n, own.a);
}`;
const SMOOTH = /* glsl */`uniform sampler2D tColor; uniform float uWide; varying vec2 vUv;
void main() { vec4 own = texture2D(tColor, vUv); vec2 d = vec2(1.0 / uWide, 1.0) * abs(own.a) * 0.2; vec3 sum = own.rgb * 2.0; for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 12.0) * 1.6; sum += texture2D(tColor, vUv + d * r * vec2(cos(a), sin(a))).rgb; } gl_FragColor = vec4(sum / 14.0, own.a); }`;
const SHOWN = `${COC}\nuniform sampler2D tSoft; void main() { gl_FragColor = vec4(mix(texture2D(tColor, vUv).rgb, texture2D(tSoft, vUv).rgb, smoothstep(0.0008, 0.0035, abs(coc(vUv)))), 1.0); }`;
const pass = (fragmentShader, names) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(names.map((n) => [n, { value: null }])), vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
const buffer = (more) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...more });

export class Yonder {
  constructor(stage) {
    Object.assign(this, { stage, scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), stale: true, focus: 1, soft: [0, 0], lamp: null, seen: '', size: new THREE.Vector2() }); const { scene } = this; scene.background = new THREE.Color(0); scene.fog = new THREE.Fog(0, 40, 110);
    const key = (this.key = new THREE.DirectionalLight(0xffffff, 1)); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.00012; key.shadow.normalBias = 0.012; key.target.position.set(0, 0, 5);
    this.fill = new THREE.HemisphereLight(0xffffff, 0xffffff, 1); this.rim = new THREE.DirectionalLight(0xffffff, 1); this.torch = new THREE.PointLight(0xffffff, 0, 9, 1.6); scene.add(key, key.target, this.fill, this.rim, this.torch); for (let i = 0; i < LAMPS; i++) scene.add(new THREE.PointLight(0xffffff, 0, 1, 1.5));
    this.sharp = buffer({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.halves = [buffer(), buffer()];
    this.passes = { ready: pass(READY, ['tColor', 'tDepth', 'uFocus', 'uOpen', 'uMost']), gather: pass(GATHER, ['tColor', 'uMost', 'uWide']), smooth: pass(SMOOTH, ['tColor', 'uWide']), shown: pass(SHOWN, ['tColor', 'tDepth', 'tSoft', 'uFocus', 'uOpen', 'uMost']) };
    const sheet = () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); m.frustumCulled = false; return m; }; this.page = sheet(); this.pages = new THREE.Scene(); this.pages.add(this.page); this.flat = new THREE.Camera();
    // What is drawn of it in the other scene: a sheet behind all else. Just before that it is brought up to date, when it is known from where the picture is taken.
    const back = (this.back = sheet()); back.material = this.passes.shown; back.renderOrder = -1000; back.onBeforeRender = (r, _, camera) => this.draw(r, camera);
  }
  // Where something in the sizes of the title is in the workshop.
  static at(x, y, z) { return new THREE.Vector3(SPOT.x + x / K, SPOT.y + y / K, SPOT.z + z / K); }
  // home: where the middle of the rack is in the other scene. focus: how far off that is which is looked at, in the sizes there.
  aim(c, home, focus) {
    const me = this.camera; me.position.copy(Yonder.at(c.position.x - home, c.position.y, c.position.z)); me.quaternion.copy(c.quaternion); this.focus = focus / K; this.follow(c);
  }
  follow(c) { const me = this.camera; Object.assign(me, { fov: c.fov, aspect: c.aspect, near: NEAR, far: FAR, view: c.view && { ...c.view } }); me.updateProjectionMatrix(); me.updateMatrixWorld(); }
  draw(r, c) {
    this.follow(c); const { size, sharp, halves: [a, b], passes: P, page, camera } = this; r.getDrawingBufferSize(size); const key = `${size.x} ${size.y} ${this.focus.toFixed(4)} ${[...camera.matrixWorld.elements, ...camera.projectionMatrix.elements].map((v) => v.toFixed(5))}`; if (!this.stale && key === this.seen) return;
    const had = r.getRenderTarget(), { autoClear } = r; r.autoClear = true; if (sharp.width !== size.x || sharp.height !== size.y) { sharp.setSize(size.x, size.y); for (const h of [a, b]) h.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2)); }
    // How soft its shadows are is the same number for all clay there is, so it is lent to this scene and given back.
    const lamp = this.lamp?.value, was = lamp?.toArray(); lamp?.set(...this.soft); r.shadowMap.needsUpdate = this.stale; r.setRenderTarget(sharp); r.render(this.scene, camera); lamp?.set(...was);
    const most = Math.min(MOST, OPEN * Math.max(1 / this.focus, 0.4)), go = (m, to, o) => { for (const [n, v] of Object.entries(o)) m.uniforms[n].value = v; if (!to) return; page.material = m; r.setRenderTarget(to); r.render(this.pages, this.flat); }, eye = { tColor: sharp.texture, tDepth: sharp.depthTexture, uFocus: this.focus, uOpen: OPEN, uMost: most };
    go(P.ready, a, eye); go(P.gather, b, { tColor: a.texture, uMost: most, uWide: camera.aspect }); go(P.smooth, a, { tColor: b.texture, uWide: camera.aspect }); go(P.shown, null, { ...eye, tSoft: a.texture }); r.setRenderTarget(had); r.autoClear = autoClear; this.stale = false; this.seen = key;
  }
  // While the title is not to be seen, its pictures take up no room on the graphics card. They are made again when they are needed.
  away() { for (const t of [this.sharp, ...this.halves]) t.dispose(); const { shadow } = this.key; shadow.map?.dispose(); shadow.map = null; this.stale = true; }
  warm(o) { const r = this.stage.renderer, had = r.getRenderTarget(); r.setRenderTarget(this.sharp); r.compile(o, this.camera, this.scene); r.setRenderTarget(had); }
}

// The rack as the lamps of the workshop know it: nobody sees it there, but its shadow falls on the bench as far as that goes. t: the rack (FURNITURE in room.js).
const DARK = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
export function stand({ x, z, w, d, high, boards }) {
  const g = new THREE.Group(), put = (...at) => { const m = new THREE.Mesh(lump(...at, 0.05, { step: 4 }), DARK); m.castShadow = true; g.add(m); }; for (const y of boards) { put(-w / 2 - 0.5, w / 2 + 0.5, y - 0.4, y, -d / 2, d / 2); for (let i = -3; i < 4; i++) put(i * 2.05 - 0.5, i * 2.05 + 0.5, y, y + 1.3, -0.5, 0.3); } for (const a of [-1, 1]) for (const b of [-1, 1]) put((a * w) / 2 - 0.2, (a * w) / 2 + 0.2, 0, high, (b * d) / 2 - 0.2, (b * d) / 2 + 0.2);
  g.scale.setScalar(1 / K); g.position.copy(Yonder.at(x, 0, z)); return g;
}

// The bench just round the rack, where the rack throws its shadow, in the sizes of the title. It is the same bench as in the workshop, but seen so near that one sees what it is made of: the grain of a plank, or the threads of the canvas on a table of the class. Further off it
// gives way to that one little by little. of: 'worn' or 'canvas'.
const TOPS = { worn: 0x8f6b4a, canvas: 0xeee0cb, ash: 0xd0b088, oak: 0x74492f };
export function benchTop(of) {
  const cloth = of === 'canvas', m = clay(TOPS[of], { scale: cloth ? 0.5 : 0.35, prints: 0.25, detail: 0.7, shine: 0.1, boil: 0 }), compile = m.onBeforeCompile; m.transparent = true;
  const mark = cloth ? `vec2 t = p * 2.1 + 0.12 * vec2(tNoise(p * 0.7), tNoise(p * 0.7 + 7.0)); float clear = 1.0 - smoothstep(0.12, 0.45, max(fwidth(t.x), fwidth(t.y))), over = mod(floor(t.x) + floor(t.y), 2.0); vec2 f = abs(fract(t) - 0.5); thread = clear * mix(f.x, f.y, over); diffuseColor.rgb *= 1.07 - 0.26 * thread; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.17, 0.09), 0.24 * smoothstep(0.35, 1.2, tNoise(p * 0.045 + 3.0) + 0.4 * tNoise(p * 0.2)));`
    : `float w = p.y + 1.6 * tNoise(vec2(p.x * 0.035, p.y * 0.11)), g = smoothstep(-0.1, 0.75, tNoise(vec2(p.x * 0.05, w * 1.15))), h = smoothstep(0.1, 0.8, tNoise(vec2(p.x * 0.11 + 9.0, w * 3.6))); thread = 0.6 * g + 0.4 * h * (1.0 - smoothstep(0.1, 0.4, fwidth(w * 3.6))); diffuseColor.rgb *= 1.06 - 0.24 * thread; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.70, 0.60), 0.16 * smoothstep(0.35, 1.1, tNoise(p * 0.07) + 0.5 * tNoise(p * 0.31)));`;
  m.onBeforeCompile = (s, r) => {
    compile(s, r); swap(s, 'vertexShader', 'void main() {', 'varying vec3 vMap;\nvoid main() {\nvMap = position;'); swap(s, 'fragmentShader', 'void main() {', `varying vec3 vMap;${NOISE}\nfloat thread = 0.0;\nvoid main() {`); swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `{ vec2 p = vMap.xz; ${mark} }\n#include <roughnessmap_fragment>`);
    swap(s, 'fragmentShader', 'normal, clayH);', `normal, clayH - ${cloth ? '0.07' : '0.05'} * thread);`); swap(s, 'fragmentShader', '#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.a *= 1.0 - smoothstep(0.35, 1.0, length(vMap.xz / vec2(36.0, vMap.z < 0.0 ? 22.0 : 26.0)));');
  };
  m.customProgramCacheKey = () => `bench-${cloth ? 'cloth' : 'wood'}`; const o = new THREE.Mesh(new THREE.PlaneGeometry(74, 54).rotateX(-Math.PI / 2), m); o.receiveShadow = true; return o;
}
