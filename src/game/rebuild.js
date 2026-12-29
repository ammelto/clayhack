// Builds the levels of a finished game again, in an engine of its own, from the few facts each was made of (atlas.js `born`, clay_arrive in winshim.c).
//
//   const b = new Builder(atlas.begun); const [level] = await b.build([facts]); b.close();
//      level: { level, name, style, squares, items, traps: [{ x, y, kind }], who: [{ x, y, name }] }, all of it, seen or not
//
// rules: the ones the game was played by. An engine knows how levels were made by all the rules there ever were, so that old links stay as they are.
export const RULES = 1;      // CLAY_RULES_NOW in winshim.c
const own = () => new Worker(new URL('../engine/worker.js', import.meta.url), { type: 'module' }), WAIT = 20000;      // a broken link may ask for a level that is never done

export class Builder {
  // worker: gives a worker with the engine in it. The tests have one of their own.
  constructor(begun, { rules = RULES, worker = own } = {}) {
    const { role, race, gender, align, debug, number, born } = begun; this.born = born; this.rules = rules; this.jobs = []; this.ready = this.error = false; this.worker = worker();
    this.worker.onmessage = ({ data }) => {
      if (data.type === 'rebuilt') { this.jobs.shift()?.done(data.levels); this.next(); } else if (data.type !== 'turn') this.fail(data.error || 'The engine stopped.');
      else if (data.ask.kind === 'command') { this.ready = true; this.next(); } else this.worker.postMessage({ type: 'answer', n: data.ask.n, key: ' ', picks: null, text: null, name: null });
    };
    this.worker.onerror = (e) => this.fail(e.message || 'The game engine could not be loaded.');
    this.worker.postMessage({ type: 'start', number, options: { role, race, gender, align, ...(debug && { playmode: 'debug' }), legacy: false, pettype: 'none' } });
  }
  // levels: the facts of each. The same level can be asked for with other facts too.
  build(levels) { if (!levels.length) return Promise.resolve([]); return new Promise((done, fail) => { if (this.error) { fail(new Error(this.error)); return; } this.jobs.push({ levels, done, fail }); if (this.ready && this.jobs.length === 1) this.next(); }); }
  next() { clearTimeout(this.timer); if (!this.jobs.length) return; this.timer = setTimeout(() => this.fail('The engine took too long.'), WAIT); this.worker.postMessage({ type: 'rebuild', levels: this.jobs[0].levels, born: this.born, rules: this.rules }); }
  fail(error) { this.error = error; this.close(); for (const j of this.jobs.splice(0)) j.fail(new Error(error)); }
  close() { clearTimeout(this.timer); this.error ||= 'The engine is gone.'; this.worker.terminate(); }
}
