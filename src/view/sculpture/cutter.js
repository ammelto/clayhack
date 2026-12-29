// A worker that cuts the clay of the finished dungeon (storey.js, rest.js), so that nothing on the page waits for it. Each point is packed small: a tower has millions.
import { pack } from './dough.js';
import { cut } from './rest.js';

self.onmessage = ({ data: { key, job, q } }) => {
  try { const out = {}; for (const [name, piece] of Object.entries(cut(job, q))) if (piece.index.length) out[name] = pack(piece); self.postMessage({ key, out }, Object.values(out).flatMap((p) => [p.position.buffer, p.normal.buffer, p.color.buffer, p.index.buffer])); } catch (e) { self.postMessage({ key, error: String(e?.stack || e) }); }
};
