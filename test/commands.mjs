// Runs every command NetHack offers, one after another, and says what came of each: node test/commands.mjs
import { play } from './player.mjs';
const ENDS = /^(quit|save|suspend|shell|panic|debugfuzzer|exploremode)$/;
export async function commands({ playmode, seed } = {}) {
  let list = null, i = -1, now = null, step = 0, again = 0; const did = {};
  const log = await play((ask, m) => {
    if (now) { const d = did[now]; for (const e of m.events) { if (e.t === 'message') d.said.push(e.text); } if (ask.kind !== 'command') d.asks.push(`${ask.kind}${ask.query ? `: ${ask.query}` : ask.title ? `: ${ask.title}` : ''}`); }
    if (ask.kind === 'command') { now = null; if (list && ++i >= list.length) { const left = list.filter((n) => !did[n]); if (!left.length || again++ > 3) return null; list = [...list, ...left]; }      // a prefix, such as fight, takes the next key for itself
      return { key: '#' }; }
    if (ask.kind === 'extended') {
      if (!list) { list = ask.commands.map((c) => c.name).filter((n) => !ENDS.test(n)); i = 0; }
      if (now) return { name: null }; now = list[i]; did[now] = { asks: [], said: [] }; step = 0; return { name: now };
    }
    if (++step > 40) return ask.kind === 'menu' ? { picks: null } : { key: '\x1b' };
    if (ask.kind === 'menu') { const it = ask.items.filter((x) => x.pick); return { picks: it.length && ask.how !== 'none' && step < 6 ? [{ index: it[0].index, count: -1 }] : null }; }
    if (ask.kind === 'line') return { text: step < 4 ? 'clay' : null };
    if (ask.kind === 'position') return { key: step < 6 ? '.' : '\x1b' };
    if (ask.kind === 'key') { if (/^Die|really|sure|quit|no return/i.test(ask.query || '')) return { key: 'n' }; if (step > 8) return { key: '\x1b' }; const own = /\[([a-zA-Z])/.exec(ask.query || '')?.[1]; return { key: ask.choices ? ask.choices[0] : /direction/i.test(ask.query || '') ? 'l' : own || '\x1b' }; }
    return { key: ' ' };
  }, { options: { role: 'Wizard', race: 'human', align: 'neutral', playmode }, seed, timeout: 60000 });
  return { log, list, did };
}
if (process.argv[1]?.endsWith('commands.mjs')) {
  for (const playmode of [undefined, 'debug']) { const { log, list, did } = await commands({ playmode }); console.log(`\n== ${playmode || 'normal'}: ${Object.keys(did).length}/${list.length} run; crash ${log.crash}; over ${log.over?.lastWords?.slice(-2)}`); for (const [n, d] of Object.entries(did)) console.log(`${n} | ${[...new Set(d.asks)].join(' ; ').slice(0, 110)} | ${d.said.join(' / ').slice(0, 130)}`); }
  process.exit(0);
}
