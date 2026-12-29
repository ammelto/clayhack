// The explorer plays every role as every race: node scripts/play-every-role.mjs [turns]
// It fails if NetHack crashes, gets stuck, or shows the view something it has no model for.
import { deep } from '../test/deep.mjs';
import { ROLES, alignsFor, gendersFor } from '../src/game/roles.js';

const turns = +process.argv[2] || 1200, jobs = ROLES.flatMap((r) => r.races.flatMap((race) => gendersFor(r).map((gender, i) => ({ role: r.role, race, gender, align: alignsFor(r, race)[i % alignsFor(r, race).length] }))));
let bad = 0, n = 0; const cues = {}, sounds = new Set();
await Promise.all(Array.from({ length: 6 }, async () => {
  while (jobs.length) {
    const who = jobs.shift(), label = Object.values(who).join(' ');
    try {
      const { log, state, cues: c } = await deep(turns, { options: who }); n++;
      for (const [k, v] of Object.entries(c)) cues[k] = (cues[k] || 0) + v; for (const e of log.events) if (e.t === 'sound') sounds.add(e.name);
      const lost = log.over ? 0 : [...state.creatures].filter(([id, w]) => state.creatureAt(w.x, w.y)?.key !== id).length;
      if (log.crash || lost) bad++; console.log(`${log.crash || lost ? 'BAD ' : 'ok  '}${label}: ${state.place}, level ${state.status.level}, turn ${state.status.time}${log.over ? ', died' : ''}${log.crash ? ` CRASH ${log.crash}` : ''}${lost ? ` ${lost} creatures lost` : ''}`);
    } catch (e) { bad++; console.log(`BAD ${label}: ${e.message}`); }
  }
}));
console.log(`${n} games, ${bad} bad`, cues, [...sounds].join(' ')); process.exit(bad ? 1 : 0);
