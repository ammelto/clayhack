// Getting round the finished sculpture (view/sculpture/view.js), at the end of a game (main.js) and for somebody else's (visit.js). Drag to turn it, drag with the other button or two fingers to go
// along it, scroll or pinch to come closer to what is under the pointer, a level, the trophy room or a figure in it, and to go back out. A click on a treasure opens what it says, and one on a level goes there, from wherever one is; one beside the clay goes a step back, and zooming out always leads to the whole dungeon. The arrows go from one stop to the next, and Enter opens. While it is being
// built, holding any key, button or finger down for a while ends the acting (hold.js).
import { Hold } from './hold.js';
const $ = (id) => document.getElementById(id), PINCH = 0.08;
// Everything the treasures have to tell (game/earned.js) as plain words, for those who listen to the page.
export const inWords = (treasures) => $('trophyText').replaceChildren(...[...treasures.values()].flatMap(({ title, lines }) => [['h2', title], ...lines.map((l) => [l.head ? 'h3' : 'p', l.text])]).map(([kind, text]) => Object.assign(document.createElement(kind), { textContent: text })));

export function tour(view) {
  const o = $('overScreen'), fingers = new Map(); let moved = 0, apart = 0, over = null, wide = 0, pinch = false;      // wide: how far two fingers were apart when they came down. pinch: they have clearly moved apart or together, and do not only slide
 
  // The buttons are for where one is, whether one got there by a click or by the wheel. Closer, back out and putting down what one reads are all done by zooming, so there are none for those: only for
  // what zooming does not do, which is to turn the pages, and one to begin with. The arrows are there where there is something beside it.
  view.onMove = ({ name, kind, first, last, open, leaf, leaves, lines }) => {
    const on = document.activeElement, b = $('stopOpen'), says = kind === 'whole' ? 'Go to the treasure' : kind !== 'treasure' ? '' : !open ? 'Read it' : leaf < leaves - 1 ? 'Read on' : ''; $('stopName').textContent = name; $('stopBack').hidden = $('stopNext').hidden = kind === 'whole' || kind === 'room'; $('stopBack').disabled = first; $('stopNext').disabled = last;
    b.hidden = !says; b.textContent = says; $('stopWords').textContent = open ? lines.map((l) => l.text).join('. ') : ''; if (on?.hidden) o.focus({ preventScroll: true });
  };
  $('stopBack').onclick = () => view.go(-1); $('stopNext').onclick = () => view.go(1); $('stopOpen').onclick = () => view.closer();
  const shown = () => document.body.dataset.screen === 'over' && !document.querySelector('dialog[open]');
  const hold = new Hold($('skip'), { on: () => !!view.playing && shown(), skip: () => view.skip() }), nameOf = (e) => e.code || e.key; let kept = null;      // kept: the key that skipped it, which does nothing else until it is let go
  addEventListener('keyup', (e) => { hold.release(nameOf(e)); if (kept === nameOf(e)) kept = null; }, { capture: true }); addEventListener('blur', () => { hold.release(); kept = null; });
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) hold.release(); if (!shown() || e.ctrlKey || e.metaKey || e.altKey) return; const pad = document.body.dataset.pad && !e.isTrusted, done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (view.playing) { done(); if (!e.repeat && !pad) { hold.press(nameOf(e)); if (hold.by === nameOf(e)) kept = hold.by; } return; } if (e.repeat && nameOf(e) === kept) { done(); return; } if (!view.over || (pad && !/^(Escape|Arrow)/.test(e.key))) return; const button = e.target.closest?.('button, a, input');
    const way = { ArrowLeft: () => view.go(-1), ArrowRight: () => view.go(1), ArrowUp: () => view.closer(), ArrowDown: () => view.back(), Escape: () => view.back(), Home: () => view.visit(view.home), ...(button ? {} : { Enter: () => view.closer(), ' ': () => view.closer() }), '+': () => view.zoom(0.8), '=': () => view.zoom(0.8), '-': () => view.zoom(1.25) }[e.key]; if (way) { done(); way(); }
  }, { capture: true });
  const middle = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
  o.addEventListener('pointerdown', (e) => { if (e.target !== o) return; if (view.playing) { hold.press(`pointer ${e.pointerId}`); return; } fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 1) moved = 0; else { moved = 99; apart = middle(); wide = apart.d; pinch = false; } o.setPointerCapture?.(e.pointerId); });
  o.addEventListener('pointermove', (e) => {
    const f = fingers.get(e.pointerId); if (!f) { if (e.target === o && e.pointerType === 'mouse' && view.over) { over = view.point(e.clientX, e.clientY); o.style.cursor = over || view.onTablet(e.clientX, e.clientY) ? 'pointer' : ''; } return; }
    const dx = e.clientX - f.x, dy = e.clientY - f.y; moved += Math.hypot(dx, dy); f.x = e.clientX; f.y = e.clientY; if (moved < 6 || !view.over) return; o.style.cursor = 'grabbing';
    if (fingers.size > 1) { const now = middle(); if (now.d > 10 && wide > 10 && Math.abs(Math.log(now.d / wide)) > PINCH) pinch = true; if (!pinch || !view.onWay) view.slide(now.x - apart.x, now.y - apart.y); if (pinch && now.d > 10 && apart.d > 10) view.zoom(apart.d / now.d, now.x, now.y); apart = now; } else if (e.buttons & 6 || e.shiftKey) view.slide(dx, dy); else view.turn(dx, dy);
  });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, (e) => hold.release(`pointer ${e.pointerId}`), { capture: true });
  const up = (e) => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (fingers.size) { moved = 99; if (fingers.size > 1) { apart = middle(); wide = apart.d; pinch = false; } return; } o.style.cursor = ''; if (e.type === 'pointerup' && moved < 6 && !(e.button > 0)) view.pick(e.clientX, e.clientY); };
  o.addEventListener('pointerup', up); o.addEventListener('pointercancel', up); o.addEventListener('contextmenu', (e) => { if (e.target === o) e.preventDefault(); });
  o.addEventListener('wheel', (e) => { if (e.target !== o || !view.over) return; e.preventDefault(); view.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode ? 20 : e.ctrlKey ? 4 : 1))) * 0.004), e.clientX, e.clientY); }, { passive: false });
  return hold;
}
