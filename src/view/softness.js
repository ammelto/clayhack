// The edge of a soft shadow. The clay kit makes the shadows of a lamp with a size (uClayLamp): crisp close by, softer the further they fall. But it looks at so few places for each point that a wide edge comes out
// as grain, and a narrow one as steps. This looks at more of them, and only where there is an edge: what is all in the light or all in the dark is done sooner than before. It goes into three's own shaders, before any is
// made, and takes the place of the kit's. Where the lamp has no size, as in play, nothing changes.
import * as THREE from 'three';

const { ShaderChunk } = THREE, WANTS = 'getShadow( directionalShadowMap[ i ]';      // what the kit looks for, to put its own there
const SOFT = /* glsl */`
#ifdef USE_SHADOWMAP
float lampLit(sampler2D map, vec2 at, float z) { return step(z, unpackRGBAToDepth(texture2D(map, at))); }
// The same, but from one texel to the next it goes little by little.
float lampSmooth(sampler2D map, vec2 size, vec2 at, float z) {
  vec2 p = at * size - 0.5, f = fract(p), q = (floor(p) + 0.5) / size, d = 1.0 / size;
  return mix(mix(lampLit(map, q, z), lampLit(map, q + vec2(d.x, 0.0), z), f.x), mix(lampLit(map, q + vec2(0.0, d.y), z), lampLit(map, q + d, z), f.x), f.y);
}
float lampShadow(sampler2D map, vec2 size, float bias, float radius, vec4 coord, vec2 lamp) {
  if (lamp.x <= 0.0) return getShadow(map, size, bias, radius, coord);
  vec3 c = coord.xyz / coord.w; c.z += bias; vec3 px = dFdx(c), py = dFdy(c);
  if (c.x < 0.0 || c.x > 1.0 || c.y < 0.0 || c.y > 1.0 || c.z > 1.0) return 1.0;
  // how the surface itself slopes, or it would shade itself
  float det = px.x * py.y - px.y * py.x, turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831, depth = 0.0, n = 0.0;
  vec2 tilt = abs(det) < 1e-12 ? vec2(0.0) : clamp(vec2(py.y * px.z - px.y * py.z, px.x * py.z - py.x * px.z) / det, -2.5, 2.5);
  for (int i = 0; i < 28; i++) {
    float a = turn + float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * (i < 4 ? 3.0 / size.x : sqrt((float(i) - 3.5) / 24.0) * lamp.y);
    float d = unpackRGBAToDepth(texture2D(map, c.xy + o)); if (d < c.z + dot(tilt, o) - length(o) * 0.12) { depth += d; n += 1.0; }
  }
  if (n < 0.5) return 1.0;
  if (n > 27.5) return 0.0;
  float spread = clamp((c.z - depth / n) * lamp.x, 1.5 / size.x, lamp.y), lit = 0.0;
  if (spread * size.x < 5.0) {
    for (int i = 0; i < 12; i++) { float a = turn + float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 12.0) * spread; lit += lampSmooth(map, size, c.xy + o, c.z + dot(tilt, o) - length(o) * 0.12); }
    return lit / 12.0;
  }
  for (int i = 0; i < 48; i++) { float a = turn + float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 48.0) * spread; lit += lampLit(map, c.xy + o, c.z + dot(tilt, o) - length(o) * 0.12); }
  return lit / 48.0;
}
#endif
`;
// Another three.js may do this in another way. Then the shadows stay as the kit makes them.
export const softer = !/sampler2DShadow|shadowIntensity/.test(ShaderChunk.shadowmap_pars_fragment) && ShaderChunk.lights_fragment_begin.includes(WANTS);
if (softer) { ShaderChunk.shadowmap_pars_fragment += SOFT; ShaderChunk.lights_fragment_begin = `#define clayShadow(map, size, bias, radius, coord) lampShadow(map, size, bias, radius, coord, uClayLamp)\n${ShaderChunk.lights_fragment_begin}`; }
