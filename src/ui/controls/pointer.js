// Mouse and touch on the dungeon. Click or tap to act, right-click or hold for the other thing, two fingers or the wheel to come closer.
const HOLD = 550, SLIP = 8;

export class Pointer {
  // act(e, right) is told where; zoom(f) comes closer or steps back.
  constructor(view, { act, zoom }) {
    const fingers = new Map(); let spread = 0, held = 0, ignore = false; const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    view.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') { ignore = false; return; } if (!fingers.size) ignore = false; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); clearTimeout(held);
      if (fingers.size === 2) { spread = gap(); ignore = true; } else held = setTimeout(() => { if (fingers.size === 1) { ignore = true; act(e, true); } }, HOLD);
    });
    view.addEventListener('pointermove', (e) => {
      const f = fingers.get(e.pointerId); if (!f) return; if (Math.hypot(e.clientX - f.x, e.clientY - f.y) > SLIP) clearTimeout(held);
      if (fingers.size < 2) return; f.x = e.clientX; f.y = e.clientY; const now = gap(); if (spread) zoom(spread / now); spread = now;
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(t, (e) => { fingers.delete(e.pointerId); spread = 0; clearTimeout(held); });
    view.addEventListener('click', (e) => { if (!ignore) act(e, false); ignore = false; });
    view.addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch') act(e, true); });
    view.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  }
}
