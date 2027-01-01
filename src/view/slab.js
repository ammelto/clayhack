// The slab of clay the level is dug into, and the table it lies on. dig.js says how each square is cut; this makes the clay of it.
//
// The shape is a picture of heights of the whole slab, seen from above, drawn by the graphics card whenever a square changes: so clay can sink open
// under a whole level at once and cost next to nothing. The slab itself is patches of mesh, a square each, that look their heights up in it.
import * as THREE from 'three';
import { clay, noise3 } from 'claymation/kit';
import { COLS, ROWS } from '../protocol.js';
import * as shelf from '../models/shelf.js';
import { BOTTOM, CLIMB, EDGE, LOW_LIP, SEAM, SOUTH, TOP, besideFloor, cutOf, rawAt } from './dig.js';
import { GROUND } from './diorama.js';
import { MARKS, hands } from '../models/form/finish.js';
import { nth } from '../models/form/lighter.js';
import { patchOf } from './heaps.js';
import { opening } from './stir.js';
import { PATCH } from './scratches.js';
import { table } from './table.js';
import { tones } from './tablet.js';
import { hash } from './themes.js';
import { real, work } from './worked.js';

// How much of its sag there is at x, when a slab is held by its ends: all of it in the middle.
export const hang = (x) => Math.max(0, 1 - ((x - (EDGE.x0 + EDGE.x1) / 2) / ((EDGE.x1 - EDGE.x0) / 2)) ** 2);
const FINE = 32, OUT = 2, W = COLS + 2 * OUT, D = ROWS + 2 * OUT, SMOOTH = 5, SHARP = 20, AFAR = 14, BANK = 0.17;      // points of the picture to a square, how far it goes past the map, how many pieces a side of a patch is in (AFAR: a fine one, on the way to another level), and how much higher the slab is where it is drawn up to a wall
const { x0, x1, z0, z1, round: R, bevel: B } = EDGE, f = (n) => n.toFixed(4);
export const SLOTS = 200; const PER = 5, WIDE = Math.ceil((x1 - x0) * PER), LONG = Math.ceil((z1 - z0) * PER);      // how many joints there can be on a slab, and how fine the picture is that says where they are

