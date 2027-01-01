// One game of NetHack, running in its own worker.
import { renamed } from './named.js';

export class Session {
  constructor({ onTurn, onOver, onCrash, onCheckpoint, onAnswer, onKept }) {
    this.onAnswer = onAnswer;
    this.worker = new Worker(new URL('../engine/worker.js', import.meta.url), { type: 'module' }); this.ask = null;
    this.worker.onmessage = ({ data: said }) => { const data = renamed(said); if (data.type === 'checkpoint') onCheckpoint?.(data); else if (data.type === 'kept') onKept?.(data.keep); else if (data.type === 'turn') { this.ask = data.ask; onTurn(data); } else { this.ask = null; this.stop(); (data.type === 'over' ? onOver : onCrash)(data); } };
    this.worker.onerror = (e) => { this.stop(); onCrash({ error: e.message || 'The game engine could not be loaded.' }); };
  }
  start(game) { this.worker.postMessage({ type: 'start', ...game }); }
  // Ask for the game so far, to keep in case the tab is closed. The player can go on at once.
  checkpoint() { if (this.ask?.kind === 'command') this.worker.postMessage({ type: 'checkpoint' }); }
  // Ask for what outlives this game: scores, and NetHack's options.
  keep() { if (this.ask?.kind === 'command') this.worker.postMessage({ type: 'keep' }); }
  // Whether whoever dies is a ghost in the next dungeon.
  haunt(on) { this.worker.postMessage({ type: 'ghosts', on }); }
  answer(a) { if (!this.ask) return false; const { ask } = this, { n } = ask; this.ask = null; this.onAnswer?.(ask, a); this.worker.postMessage({ type: 'answer', n, ...a }); return true; }
  save() { if (this.ask?.kind !== 'command') return false; this.ask = null; this.worker.postMessage({ type: 'save' }); return true; }
  stop() { this.worker.terminate(); }
}
