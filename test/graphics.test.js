// Telling whoever has no graphics card to draw with (ui/graphics.js).
import { describe, expect, it, vi } from 'vitest';
import { drawnBy, switchIn } from '../src/ui/graphics.js';

// A browser that draws with `name`. open: whether it says so without the extension. honest: whether it refuses when it is asked for no slow one. old: no WebGL 2.
const browser = (name, { open = false, honest = false, old = false } = {}) => {
  const lose = vi.fn(), used = [], gl = { RENDERER: 1, getParameter: (p) => (p === 1 ? (open ? name : 'WebKit WebGL') : name), getExtension: (e) => { used.push(e); return e === 'WEBGL_lose_context' ? { loseContext: lose } : { UNMASKED_RENDERER_WEBGL: 2 }; } };
  return { lose, used, make: () => ({ getContext: (kind, how) => (!name || (old && kind === 'webgl2') || (honest && how?.failIfMajorPerformanceCaveat) ? null : gl) }) };
};
describe('what the clay is drawn by', () => {
  it('is a card, on most computers and phones', () => { for (const n of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)', 'ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Adreno (TM) 740', 'Apple GPU', 'Mesa Intel(R) UHD Graphics 620 (KBL GT2)']) expect(drawnBy(browser(n).make)).toBe('card'); });
  it('is none when it says so by its name, whatever else it claims', () => { for (const n of ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver)', 'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)', 'llvmpipe (LLVM 15.0.7, 256 bits)', 'Apple Software Renderer']) expect(drawnBy(browser(n).make)).toBe('slow'); });
  it('is none when the browser refuses to promise that it is quick', () => expect(drawnBy(browser('Something new', { honest: true }).make)).toBe('slow'));
  it('is nothing at all without WebGL, also when asking for it fails', () => { expect(drawnBy(browser('').make)).toBe('none'); expect(drawnBy(() => { throw new Error('no'); })).toBe('none'); });
  it('may be an old card', () => expect(drawnBy(browser('Mali-400', { old: true }).make)).toBe('card'));
  it('is given back, and Firefox is not asked for what it complains about', () => { const b = browser('llvmpipe, or similar', { open: true }); expect(drawnBy(b.make)).toBe('slow'); expect(b.lose).toHaveBeenCalledTimes(1); expect(b.used).toEqual(['WEBGL_lose_context']); });
});
it('says where the switch is, for each browser that has one', () => {
  const chrome = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Safari/537.36';
  expect(switchIn(chrome)).toBe('chrome://settings/system'); expect(switchIn(`${chrome} Edg/150.0.0.0`)).toBe('edge://settings/system'); expect(switchIn(`${chrome} OPR/120.0.0.0`)).toBe('opera://settings/system');
  expect(switchIn('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0')).toMatch(/Performance/);
  for (const a of ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15', 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/150.0.0.0 Mobile Safari/537.36']) expect(switchIn(a)).toBe('');
});
