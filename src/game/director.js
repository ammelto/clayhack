// Turns a turn's events into cues the view can act out, in order. No three.js here, so it can be tested alone.
//
// Cue kinds: { do: 'cell', cell }  { do: 'enter', who }  { do: 'move', key, from, to, far, who }  { do: 'exit', key }
//   { do: 'die', key }  { do: 'attack', key, target, hit }  { do: 'hurt', key }  { do: 'beat' }  { do: 'reset', place }
// Cues come in steps: everything inside one step happens together, and steps follow one another.
import { HERO } from '../protocol.js';
import { State } from './state.js';

export class Director {
  constructor(state = new State()) { this.state = state; this.dying = new Set(); }

  // Returns { steps: [[cue]], messages: [string] }
  take(events) {
    const S = this.state, steps = []; let step = [], missing = new Set(), hp = +S.status.hp || 0;
    const messages = [];
    const close = () => {
      for (const id of missing) { step.push({ do: this.dying.has(id) ? 'die' : 'exit', key: id }); this.dying.delete(id); S.forget(id); }
      missing = new Set(); if (step.length) steps.push(step); step = [];
    };
    for (const e of events) {
      const change = S.apply(e);
      switch (e.t) {
        case 'message': messages.push(e.text); break;
        case 'clear': step = step.filter((c) => c.do !== 'cell'); missing = new Set(); close(); steps.push([{ do: 'reset' }]); break;
        case 'cell': {
          step.push({ do: 'cell', cell: change.cell });
          for (const id of change.left || []) missing.add(id);
          const m = change.moved;
          if (m) {
            const id = m.who.key; missing.delete(id);
            const far = Math.max(Math.abs(m.from.x - m.who.x), Math.abs(m.from.y - m.who.y)) > 2;
            step.push({ do: 'move', key: id, from: m.from, to: { x: m.who.x, y: m.who.y }, far, who: m.who });
          } else if (change.came) { missing.delete(change.came.key); step.push({ do: 'enter', who: change.came }); }
          else if (change.changed) { missing.delete(change.changed.key); step.push({ do: 'change', who: change.changed }); }
          break;
        }
        case 'attack': close(); steps.push([{ do: 'attack', key: e.attacker, target: e.target, hit: e.hit }]); break;
        case 'death': this.dying.add(e.id); break;
        case 'beat': close(); steps.push([{ do: 'beat' }]); break;
        case 'status': if (e.field === 'hp') { const now = +e.value; if (now < hp) step.push({ do: 'hurt', key: HERO, by: hp - now }); hp = now; } break;
        default:
      }
    }
    for (const cell of S.settle()) step.push({ do: 'cell', cell });
    close(); this.dying.clear();
    return { steps, messages };
  }
}
