// A worker that cuts the clay of the finished dungeon (storey.js, rest.js), so that nothing on the page waits for it. Each point is packed small: a tower has millions.
// Asked for the town of a floor it works out the world that was built on it, and of a piece of the ground what is out there (world.js). Asked for stamps it presses those (press.js).
import { pack } from './dough.js';
import { stamp } from './press.js';
import { cut } from './rest.js';
import { lain, thingsOf } from './world.js';

const lump = (out, name, piece) => { if (piece.index.length) out[name] = pack(piece); };
self.onmessage = ({ data: { key, job, q } }) => {
  try {
    if (q === 'stamps') { const bytes = job.keys.map((k) => stamp(k)); self.postMessage({ key, out: {}, things: bytes }, bytes.map((b) => b.buffer)); return; }
    const out = {}; let things = null; if (q === 'town') { const all = thingsOf(job); ({ things } = all); lump(out, 'town', all.town); } else for (const [name, piece] of Object.entries(cut(q ? lain(job) : job, q))) lump(out, name, piece);
    self.postMessage({ key, out, things }, [...Object.values(out).flatMap((p) => [p.position.buffer, p.normal.buffer, p.color.buffer, p.index.buffer, ...(p.work ? [p.work.buffer] : [])]), ...(things ? [things.at.buffer, things.tint.buffer] : [])]);
  } catch (e) { self.postMessage({ key, error: String(e?.stack || e) }); }
};
