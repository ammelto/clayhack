// Mouse and touch on the dungeon. Click or tap to act, right-click or hold for the other thing, two fingers or the wheel to come closer.
// Dragging goes round the hero. In first person the mouse is captured and turns the hero's head; without that, and with a finger, dragging does. Browsers only let
// a page capture it on a click or a key press, so whatever the player does next is taken as leave to.
const HOLD = 550, SLIP = 8, MOUSE = 0.0024, DRAG = 0.0052;

// The right mouse button, or a long touch, on one thing in a picture. on() says whether that means anything now; act(x, y) is told where.
export function other(e, on, act) {
  let held = 0, x = 0, y = 0; const off = () => clearTimeout(held);
  e.addEventListener('contextmenu', (m) => { if (!on()) return; m.preventDefault(); if (m.pointerType !== 'touch') act(m.clientX, m.clientY); });
  e.addEventListener('pointerdown', (m) => { off(); if (m.pointerType !== 'touch' || !on()) return; x = m.clientX; y = m.clientY; held = setTimeout(() => { document.body.dataset.pressing = true; act(x, y); }, HOLD); });
  e.addEventListener('pointermove', (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) >= 7) off(); }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, off);
}

const allowed = () => navigator.userActivation?.isActive ?? true;      // the player has just clicked, or pressed a key

export class Pointer {
  // act(point, right) is told where; zoom(f) comes closer or steps back; look(dx, dy) turns the head, or goes round the hero; escaped() is called when the
  // player presses Escape while the mouse is captured, which the browser keeps to itself.
  constructor(view, { act, zoom, look, escaped }) {
    this.view = view; this.wanted = false; this.had = false; this.letting = false; this.asking = null; this.fails = 0; this.refuse(!view.requestPointerLock || matchMedia('(pointer: coarse)').matches);
    const fingers = new Map(); let spread = 0, held = 0, ignore = false; const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    const middle = () => { const b = view.getBoundingClientRect(); return { clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 }; };
    view.addEventListener('pointerdown', (e) => {
      if (this.locked) { if (e.button === 0 || e.button === 2) act(middle(), e.button === 2); return; }
      const touch = e.pointerType === 'touch'; if (!fingers.size) ignore = false; if (!touch && e.button !== 0) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); clearTimeout(held);
      if (fingers.size === 2) { spread = gap(); ignore = true; } else if (touch) held = setTimeout(() => { if (fingers.size === 1) { ignore = true; document.body.dataset.pressing = true; act(e, true); } }, HOLD);
    });
    view.addEventListener('pointermove', (e) => {
      if (this.locked) return; const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y, far = Math.hypot(dx, dy) > SLIP; if (far) clearTimeout(held);
      if (fingers.size < 2) { if ((far || f.looking) && !(ignore && !f.looking)) { if (!f.looking) { try { view.setPointerCapture(e.pointerId); } catch { /* it has been lifted */ } } f.looking = ignore = true; f.x = e.clientX; f.y = e.clientY; look(-dx * DRAG, dy * DRAG); } return; }
      f.x = e.clientX; f.y = e.clientY; const now = gap(); if (spread) zoom(spread / now); spread = now;
    });
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) view.addEventListener(t, (e) => { fingers.delete(e.pointerId); spread = 0; clearTimeout(held); });
    // What a long touch opens may lie under the finger. Lifting it must not press anything there.
    for (const t of ['touchend', 'touchcancel']) document.addEventListener(t, () => setTimeout(() => { delete document.body.dataset.pressing; }, 80), { passive: true });
    view.addEventListener('click', async (e) => {
      if (this.locked) return; if (ignore) { ignore = false; return; }
      if (this.wanted && !this.refused && e.pointerType !== 'touch' && await this.lock()) return; act(e, false);
    });
    view.addEventListener('contextmenu', (e) => { e.preventDefault(); if (e.pointerType !== 'touch' && !this.locked) act(e, true); });
    view.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 0.01 : 0.0018))); }, { passive: false });
    document.addEventListener('keydown', (e) => { if (e.isTrusted && !e.repeat && !/^(Escape|Meta|Control|Alt|Shift)$/.test(e.key)) this.take(); }, true);
    document.addEventListener('mousemove', (e) => { if (this.locked) look(e.movementX * MOUSE, -e.movementY * MOUSE); });
    document.addEventListener('pointerlockchange', () => {
      document.body.dataset.held = this.locked; if (this.locked) { this.had = true; if (!this.wanted) this.free(); return; }      // it came too late: something else is open by now
      const asked = this.letting; this.letting = false; if (!this.wanted) return; if (asked) this.take(); else if (document.hasFocus()) escaped();
    });
  }
  missed() { if (this.had) return true; if (allowed() && ++this.fails > 1) this.refuse(true); return false; }
  refuse(v) { this.refused = v; document.body.dataset.look = v ? 'drag' : 'click'; }
  get locked() { return document.pointerLockElement === this.view; }
  // Capture the mouse. Some browsers and frames do not allow it: after two tries, dragging looks around instead. Once it has
  // worked, a no only means it is too soon after Escape, and the next click will do.
  lock() { return (this.asking ||= this.ask().finally(() => { this.asking = null; })); }
  async ask() {
    const went = new Promise((ok) => { const end = (v) => { document.removeEventListener('pointerlockchange', yes); document.removeEventListener('pointerlockerror', no); ok(v); }, yes = () => end(this.locked), no = () => end(false); document.addEventListener('pointerlockchange', yes); document.addEventListener('pointerlockerror', no); setTimeout(no, 700); });
    try { await this.view.requestPointerLock(); } catch { return this.missed(); }
    return (await went) || this.missed();
  }
  free() { this.letting = true; document.exitPointerLock(); }
  // Capture it if it should be and can be. After the page itself has let it go, a browser gives it back without a click.
  take() { if (this.wanted && !this.locked && !this.refused && (this.had || allowed())) this.lock(); }
  // Whether the mouse should be captured now. It is let go for dialogs, and taken back afterwards.
  want(on) { if (on === this.wanted) return; this.wanted = on; if (on) this.take(); else if (this.locked) this.free(); }
}
