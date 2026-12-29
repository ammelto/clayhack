// Walks through a list of errands in NetHack's debug mode, keeping an atlas as the page does. Each errand is one of:
//   'minetn'                 go to that level, by the name debug mode has for it
//   { keys: ['>'] }          press keys; `text` answers a typed question, `at` a question about a place
//   { tower: (ask) => a }    open #overview as a menu and answer it, or just look when there is no answer
//   { look: (now) => {} }    look around: now is { state, atlas, turn }
// `answer(ask)` may answer any question first.
import { Atlas } from '../src/game/atlas.js';
import { Director } from '../src/game/director.js';
import { play } from './player.mjs';

export async function visit(errands, { atlas = new Atlas(), options, answer, ...more } = {}) {
  const d = new Director(undefined, atlas), todo = [...errands]; let keys = [], now = null, to = null, turns = 0; const seen = { atlas, towers: [], missing: [], asks: [] };
  const log = await play((ask, turn) => {
    d.take(turn.events); turns++; seen.asks.push(ask.kind);
    if (ask.kind === 'command') {
      atlas.note(d.state); if (keys.length) return { key: keys.shift() }; to = null;
      for (;;) {
        now = todo.shift(); if (!now) return null; if (now.look) { now.look({ state: d.state, atlas, turn, turns }); continue; }
        if (typeof now === 'string') { to = now; return { key: '\x16' }; }
        keys = now.tower ? ['m', '\x0f'] : [...now.keys]; return now.checkpoint ? { type: 'checkpoint' } : { key: keys.shift() };
      }
    }
    const mine = answer?.(ask); if (mine) return mine;
    if (ask.kind === 'line') return { text: to ? '?' : now?.text ?? null };
    if (ask.kind === 'menu' && ask.tower) { seen.towers.push(ask); return now?.tower?.(ask) || { picks: null }; }
    if (ask.kind === 'menu' && to) { const it = ask.items.find((i) => i.pick && i.text.replace(/^[\s*]+/, '').startsWith(to)); if (!it) seen.missing.push(to); return { picks: it ? [{ index: it.index, count: -1 }] : null }; }
    if (ask.kind === 'position') return now?.at ? now.at(d.state) : { key: keys.shift() ?? '\x1b' };
    return ask.kind === 'menu' ? { picks: null } : ask.kind === 'key' ? { key: keys.shift() ?? '\x1b' } : ask.kind === 'extended' ? { name: null } : {};
  }, { seed: 7, options: { playmode: 'debug', ...options }, ...more });
  return { ...seen, log, state: d.state };
}
