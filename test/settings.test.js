// What the browser keeps of the settings, and what becomes of one that is no longer there.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const load = async (kept) => { vi.resetModules(); const box = new Map(kept === undefined ? [] : [['clayhack', typeof kept === 'string' ? kept : JSON.stringify(kept)]]); vi.stubGlobal('localStorage', { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) }); return { ...(await import('../src/settings.js')), box }; };
beforeEach(() => vi.resetModules()); afterEach(() => vi.unstubAllGlobals());
describe('the camera in the settings', () => {
  it('is behind the hero for whoever had it in first person, which there is no more', async () => { expect((await load({ view: 'first' })).settings.get('view')).toBe('follow'); });
  it('stays what it was for everybody else, and is above them to begin with', async () => { expect((await load({ view: 'follow' })).settings.get('view')).toBe('follow'); for (const kept of [undefined, {}, { view: 'third' }, { view: 'odd' }, 'not json']) expect((await load(kept)).settings.get('view')).toBe('third'); });
  it('is kept', async () => { const { settings, box } = await load(); settings.set('view', 'follow'); expect(JSON.parse(box.get('clayhack')).view).toBe('follow'); });
});
describe('the tutorial in the settings', () => {
  it('is on for everybody who has not switched it off', async () => { for (const kept of [undefined, {}, { stairs: false }]) expect((await load(kept)).teaching()).toEqual({ tutorial: true, lessons: 'clayhack' }); expect((await load({ tutorial: false })).teaching()).toEqual({ tutorial: false, lessons: undefined }); });
  it('comes back for a game that was left in it, though it is off for the next ones', async () => { expect((await load({ tutorial: false })).teaching(true)).toEqual({ tutorial: true, lessons: 'clayhack' }); });
  it('is the one that goes with the controls', async () => { const { settings, teaching } = await load(); settings.set('controls', 'classic'); expect(teaching()).toEqual({ tutorial: true, lessons: undefined }); });
});
describe('the ghosts in the settings', () => {
  it('are on for everybody who has not switched them off', async () => { for (const kept of [undefined, {}, { stairs: false }]) expect((await load(kept)).settings.get('ghosts')).toBe(true); expect((await load({ ghosts: false })).settings.get('ghosts')).toBe(false); });
});
