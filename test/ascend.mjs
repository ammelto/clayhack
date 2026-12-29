// Wins the game in debug mode: goes to the Astral Plane, finds the hero's own altar and offers up the Amulet.
import { play } from './player.mjs';
import { State } from '../src/game/state.js';

export async function ascend({ role = 'Valkyrie', align = 'neutral', seed } = {}) {
  const S = new State(), said = []; let amulet = '', step = 0, altar = 0, offered = false, now = '', aim = [];
  const start = [['#levelchange', '30'], ['\x17', 'blessed Amulet of Yendor'], ['\x16', '?'], ['\x06']];
  const log = await play((ask, m) => {
    for (const e of m.events) { S.apply(e); if (e.t === 'message') { said.push(e.text); amulet ||= /^(\w) - .*Amulet of Yendor/.exec(e.text)?.[1] || ''; } }
    const q = ask.query || ask.title || '';
    if (ask.kind === 'command') {
      if (step < start.length) { now = start[step++]; return { key: now[0][0] }; }
      if (offered) return null;
      const here = said.slice(-3).join(' '), mine = /altar.*\((aligned|coaligned)\)|your (god|goddess)/i.test(here);
      if (now === ':' && (mine || new RegExp(`high altar.*${align}|${align}.*altar`, 'i').test(here))) { offered = true; now = 'offer'; return { key: '#' }; }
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
  return { log, said };
}
if (process.argv[1]?.endsWith('ascend.mjs')) { const { log, said } = await ascend({ seed: +process.argv[2] || undefined }); console.log(said.slice(-25).join('\n')); console.log(log.crash, log.over && { ...log.over, keep: Object.keys(log.over.keep) }); process.exit(0); }
