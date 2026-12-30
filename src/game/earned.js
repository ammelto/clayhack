// What a finished game won: the room its treasure stands in (view/sculpture/room), how the hero stands there, and what each treasure has to tell. It reads what NetHack
// says at the end. All of that is on one treasure or another, each line once: what nothing else claims is in the last box of all (`odds`). No three.js here.
//
// Earned { how, role, end, posed, name, fate, seed, rooms, vowed, gold, gems, points, turns, xl, hp, power, ac, six, cups, rosettes, slain, gone, items, finds, clays, hero, weapon, shield, treasures }
//   how      'died', 'escaped', 'ascended', 'quit' or 'going' for a game that is not over
//   end      what the kiln did to a hero who died: 'burst' for a beginner, 'cracked' for one who had some experience. posed: they got out, and stand there glazed
//   role     the class they were, by its model's name, or null
//   prizes   for each of the cups, which of the great deeds it is for, or null
//   rooms    [{ type, k }] the great deeds of this game, by what each was once built as (room/worth.js)
//   vowed    the vows that change the room: 'pacifist', 'vegetarian', 'nudist', 'illiterate'
//   treasures Map of key -> { key, title, lines: [{ text, head? }] }
//            hero health power hourglass gold gems shield plate words scores score seats odds, and with a number after them: urn cup rosette statue gone item chest clay find
import { KINDS } from './atlas.js';
import { ROLES, kinOf } from './roles.js';
import { SKY, nameOf } from './tower.js';
import { ending, grave, sections, strength, tell, together } from './closing.js';
import { dungeonOf } from './whole.js';

export const SEASONED = 5, SHOWN = 14, CHESTS = 5;      // from what level a hero no longer bursts in the kiln; how many things are out on show, and how many chests the rest goes in
const WON = [['puzzle', /completed Sokoban/], ['mine', /completed the Gnomish Mines/], ['grotto', /defeated Medusa/], ['heroes', /(had|handled) the Bell of Opening/], ['forge', /entered Gehennom/], ['vampire', /Candelabrum of Invocation/], ['library', /Book of the Dead/], ['heaven', /You ascended/]];
const VOWS = [['pacifist', /were a pacifist/], ['vegetarian', /were vegetarian|strict vegan diet|went without food/], ['nudist', /faithfully nudist|went without any armor/], ['illiterate', /were illiterate/]];
const KEPT = /^You (were|went|never|did not|attempted no|followed a)\b/, LEVEL = /^You were level (\d+) with a maximum of (-?\d+) hit points when you (.*)\.$/, FINDS = ['fountain', 'altar', 'throne', 'sink'];
const FIRST = ['amulet', 'weapon', 'armor', 'ring', 'wand', 'tool', 'spellbook', 'potion', 'scroll', 'gem', 'food'], hash = (...a) => { let h = 2166136261; for (const c of a.join('/')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 13)) >>> 0; };
const many = (text) => +(/^\s*(\d+) /.exec(text)?.[1] || 1), num = (s) => +String(s).replace(/,/g, '');

// Which class it was, by its model's name: NetHack says goodbye to `Clay the Samurai`, and tells of `a level 9 female human Samurai`. Whoever is a newt at the end is still what they were.
const CALLED = ROLES.flatMap(({ role, model }) => [role, { Caveman: 'Cavewoman', Priest: 'Priestess' }[role]].filter(Boolean).map((name) => [new RegExp(`( the ${name}\\.\\.\\.|, an? .*\\b${name}\\.)$`), model]));
const calling = (lines) => { for (const l of lines) for (const [re, model] of CALLED) if (re.test(l.trim())) return model; return null; };

