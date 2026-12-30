// The whole dungeon of a finished game, as NetHack told it at the end: every floor there is to show, with the place it has in the tower (tower.js).
// Where it told nothing, or an old link has only the maps, it is put together from the maps alone. No three.js here.
import { SKY, build } from './tower.js';

export function dungeonOf({ m, atlas }) {
  const page = (m?.pages || []).find((p) => p.items?.some((i) => i.level !== undefined)), sky = [], under = []; let to = under;
  for (const it of page?.items || []) { if (!it.text.trim()) continue; const heading = !/^\s/.test(it.text); if (heading) to = it.text.startsWith(SKY) ? sky : under; to.push({ ...it, heading }); }
  const main = build(under), air = sky.length ? build(sky).floors : [], told = new Set([...main.floors, ...air].map((f) => f.level));
  // Maps of levels that are not on the list go below the rest, in the order of their numbers.
  let row = Math.max(0, ...main.floors.filter((f) => !f.col).map((f) => f.row));
  for (const l of [...atlas.levels.values()].sort((a, b) => a.level - b.level)) if (!told.has(l.level)) { const plane = /^(Astral Plane|Water|Fire|Air|Earth)$/.test(l.name); (plane ? air : main.floors).push({ level: l.level, dungeon: plane ? SKY : 'The Dungeons of Doom', title: l.name.replace(/^Dlvl:/, 'Level '), lines: [], blank: false, col: 0, row: plane ? air.length : ++row }); }
  return { floors: main.floors, joins: main.joins, sky: [...air].sort((a, b) => a.row - b.row) };
}
