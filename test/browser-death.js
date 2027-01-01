// The hero's death, for trying it in the real page: const d = await import('/test/browser-death.js'); await d.start(); await d.die(); then answer it. It is a real game in this browser's storage, so not on an address where somebody plays.
import { nap } from './browser-ways.js';
const g = () => window.clayhack; export const dead = () => /^You died/.test(g().session?.ask?.query || '');
export async function start(options = {}) { g().settings.set('tutorial', false); g().begin({ name: 'Test', role: 'Valkyrie', race: 'human', gender: 'female', align: 'neutral', pettype: 'none', legacy: false, ...options }); for (let i = 0; i < 300 && g().session?.ask?.kind !== 'command'; i++) { const a = g().session?.ask; if (a) { g().session.answer({ key: '\x1b', text: null, picks: null, name: null }); g().dialogs.close(); } await nap(60); } await nap(1500); }
// Prays until the gods have had enough of it.
export async function die() { const b = window.clayBench, old = b.asked; b.asked = (ask) => (ask.kind === 'extended' ? { answer: { name: 'pray' } } : ask.kind === 'key' && /pray/.test(ask.query) ? { answer: { key: 'y' } } : old(ask)); try { for (let i = 0; i < 60 && g().session && !dead(); i++) { const { session: s } = g(); if (s.ask?.kind === 'command') s.answer({ key: '#' }); await nap(120); } } finally { b.asked = old; } return dead(); }
// Until the question can be answered.
export async function asked() { for (let i = 0; i < 400 && !g().dialogs.open; i++) await nap(50); return !!g().dialogs.open; }
// Small pictures of the view, one every so many milliseconds, side by side over the page: a glance at a whole movement.
export async function film(ms = 6000, every = 400, act = () => {}) {
  const c = document.getElementById('view'), W = 360, H = Math.round((W * c.height) / c.width), all = [], t0 = performance.now(); let last = -every; act();
  await new Promise((ok) => { const loop = () => { const t = performance.now() - t0; if (t - last >= every) { last = t; const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').drawImage(c, 0, 0, c.width, c.height, 0, 0, W, H); all.push(o); } if (t < ms) requestAnimationFrame(loop); else ok(); }; requestAnimationFrame(loop); });
  document.getElementById('film')?.remove(); const box = document.body.appendChild(document.createElement('div')); box.id = 'film'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;overflow:hidden'; for (const o of all) { o.style.width = '100%'; box.append(o); } return all.length;
}
// The same with the clock of the stage turned by hand, so that it is right however slowly the page is drawn: `seconds` of it, a picture every so many seconds.
export async function strip(seconds, every, act = () => {}) {
  const c = document.getElementById('view'), { stage } = g(), W = 360, H = Math.round((W * c.height) / c.width), all = [], hidden = stage.hidden; stage.hidden = () => true; act();
  for (let t = 0, next = 0; t < seconds; t += 1 / 24) { stage.tick(1 / 24); if (t >= next) { next += every; stage.dirty = true; stage.tick(0.0001); const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').drawImage(c, 0, 0, W, H); all.push(o); } if (Math.round(t * 24) % 6 === 0) await nap(0); }
  stage.hidden = hidden; document.getElementById('film')?.remove(); const box = document.body.appendChild(document.createElement('div')); box.id = 'film'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(4,1fr);align-content:start;gap:4px;overflow:hidden'; for (const o of all) { o.style.width = '100%'; box.append(o); } return all.length;
}
// Turns the clock of the stage by hand until so much of the dream has gone (0 to 1), and leaves it standing there. hold(null) lets it run again.
export async function hold(gone) { const { stage } = g(); if (gone === null) { if (stage.was) stage.hidden = stage.was; stage.was = null; return; } stage.was ||= stage.hidden; stage.hidden = () => true; const way = Math.sign(gone - stage.gone) || 1; for (let i = 0; i < 400 && way * (gone - stage.gone) > 0; i++) { stage.tick(1 / 24); if (i % 6 === 0) await nap(0); } stage.dirty = true; stage.tick(0.0001); return stage.gone; }
// How much of the picture changes while so many seconds go by: the share of its dots that are not as they were, and by how much the most changed one is off (0 to 255). Of solid clay nothing does, but for the grain of the film.
export async function stirs(seconds) {
  const c = document.getElementById('view'), { stage } = g(), W = 480, H = Math.round((W * c.height) / c.width), hidden = stage.hidden, shot = () => { stage.dirty = true; stage.tick(0.0001); const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d'); x.drawImage(c, 0, 0, W, H); return x.getImageData(0, 0, W, H).data; }; stage.hidden = () => true;
  const a = shot(); let most = 0, off = 0; for (let t = 0; t < seconds; t += 1 / 24) { stage.tick(1 / 24); if (Math.round(t * 24) % 12 === 0) { await nap(0); const b = shot(); let n = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); most = Math.max(most, d); if (d > 12) n++; } off = Math.max(off, n / (W * H)); } }
  stage.hidden = hidden; return { share: +off.toFixed(5), most };
}
