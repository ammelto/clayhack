// Plays the recipes with the browser's own synthesiser. Browsers keep quiet until the first click or key.
import { settings } from '../settings.js';
import { recipes, tune } from './recipes.js';

const LONGEST = 24;       // layers at once: a room full of noise should not turn into mush
let ctx = null, out = null, hush = null, live = 0; const last = new Map();

function open() {
  if (ctx) return; const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
  ctx = new AC(); out = desk(ctx); volume(); noise(ctx);
}
const desk = (c) => { const g = c.createGain(), soft = c.createDynamicsCompressor(); g.connect(soft).connect(c.destination); return g; };
function noise(ctx) {
  if (hush) return; hush = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const b = hush.getChannelData(0); let s = 7; for (let i = 0; i < b.length; i++) { s = (Math.imul(s, 1103515245) + 12345) | 0; b[i] = s / 0x80000000; }
}
export const wake = () => { open(); if (ctx?.state === 'suspended') ctx.resume(); };
export const volume = () => { if (out) out.gain.setTargetAtTime(settings.get('volume') ** 1.6, ctx.currentTime, 0.02); };

// Slide a parameter through a list of values.
const slide = (p, list, t, d, by = 1) => { p.setValueAtTime(Math.max(1, list[0] * by), t); list.slice(1).forEach((v, i) => p.exponentialRampToValueAtTime(Math.max(1, v * by), t + (d * (i + 1)) / (list.length - 1))); };

function layer(c, to, l, t, loud, by) {
  const { w, f, d, g, q = 1, vib, a = 0.004 } = l, env = c.createGain(); let src, pitch;
  if (w === 'noise') { src = c.createBufferSource(); src.buffer = hush; src.loop = true; const band = c.createBiquadFilter(); band.type = 'bandpass'; band.Q.value = q; pitch = band.frequency; src.connect(band).connect(env); }
  else { src = c.createOscillator(); src.type = w; pitch = src.frequency; if (w === 'sawtooth' || w === 'square') { const dull = c.createBiquadFilter(); dull.type = 'lowpass'; dull.frequency.value = Math.min(5200, f[0] * 5); src.connect(dull).connect(env); } else src.connect(env); }
  slide(pitch, f, t, d, by);
  if (vib) { const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = vib[0]; depth.gain.value = f[0] * vib[1]; lfo.connect(depth).connect(pitch); lfo.start(t); lfo.stop(t + d + 0.05); }
  env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(Math.max(0.0002, g * loud), t + Math.min(a, d / 2)); env.gain.exponentialRampToValueAtTime(0.0001, t + d);
  env.connect(to); src.start(t, w === 'noise' ? (t * 0.37) % 1.5 : undefined); src.stop(t + d + 0.02); return src;
}
export function perform(layers, loud = 1, by = 1) {
  if (!ctx || ctx.state !== 'running' || live > LONGEST || !settings.get('volume')) return;
  const now = ctx.currentTime + 0.01;
  for (const l of layers) for (let i = 0; i < (l.n || 1); i++) { const s = layer(ctx, out, l, now + (l.at || 0) + i * (l.gap || 0), loud, by); live++; s.onended = () => live--; }
}
// `loud` is NetHack's 0 to 100. The same sound twice in a moment is one sound, and no two are quite the same pitch.
export function play(name, loud = 100) {
  const r = recipes.get(name), t = performance.now(); if (!r || t - (last.get(name) ?? -999) < 70) return; last.set(name, t);
  perform(r, 0.25 + 0.75 * Math.min(1, loud / 100), 0.94 + Math.random() * 0.12);
}
export const playTune = (n, notes, loud = 50) => perform(tune(n, notes), 0.4 + 0.6 * Math.min(1, loud / 100));
// The same sound worked out in silence, for checking: resolves with its samples at full volume.
export async function render(layers, seconds = 4, rate = 44100) {
  const c = new OfflineAudioContext(1, seconds * rate, rate), to = desk(c); noise(c);
  for (const l of layers) for (let i = 0; i < (l.n || 1); i++) layer(c, to, l, 0.01 + (l.at || 0) + i * (l.gap || 0), 1, 1);
  return (await c.startRendering()).getChannelData(0);
}
export const state = () => ({ state: ctx?.state, live });
