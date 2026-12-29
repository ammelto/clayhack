// Visits every special level NetHack will teleport to, in debug mode, with a strong hero who explores each for a while:
//   node test/tour.mjs [moves per level] [role ...]
import { play } from './player.mjs';
import { Explorer } from './explorer.mjs';
import { Director } from '../src/game/director.js';
import { ROLES, settle } from '../src/game/roles.js';

const KIT = ['blessed Amulet of Yendor', 'blessed greased +5 gray dragon scale mail', 'blessed amulet of life saving', 'blessed +5 long sword'];
export async function tour({ role = 'Valkyrie', moves = 40, seed, want = () => true, timeout = 600000 } = {}) {
  const d = new Director(), S = () => d.state, bot = new Explorer({ descend: false }), queue = [['#levelchange', '30'], ...KIT.map((w) => ['\x17', w])];
  const seen = { levels: {}, syms: new Set(), who: new Set(), things: new Set(), effects: new Set(), lost: [], refused: [] }; let now = null, list = null, at = -1, left = 0, menu = false, keys = [], here = '';
  const note = () => {
    const l = (seen.levels[here] ||= { place: S().place, cells: 0, creatures: new Set(), moves: 0, id: S().here?.level, arrived: S().place }); l.place = S().place; l.cells = Math.max(l.cells, S().cells.size);
    for (const c of S().cells.values()) { seen.syms.add(c.terrain.sym); if (c.thing) (c.thing.kind === 'effect' ? seen.effects : seen.things).add(`${c.thing.kind}:${c.thing.name}`); }
    for (const [id, c] of S().creatures) { seen.who.add(c.name); l.creatures.add(c.name); if (S().creatureAt(c.x, c.y)?.key !== id) seen.lost.push(`${here}: ${c.name}`); }
  };
  const log = await play((ask, m) => {
    d.take(m.events); const q = ask.query || ask.title || '';
    if (ask.kind === 'command') {
      menu = false; if (here) note();
      if (keys.length) return { key: keys.shift() };
      if (queue.length) { now = queue.shift(); return { key: now[0][0] }; }
      if (left > 0) { left--; seen.levels[here] && seen.levels[here].moves++; const k = bot.next(S()); keys = [...k.slice(1)]; return { key: k[0] }; }
      now = null; at++; if (list && at >= list.length) return null;
      menu = true; return { key: '\x16' };
    }
    if (/^Die\?/.test(q)) return { key: 'n' };
    if (ask.kind === 'extended') return { name: now?.[0].slice(1) ?? null };
    if (ask.kind === 'line') return { text: menu ? '?' : now?.[1] ?? null };
    if (ask.kind === 'menu' && menu) {
      const items = ask.items.filter((i) => i.pick); list ||= items.map((i) => i.text.trim()).filter(want);
      if (at >= list.length) return { picks: null };
      const name = (t) => t.replace(/\*/g, '').replace(/:.*/, '').trim(), it = items.find((i) => name(i.text) === name(list[at]));
      here = list[at]; left = moves; keys = ['\x06']; menu = false; if (!it) { seen.refused.push(here); return { picks: null }; }
      return { picks: [{ index: it.index, count: -1 }] };
    }
    if (ask.kind === 'menu') return { picks: null };
    if (ask.kind === 'position') return { key: '\x1b' };
    return { key: keys.length && !/direction/i.test(q) ? keys.shift() : bot.reply(ask) };
  }, { options: { ...settle({ role }), playmode: 'debug' }, seed, timeout });
  // The map keeps levels apart by the number the engine gives each, so no two may share one. (NetHack will not let
  // this hero further into the Quest than its first level, so a few names lead to the same place.)
  seen.twins = []; const ids = new Map(); for (const [n, l] of Object.entries(seen.levels)) { if (seen.refused.includes(n)) continue; const o = ids.get(l.id); if (!l.id || (o && o.place !== l.arrived)) seen.twins.push(`${n} = ${o?.n} (${l.id})`); else ids.set(l.id, { n, place: l.arrived }); }
  return { log, seen, list };
}
if (process.argv[1]?.endsWith('tour.mjs')) {
  const moves = +process.argv[2] || 40, roles = process.argv.slice(3), all = { syms: new Set(), who: new Set(), things: new Set() }; let bad = 0;
  await Promise.all((roles.length ? roles : ROLES.map((r) => r.role)).map(async (role) => {
    try {
      const { log, seen, list } = await tour({ role, moves });
      for (const k of Object.keys(all)) for (const v of seen[k]) all[k].add(v);
      if (log.crash || log.over || seen.lost.length || seen.twins.length) bad++;
      console.log(`${role}: ${Object.keys(seen.levels).length}/${list?.length} levels${log.crash ? ` CRASH ${log.crash}` : ''}${log.over ? ` over: ${log.over.lastWords?.slice(-2)}` : ''}${seen.lost.length ? ` LOST ${[...new Set(seen.lost)].slice(0, 4)}` : ''}${seen.twins.length ? ` SAME ID ${seen.twins}` : ''}${seen.refused.length ? ` refused ${seen.refused}` : ''}`);
      if (roles.length) for (const [n, l] of Object.entries(seen.levels)) console.log(`  ${n} -> ${l.place}, ${l.cells} squares, ${l.creatures.size} kinds of creature, ${l.moves} moves`);
    } catch (e) { bad++; console.log(`${role}: ${e.message}`); }
  }));
  console.log(`${all.who.size} kinds of creature, ${all.things.size} kinds of thing`, [...all.syms].sort().join(' ')); process.exit(bad ? 1 : 0);
}
