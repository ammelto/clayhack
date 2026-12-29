// Wins the game in debug mode: goes to the Astral Plane, finds the hero's own altar and offers up the Amulet.
import { play } from './player.mjs';
import { State } from '../src/game/state.js';

export async function ascend({ role = 'Valkyrie', align = 'neutral', seed, stopAt = false } = {}) {
  const S = new State(), said = []; let amulet = '', step = 0, altar = 0, offered = false, now = '', aim = [];
  const start = [['#levelchange', '30'], ['\x17', 'blessed Amulet of Yendor'], ['\x16', '?'], ['\x06']];
  const log = await play((ask, m) => {
    for (const e of m.events) { S.apply(e); if (e.t === 'message') { said.push(e.text); amulet ||= /^(\w) - .*Amulet of Yendor/.exec(e.text)?.[1] || ''; } }
    const q = ask.query || ask.title || '';
    if (ask.kind === 'command') {
      if (step < start.length) { now = start[step++]; return { key: now[0][0] }; }
      if (offered) return null;
      const here = said.slice(-3).join(' '), mine = /altar.*\((aligned|coaligned)\)|your (god|goddess)/i.test(here);
      if (now === ':' && (mine || new RegExp(`high altar.*${align}|${align}.*altar`, 'i').test(here))) { if (stopAt) return { type: 'save' }; offered = true; now = 'offer'; return { key: '#' }; }
      if (now === '\x14') { now = ':'; return { key: ':' }; }
      if (altar >= 3) return null; now = '\x14'; aim = [...Array(++altar).fill('_'), '.']; return { key: '\x14' };
    }
    if (ask.kind === 'position') return { key: aim.shift() ?? '\x1b' };
    if (ask.kind === 'extended') return { name: now === 'offer' ? 'offer' : now[0].slice(1) };
    if (ask.kind === 'line') return { text: now[1] ?? null };
    if (ask.kind === 'menu') { const it = ask.items.find((i) => i.pick && /astral/i.test(i.text)); return { picks: it ? [{ index: it.index, count: -1 }] : null }; }
    if (/want to (offer|sacrifice)/i.test(q)) return { key: amulet };
    if (/^Die\?/.test(q)) return { key: 'n' };
    return { key: ask.choices ? (/sacrifice|offer|attack it/i.test(q) ? 'y' : 'n') : ' ' };
  }, { options: { role, race: 'human', align, playmode: 'debug' }, seed });
  return { log, said, amulet };
}

// A debug game's save as an ordinary game's: nothing but the debug flag is different. It is the 11th of the booleans that
// begin NetHack's struct flag (include/flag.h). The others here say which run of booleans in the save that is.
const FLAGS = { 0: 1, 4: 1, 8: 1, 10: 1, 11: 0, 12: 0, 13: 1, 16: 1, 17: 1 };      // sound, autoopen, confirm, debug, end_own, explore, female, help, tips
export function ordinary(files) {
  const name = Object.keys(files).find((f) => /^\/save\/\d/.test(f)), save = files[name].slice(), at = [];
  for (let i = 8; i < save.length - 50; i++) if (Object.entries(FLAGS).every(([k, v]) => save[i + +k] === v) && save.slice(i, i + 45).every((b) => b < 2) && save.slice(i - 8, i).every((b) => !b)) at.push(i);
  if (at.length !== 1) throw new Error(`the flags could be in ${at.length} places`); save[at[0] + 10] = 0; return { [name]: save };
}
// The last step of a game that counts: saved beside the altar, taken up again with the debug mode off, and won.
export async function win({ seed } = {}) {
  const { log: before, amulet } = await ascend({ seed, stopAt: true }), files = ordinary(before.over.files), said = []; let n = 0;
  const log = await play((ask, m) => {
    for (const e of m.events) if (e.t === 'message') said.push(e.text); const q = ask.query || ask.title || '';
    if (ask.kind === 'command') return n++ ? null : { key: '#' }; if (ask.kind === 'extended') return { name: 'offer' }; if (ask.kind === 'menu') return { picks: null };
    if (/want to (offer|sacrifice)/i.test(q)) return { key: amulet }; return { key: ask.choices ? (/sacrifice|offer/i.test(q) ? 'y' : 'n') : ' ' };
  }, { options: { name: 'wizard', role: 'Valkyrie', race: 'human', align: 'neutral' }, files, seed });
  for (const e of log.over?.events || []) if (e.t === 'message') said.push(e.text);      // nobody is asked anything after it, so it comes with the last word
  return { log, said, files, amulet };
}
if (process.argv[1]?.endsWith('ascend.mjs')) { const { log, said } = await ascend({ seed: +process.argv[2] || undefined }); console.log(said.slice(-25).join('\n')); console.log(log.crash, log.over && { ...log.over, keep: Object.keys(log.over.keep) }); process.exit(0); }
