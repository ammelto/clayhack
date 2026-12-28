// The sculptor's own worker: it does the slow carving, so a new monster never makes the game stutter.
import { sculpted } from 'claymation/kit';
import { build } from './registry.js';

self.onmessage = ({ data: { key, spec } }) => {
  const work = {};
  try { sculpted(work, () => build(spec)); } catch (e) { self.postMessage({ key, error: String(e) }); return; }
  const move = work.pieces.flatMap((p) => [...Object.values(p.attributes).map((a) => a.buffer), p.index.buffer]);
  self.postMessage({ key, pieces: work.pieces }, [...new Set(move)]);
};
