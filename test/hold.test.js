// Skipping the end of a game by holding something down.
import { describe, expect, it } from 'vitest';
import { Gamepad } from '../src/ui/controls/gamepad.js';
import { Hold, LONG } from '../src/ui/hold.js';

function ring() {
  let time = 0, waiting = []; const s = { playing: true, skips: 0 }, el = { dataset: {}, style: { setProperty: (_, v) => { s.much = v; } } };
  const hold = new Hold(el, { on: () => s.playing, skip: () => { s.skips++; }, now: () => time, next: (f) => waiting.push(f) });
  return Object.assign(s, { hold, el, run(ms) { for (const end = time + ms; time < end; ) { time = Math.min(end, time + 16); const all = waiting; waiting = []; for (const f of all) f(); } } });
}

describe('holding to skip', () => {
  it('skips once, when it has been held long enough, and the ring stays until there is nothing left to skip', () => {
    const r = ring(); r.hold.press('KeyJ'); r.run(LONG / 2); expect(r.skips).toBe(0); expect(r.much).toBeCloseTo(0.5, 1); r.run(LONG); expect(r.skips).toBe(1); r.hold.release('KeyJ'); expect(r.el.dataset.on).toBe(true); r.playing = false; r.run(50); expect(r.el.dataset.on).toBeUndefined(); expect(r.skips).toBe(1);
  });
  it('does nothing for taps, however many, nor for keys that overlap', () => {
    const r = ring(); for (let i = 0; i < 80; i++) { r.hold.press(`k${i}`); r.run(60); r.hold.press(`k${i + 1}`); r.hold.release(`k${i}`); r.run(30); } expect(r.skips).toBe(0);
  });
  it('starts from nothing again after letting go', () => { const r = ring(); r.hold.press('a'); r.run(LONG * 0.9); r.hold.release('a'); expect(r.el.dataset.on).toBeUndefined(); r.run(50); r.hold.press('a'); r.run(LONG * 0.9); expect(r.skips).toBe(0); r.run(LONG * 0.2); expect(r.skips).toBe(1); });
  it('is not there when there is nothing to skip', () => { const r = ring(); r.playing = false; r.hold.press('a'); r.run(LONG * 2); expect(r.skips).toBe(0); expect(r.hold.by).toBeNull(); });
  it('works with a gamepad, but not with a button that was down before', () => {
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), said = []; let mode = 'play', t = 0; const no = () => {}, pad = new Gamepad({ mode: () => mode, ready: () => true, act: no, menu: no, cancel: no, point: no, look: no, move: no, press: no, wheel: { open: false, hide: no }, pair: { clear: no, down: no, up: no }, first: () => false, used: no, hold: (on) => said.push(on), pads: () => [{ connected: true, buttons, axes: [0, 0, 0, 0] }] });
    const poll = (on) => { buttons[0].pressed = on; pad.poll(t += 16); return said.at(-1); }; poll(true); mode = 'skip'; poll(true); expect(said).not.toContain(true); expect(poll(false)).toBe(false); expect(poll(true)).toBe(true); expect(poll(true)).toBe(true); expect(poll(false)).toBe(false); poll(true); mode = 'dialog'; expect(poll(true)).toBe(false);
  });
});
