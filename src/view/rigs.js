// Where the camera is. It hangs over a diorama and looks at the hero from some way off, and the last stretch of the dial (zoom.js) brings it down to right behind their head, where it goes along with them.
// `s.close` is how far along that stretch it is, from 0 to 1, and all the rest goes by it, so that there is no moment at which one becomes the other.
// One can go round the hero, too: `s.angle` is how far, from below them on the map, and `s.slope` how steeply one looks down then.
import { soft } from './zoom.js';

const mix = (a, b, t) => a + (b - a) * t;
export const EIGHTH = Math.PI / 4;
export const OFF = 13.19;      // how far off the camera is as a rule
export const FOV = 30, WIDER = 50, GLIDE = 7;      // how wide a lens it looks through, as a rule and from behind the hero, and how fast it goes after them
const AHEAD = 1.35, UP = 0.45, TIGHT = 0.3, FOG = [7, 19];      // AHEAD: how many squares in front of the hero it looks at from there, so that they stand in the lower part of the picture, and there is room for where they are going. UP: how high. TIGHT: how much of the way back that a tall, narrow window needs is left there. FOG: where the dark begins and ends
const LENS = { focus: 0.5, band: 0.24, blur: 1.6, vignette: 0.42 }, NEARER = { focus: 0.5, band: 0.34, blur: 0.8, vignette: 0.36 };      // it is less of a model on a table from there
export const facingOf = (yaw) => ((Math.round(yaw / EIGHTH) % 8) + 8) % 8;      // clockwise from up the map, as in ui/controls/schemes.js

export const fovAt = (close) => mix(FOV, WIDER, soft(close));
export const lensAt = (close) => Object.fromEntries(Object.entries(LENS).map(([k, v]) => [k, mix(v, NEARER[k], soft(close))]));
// How far off it is, as a part of the usual, and what it looks at: so far in front of the hero, and so high. A tall, narrow window has to stand further back to see the same width.
export function viewOf(s) { const k = soft(s.close), narrow = Math.max(1, s.wide / s.camera.aspect); return { back: s.zoom * mix(narrow, 1 + (narrow - 1) * TIGHT, k), ahead: AHEAD * k, up: mix(0.2, UP, k) }; }

// Puts the camera where it belongs, and says how far there is to see.
export function place(s) {
  const c = s.camera, k = soft(s.close), { back, ahead, up } = viewOf(s), down = s.slope, off = Math.cos(down) * OFF * back, sx = Math.sin(s.angle), sz = Math.cos(s.angle); s.back = back;
  c.position.set(s.at.x + sx * off, 0.2 + Math.sin(down) * OFF * back, s.at.z + sz * off); c.lookAt(s.at.x - sx * ahead, up, s.at.z - sz * ahead);
  s.reach = mix(5.4 * back * c.aspect * (1 + s.room / Math.max(1, s.renderer.domElement.clientWidth)) * Math.abs(sz) + 13 * back * Math.abs(sx) + 3, FOG[1] + 1, k);      // how many squares can be seen to either side, on the map
  s.scene.fog.near = mix(13 * back + 3, FOG[0], k); s.scene.fog.far = mix(13 * back + 15, FOG[1], k);
}
