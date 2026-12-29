// Getting about in the hall of trophies (view/hall.js), for the end of a game (main.js) and for somebody else's (visit.js):
// arrows or a swipe along it, up to a panel and back. Until it is built, any key or click builds it at once.
import { readOut } from '../game/trophies.js';
const $ = (id) => document.getElementById(id);
// Everything in the room as plain words, for those who listen to the page.
export const inWords = (room) => $('hallText').replaceChildren(...readOut(room).flatMap(({ title, lines }) => [title, ...lines].map((t, i) => { const e = document.createElement(i ? 'p' : 'h2'); e.textContent = t; return e; })));
export function tour(hall) {
  const o = $('overScreen'); let down = null, rolled = 0, turned = 0; hall.onMove = ({ name, first, last }) => { $('hallName').textContent = name; $('hallBack').disabled = first; $('hallNext').disabled = last; };
  $('hallBack').onclick = () => hall.go(-1); $('hallNext').onclick = () => hall.go(1);
  addEventListener('keydown', (e) => {
    if (document.body.dataset.screen !== 'over' || !hall.on || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return; const pad = document.body.dataset.pad && !e.isTrusted, done = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (!hall.over) { done(); if (!e.repeat) hall.skip(); return; } if (pad && e.key !== 'Escape') return;
    const way = { ArrowLeft: () => hall.go(-1), ArrowRight: () => hall.go(1), ArrowUp: () => hall.closer(), ArrowDown: () => hall.back(), Escape: () => hall.back() }[e.key]; if (way) { done(); way(); }
  }, { capture: true });
  o.addEventListener('pointerdown', (e) => { down = e.target === o ? { x: e.clientX, y: e.clientY } : null; });
  o.addEventListener('pointerup', (e) => { if (!down) return; const dx = e.clientX - down.x, far = Math.hypot(dx, e.clientY - down.y); down = null; if (far < 12) hall.pick(e.clientX, e.clientY); else if (Math.abs(dx) > 40) hall.go(dx < 0 ? 1 : -1); });
  o.addEventListener('pointermove', (e) => { o.style.cursor = e.target === o && hall.over && hall.under(e.clientX, e.clientY)?.panel ? 'pointer' : ''; });
  o.addEventListener('wheel', (e) => { const by = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (e.timeStamp - turned > 200) rolled = 0; turned = e.timeStamp; rolled += by; if (Math.abs(rolled) > 60 && e.timeStamp - (hall.rolled || 0) > 380) { hall.rolled = e.timeStamp; hall.go(Math.sign(rolled)); rolled = 0; } }, { passive: true });
  addEventListener('resize', () => { if (hall.on) hall.moved(); });
}