// Their race, gender and alignment: as they were on the first day, which a link knows too (run2.js), so that whoever opens it sees the same hero.
const whoWas = (atlas, who) => (atlas.begun ? kinOf({ status: {} }, atlas.begun) : who.kin);
// m: what the engine gave when the game was over (or the list of levels, for one that goes on). who: the hero as last seen. scores: the list on this computer, for this screen only.
export function earned({ m, atlas, who = null, scores = [] }) {
  const { text = [], pages = [], events = [] } = m, last = [ending({ text: [text].flat(), pages })].flat().filter((l) => l !== undefined), all = new Map(), heads = new Map();
  const put = (key, title, line, head = null) => { if (!line.trim()) return; if (!all.has(key)) all.set(key, { key, title, lines: [] }); const t = all.get(key); if (head && heads.get(key) !== head) t.lines.push({ text: head, head: true }); heads.set(key, head); t.lines.push({ text: line.trim() }); };
  const out = { how: 'going', end: null, posed: false, name: '', fate: '', seed: atlas.seed, rooms: [], vowed: [], gold: 0, gems: 0, points: 0, turns: 0, xl: 1, hp: 0, power: 0, ac: 10, six: [], cups: [], prizes: [], rosettes: [], slain: [], gone: [], items: [], finds: [], clays: [], hero: who && { kind: 'creature', name: who.name, letter: who.letter || '@', color: who.color ?? 15, level: who.level || 1, ...(whoWas(atlas, who) && { kin: whoWas(atlas, who) }), ...(who.wears && { wears: who.wears }) }, weapon: null, shield: null, treasures: all };

  // ---- how it ended ----
  if (last.some((l) => l.trim())) {
    const { words, after } = grave(last), mark = after.map((l) => LEVEL.exec(l)).find(Boolean), told = after.join(' '), did = mark?.[3]; out.how = { quit: 'quit', escaped: 'escaped', ascended: 'ascended' }[did] || 'died';
    if (mark) { out.xl = +mark[1]; out.hp = Math.max(0, +mark[2]); if (out.hero) out.hero.level = out.xl; } out.points = num(/ with (-?[\d,]+) points?/.exec(told)?.[1] || 0); out.gold = num(/([\d,]+) pieces? of gold/.exec(told)?.[1] || 0); out.turns = num(/after ([\d,]+) moves?/.exec(told)?.[1] || 0);
    out.name = words[0] || /^\S+ (.+?)(?: the .+)?\.\.\.$/.exec(after[0] || '')?.[1] || ''; out.fate = { quit: 'gave it up', escaped: 'got out alive', ascended: 'ascended' }[out.how] || words.slice(1).filter((w) => !/^-?\d+ Au$|^\d{4}$/.test(w)).join(' ') || 'died';
    for (const w of words) put('plate', 'How it ended', w); for (const l of after) put('plate', 'How it ended', l);
  }
  out.role = calling([...last, ...pages.filter((p) => /attributes:$/.test(p.lines?.find((l) => l.trim()) || '')).flatMap((p) => p.lines)]) || (ROLES.some((r) => r.model === who?.name) ? who.name : null);
  out.end = out.how === 'died' ? (out.xl < SEASONED ? 'burst' : 'cracked') : null; out.posed = out.how === 'escaped' || out.how === 'ascended';

  // ---- its pages ----
  const same = (p) => p.lines && p.lines.join('\n') === last.join('\n'), bag = [], cup = (l) => { put(`cup ${out.cups.length}`, 'Achievement', l); out.cups.push(l); out.prizes.push(WON.find(([, re]) => re.test(l))?.[0] || null); }, rosette = (l) => { put(`rosette ${out.rosettes.length}`, 'A vow kept', l); out.rosettes.push(l); };
  for (const p of pages) {
    if (p.items) {
      const things = p.items.filter((i) => !i.heading && i.text.trim()); if (p.items.some((i) => i.level !== undefined)) continue;      // the levels have their own (below)
      if (things.some((i) => i.thing) || (things.length && things.every((i) => i.key))) bag.push(...things.filter((i) => i.thing || i.key || !/^[A-Z][a-z]+( [a-z/]+)*$/.test(i.text.trim()))); else for (const i of p.items) put('odds', 'All the rest', i.text); continue;
    }
    if (!p.lines || p.lines === last || same(p)) continue; const top = p.lines.find((l) => l.trim()) || '';
    if (/attributes:$/.test(top)) self(p.lines); else if (/^Vanquished creatures:/.test(top)) fallen(p); else if (/^(Genocided|Extinct).*species:/.test(top)) fallen(p, true); else if (/^(Voluntary challenges|Achievements?):/.test(top)) deeds(p.lines);
    else if (/^Contents of |^Your? .* (is|are) empty/.test(top)) for (const s of sections(p.lines)) { if (!s.lines.length) put('bags', 'What was inside', s.head ? `${s.head}:` : ''); for (const l of s.lines) put('bags', 'What was inside', l.text, s.head); } else for (const s of sections(p.lines)) { if (s.head && !s.lines.length) put('odds', 'All the rest', s.head); for (const l of s.lines) put('odds', 'All the rest', l.text, s.head); }
  }
  function self(lines) {
    put('hero', 'The hero', lines.find((l) => l.trim()).replace(/:$/, '')); for (const s of sections(together(lines.slice(lines.findIndex((l) => l.trim()) + 1)))) for (const { text: l } of s.lines) {
      const t = l.trim(); let q; if (/Characteristics$/.test(s.head || '') && strength(l)) { put(`urn ${out.six.length}`, (/^Your (\w)(\w+)/.exec(t) || []).slice(1).map((c, i) => (i ? c : c.toUpperCase())).join('') || 'Attribute', t); out.six.push(Math.round(strength(l) * 25)); } else if (/^You (had|have) .*hit points?\b/.test(t)) { put('health', 'Health', t); out.hp ||= num(/(\d+) hit/.exec(t)?.[1] || 0); }
      else if (/energy points?|spell power/.test(t)) { put('power', 'Power', t); out.power = num(/(\d+) energy/.exec(t)?.[1] || 0); } else if ((q = /armor class (?:was|is) (-?\d+)/.exec(t))) { put('shield', 'Armour', t); out.ac = +q[1]; } else if (/^Your wallet|zorkmid/.test(t)) put('gold', 'Gold', t); else if (/^You entered the dungeon \d+ turns? ago/.test(t)) put('hourglass', 'Time', t); else put('hero', 'The hero', t, s.head);
    }
  }
  function deeds(lines) {
    for (const s of sections(lines)) for (const { text: l } of s.lines) { const t = l.trim(); if (/^Achievement/.test(s.head || '')) cup(t); else if (KEPT.test(t) && !/\d/.test(t) && !/rerolling/.test(t)) rosette(t); else put('hero', 'The hero', t, 'Challenges'); }
    for (const [type, re] of WON) if (out.cups.some((t) => re.test(t)) && !out.rooms.some((r) => r.type === type)) out.rooms.push({ type, k: hash(atlas.seed, type) % 3 }); for (const [vow, re] of VOWS) if (!out.vowed.includes(vow) && [...out.rosettes, ...out.cups].some((t) => re.test(t))) out.vowed.push(vow);
  }
  function fallen({ lines, who: kinds = [] }, gone = false) { const to = gone ? out.gone : out.slain, key = gone ? 'gone' : 'statue'; lines.forEach((l, i) => { if (!i || !l.trim()) return; if (kinds[i]) { put(`${key} ${to.length}`, gone ? 'Gone for good' : 'Vanquished', l); to.push(kinds[i]); } else if (/\d/.test(l) || !/^[A-Z][a-z]+s?$/.test(l.trim())) put('seats', gone ? 'Gone for good' : 'Vanquished', l); }); }

  // ---- what they had ----
  // The best of it stands in front, and the rest is in the chests, each kind by itself.
  const worth = ({ text: t, thing }) => (/Amulet of Yendor|Bell of Opening|Candelabrum of Invocation|Book of the Dead/.test(t) ? 60 : 0) + (/\bnamed [A-Z]|\bthe [A-Z]/.test(t) ? 25 : 0) + (/\((weapon in|wielded|being worn|on (left|right))/.test(t) ? 12 : 0) + (FIRST.includes(thing?.cls) ? 11 - FIRST.indexOf(thing.cls) : 0) - (/\bcursed\b/.test(t) && !/uncursed/.test(t) ? 3 : 0);
  const kinds = new Map(); for (const i of bag) if (i.thing?.cls === 'coin') { put('gold', 'Gold', i.text); out.gold ||= many(i.text); } else { if (i.thing?.cls === 'gem') out.gems += many(i.text); kinds.set(i, worth(i)); }
  const worn = (re, also = () => true) => [...kinds.keys()].find((i) => i.thing && re.test(i.text) && also(i))?.thing || null; out.weapon = worn(/\((weapon in|wielded|.*in (right|left) hand|weapon in hands)/, (i) => i.thing.cls !== 'armor'); out.shield = worn(/\(being worn/, (i) => /shield/.test(i.text) || /shield/.test(i.thing.name));
  const best = [...kinds].filter(([i]) => i.thing && i.thing.cls !== 'gem').sort((a, b) => b[1] - a[1]).slice(0, SHOWN).map(([i]) => i), rest = [...kinds.keys()].filter((i) => !best.includes(i)); best.forEach((i, k) => { out.items.push(i.thing); put(`item ${k}`, 'What they had', i.text); });
  for (const i of rest.filter((q) => q.thing?.cls === 'gem')) put('gems', 'Gems', i.text); const by = new Map(); for (const i of rest) if (i.thing?.cls !== 'gem') { const c = i.thing?.cls || 'other'; if (!by.has(c)) by.set(c, []); by.get(c).push(i.text); }
  const chests = [...by.values()].map((list) => ({ title: 'What else they had', list: list.map((t) => [t, null]) })), inside = all.get('bags'); if (inside) { all.delete('bags'); let head = null; chests.push({ title: inside.title, list: inside.lines.flatMap((l) => { if (l.head) { head = l.text; return []; } return [[l.text, head]]; }) }); }
  chests.forEach((c, k) => { for (const [t, head] of c.list) put(`chest ${Math.min(k, CHESTS - 1)}`, c.title, t, head); }); out.chests = Math.min(chests.length, CHESTS);

  // ---- where they had been ----
  const whole = dungeonOf({ m, atlas }), names = new Map(), page = pages.find((p) => p.items?.some((i) => i.level !== undefined)); for (const f of [...whole.sky, ...whole.floors]) { if (f.blank) continue; const n = f.dungeon || SKY; if (!names.has(n)) names.set(n, []); names.get(n).push(f); }
  for (const [name, floors] of names) { const l = floors.map((f) => atlas.get(f.level)).find(Boolean), k = out.clays.length; out.clays.push({ name, style: l?.style || 'main', level: l?.name || '' }); for (const f of floors) put(`clay ${k}`, name, tell(f)); }
  for (const i of page?.items || []) if (!i.text.trim() || i.level !== undefined) continue; else if (!/^\s/.test(i.text) && !/: levels? -?\d|:$/.test(i.text)) put('odds', 'All the rest', i.text);
  for (const kind of FINDS) { const n = KINDS.indexOf(kind), on = [...whole.floors, ...whole.sky].filter((f) => atlas.get(f.level)?.squares.includes(n)); if (on.length) { put(`find ${out.finds.length}`, `${kind[0].toUpperCase()}${kind.slice(1)}s they came across`, on.map(nameOf).join(', ')); out.finds.push({ kind, many: on.length }); } }

  // ---- in numbers ----
  if (out.turns) put('hourglass', 'Time', `${out.turns.toLocaleString('en')} moves`); if (out.gold) put('gold', 'Gold', `${out.gold.toLocaleString('en')} pieces of gold`); if (out.gems) put('gems', 'Gems', `${out.gems} gems and stones`); if (out.points) put('score', 'Score', `${out.points.toLocaleString('en')} points`);
  for (const e of events.filter((q) => q.t === 'message' && q.text.trim()).slice(-8)) put('words', 'The last words', e.text); scores.slice(0, 10).forEach((s, i) => put('scores', 'High scores', `${i + 1}. ${s.points.toLocaleString('en')}  ${s.name}, ${s.role}: ${s.how}`));
  return out;
}
// What a scene has no treasure for goes in the last box, so that nothing is lost: shown is the keys it has.
export function gather(treasures, shown) {
  const has = new Set(shown), out = new Map(), odds = { key: 'odds', title: 'All the rest', lines: [...(treasures.get('odds')?.lines || [])] }; for (const [key, t] of treasures) { if (key === 'odds') continue; if (has.has(key)) out.set(key, t); else { const to = /^(statue|gone) /.test(key) && has.has('seats') ? (out.get('seats') || (out.set('seats', { key: 'seats', title: 'Vanquished', lines: [...(treasures.get('seats')?.lines || [])] }), out.get('seats'))) : odds; to.lines.push(...(to === odds && to.lines.at(-1)?.title !== t.title ? [{ text: t.title, head: true, title: t.title }] : []), ...t.lines); } }
  if (odds.lines.length) out.set('odds', odds); return out;
}