const BASICS = /* glsl */`
float sHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float sNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y) * 2.0 - 1.0; }
float sSoft(float t){ t = clamp(t, 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float toEdge(vec2 p){ return min(min(p.x - ${f(x0)}, ${f(x1)} - p.x), min(p.y - ${f(z0)}, ${f(z1)} - p.y)); }
`;
// Where pieces are joined to the slab. uWhere says which joint, if any, a spot is by. Under each: how far out its foot goes, in 32 directions, and then, where one has been taken off, how much of the mark it left is smooth again, and whether its seam was torn.
const SITES = /* glsl */`uniform sampler2D uSites; uniform sampler2D uWhere;
int siteOf(vec2 p){ ivec2 c = ivec2(floor((p - vec2(${f(x0)}, ${f(z0)})) * ${f(PER)})); return c.x < 0 || c.y < 0 || c.x >= ${WIDE} || c.y >= ${LONG} ? -1 : int(texelFetch(uWhere, c, 0).r * 255.0 + 0.5) - 1; }
vec4 siteAt(vec2 p){ int i = siteOf(p); return i < 0 ? vec4(0.0) : texelFetch(uSites, ivec2(i, 0), 0); }      // where, how big, and how far it has come: up to 1 scored, up to 2 slipped, up to 3 the seam worked in
float footAt(vec2 p, vec2 o){ float k = mod(atan(o.y, o.x) / 6.2832 * 32.0 + 32.0, 32.0); int i = siteOf(p), a = int(floor(k)) % 32, b = (a + 1) % 32; return mix(texelFetch(uSites, ivec2(i, 1 + a / 4), 0)[a % 4], texelFetch(uSites, ivec2(i, 1 + b / 4), 0)[b % 4], fract(k)); }
vec2 scarAt(vec2 p){ int i = siteOf(p); return i < 0 ? vec2(0.0) : texelFetch(uSites, ivec2(i, 9), 0).rg; }
// How far past a place the rib that smooths a scar has come, along the way it goes, and so how much is left of the marks there.
float ribbed(vec2 o, vec4 s, float smooth_){ return smooth_ * (2.0 * s.b + 1.1) - (o.x * 0.765 + o.y * 0.644) - s.b - 0.45; }
float left(vec2 p, vec4 s){ vec2 c = scarAt(p); return c.r <= 0.0 ? 1.0 : 1.0 - sSoft(ribbed(p - s.xy, s, c.r) / 0.2); }
// Slip, brushed across the foot. Where a piece was pulled off again it is in patches.
float slipped(vec2 p, vec4 s){ float torn = scarAt(p).g; if (s.a <= 1.0 || (s.a > 2.999 && torn < 0.5)) return 0.0; vec2 o = p - s.xy; float some = left(p, s) * (torn < 0.5 ? 1.0 : sSoft((sNoise(p * 3.3 + 9.0) + 0.45) / 0.5)); float u = o.x * 0.765 + o.y * 0.644; return some * sSoft(((s.a - 1.0) * (2.0 * s.b + 0.4) - u - s.b) / 0.25) * sSoft((footAt(p, o) - length(o) + 0.03 + 0.03 * sNoise(p * 9.0)) / 0.05); }
`;
// What the clay is given, by its number (GRAINS in heaps.js): the marks of whoever is at work (models/form/finish.js), as large as the clay is, and in patches what the place is like.
const NOISE = /* glsl */`
float clayHash(vec3 p){ p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float clayNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0); return mix(mix(mix(clayHash(i), clayHash(i + o.yxx), f.x), mix(clayHash(i + o.xyx), clayHash(i + o.yyx), f.x), f.y), mix(mix(clayHash(i + o.xxy), clayHash(i + o.yxy), f.x), mix(clayHash(i + o.xyy), clayHash(i + o.yyy), f.x), f.y), f.z) * 2.0 - 1.0; }
`;
const GRAIN = /* glsl */`uniform int uOther; uniform float uDot; uniform sampler2D uGround; uniform sampler2D uPass;
vec4 groundAt(vec2 p){ vec2 u = (p - vec2(${f(GROUND.x0)}, ${f(GROUND.z0)})) / ${f(GROUND.step)}, i = floor(u + 0.5), a = u - i; vec4 h = vec4(0.0); for (int q = -1; q <= 1; q++) for (int r = -1; r <= 1; r++) { ivec2 c = ivec2(i) + ivec2(r, q); if (c.x < 0 || c.y < 0 || c.x >= ${GROUND.w} || c.y >= ${GROUND.h}) continue; float x = r == 0 ? 0.75 - a.x * a.x : 0.5 * (0.5 + float(r) * a.x) * (0.5 + float(r) * a.x), y = q == 0 ? 0.75 - a.y * a.y : 0.5 * (0.5 + float(q) * a.y) * (0.5 + float(q) * a.y); h += x * y * texelFetch(uGround, c, 0); } return h; }
// Every stroke is made by something that nobody sees, from one end to the other (scratches.js). patchAt: which patch a spot is worked with, and where in it that is, from 0 to 1. at: how far the tool has come there.
vec4 patchAt(vec2 p){ float row = floor((p.y - ${f(PATCH.z0)}) / ${f(PATCH.h)}), u = (p.x - ${f(PATCH.x0)}) / ${f(PATCH.w)} + 0.5 * mod(row, 2.0); return vec4(floor(u), row, fract(u), fract((p.y - ${f(PATCH.z0)}) / ${f(PATCH.h)})); }
float at(vec4 t){ ivec2 c = ivec2(t.xy); return c.x < 0 || c.y < 0 || c.x >= ${PATCH.cols} || c.y >= ${PATCH.rows} ? 0.0 : texelFetch(uPass, c, 0).r; }
// Short ones, each made by itself, one after another across the patch. pick: it is struck in at once, and too deep at first, instead of being drawn. much: how deep the texture was before, and will be.
float strokes(vec2 p, vec2 size, float way, float loose, float wide, float deep, vec2 much, bool pick){
  vec2 g = p / size; g.x += 0.5 * mod(floor(g.y), 2.0); vec2 c = floor(g), o = (g - c - 0.5 - 0.3 * (vec2(sHash(c), sHash(c + 7.0)) - 0.5)) * size; float t = way + loose * (sHash(c + 3.0) - 0.5), u = o.x * cos(t) + o.y * sin(t), v = o.y * cos(t) - o.x * sin(t), l = size.y * 0.36;
  vec4 on = patchAt(p - o); float k = (at(on) - 0.75 * (0.65 * on.z + 0.35 * sHash(c + 19.0))) / 0.25, got = pick ? (k <= 0.0 ? 0.0 : 1.0 + 0.6 * max(0.0, 1.0 - k)) : sSoft((k * 2.8 - 1.4 - u / l) / 0.3); u = max(0.0, abs(u) - l * 0.55);
  return -deep * (0.6 + 0.4 * sHash(c + 11.0)) * (1.0 - sSoft(sqrt(u * u * 0.35 + v * v) / wide)) * mix(much.x, much.y, got);
}
// A hand goes along a patch row by row, from left to right.
float handDone(vec2 p){ vec4 t = patchAt(p); return sSoft((at(t) - 0.85 * (floor(t.w * 4.0) + t.z) / 4.0) / 0.1); }
float grain(vec2 p, vec2 much, int kind){
  if (kind == 0 && uHand > 0.5) return handFlat(p, much, uDot);
  if (kind == 1) return strokes(p, vec2(0.2, 0.34), 1.5708, 1.1, 0.045, 0.05, much, false) + strokes(p + vec2(0.1, 0.2), vec2(0.27, 0.41), 1.5708, 1.5, 0.05, 0.035, much, false);
  if (kind == 2) return strokes(p, vec2(0.46, 0.4), 1.05, 0.7, 0.07, 0.065, much, true) + 0.02 * sNoise(p * 2.3) * mix(much.x, much.y, at(patchAt(p)));
  if (kind == 3) {      // it cracks from the middle of the patch outwards
    vec2 g = p / 0.85, c = floor(g); float a = 9.0, b = 9.0; vec2 me = c; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 n = c + vec2(i, j); float d = length(g - n - 0.15 - 0.7 * vec2(sHash(n), sHash(n + 5.0))); if (d < a) { b = a; a = d; me = n; } else if (d < b) b = d; }
    vec4 t = patchAt(p); float far = length((t.zw - 0.5) * vec2(1.0, 0.7)) / 0.61; return (-0.09 * (1.0 - sSoft((b - a) / 0.13)) + 0.03 * sHash(me + 2.0)) * mix(much.x, much.y, sSoft((at(t) * 1.4 - far - 0.12 * (sNoise(p * 3.0) + 1.0)) / 0.14));
  }
  if (kind == 4) {      // one thumb after the other, row by row
    float row = floor(p.y / 0.3), x = p.x / 0.36 + 0.5 * mod(row, 2.0) + 0.2 * sHash(vec2(row, 1.0)), n = floor(x); vec2 o = vec2((x - n - 0.5) * 0.36, (fract(p.y / 0.3) - 0.42) * 0.3); vec4 t = patchAt(p - o); return (-0.06 * max(0.0, 1.0 - dot(o, o) / 0.028) + 0.015 * sHash(vec2(n, row))) * mix(much.x, much.y, sSoft((at(t) - 0.85 * (floor(t.w * 4.0) + t.z) / 4.0) / 0.1));
  }
  if (kind == 5) { vec2 g = p * 4.4, c = floor(g); vec2 o = fract(g) - 0.5; bool over_ = mod(c.x + c.y, 2.0) < 0.5; float a = over_ ? o.y : o.x, b = over_ ? o.x : o.y; vec4 t = patchAt(p); return (0.03 * (1.0 - 4.0 * a * a) * (1.0 - 1.6 * b * b) - 0.015) * mix(much.x, much.y, sSoft((at(t) * 1.2 - t.z) / 0.15)); }
  // Nobody's: a fork with four tines, dragged along: one row to the right and the next to the left. No tine is quite as far as the others, and each pushes a little clay before it.
  float y = p.y + 0.3 * sin(p.x * 0.8 + 0.6 * sNoise(p * 0.3)) + 0.22 * sNoise(p * 0.5), l = abs(fract(y / 0.3) - 0.5) * 2.0; vec4 t = patchAt(vec2(p.x, y)); float come = at(t), tine = floor(t.w * 4.0), u = mod(t.y, 2.0) < 0.5 ? t.z : 1.0 - t.z, front = come * 1.2 - 0.09 * sHash(t.xy * 5.0 + tine), deep = sSoft((l - 0.35) / 0.6), heap = (front + 0.02 - u) / 0.028;
  return -0.05 * deep * mix(much.x, much.y, sSoft((front - u) / 0.035)) + (come > 0.0 && come < 1.0 ? 0.045 * exp(-heap * heap) * sSoft((l - 0.2) / 0.5) * max(0.0, much.y - much.x) : 0.0);
}
`;
// r: how high the clay is, from the top of the slab. g: how far it is to the nearest floor. b: what fingers and tools did to it. a: how raw it is, where nobody has looked yet.
const SHAPE = /* glsl */`${BASICS}${SITES}${NOISE}${MARKS}${GRAIN}
uniform sampler2D uCells; uniform float uMost; uniform float uBank; uniform vec4 uPush; uniform vec4 uHeap; varying vec2 vP;      // a boulder: where it came from and where it is, which square it opens, how far the near side of that has come down, and how high clay is heaped before it
vec4 cell(ivec2 c){ return c.x < 0 || c.y < 0 || c.x >= ${COLS} || c.y >= ${ROWS} ? vec4(0.0) : texelFetch(uCells, c, 0); }      // how far open, how deep, how high the clay on its near side starts, and whether it is a floor, with how raw it is, in eighths, times two on top
// A slab is pressed together out of lumps, and then smeared smooth with the fingers, one stroke beside the other: each is a shallow trough as wide as two fingers, deepest where the hand came
// down, and leaves a low ridge of clay between itself and the next. Where something was dug the hand went round it, so there the strokes follow the edge. tools is how much is left of them,
// d how far it is to the nearest floor.
float smear(float along, float across, float seed){
  float row = floor(across), v = fract(across) - 0.5, u = along / 3.1 + 0.62 * row + 0.5 * sHash(vec2(row, seed)), t = fract(u), n = floor(u), firm = 0.75 + 0.5 * sHash(vec2(n, row + seed));
  float trough = 1.0 - 4.0 * v * v, fade = sSoft((t - 0.25 * v * v) / 0.16) * sSoft((1.0 - t) / 0.75);      // it runs out slowly
  return -trough * fade * firm;
}
float handled(vec2 p, float tools, float d){
  float lumps = 0.05 * sNoise(p * 0.4 + 5.0) + 0.02 * sNoise(p * 1.1 + 60.0), near = 1.0 - sSoft((d - 1.5) / 0.5), far = 0.0, round_ = 0.0;
  if (near < 1.0) { vec2 q = vec2(p.x * 0.866 + p.y * 0.5, p.y * 0.866 - p.x * 0.5); q.y += 1.1 * sNoise(p * 0.17 + 3.0) + 0.12 * sNoise(p * 0.7); far = smear(q.x, q.y / 0.54, 1.0); }
  if (near > 0.0) round_ = smear(p.x - p.y, (d - 0.42 + 0.03 * sNoise(p * 1.3)) / 0.36, 9.0) * sSoft((d - 0.42) / 0.1);
  return lumps + tools * mix(0.026 * far, 0.032 * round_, near);
}
// The only marks there are: where a piece is joined on (diorama.js). x: how much higher that leaves the clay, y: how much of its own lumps it keeps.
vec2 joined(vec2 p, vec4 s){
  if (s.a <= 0.0) return vec2(0.0, 1.0); vec2 o = p - s.xy, scar = scarAt(p); float l = length(o), r = footAt(p, o), in_ = l - r, h = 0.0, torn = scar.g, still = left(p, s);
  if (s.a < 2.0 || torn > 0.5) for (int i = 0; i < 2; i++) { float t = i == 0 ? 0.7 : -0.7, u = o.x * cos(t) + o.y * sin(t), v = o.y * cos(t) - o.x * sin(t), got = (1.0 - 0.3 * torn) * sSoft((s.a * 2.0 - float(i)) * (2.0 * s.b + 0.3) - u - s.b), line = abs(fract((u + 0.012 * sNoise(vec2(v * 3.0, u * 2.0))) / 0.125) - 0.5) * 0.125; h -= 0.034 * got * sSoft((0.034 - line) / 0.022) * sSoft((-0.03 - in_) / 0.05); }
  if (s.a > 1.0) h += 0.008 * slipped(p, s);
  if (torn > 0.5 && s.a > 2.0) { float b = (in_ - 0.03) / 0.085, crumb = sNoise(p * 8.0 + 3.0); h += exp(-b * b) * (0.03 + 0.07 * sSoft((crumb + 0.35) / 0.6)) - 0.025 * sSoft((0.05 - abs(in_ + 0.07)) / 0.05); }      // what is left of the coil when the piece has been cut off: a torn ridge, and the cut inside it
  else if (s.a > 2.0) {      // a coil is laid round the foot, and then a finger goes round it and works it in
    float turn = fract((atan(o.y, o.x) + 1.0) / 6.2832) , at = (s.a - 2.0) * 2.0, laid = sSoft((at - turn) * 14.0), smoothed_ = s.a >= 3.0 ? 1.0 : sSoft((at - 1.0 - turn) * 14.0), a = (in_ - 0.05) / 0.055, b = (in_ - 0.02) / 0.12;
    h += laid * mix(0.085 * sqrt(max(0.0, 1.0 - a * a)), 0.07 * exp(-b * b) * (1.0 + 0.22 * sin(turn * 6.2832 * floor(r * 13.0 + 3.0))), smoothed_);
  }
  if (scar.r > 0.0 && scar.r < 1.0) { float d = (ribbed(o, s, scar.r) + 0.04) / 0.1; h = h * still + 0.035 * exp(-d * d) * sSoft((0.35 - in_) / 0.15); }      // the rib pushes a little clay along
  return vec2(h, mix(1.0, sSoft((in_ - 0.06) / 0.2), still));
}
// Where nobody has looked the rim is still being pinched open, as a pot is: a thumb goes along it, pressing beside where it pressed last and pulling the
// clay in. x: how far down that is, y: how far up the clay stands past the end of the thumb. a is how far out from the rim, b how far along from the middle of the press.
// The near side is seen almost edge on, so the presses there are longer.
vec2 pinch(float a, float b, vec2 s, float near){
  if (a < -0.3) return vec2(0.0); float far = 0.44 + 0.17 * sHash(s + 1.7) + 0.3 * near; b = (b + 0.07 * (sHash(s + 8.3) - 0.5) + 0.22 * (sHash(s + 3.1) - 0.5) * a) / (0.18 + 0.035 * sHash(s + 4.7)); float t = max(0.0, a - far + 0.19) / 0.19, r = b * b + t * t, end = (sqrt(r) - 1.12) / 0.2;
  return vec2(max(0.0, 1.0 - r) * mix(0.55, 1.0, sSoft(a / far)) * (0.75 + 0.35 * sHash(s + 5.9)), t > 0.0 ? exp(-end * end) : 0.0);
}
uniform vec4 uNear;
float isFloor(ivec2 c){ vec4 q = cell(c); return mod(q.a, 2.0) > 0.5 ? q.r : 0.0; }
// All the presses in raw square c, o from its middle: three to a side that has a floor, and two that turn the corner of one.
vec2 pinched(vec2 o, ivec2 c){
  vec2 most = vec2(0.0); for (int n = 0; n < 4; n++) {
    ivec2 to = n == 0 ? ivec2(1, 0) : n == 1 ? ivec2(0, 1) : n == 2 ? ivec2(-1, 0) : ivec2(0, -1), on = ivec2(-to.y, to.x); vec2 out_ = -vec2(to), along = vec2(on); float open = isFloor(c + to);
    if (open > 0.0) for (int k = -1; k <= 1; k++) most = max(most, open * pinch(dot(o, out_) + 0.5, dot(o, along) - float(k) / 3.0, vec2(c * 3 + on * k + to), n == 3 ? 1.0 : 0.0));
    float turn = open > 0.0 || isFloor(c + on) > 0.0 ? 0.0 : isFloor(c + to + on);
    if (turn > 0.0) for (int k = 0; k < 2; k++) { float t = 0.3927 + 0.7854 * float(k); vec2 way = out_ * cos(t) - along * sin(t), v = o - 0.5 * (along - out_); float a = dot(v, way); if (a > 0.0) most = max(most, turn * pinch(a, dot(v, vec2(-way.y, way.x)), vec2(c * 3 + to + on * k), 0.0)); }
  }
  return most;
}
// Where the slab meets the walls of a room it has not been cut: it is drawn up to them and smeared over their edge with a thumb, so that the two are one piece of clay. out_: how far it is to the nearest wall.
bool isWall(ivec2 c){ vec4 q = cell(c); return q.r > 0.0 && mod(q.a, 2.0) < 0.5; }
float toWall(vec2 p, ivec2 C){ float out_ = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) if (isWall(C + ivec2(i, j))) out_ = min(out_, length(max(abs(p - vec2(C + ivec2(i, j))) - 0.5, 0.0))); return out_; }
// Inside the square of a wall: how much of the slab laps over it there, and x how high that is.
vec2 lapped(vec2 p, ivec2 C, vec4 me){
  if (me.r <= 0.0 || mod(me.a, 2.0) > 0.5) return vec2(0.0); float near = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 c = C + ivec2(i, j); if ((i == 0 && j == 0) || c.x < 0 || c.y < 0 || c.x >= ${COLS} || c.y >= ${ROWS} || cell(c).r > 0.0) continue; near = min(near, length(max(abs(p - vec2(c)) - 0.5, 0.0))); }
  float low = max(max(uNear.x * isFloor(C - ivec2(0, 1)), uNear.y * isFloor(C + ivec2(0, 1))), max(uNear.z * isFloor(C - ivec2(1, 0)), uNear.w * isFloor(C + ivec2(1, 0))));
  return vec2(me.b < 8.0 ? mix(uMost + uBank, me.b + 0.03, low) : uMost + uBank, me.r * (1.0 - sSoft((near - 0.075 - 0.05 * sNoise(p * 3.7 + 21.0)) / 0.13)));
}
// How high the clay may be at o from a square that is dug, on one side of it: it starts low there and climbs away. out_: how far out that is, and u how far past the ends.
float sloped(float out_, float u, vec4 q){ return q.b + ${f(CLIMB)} * max(0.0, out_ - 0.5) + 14.0 * max(0.0, 0.5 - out_) + (q.a > 0.5 ? 3.5 : 4.5) * max(0.0, u - 0.5); }
void main(){
  vec2 p = vP; ivec2 C = ivec2(floor(p + 0.5)); vec4 me = cell(C); float rough = 0.04 * sNoise(p * 1.7 + 14.0), top = uMost, k = 1.0, d = 9.0, swell = 0.0, raw = 0.0; vec2 thumbs = vec2(0.0); bool shoved = uHeap.z > 0.0;
  for (int j = -3; j <= 3; j++) for (int i = -3; i <= 3; i++) {
    ivec2 c = C + ivec2(i, j); vec4 q = cell(c); vec2 o = p - vec2(c); float own = floor(q.a * 0.5); q.a -= 2.0 * own; if (own > 0.0) { raw = max(raw, own / 8.0 * sSoft(1.0 - length(max(abs(o) - 0.5, 0.0)) / 0.14)); if (abs(i) < 2 && abs(j) < 2) thumbs = max(thumbs, own / 8.0 * pinched(o, c)); }
    float down = shoved && c == ivec2(uHeap.xy) ? max(q.r, uHeap.z) : q.r; if (down <= 0.0) continue;
    if (q.b < 8.0) {
      vec4 near = uNear * down; if (q.a < 0.5) near *= vec4(isFloor(c - ivec2(0, 1)), isFloor(c + ivec2(0, 1)), isFloor(c - ivec2(1, 0)), isFloor(c + ivec2(1, 0)));      // a wall is low only if the floor is behind it
      if (near.x > 0.0) top = min(top, mix(uMost, sloped(o.y, abs(o.x), q), near.x)); if (near.y > 0.0) top = min(top, mix(uMost, sloped(-o.y, abs(o.x), q), near.y)); if (near.z > 0.0) top = min(top, mix(uMost, sloped(o.x, abs(o.y), q), near.z)); if (near.w > 0.0) top = min(top, mix(uMost, sloped(-o.x, abs(o.y), q), near.w));
    }
    if (q.r > 0.0 && q.a > 0.5 && abs(j) < 3 && abs(i) < 3) { float far = length(max(abs(o) - 0.38, 0.0)) - 0.12 + rough; k = min(k, mix(1.0, sSoft((far + 0.02) / 0.24), q.r)); d = min(d, far + 0.6 * (1.0 - q.r)); swell = max(swell, 4.0 * q.r * (1.0 - q.r) * exp(-5.0 * far * far)); }
  }
  thumbs *= sSoft((d - 0.14) / 0.26); k = mix(k, min(k, sSoft((d + 0.02 - 0.09 * thumbs.x) / 0.46)), raw); float worked = (0.1 * thumbs.x - 0.02 * thumbs.y * (1.0 - thumbs.x)) * k * sSoft((toEdge(p) - ${f(B)}) / 0.4), w = handled(p, max(0.0, 1.0 - 1.6 * thumbs.x), d); vec4 site = siteAt(p); vec2 join = joined(p, site); vec4 ground = groundAt(p); if (ground.g + ground.b > 0.0) { float o = ground.a > 0.0 ? sSoft((ground.a + 0.16 * sNoise(p * 2.6 + 31.0) - 0.42) / 0.16) : 0.0; w += ((o < 1.0 ? grain(p, ground.gb, 0) * (1.0 - o) : 0.0) + (o > 0.0 ? grain(p, ground.gb, uOther) * o : 0.0)) * sSoft((d - 0.7) / 0.6) * (1.0 - raw); } w = w * join.y + join.x; float h = ${f(SEAM)} + (top - ${f(SEAM)}) * k + w * sSoft((d - 0.2) / 0.3) * sSoft((toEdge(p) - ${f(B)}) / 0.4) * sSoft((top - 0.3) / 0.6) + 0.1 * swell * k - worked + ground.r * k * sSoft((d - 0.6) / 1.2) * sSoft((top - 0.3) / 0.9); w -= worked;
  float rim = (d - 0.3) / 0.085; h += 0.055 * exp(-rim * rim) * (1.0 - raw);      // a finished edge is rolled
  if (shoved) {
    vec2 way = uPush.zw - uPush.xy, o = p - uPush.zw; float l = length(way), far = max(0.0, length(p - uPush.xy - way * (l > 0.0 ? clamp(dot(p - uPush.xy, way) / (l * l), 0.0, 1.0) : 0.0)) - 0.38) - 0.12 + rough, r = length(o), front = sSoft(0.7 + dot(o, l > 0.0 ? way / l : vec2(0.0)) / max(r, 0.01)), lie = (r - 0.74) / 0.2;
    h += uHeap.w * front * exp(-lie * lie) * (1.0 + 0.35 * sNoise(p * 6.0) + 0.2 * sNoise(p * 14.0)); h = mix(min(h, ${f(SEAM)}), h, sSoft((far + 0.02) / 0.24)); d = min(d, far);
  }
  if (uBank > 0.0 && me.r < 1.0) { float o = toWall(p, C) / 0.34; h += uBank * exp(-o * o) * k * sSoft((top - 1.0) / 0.25); }
  if (me.r > 0.0) h = mix(h, me.g, me.r); if (uBank > 0.0) { vec2 lap = lapped(p, C, me); h = mix(h, lap.x + 0.4 * w, lap.y); } gl_FragColor = vec4(h - uMost, min(d, 4.0), w, raw);
}`;
// Where the clay is at a place on the slab.
const LOOKUP = /* glsl */`${BASICS}${SITES}
uniform sampler2D uShape; uniform float uMost; uniform float uSag; varying vec3 vMap;
vec2 onShape(vec2 p){ return (p + ${f(OUT + 0.5)}) / vec2(${f(W)}, ${f(D)}); }
vec2 inSlab(vec2 p){ vec2 c = clamp(p, vec2(${f(x0 + R)}, ${f(z0 + R)}), vec2(${f(x1 - R)}, ${f(z1 - R)})), o = p - c; float l = length(o); return l > ${f(R - B)} ? c + o / l * ${f(R - B)} : p; }
float upAt(vec2 p){ return texture2D(uShape, onShape(p)).r + uMost; }
// The courses pressed into a finished wall, as far as they go in: 0 to 1. u is along the wall.
float coursed(float u, float y){
  y += 0.035 * sNoise(vec2(u * 1.3, 3.0)) + 0.012 * sNoise(vec2(u * 5.0, 8.0)); float row = floor(y / 0.33), v = abs(fract(y / 0.33 + 0.5) - 0.5) * 0.33, x = (u + 0.02 * sNoise(vec2(y * 7.0, u))) / 0.66 + 0.5 * mod(row, 2.0) + 0.3 * (sHash(vec2(row, 4.0)) - 0.5), n = floor(x + 0.5), j = abs(x - n + 0.3 * (sHash(vec2(n, row + 20.0)) - 0.5)) * 0.66;
  float wide = 0.045 + 0.015 * sNoise(vec2(u * 3.0, row)); return max(1.0 - sSoft(v / wide), 0.75 * (1.0 - sSoft(j / wide)));
}
vec3 leanAt(vec2 p, float e){ return normalize(vec3(upAt(p - vec2(e, 0.0)) - upAt(p + vec2(e, 0.0)), 2.0 * e, upAt(p - vec2(0.0, e)) - upAt(p + vec2(0.0, e)))); }
`;
const PLACE = /* glsl */`{ vec2 at = inSlab(position.xz + instanceMatrix[3].xz); float h = upAt(at); vMap = vec3(at.x, h, at.y); float mid = (at.x - ${f((x0 + x1) / 2)}) / ${f((x1 - x0) / 2)}; transformed = vec3(at.x - instanceMatrix[3].x, h - instanceMatrix[3].y + position.y - uSag * max(0.0, 1.0 - mid * mid), at.y - instanceMatrix[3].z); }`;
const swap = (s, part, a, b) => { if (!s[part].includes(a)) throw new Error(`slab: no ${a}`); s[part] = s[part].replace(a, b); };

