// Plays a long game with the explorer and says how far it got: node test/deep.mjs [turns]
import { play } from './player.mjs';
import { Explorer } from './explorer.mjs';
import { Director } from '../src/game/director.js';

export async function deep(turns, { options, seed } = {}) {
  const d = new Director(), bot = new Explorer(), queue = []; let left = turns; const cues = {};
  const log = await play((ask, m) => {
    for (const s of d.take(m.events).steps) for (const c of s) cues[c.do] = (cues[c.do] || 0) + 1;
    if (ask.kind !== 'command' && ask.kind !== 'position') { if (queue.length && ask.kind === 'key') return { key: queue.shift() }; queue.length = 0; const k = bot.reply(ask); return ask.kind === 'menu' ? { picks: null } : ask.kind === 'line' ? { text: null } : ask.kind === 'extended' ? { name: null } : { key: k }; }
    if (left-- <= 0) return null; if (queue.length) return { key: queue.shift() };
    const k = bot.next(d.state); queue.push(...k.slice(1)); return { key: k[0] };
  }, { options, seed });
  return { log, state: d.state, cues };
}
if (process.argv[1]?.endsWith('deep.mjs')) for (let i = 0; i < 6; i++) {
  const { log, state, cues } = await deep(+process.argv[2] || 3000);
  console.log(state.place, 'xl', state.status.level, 'turn', state.status.time, 'hp', state.status.hp, 'creatures', state.creatures.size, JSON.stringify(cues), log.crash || log.over?.lastWords?.slice(-3).join(' ') || '');
}
