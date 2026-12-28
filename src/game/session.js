// One game of NetHack, running in its own worker.
export class Session {
  constructor({ onTurn, onOver, onCrash }) {
    this.worker = new Worker(new URL('../engine/worker.js', import.meta.url), { type: 'module' }); this.ask = null;
    this.worker.onmessage = ({ data }) => { if (data.type === 'turn') { this.ask = data.ask; onTurn(data); } else { this.ask = null; this.stop(); (data.type === 'over' ? onOver : onCrash)(data); } };
    this.worker.onerror = (e) => { this.stop(); onCrash({ error: e.message || 'The game engine could not be loaded.' }); };
  }
  start(options, files) { this.worker.postMessage({ type: 'start', options, files }); }
  answer(a) { if (!this.ask) return false; const n = this.ask.n; this.ask = null; this.worker.postMessage({ type: 'answer', n, ...a }); return true; }
  save() { if (this.ask?.kind !== 'command') return false; this.ask = null; this.worker.postMessage({ type: 'save' }); return true; }
  stop() { this.worker.terminate(); }
}