// A square of mesh with a hem, so that no crack shows where a fine one meets a plain one.
export function patch(n) {
  const pos = [], index = [], N = n + 3; for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) { const a = Math.max(0, Math.min(n, i)), b = Math.max(0, Math.min(n, j)); pos.push(a / n - 0.5, a !== i || b !== j ? -0.12 : 0, b / n - 0.5); }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i; index.push(a, a + N, a + 1, a + 1, a + N, a + N + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(index); return g;
}
// The sides of the slab, all the way round, from the edge of its top down to the table.
function rim() {
  const path = [], rows = [], span = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n)), corner = (x, z, a0) => { for (let k = 0; k <= 8; k++) { const a = a0 + (k / 8) * Math.PI / 2; path.push([x + Math.cos(a) * R, z + Math.sin(a) * R, Math.cos(a), Math.sin(a)]); } };
  const line = (x, z) => { const [px, pz, nx, nz] = path.at(-1), m = Math.round(Math.hypot(x - px, z - pz) / 0.16); for (let k = 1; k < m; k++) path.push([px + (x - px) * k / m, pz + (z - pz) * k / m, nx, nz]); }, soft = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, H = TOP, foot = 0.22;
  corner(x1 - R, z1 - R, 0); line(x0 + R, z1); corner(x0 + R, z1 - R, Math.PI / 2); line(x0, z0 + R); corner(x0 + R, z0 + R, Math.PI); line(x1 - R, z0); corner(x1 - R, z0 + R, Math.PI * 1.5); line(x1, z1 - R); path.push([x1, z1 - R, 1, 0]);
  rows.push(...span(8, (t) => [B - B * Math.sin(t * Math.PI / 2), H - B + B * Math.cos(t * Math.PI / 2)]), ...span(22, (t) => [0, H - B + (BOTTOM + foot - H + B) * t]).slice(1), ...span(4, (t) => [foot - foot * Math.cos(t * Math.PI / 2), BOTTOM + foot - foot * Math.sin(t * Math.PI / 2)]).slice(1));
  const pos = [], look = [], index = [], n = path.length;
  rows.forEach(([inn, y], j) => path.forEach(([px, pz, nx, nz], i) => {
    const w = (0.09 * noise3(px * 0.7, y * 1.1, pz * 0.7, 11) + 0.03 * noise3(px * 0.5, y * 6, pz * 0.5, 17)) * soft((j - 5) / 6), x = px - nx * (inn - w), z = pz - nz * (inn - w), wy = y + 0.18 * noise3(x * 0.3, 1, z * 0.3, 12);
    pos.push(x, y, z); look.push(0.95 + 0.09 * Math.sin(wy * 12), 0.75 * soft((y - H + 0.46) / 0.3)); if (i < n - 1 && j < rows.length - 1) { const a = j * n + i; index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(index); g.computeVertexNormals(); return { g, look };
}
let edge = null;      // made once
export class Slab {
  constructor(terrain) {
    this.terrain = terrain; this.root = new THREE.Group(); this.root.visible = false; const n = COLS * ROWS, pixels = new Float32Array(n * 4);
    this.open = new Float32Array(n); this.to = new Float32Array(n); this.raw = new Float32Array(n); this.rawTo = new Float32Array(n); this.cells = new THREE.DataTexture(pixels, COLS, ROWS, THREE.RGBAFormat, THREE.FloatType); this.sites = new THREE.DataTexture(new Float32Array(SLOTS * 10 * 4), SLOTS, 10, THREE.RGBAFormat, THREE.FloatType); this.where = new THREE.DataTexture(new Uint8Array(WIDE * LONG), WIDE, LONG, THREE.RedFormat); this.where.unpackAlignment = 1; this.lie = new THREE.DataTexture(new Float32Array(GROUND.w * GROUND.h * 4), GROUND.w, GROUND.h, THREE.RGBAFormat, THREE.FloatType); this.passed = new THREE.DataTexture(new Float32Array(PATCH.cols * PATCH.rows), PATCH.cols, PATCH.rows, THREE.RedFormat, THREE.FloatType); this.shape = null; this.dirty = null; this.touched = this.fresh = true; this.listed = null; this.asleep = this.bare = false;      // bare: without the table, which somebody else is showing (passage.js)
    this.u = { uShape: { value: null }, uSites: { value: this.sites }, uGround: { value: this.lie }, uPass: { value: this.passed }, uOther: { value: 4 }, uDot: { value: 1 / FINE }, uWhere: { value: this.where }, uMost: { value: TOP }, uNear: { value: new THREE.Vector4(...SOUTH) }, uBank: { value: BANK }, uCells: { value: this.cells }, uPush: { value: new THREE.Vector4() }, uHeap: { value: new THREE.Vector4() }, uSag: { value: 0 }, uBase: { value: new THREE.Color() }, uCut: { value: new THREE.Color() }, uPale: { value: new THREE.Color() }, uCream: { value: new THREE.Color() }, uReal: real.uReal };
  }
  // All of it is to be drawn again, or the last level would still be there where this one is not dug.
  anew() { this.whole = true; this.dirty = [0, 0, COLS - 1, ROWS - 1]; }
  // Something about the map has changed.
  touch() { this.touched = true; }
  // Another level: what is known of it is there at once, but for what terrain.js has still to show.
  reset() { this.open.fill(0); this.raw.fill(0); this.sites.image.data.fill(0); this.where.image.data.fill(0); this.sites.needsUpdate = this.where.needsUpdate = true; this.u.uHeap.value.set(0, 0, 0, 0); this.fresh = this.touched = true; this.anew(); }
  // Swallowed or under water, the squares the hero sees are not the level's, and there is no slab to see.
  get on() { const { known, theme, stage } = this.terrain; return known.size > 0 && theme.slab !== false && !stage.wet && !this.asleep; }
  color(theme) {
    const other = patchOf(theme.kind); if (this.u.uOther.value !== other || this.by !== hands.uHand.value) { this.u.uOther.value = other; this.by = hands.uHand.value; this.anew(); } const { uBase, uCut, uPale, uCream } = this.u, { base, cut, pale, cream } = tones(theme); uBase.value.copy(base); uCut.value.copy(cut); uPale.value.copy(pale); uCream.value.copy(cream);
    if (this.side) { const c = this.side.geometry.attributes.color, one = new THREE.Color(); for (let i = 0; i < c.count; i++) { one.copy(base).multiplyScalar(this.look[i * 2]).lerp(pale, this.look[i * 2 + 1]); c.setXYZ(i, one.r, one.g, one.b); } c.needsUpdate = true; } this.worn = theme;
  }
  make() {
    const u = this.u, r = this.terrain.stage.renderer, k = Math.min(FINE, r.capabilities.maxTextureSize / W);
    this.shape = new THREE.WebGLRenderTarget(Math.floor(W * k), Math.floor(D * k), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); u.uShape.value = this.shape.texture; this.step = u.uDot.value = 1 / k;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...hands, uDot: u.uDot, uCells: u.uCells, uBank: u.uBank, uGround: u.uGround, uPass: u.uPass, uOther: u.uOther, uSites: u.uSites, uWhere: u.uWhere, uMost: u.uMost, uPush: u.uPush, uHeap: u.uHeap }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: `varying vec2 vP; void main(){ vP = uv * vec2(${f(W)}, ${f(D)}) - ${f(OUT + 0.5)}; gl_Position = vec4(position.xy, 0.0, 1.0); }`, fragmentShader: SHAPE })); this.quad.frustumCulled = false; this.camera = new THREE.Camera();
    const m = clay(0xffffff, { scale: 2.6, prints: 0, detail: 1.3, shine: 0.12, boil: 0 }), compile = m.onBeforeCompile;
    m.onBeforeCompile = (s, r2) => {
      compile(s, r2); Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', `${LOOKUP}\nvoid main() {`); swap(s, 'vertexShader', '#include <beginnormal_vertex>', 'vec3 objectNormal = leanAt(inSlab(position.xz + instanceMatrix[3].xz), 0.04);'); swap(s, 'vertexShader', '#include <project_vertex>', `${PLACE}\nvClayPos = vMap;\n#include <project_vertex>`);
      swap(s, 'fragmentShader', 'void main() {', `${LOOKUP}\nuniform sampler2D uCells; uniform float uBank; uniform vec3 uBase; uniform vec3 uCut; uniform vec3 uPale; uniform vec3 uCream; uniform float uReal;\nvoid main() {`);
      swap(s, 'fragmentShader', '#include <normal_fragment_begin>', `#include <normal_fragment_begin>\nvec3 lean = leanAt(vMap.xz, ${f(this.step)});
        if (wall > 0.0) { float u = side > 0.5 ? vMap.z : vMap.x, e = 0.012, c = coursed(u, vMap.y); vec2 to = 0.02 / e * wall * vec2(coursed(u + e, vMap.y) - c, coursed(u, vMap.y + e) - c); lean = normalize(lean + vec3(side > 0.5 ? 0.0 : to.x, to.y, side > 0.5 ? to.x : 0.0)); }
        normal = nonPerturbedNormal = normalize((viewMatrix * vec4(lean, 0.0)).xyz);`);
      // Dug clay is paler than the skin of the slab, and shows how it was laid. Where it is finished it is in courses, and has a light lip where it goes over the edge.
      swap(s, 'fragmentShader', '#include <roughnessmap_fragment>', `float wall = 0.0, side = 0.0, slip = 0.0; { vec2 p = vMap.xz; vec4 t = texture2D(uShape, onShape(p)); float dug = 1.0 - sSoft((t.g - 0.14) / 0.1), y = vMap.y + 0.05 * sNoise(p * 0.8 + 9.0);
        vec3 c = uBase * mix(0.64, 0.95, uReal) * (1.0 + 0.05 * sNoise(p * 0.5 + 7.0) + 2.2 * clamp(t.b, -0.12, 0.06)); if (uBank > 0.0) { ivec2 C = ivec2(floor(p + 0.5)); float o = 9.0; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 n = C + ivec2(i, j); if (n.x < 0 || n.y < 0 || n.x >= ${COLS} || n.y >= ${ROWS}) continue; vec4 q = texelFetch(uCells, n, 0); if (q.r > 0.0 && mod(q.a, 2.0) < 0.5) o = min(o, length(max(abs(p - vec2(n)) - 0.5, 0.0)) + 1.0 - q.r); } c = mix(c, uBase * 0.98, 0.8 * (1.0 - sSoft((o - 0.05 + 0.12 * sNoise(p * 2.6)) / 0.85))); }      // and it takes on the colour of the wall
        c = mix(c, uCut * (0.92 + 0.05 * sin(y * 17.0)), dug * (1.0 - 0.7 * t.a)); c = mix(c, uCream, 0.5 * sSoft(1.0 - abs(t.g - 0.21) / 0.09) * (1.0 - t.a));
        vec3 n = abs(leanAt(p, 0.06)); side = step(n.z, n.x); wall = dug * sSoft((max(n.x, n.z) - 0.55) / 0.3) * sSoft((vMap.y - 0.02) / 0.1) * (1.0 - sSoft((t.g - 0.09) / 0.07)) * (1.0 - t.a); c *= 1.0 - 0.26 * wall * coursed(side > 0.5 ? p.y : p.x, vMap.y);
        c = mix(c, uPale, 0.75 * sSoft((${f(B + 0.22)} - toEdge(p)) / 0.25)); slip = slipped(p, siteAt(p)); c *= 1.0 - 0.3 * slip; diffuseColor.rgb *= c; }\n#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.22, slip);`);
    };
    m.customProgramCacheKey = () => 'slab'; const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); shade.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); swap(s, 'vertexShader', 'void main() {', `${LOOKUP}\nvoid main() {`); swap(s, 'vertexShader', '#include <project_vertex>', `${PLACE}\n#include <project_vertex>`); }; shade.customProgramCacheKey = () => 'slabshade';
    [this.fine, this.plain] = [SHARP, SMOOTH].map((n) => { const o = new THREE.InstancedMesh(patch(n), m, W * D); o.customDepthMaterial = shade; o.count = 0; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.root.add(o); return o; });
    edge ||= rim(); const g = edge.g.clone(); this.look = edge.look; this.side = new THREE.Mesh(g, clay(0xffffff, { vertexColors: true, scale: 2.6, prints: 0, detail: 1.3, shine: 0.12, boil: 0 })); this.side.castShadow = this.side.receiveShadow = true;
    this.root.add(this.side);
  }

  // There is one table, and it is under the level the hero is on.
  get table() { return (this.terrain.table ||= this.around(table(() => { this.terrain.stage.dirty = true; }, { floor: true }))); }
  around(t) { this.terrain.stage.around = (eye) => t.userData.from(eye); return t; }      // what stands on it goes out of the way of whoever looks from behind it
  // Held by its ends it hangs through in the middle, by so much.
  bend(much) { const by = this.u.uSag.value - much; if (!by) return; this.u.uSag.value = much; const p = this.side?.geometry.attributes.position; if (!p) return; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + by * hang(p.getX(i))); p.needsUpdate = true; }
  // Twelve times a second, after the squares have moved.
  pose() {
    const { terrain: T } = this, { stage, theme } = T; if (this.touched) this.recut(); this.settle(); const on = this.on; this.cloudy(T.known.size > 0 && theme.clouds !== undefined && !stage.wet && !this.asleep); if (this.root.visible !== (on || !!this.sky?.visible)) { this.root.visible = !this.root.visible; stage.dirty = true; } if (!stage.renderer) return;
    if (on && !this.shape) { this.make(); this.anew(); } if (!this.shape) return; if (this.worn !== theme) this.color(theme);
    this.fine.visible = this.plain.visible = this.side.visible = on; if (!this.bare) { const t = this.table; if (t.parent !== this.root) this.root.add(t); t.visible = this.side.visible && theme.clouds === undefined; } if (!on) return; if (this.dirty) this.draw(); this.list();
  }
  // What every square is to become.
  recut() {
    this.touched = false; const T = this.terrain, d = this.cells.image.data;
    this.asleep = false; for (const c of T.known.values()) if (c.thing?.part !== undefined) this.asleep = true; const at = T.cell;
    for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++, i++) {
      const c = cutOf(x, y, at); this.to[i] = c ? 1 : 0; this.rawTo[i] = !c && rawAt(x, y, at) ? 1 : 0; if (!c) continue;
      const o = i * 4, lip = c.lip ?? (!c.floor && besideFloor(x, y, at) ? LOW_LIP : 9), floor = c.floor ? 1 : 0; if (d[o + 1] !== Math.fround(c.deep) || d[o + 2] !== Math.fround(lip) || d[o + 3] % 2 !== floor) { d[o + 1] = c.deep; d[o + 2] = lip; d[o + 3] += floor - d[o + 3] % 2; this.spoil(x, y); }
    }
  }
  // Clay does not jump: it sinks open, or closes, a pose at a time. Squares that have just been found open as terrain.js brings them up,
  // and one that a boulder is on its way to opens before the boulder, not by itself. Until a raw one opens it stays raw.
  settle() {
    const { newly, now = 0, stage, push } = this.terrain, { open, to, raw, rawTo } = this, d = this.cells.image.data;
    for (let i = 0; i < open.length; i++) {
      const old = raw[i], aim = to[i] ? Math.min(old, 1 - open[i]) : rawTo[i]; if (old !== aim) { raw[i] = to[i] || this.fresh || stage.calm ? aim : old + Math.max(-0.34, Math.min(0.34, aim - old)); d[i * 4 + 3] = d[i * 4 + 3] % 2 + 2 * Math.round(8 * raw[i]); this.spoil(i % COLS, Math.floor(i / COLS)); }
      const was = open[i]; if (was === to[i] || (push?.sq === i && push.p < 1)) continue; const at = newly.get(i); let next;
      if (newly.has(i) && to[i]) next = Math.max(was, at === null ? 0 : opening(now - at)); else if (this.fresh || stage.calm) next = to[i]; else next = was + Math.max(-0.34, Math.min(0.34, to[i] - was));
      if (Math.abs(next - to[i]) < 0.01) next = to[i]; if (next === was) continue; open[i] = next; this.spoil(i % COLS, Math.floor(i / COLS));
    }
    this.fresh = false; if (this.dirty) for (let i = 0; i < open.length; i++) d[i * 4] = open[i];
  }
  // A boulder makes its way through the clay, or has (null). See `shoving` in stir.js.
  shove(from, at, to, down, heap) { const { uPush, uHeap } = this.u, spoil = () => { const { x, y, z, w } = uPush.value; for (const [a, b] of [[x, y], [z, w]]) for (const e of [-1, 1]) this.spoil(Math.max(0, Math.min(COLS - 1, Math.round(a) + e)), Math.max(0, Math.min(ROWS - 1, Math.round(b) + e))); }; if (uHeap.value.z) spoil(); if (from) { uPush.value.set(from.x, from.y, at.x, at.y); uHeap.value.set(to.x, to.y, down, heap); spoil(); } else uHeap.value.set(0, 0, 0, 0); }
  // Something is being joined on: a building (diorama.js) with a slot of its own, how far that has come, and the outline of its foot. 0 is as if it had never been. smooth: how much of the mark has been ribbed over, from 0 to 1. torn: whether the piece has been pulled off again.
  mark(w, stage, foot, smooth = 0, torn = false) {
    const d = this.sites.image.data, n = SLOTS, at = w.slot * 4, moved = d[at] !== Math.fround(w.x) || d[at + 1] !== Math.fround(w.z) || !d[at + 3] !== !stage; d.set([w.x, w.z, w.r, stage], at); d.set([smooth, torn ? 1 : 0], 9 * n * 4 + at); if (foot) for (let k = 0; k < 32; k++) d[(1 + (k >> 2)) * n * 4 + at + k % 4] = foot[k]; this.sites.needsUpdate = true; if (moved) this.stake();
    for (const [x, y] of [[w.x - w.r - 1, w.z - w.r - 1], [w.x + w.r + 1, w.z + w.r + 1]]) this.spoil(Math.max(0, Math.min(COLS - 1, Math.round(x))), Math.max(0, Math.min(ROWS - 1, Math.round(y))));
  }
  // The lie of the land, as crew.js has it on its grid: how high, and what texture it has been given (scratches.js). box: where that has changed.
  ground(high, { from, to, pass }, box = null, other = null) { const d = this.lie.image.data; for (let k = 0; k < high.length; k++) { d[k * 4] = high[k]; d[k * 4 + 1] = from[k]; d[k * 4 + 2] = to[k]; d[k * 4 + 3] = other ? other[k] : 0; } this.lie.needsUpdate = true; this.passed.image.data.set(pass); this.passed.needsUpdate = true; if (!box) { this.anew(); return; } const x = (v) => Math.max(0, Math.min(COLS - 1, Math.round(v))), y = (v) => Math.max(0, Math.min(ROWS - 1, Math.round(v))); this.spoil(x(box[0]), y(box[1])); this.spoil(x(box[2]), y(box[3])); }
  // Works out anew which joint each spot is by: the nearest, when two are close.
  stake() {
    const d = this.sites.image.data, out = this.where.image.data.fill(0), best = new Float32Array(out.length).fill(0.45); for (let s = 0; s < SLOTS; s++) if (d[s * 4 + 3] > 0) { const [x, z, r] = d.subarray(s * 4, s * 4 + 3), R = r + 0.45; for (let j = Math.max(0, Math.floor((z - R - z0) * PER)); j <= Math.min(LONG - 1, Math.floor((z + R - z0) * PER)); j++) for (let i = Math.max(0, Math.floor((x - R - x0) * PER)); i <= Math.min(WIDE - 1, Math.floor((x + R - x0) * PER)); i++) { const l = Math.hypot(x0 + (i + 0.5) / PER - x, z0 + (j + 0.5) / PER - z) - r, k = j * WIDE + i; if (l < best[k]) { best[k] = l; out[k] = s + 1; } } } this.where.needsUpdate = true;
  }
  // Which sides of what is dug are the near ones (dig.js).
  facing(near) { this.u.uNear.value.set(...near); this.anew(); }
  spoil(x, y) { const b = this.dirty ||= [x, y, x, y]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }
  // Draws the shape again, as far as it has changed.
  draw() {
    const [a, b, c, d] = this.dirty, t = this.shape, r = this.terrain.stage.renderer, was = r.getRenderTarget(), k = 1 / this.step, all = this.whole; this.dirty = null; this.whole = false; this.cells.needsUpdate = true; this.listed = null; this.terrain.stage.dirty = true;
    const box = all ? [0, 0, t.width, t.height] : [Math.max(0, Math.floor((a - 4 + OUT) * k)), Math.max(0, Math.floor((b - 4 + OUT) * k)), t.width, t.height]; if (!all) { box[2] = Math.min(t.width, Math.ceil((c + 5 + OUT) * k)) - box[0]; box[3] = Math.min(t.height, Math.ceil((d + 5 + OUT) * k)) - box[1]; }
    t.scissorTest = true; t.scissor.set(...box); r.setRenderTarget(t); r.render(this.quad, this.camera); r.setRenderTarget(was);
  }
  // As it is seen with so many dots to a square.
  seen(dots) { if (!this.fine) return; this.sharp ||= this.fine.geometry; this.fine.geometry = nth(dots) === 2 ? this.afar ||= patch(AFAR) : this.sharp; }
  // Which patches there are to see. Only where the clay is cut do they need to be fine.
  list() {
    const { stage } = this.terrain, reach = Math.ceil(stage.reach || 14) + 1, cx = Math.round(stage.at.x), now = `${cx},${reach}`; if (now === this.listed) return; this.listed = now; const { open } = this, at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? 0 : open[y * COLS + x]), put = (o, x, z) => { o.instanceMatrix.array.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1], o.count++ * 16); };
    this.fine.count = this.plain.count = 0; for (let x = Math.max(-OUT, cx - reach); x <= Math.min(COLS + 1, cx + reach); x++) for (let y = -OUT; y < ROWS + OUT; y++) {
      const me = at(x, y), wall = me === 1 && x >= 0 && y >= 0 && x < COLS && y < ROWS && this.cells.image.data[(y * COLS + x) * 4 + 3] % 2 === 0; let cut = me > 0 && me < 1; if (wall) for (let j = -1; j <= 1 && !cut; j++) for (let i = -1; i <= 1 && !cut; i++) cut = at(x + i, y + j) < 1; if (me <= 0) for (let j = -3; j <= 3 && !cut; j++) for (let i = -3; i <= 3 && !cut; i++) cut = at(x + i, y + j) > 0; put(cut ? this.fine : this.plain, x, y);
    }
    this.fine.instanceMatrix.needsUpdate = this.plain.instanceMatrix.needsUpdate = true;
  }

  // The Planes hang in the air, above the table and the dungeon (tower.js): there are clouds under them.
  cloudy(show) {
    if (this.sky) this.sky.visible = show; if (!show) return; const { stage, theme } = this.terrain, STEP = 2.1, MOST = 700;
    if (!this.sky) { const put = (m) => { if (this.sky) return; let one; m.traverse((o) => { if (o.isMesh) one = o; }); work(one.material); this.sky = new THREE.InstancedMesh(one.geometry, one.material, MOST); this.sky.frustumCulled = false; this.sky.receiveShadow = true; this.root.add(this.sky); this.skyAt = null; stage.dirty = true; }, m = shelf.get({ kind: 'decor', name: 'puffs' }, put); if (m) put(m); if (!this.sky) return; }
    const cx = Math.round(stage.at.x / STEP), cz = Math.round(stage.at.z / STEP), w = Math.ceil((stage.reach || 14) / STEP) + 1, h = Math.ceil((5.5 + 9 * Math.abs(Math.sin(stage.angle || 0))) * Math.min(1.7, stage.back || 1)), now = [cx, cz, w, h, theme.kind].join(); if (now === this.skyAt) return; this.skyAt = now; const o = new THREE.Object3D(), c = new THREE.Color(), s = theme.seed; let n = 0;
    for (let i = cx - w; i <= cx + w; i++) for (let j = cz - h - 2; j < cz + h && n < MOST; j++) { const big = 0.85 + 0.4 * hash(i, j, s + 1); o.position.set((i + (hash(i, j, s + 2) - 0.5) * 0.6) * STEP, -1.9 + 0.45 * hash(i, j, s + 3), (j + (hash(i, j, s + 4) - 0.5) * 0.6) * STEP); o.rotation.y = hash(i, j, s + 5) * 6.28; o.scale.setScalar(big); o.updateMatrix(); this.sky.setMatrixAt(n, o.matrix); this.sky.setColorAt(n++, c.set(theme.clouds).multiplyScalar(0.72 * (0.8 + 0.4 * hash(i, j, s + 6)))); }
    this.sky.count = n; this.sky.instanceMatrix.needsUpdate = this.sky.instanceColor.needsUpdate = true;
  }
}
