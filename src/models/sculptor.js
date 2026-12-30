// The sculptor's own worker: it does the slow carving, so a new monster never makes the game stutter.
import { sculpted } from 'claymation/kit';
import { toned } from './form/figure.js';
import { build } from './registry.js';

self.onmessage = ({ data: { key, spec } }) => {
  const work = {}, tones = {};
  try { sculpted(work, () => toned(tones, () => build(spec))); } catch (e) { self.postMessage({ key, error: String(e) }); return; }
  const move = work.pieces.flatMap((p) => [...Object.values(p.attributes).map((a) => a.buffer), p.index.buffer]).concat(tones.tones.map((t) => t.buffer));
  self.postMessage({ key, pieces: work.pieces, tones: tones.tones }, [...new Set(move)]);
};
