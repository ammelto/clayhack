// The belt in the real page: const b = await import('/test/browser-belt.js'); await b.start(); await b.get('9 darts', '5 rocks'); b.click('quiver'). b.fake(12)
// hangs that many things on it, only to see what it looks like. Debug games are never saved.
import * as d from './browser-debug.js';
import { until } from './browser-play.js';
const g = () => window.clayhack, ready = () => until(() => g().session?.ask);
export async function start(options = {}) { await d.start({ role: 'Ranger', ...options }); g().panel.warm(); open(); return state(); }
export const open = () => { if (!g().belt.open) document.querySelector('#tools [data-key=f]').click(); return state(); };
export const state = () => ({ open: g().belt.open, waits: document.getElementById('belt').dataset.waits, ask: g().session?.ask?.kind, query: g().session?.ask?.query, readied: g().belt.readied?.text, rest: g().belt.rest.map((s) => `${s.key} ${s.text}`), turn: g().state.status.time, said: d.messages(4) });
export async function get(...names) { for (const n of names) { await ready(); await d.wish(n); } await ready(); return state(); }
// id: 'quiver', the letter of a thing, or 'else'. way: which way to fire it then.
export async function click(id, way) { document.querySelector(`#belt [data-shot="${id}"]`).click(); await ready(); if (way && /direction/i.test(g().session.ask.query || '')) { g().press(way); await ready(); } return state(); }
const SOME = 'arrow elven-arrow orcish-arrow silver-arrow ya crossbow-bolt dart shuriken boomerang dagger spear javelin aklys war-hammer rock flint knife trident'.split(' ').map((n) => n.replace('-', ' '));
export function fake(n = 12, readied = 0) {
  g().state.shots = Array.from({ length: n }, (_, i) => { const name = SOME[i % SOME.length], ammo = /arrow|ya|bolt|rock|flint/.test(name); return { key: String.fromCharCode(i < 26 ? 97 + i : 39 + i), text: `${i * 3 + 1} +0 ${name}s`, count: i * 3 + 1, readied: i === readied, wielded: false, other: false, ammo, launcher: ammo && i < 5, fetches: false, waits: false, thing: { kind: 'object', name, cls: /rock|flint/.test(name) ? 'gem' : 'weapon', color: 3 } }; }); g().belt.list = g().state.shots; g().panel.draw(true);
}
