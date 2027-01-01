// The stairs are never shown without the tools that hold everything there: a slab would float. See agents 42.01.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const made = new Set(); vi.mock('../src/models/shelf.js', async (real) => ({ ...(await real()), get: (spec) => (made.has(spec.name) ? {} : null), busy: () => 0 }));
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.Worker ??= class { postMessage() {} terminate() {} };
const { Passage } = await import('../src/view/passage.js'), { TOOLS } = await import('../src/view/carry.js');

describe('the stairs', () => {
  beforeEach(() => { vi.useFakeTimers(); made.clear(); }); afterEach(() => { vi.useRealTimers(); });
  const begun = () => { const p = new Passage({ calm: false }, { kept: { hero: {} }, hurry() {} }, { finish() {}, all: { get: () => ({}) } }), did = []; Object.assign(p, { warm() {}, know() {}, begin: () => did.push('shown'), end() {} }); expect(p.start({}, {}, {}, { done: () => did.push('done') })).toBe(true); return did; };
  it('begin at once when the peel and the tweezers are there', () => { for (const t of TOOLS) made.add(t); expect(begun()).toEqual(['shown']); });
  it('wait for them, and are shown as soon as they are made', () => { const did = begun(); made.add(TOOLS[0]); vi.advanceTimersByTime(600); expect(did).toEqual([]); made.add(TOOLS[1]); vi.advanceTimersByTime(40); expect(did).toEqual(['shown']); });
  it('are left out when they do not come, and the game goes on', () => { const did = begun(); vi.advanceTimersByTime(2000); expect(did).toEqual(['done']); });
});
