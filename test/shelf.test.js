// Who gets which model to sculpt, and when (src/models/shelf.js), and what is kept of it for the next visit (larder.js).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildOf, larder, sizeOf } from '../src/models/larder.js';

let workers, shelf; const effect = (n) => ({ kind: 'effect', name: 'cloud', color: n }), sent = () => workers.flatMap((w) => w.jobs), tell = (w) => w.onmessage({ data: { key: w.jobs[w.done++].key, error: 'made here instead' } });
beforeEach(async () => { workers = []; vi.stubGlobal('Worker', class { constructor() { this.jobs = []; this.done = 0; workers.push(this); } postMessage(m) { this.jobs.push(m); } terminate() { this.gone = true; } }); vi.stubGlobal('navigator', { hardwareConcurrency: 8 }); vi.resetModules(); shelf = await import('../src/models/shelf.js'); });
afterEach(() => vi.unstubAllGlobals());

describe('the shelf', () => {
  it('has three at work in a game, and six on the title', () => { for (let i = 0; i < 20; i++) shelf.get(effect(i)); expect(workers.length).toBe(3); expect(sent().length).toBe(6); shelf.busier(true); expect(workers.length).toBe(6); expect(sent().length).toBe(12); });
  it('lets the others go once they are done', () => { shelf.busier(true); for (let i = 0; i < 12; i++) shelf.get(effect(i)); shelf.busier(false); expect(workers.some((w) => w.gone)).toBe(false); for (const w of workers) while (w.done < w.jobs.length) tell(w); expect(workers.filter((w) => w.gone).length).toBe(3); expect(shelf.busy()).toBe(0); });
  it('makes what somebody waits for before what is only made ahead of time', () => {
    for (let i = 0; i < 10; i++) shelf.get(effect(i)); let had = 0; shelf.get(effect(50), () => had++); shelf.get(effect(9)); const w = workers[0]; tell(w); expect(w.jobs.at(-1).spec.color).toBe(50); tell(w); expect(w.jobs.at(-1).spec.color).toBe(9); tell(w); expect(had).toBe(1); expect(shelf.get(effect(50))).toBeTruthy(); expect(w.jobs.at(-1).spec.color).toBe(6);
  });
  it('leaves what is not to be seen yet for last, until it is', () => {
    for (let i = 0; i < 6; i++) shelf.get(effect(i), () => {}); shelf.ahead(() => { shelf.get(effect(20), () => {}); shelf.get(effect(21), () => {}); }); shelf.get(effect(30), () => {}); const w = workers[0], next = () => { tell(w); return w.jobs.at(-1).spec.color; };
    expect(next()).toBe(30); shelf.get(effect(21), () => {}); expect(next()).toBe(21); expect(next()).toBe(20);
  });
  it('asks for nothing twice', () => { let n = 0; for (let i = 0; i < 3; i++) shelf.get(effect(1), () => n++); expect(sent().length).toBe(1); tell(workers[0]); expect(n).toBe(3); });
  it('sculpts here if no worker can, then and later', async () => { let n = 0; shelf.get(effect(1), () => n++); workers[0].onerror(); expect(n).toBe(1); expect(shelf.get(effect(2), () => n++)).toBeNull(); await new Promise((r) => setTimeout(r, 5)); expect(n).toBe(2); expect(shelf.busy()).toBe(0); });
});
describe('what is kept', () => {
  it('goes by the name of the file that made it, and is not kept without one', async () => { expect(buildOf('https://a.b/assets/sculptor-B1x_9-Zq.js')).toBe('B1x_9-Zq'); expect(buildOf('http://localhost:5173/src/models/sculptor.js?worker_file&type=module')).toBeNull(); const l = larder('http://localhost/src/models/sculptor.js', { open() { throw new Error('asked'); } }); expect(await l.get('a')).toBeNull(); await l.put('a', {}); });
  it('does without if the browser keeps nothing', async () => { const l = larder('/assets/sculptor-B1x_9-Zq.js', { open() { throw new Error('no'); } }), m = { pieces: [], tones: [], less: null }; expect(await l.get('a')).toBeNull(); await l.put('a', m); });
  it('is counted in bytes', () => expect(sizeOf({ pieces: [{ index: new Uint16Array(3), attributes: { position: new Float32Array(9), normal: new Float32Array(9) } }], tones: [new Float32Array(9)], less: [[new Uint16Array(3)], null] })).toBe(6 + 36 * 3 + 6));
});
