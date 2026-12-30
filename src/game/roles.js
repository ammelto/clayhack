// Who the hero can be. NetHack decides what goes with what (src/role.c); test/roles.test.js checks this agrees.
const H = 'human', D = 'dwarf', E = 'elf', G = 'gnome', O = 'orc', L = 'lawful', N = 'neutral', C = 'chaotic';
export const ROLES = [
  { role: 'Archeologist', model: 'archeologist', races: [H, D, G], aligns: [L, N], about: 'Fast and well read, with a pick-axe to dig past any trouble.' },
  { role: 'Barbarian', model: 'barbarian', races: [H, O], aligns: [N, C], about: 'A huge sword, a thick hide, and no fear of poison.' },
  { role: 'Caveman', model: 'cave dweller', races: [H, D, G], aligns: [L, N], about: 'A club, a sling, a big dog and a lot of lunch.' },
  { role: 'Healer', model: 'healer', races: [H, G], aligns: [N], about: 'Rich and kind, with a wand of sleep for difficult patients.' },
  { role: 'Knight', model: 'knight', races: [H], aligns: [L], about: 'Rides a pony, and must fight fair.' },
  { role: 'Monk', model: 'monk', races: [H], aligns: [L, N, C], about: 'Bare hands and quick feet. No armour needed.' },
  { role: 'Priest', model: 'cleric', races: [H, E], aligns: [L, N, C], about: 'Sees at a glance what is blessed and what is cursed.' },
  { role: 'Rogue', model: 'rogue', races: [H, O], aligns: [C], about: 'Throws a handful of daggers at a time.' },
  { role: 'Ranger', model: 'ranger', races: [H, E, G, O], aligns: [N, C], about: 'A bow, a cloak and far too many arrows.' },
  { role: 'Samurai', model: 'samurai', races: [H], aligns: [L], about: 'Fast, strong and armoured. A fine first hero.' },
  { role: 'Tourist', model: 'tourist', races: [H], aligns: [N], about: 'A camera, a loud shirt and lots of money. Good luck.' },
  { role: 'Valkyrie', model: 'valkyrie', races: [H, D], genders: ['female'], aligns: [L, N], about: 'Tough, stealthy and warm in the snow. The best first hero.' },
  { role: 'Wizard', model: 'wizard', races: [H, E, G, O], aligns: [N, C], about: 'Force bolts now, wonders later. Fragile until then.' },
];
const ALIGNS = { human: [L, N, C], dwarf: [L], elf: [C], gnome: [N], orc: [C] };
export const roleOf = (name) => ROLES.find((r) => r.role === name) || ROLES.find((r) => r.role === 'Valkyrie');
export const gendersFor = (r) => r.genders || ['female', 'male'];
export const alignsFor = (r, race) => r.aligns.filter((a) => ALIGNS[race].includes(a));
// The nearest thing to what was asked for that NetHack allows.
export function settle({ role, race, gender, align }) {
  const r = roleOf(role), pick = (list, v) => (list.includes(v) ? v : list[0]), ra = pick(r.races, race);
  return { role: r.role, race: ra, gender: pick(gendersFor(r), gender), align: pick(alignsFor(r, ra), align) };
}
// Who the hero is now, for their model: { race, gender, align }, with what is not known left out. begun: what they started as (atlas.begun), which an old save may not say.
// All but the race can change on the way, and NetHack shows both: the gender on the map, and the alignment beside it.
export function kinOf(state, begun) {
  const align = String(state.status.align ?? '').trim().toLowerCase(), out = { race: begun?.race, gender: state.female === undefined ? begun?.gender : state.female ? 'female' : 'male', align: [L, N, C].includes(align) ? align : begun?.align };
  for (const k of Object.keys(out)) if (!out[k]) delete out[k]; return out;
}
// Everybody NetHack lets a player be, one role after another.
export const everyone = () => ROLES.flatMap((r) => r.races.flatMap((race) => gendersFor(r).flatMap((gender) => alignsFor(r, race).map((align) => ({ role: r.role, race, gender, align })))));
export function anyone(rand = Math.random) {
  const one = (list) => list[Math.floor(rand() * list.length)], r = one(ROLES), race = one(r.races);
  return { role: r.role, race, gender: one(gendersFor(r)), align: one(alignsFor(r, race)) };
}
