// One game of NetHack, running in its own worker.
import { renamed } from './named.js';
import { Opening } from './opening.js';

export class Session {
  constructor({ onTurn, onOver, onCrash, onCheckpoint, onAnswer, onKept }) {
    this.onAnswer = onAnswer; this.onTurn = onTurn; this.opening = null; this.due = [];      // due: turns that were put in order here, and that the player has yet to get
    this.worker = new Worker(new URL('../engine/worker.js', import.meta.url), { type: 'module' }); this.ask = null;
    this.worker.onmessage = ({ data: said }) => { const data = renamed(said); if (data.type === 'checkpoint') onCheckpoint?.(data); else if (data.type === 'kept') onKept?.(data.keep); else if (data.type === 'turn') this.turn(data); else { this.ask = null; this.stop(); (data.type === 'over' ? onOver : onCrash)(data); } };
    this.worker.onerror = (e) => { this.stop(); onCrash({ error: e.message || 'The game engine could not be loaded.' }); };
  }
  // taught: it begins with a tutorial, which is then the first thing of it to be seen (opening.js).
  start(game, { taught = false } = {}) { this.opening = taught ? new Opening() : null; this.worker.postMessage({ type: 'start', ...game }); }
  turn(m) {
    const turns = this.opening ? this.opening.hear(m) : [m]; if (!turns) { this.worker.postMessage({ type: 'answer', n: m.ask.n }); return; }
    if (this.opening?.done) this.opening = null; this.due = turns; this.next();
  }
  next() { const m = this.due.shift(); if (!m) return; this.ask = m.ask; this.onTurn(m); }
  // Ask for the game so far, to keep in case the tab is closed. The player can go on at once.
  checkpoint() { if (this.ask?.kind === 'command') this.worker.postMessage({ type: 'checkpoint' }); }
  // Ask for what outlives this game: scores, and NetHack's options.
  keep() { if (this.ask?.kind === 'command') this.worker.postMessage({ type: 'keep' }); }
  // Whether whoever dies is a ghost in the next dungeon.
  haunt(on) { this.worker.postMessage({ type: 'ghosts', on }); }
  answer(a) { if (!this.ask) return false; const { ask } = this, { n } = ask; this.ask = null; this.onAnswer?.(ask, a); if (this.due.length) { queueMicrotask(() => this.next()); return true; } this.worker.postMessage({ type: 'answer', n, ...a }); return true; }
  save() { if (this.ask?.kind !== 'command') return false; this.ask = null; this.worker.postMessage({ type: 'save' }); return true; }
  stop() { this.due = []; this.worker.terminate(); }
}
