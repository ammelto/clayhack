// All the slow work on one model, with nothing of the page in it: it is sculpted and thinned out, and what comes of it can be sent or kept. shelf.js puts it together again.
import { sculpted } from 'claymation/kit';
import { toned } from './form/figure.js';
import { ready, thinned } from './form/thin.js';
import { build, terrainFor } from './registry.js';

// What stands or lies on a level.
const LOOSE = new Set(['creature', 'corpse', 'statue', 'object', 'mark', 'decor', 'scenery']);
// What can be thinned out, and how (thin.js). null: it keeps all its points, and is only ever seen up close.
export function howOf({ kind, sym }) { if (LOOSE.has(kind)) return {}; if (kind !== 'terrain') return null; const d = terrainFor(sym); return d.liquid ? null : { fine: true, floor: d.forms === 'floors' || [].concat(d.sym)[0] === 'S_corr' }; }

export async function carve(spec) {
  const work = {}, tones = { kept: [] }; let less = null; await ready; sculpted(work, () => toned(tones, () => build(spec)));
  const { pieces } = work, how = howOf(spec), made = pieces.length === tones.tones.length; if (made) { pieces.forEach((p, i) => { p.index = tones.kept[i].slice(); }); if (how) less = thinned(pieces, tones.tones, how); }
  return { pieces, tones: tones.tones, made, less };
}
