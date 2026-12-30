// Makes one of everything in the real engine, in debug mode, and notes what of it reaches the screen: node test/everything.mjs
import { play } from './player.mjs';
import { Director } from '../src/game/director.js';
import tables from '../src/data/tables.json' with { type: 'json' };
import { CLASS_NAMES } from '../src/protocol.js';
import { monsters } from '../src/engine/glyphs.js';

const OF = { potion: 'potion of ', scroll: 'scroll of ', spellbook: 'spellbook of ', wand: 'wand of ', ring: 'ring of ' }, PLAIN = /^(blank paper|novel|Book of the Dead|mail)$/;
export const OBJECTS = tables.objects.map(([name, c]) => ({ name, cls: CLASS_NAMES[c] })).filter((o) => o.name && !/^(strange object|generic )/.test(o.name));
export const wishFor = ({ name, cls }) => (name === 'Uruk-hai shield' ? 'white-handed shield' : PLAIN.test(name) ? (name === 'blank paper' ? `${cls === 'scroll' ? 'scroll' : 'spellbook'} of blank paper` : name === 'mail' ? 'scroll of mail' : name) : (OF[cls] || '') + name);
export const SITES = ['fountain', 'throne', 'sink', 'pool', 'moat', 'wall of water', 'lava', 'wall of lava', 'ice', 'altar', 'grave', 'tree', 'iron bars', 'cloud', ...tables.symbols.filter(([i]) => i >= 49 && i <= 73).map(([, , n]) => n)];
const chunks = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

// One debug game: each of these answers in turn to this key, then these keys, all the while noting what is seen.
async function make(key, words, after = '', kit = []) {
  const d = new Director(), seen = new Set(), said = []; const jobs = [...kit, ...words.map((w) => [key, w])]; let now = null, tail = [...after];
  const note = () => {
    for (const c of d.state.cells.values()) { seen.add(c.terrain.sym); if (c.thing) seen.add(`${c.thing.kind}:${c.thing.cls ? `${c.thing.cls}:` : ''}${c.thing.name}`); }
    for (const c of d.state.creatures.values()) seen.add(`creature:${c.name}`);
  };
  const log = await play((ask, m) => {
    d.take(m.events); note(); for (const e of m.events) { if (e.t === 'message') said.push(e.text); if (e.t === 'cell' && e.who) seen.add(`creature:${e.who.name}`); }
    for (const i of ask.items || []) if (i.thing) seen.add(`${i.thing.kind}:${i.thing.cls ? `${i.thing.cls}:` : ''}${i.thing.name}`);
    if (ask.kind === 'extended') return { name: null };
    if (ask.kind === 'command') { now = jobs.shift(); if (now) return { key: now[0] }; return tail.length ? { key: tail.shift() } : null; }
    if (ask.kind === 'line') return { text: now?.[1] ?? null };
    if (ask.kind === 'menu') return { picks: null };
    if (ask.kind === 'key') return { key: /^Die/.test(ask.query || '') ? 'n' : /which|right or left/i.test(ask.query || '') && ask.choices?.includes('r') ? 'r' : now?.[2] ?? (ask.choices?.includes('y') ? 'y' : '\x1b') };
    return { key: '\x1b' };
  }, { options: { role: 'Valkyrie', race: 'human', align: 'neutral', playmode: 'debug', pettype: 'none' }, choices: { autopickup: false }, seed: 2, timeout: 120000 });
  return { seen, said, crash: log.crash, over: log.over };
}
const all = async (jobs) => { const out = []; for (const some of chunks(jobs, 8)) out.push(...await Promise.all(some.map((j) => j()))); return out; };
const union = (runs) => new Set(runs.flatMap((r) => [...r.seen]));

export async function everything() {
  const crashes = [], run = async (jobs) => { const r = await all(jobs); crashes.push(...r.map((x) => x.crash).filter(Boolean)); return r; };
  const has = (seen, o) => [...seen].some((s) => s.endsWith(`:${o.cls}:${o.name}`) || s === `corpse:${o.name}` || (o.name === 'corpse' && s.startsWith('corpse:')) || (o.name === 'statue' && s.startsWith('statue:')));
  let seen = union(await run(chunks(OBJECTS, 30).map((c) => () => make('\x17', c.map(wishFor), 'i'))));
  const again = OBJECTS.filter((o) => !has(seen, o)), alone = await run(again.map((o) => () => make('\x17', [wishFor(o)], 'ihlkjyubn')));
  seen = new Set([...seen, ...union(alone)]); const objects = OBJECTS.filter((o) => !has(seen, o)).map((o) => ({ ...o, said: alone[again.indexOf(o)].said.slice(-3) }));
  const beasts = monsters.map((m) => m.name), SEE = [['\x17', 'blessed ring of see invisible'], ['P', '', 'e']];
  let who = union(await run(chunks(beasts, 6).map((c) => () => make('\x07', c, 's', SEE))));
  // Shape changers come as something else, unless a ring keeps them honest.
  const rest = beasts.filter((n) => !who.has(`creature:${n}`)), single = await run(rest.map((n) => () => make('\x07', [n], 's', [['\x17', 'blessed ring of protection from shape changers'], ['P', '', 'e']])));
  who = new Set([...who, ...union(single)]); const creatures = beasts.filter((n) => !who.has(`creature:${n}`)).map((name) => ({ name, said: single[rest.indexOf(name)].said.slice(-3) }));
  const spots = await run(SITES.map((s) => () => (/^(bear trap|land mine)$/.test(s) ? make('\x17', [s], 'hlkjyubn', [['h'], ['h'], ['\x17', s], ['a', '', 'e'], ['k']]) : make('\x17', [s], '\x06hlkjyubn', [['h'], ['h'], ['k'], ['\x17', 'blessed ring of levitation'], ['P', '', 'e']])))), syms = new Set([...union(spots)].filter((s) => s.startsWith('S_')));
  return { crashes, objects, creatures, syms, sites: SITES.map((s, i) => ({ name: s, said: spots[i].said.slice(-3) })) };
}
if (process.argv[1]?.endsWith('everything.mjs')) {
  const r = await everything();
  console.log(`crashes ${r.crashes.length}`, r.crashes.slice(0, 3)); console.log(`objects seen ${OBJECTS.length - r.objects.length}/${OBJECTS.length}; missing:`); for (const o of r.objects) console.log('  ', o.cls, o.name, '|', o.said.join(' / '));
  console.log(`creatures seen ${monsters.length - r.creatures.length}/${monsters.length}; missing:`); for (const o of r.creatures) console.log('  ', o.name, '|', o.said.join(' / '));
  const map = tables.symbols.filter(([i]) => i >= 1 && i <= 73).map(([, s]) => s); console.log('map symbols not seen:', map.filter((s) => !r.syms.has(s)).join(' ')); for (const s of r.sites) console.log('  ', s.name, '|', s.said.join(' / ')); process.exit(0);
}
