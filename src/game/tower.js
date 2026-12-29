// The dungeon as a tower. NetHack's own list of the levels the hero has been to (#overview) says which floors there are and
// what is on them; this reads that list and gives each floor a place. No three.js here, so it can be tested alone.
//
//   Tower { floors: [Floor], joins: [{ from, to, up, kind }] }        from and to are places in floors
//   Floor { level, index, dungeon, n, title, note, lines, here, you, blank, old, col, row }
//      you: NetHack's words for the hero being here.
//      level: its number, as in the atlas. index: which item of the menu it is. row counts down from the top, col is the
//      wing: 0 for the main dungeon, less than 0 to its left. blank: fallen past and never seen. old: no longer on the list
const HEAD = /^(.+?):(?: levels (-?\d+) (up )?to (-?\d+))?$/, FLOOR = /^(?:Level (-?\d+)|(Plane of \w+|Astral Plane|unknown plane #-?\d+)):(.*)$/;
const JOIN = /^(One way stairs|Stairs|Portal|Sealed portal|Connection)(?: (up|down))? to (.+?)(?:, level -?\d+)?\.$/;
export const SKY = 'The Elemental Planes';
const MAIN = 'The Dungeons of Doom', BELOW = 'Gehennom';
// Where each wing would like to stand. The first place with room for it is taken.
const WISH = { 'The Gnomish Mines': [1, -1], Sokoban: [-1, 1], 'The Quest': [1, -1], 'Fort Ludios': [-1, 1], "Vlad's Tower": [-1, 1] };
const PLANES = ['Astral Plane', 'Plane of Water', 'Plane of Fire', 'Plane of Air', 'Plane of Earth'];

// Reads the menu: [{ name, from, to, floors }], each floor with the lines about it.
export function read(items) {
  const out = []; let floor = null;
  for (const it of items) {
    const text = it.text.trim(); if (!text) continue;
    if (it.heading) { const m = HEAD.exec(text); out.push({ name: m?.[1] ?? text, from: m?.[2] ? +m[2] : null, to: m?.[2] ? +m[4] : null, floors: [] }); floor = null; continue; }
    const m = it.pick && FLOOR.exec(text);
    if (m) {
      const rest = m[3], note = /"(.*)"/.exec(rest)?.[1] ?? ''; if (!out.length) out.push({ name: MAIN, from: null, to: null, floors: [] });
      floor = { level: it.level, index: it.index, n: m[1] ? +m[1] : PLANES.indexOf(m[2]), title: m[1] ? `Level ${m[1]}` : m[2], note, lines: [], here: /<- You \w+/.test(rest) }; if (floor.here) floor.you = /<- (You [^.]+)/.exec(rest)[1]; out.at(-1).floors.push(floor);
    } else if (floor) floor.lines.push(text);
  }
  return out;
}

// `before` is the last tower built, for when NetHack stops listing it: on the Planes, only the Planes are on the list.
export function build(items, before = null) {
  const parts = read(items), floors = [], joins = [], cols = new Map(), joined = new Map();
  for (const d of parts) for (const f of d.floors) for (const l of f.lines) { const m = JOIN.exec(l); if (m) joined.set(m[3], { f, up: m[2] === 'up', kind: /ortal/.test(m[1]) ? 'portal' : 'stairs' }); }
  const free = (col, from, to) => !(cols.get(col) || []).some(([a, b]) => from <= b + 1 && to >= a - 1);
  const settle = (d, order) => {
    const j = joined.get(d.name), ns = d.floors.map((f) => f.n), lo = Math.min(...ns, d.from ?? Infinity, d.to ?? Infinity), hi = Math.max(...ns, d.from ?? -Infinity, d.to ?? -Infinity);
    // The Quest and the fort count their floors from 1, wherever they are: they start beside the portal that leads there.
    const own = d.name === 'The Quest' || d.name === 'Fort Ludios', at = j ? j.f.row : Math.max(1, ...floors.map((f) => f.row)), shift = own ? at - lo : 0;
    const col = order ? [...order, 2, -2, 3, -3, 4, -4].find((c) => free(c, lo + shift, hi + shift)) ?? 5 : 0; if (order) cols.set(col, [...(cols.get(col) || []), [lo + shift, hi + shift]]);
    for (let n = lo; n <= hi; n++) {
      const f = d.floors.find((x) => x.n === n) || { level: null, index: null, n, title: `Level ${n}`, note: '', lines: [], here: false, blank: true };
      floors.push(Object.assign(f, { dungeon: d.name, blank: !!f.blank, old: false, col, row: n + shift }));
    }
    if (j) { const mine = floors.filter((f) => f.dungeon === d.name), to = own ? mine[0] : mine.reduce((a, b) => (Math.abs(b.row - j.f.row) < Math.abs(a.row - j.f.row) ? b : a)); if (col !== j.f.col) joins.push({ from: j.f, to, up: j.up, kind: j.kind }); }
  };
  const has = (n) => parts.find((d) => d.name === n && d.floors.length), sky = has(SKY);
  if (sky) {
    if (before) { for (const f of before.floors) if (f.dungeon !== SKY) floors.push({ ...f, index: null, here: false, old: true }); for (const j of before.joins) joins.push({ ...j, from: floors[j.from], to: floors[j.to] }); }
    const top = Math.min(1, ...floors.map((f) => f.row)) - 1; for (const f of sky.floors) floors.push(Object.assign(f, { dungeon: SKY, blank: false, old: false, col: 0, row: top - (PLANES.length - 1 - f.n) }));
  } else {
    for (const n of [MAIN, BELOW]) if (has(n)) settle(has(n));
    for (const d of parts) if (d.floors.length && d.name !== MAIN && d.name !== BELOW) settle(d, WISH[d.name] || [1, -1]);
  }
  return { floors, joins: joins.map((j) => ({ ...j, from: floors.indexOf(j.from), to: floors.indexOf(j.to) })) };
}
// Whether coming to floor `to` for the first time makes the dungeon wider: { side, col }, which side of the rest its wing stands on and the
// column of it that is next to them. null when there was a floor of that wing already, or a wing above or below it in the same column.
export function widens(floors, to) {
  const g = floors[to]; if (g.dungeon === SKY || floors.some((f) => f !== g && f.dungeon === g.dungeon && !f.blank)) return null;
  const cols = [0, ...floors.filter((f) => f.dungeon !== g.dungeon && f.dungeon !== SKY).map((f) => f.col)], lo = Math.min(...cols), hi = Math.max(...cols); return g.col > hi ? { side: 1, col: hi + 1 } : g.col < lo ? { side: -1, col: lo - 1 } : null;
}
export const nameOf = (f) => (f.dungeon === MAIN || f.dungeon === BELOW || f.dungeon === SKY ? f.title : `${f.dungeon.replace(/^The /, '')}, ${f.title.toLowerCase()}`);
