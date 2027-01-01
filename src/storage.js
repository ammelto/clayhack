// Saved games and what outlives them, in the browser's IndexedDB. See agents 11.04 before changing what is kept.
import { SHELF, firstVenue, mended, placeFrom, tried } from './game/venue.js';
import { there } from './view/whoops.js';

const open = () => new Promise((resolve, reject) => {
  const r = indexedDB.open('clayhack', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
});
async function run(mode, f) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction('files', mode), out = f(t.objectStore('files'));
      t.oncomplete = () => resolve(out?.result); t.onerror = t.onabort = () => reject(t.error);
    });
  } finally { db.close(); }
}
// What a game needs goes before what is only looked at: when the browser is full, the older half of the finished pieces goes, until it fits or none is left. Gives whether it is kept.
async function roomy(f) {
  for (;;) {
    try { await run('readwrite', f); return true; } catch (e) { if (e?.name !== 'QuotaExceededError') return false; }
    let gone = 0; await run('readwrite', (s) => { const r = s.get('place'); r.onsuccess = () => { if (!r.result) return; const now = mended(r.result), all = there(now.pieces), old = new Set(all.slice(0, Math.ceil(all.length / 2)).map((p) => p.id)); if (!(gone = old.size)) return; now.pieces = now.pieces.map(({ size, ...p }) => (size && !old.has(p.id) ? { ...p, size } : p)); for (const id of old) s.delete(`piece:${id}`); s.put(now, 'place'); }; }).catch(() => { gone = 0; }); if (!gone) return false;
  }
}
// Bones and ghosts of this game replace the kept ones: those already met must not come again.
export const carry = (keep, now) => ({ ...Object.fromEntries(Object.entries(keep).filter(([f]) => !/^\/(bon|ghost)/.test(f))), ...now });
export const loadKeep = () => run('readonly', (s) => s.get('keep')).then((k) => k || {}, () => ({}));
export const saveKeep = (files) => (files && Object.keys(files).length ? roomy((s) => s.put(files, 'keep')) : null);
export const loadGame = () => run('readonly', (s) => s.get('game')).catch(() => null);
// Where the sculptor works by now, or null for somebody new.
export const loadPlace = () => run('readonly', (s) => s.get('place')).then((p) => p || null, () => null);
// to(place) gives the new one. In one go, for the sake of two tabs. Gives what is kept now, or null.
export const movePlace = (to) => { let now = null; return run('readwrite', (s) => { const r = s.get('place'); r.onsuccess = () => { now = to(r.result || null); s.put(now, 'place'); }; }).then(() => now, () => null); };
// A finished piece itself. Its size in the place says that it is there. If the browser has no room for it, the oldest ones go, half of them at a time. Gives the place as it is then, or null.
export async function savePiece(id, piece) {
  for (let most = SHELF; most; most >>= 1) {
    let now = null; const ok = await run('readwrite', (s) => { const r = s.get('place'); r.onsuccess = () => {
      if (!r.result?.pieces?.some((p) => p.id === id)) return; now = mended(r.result); now.pieces = now.pieces.map((p) => (p.id === id ? { ...p, size: piece.size } : p)); for (const p of there(now.pieces).slice(0, -most)) delete p.size;
      const keys = s.getAllKeys(), out = new Set(there(now.pieces).map((p) => `piece:${p.id}`)); keys.onsuccess = () => { for (const k of keys.result) if (`${k}`.startsWith('piece:') && !out.has(k)) s.delete(k); s.put(piece, `piece:${id}`); s.put(now, 'place'); };
    }; }).then(() => true, () => false); if (ok) return now;
  } return null;
}
export const loadPiece = (id) => run('readonly', (s) => s.get(`piece:${id}`)).then((p) => p || null, () => null);
// The title wants them all, and asks before anything else is begun (start.js): the browser answers one question after the other, and the sculptors have many (models/larder.js).
let asked = null; const wanted = () => [loadGame(), loadKeep(), loadPlace()];
// Promises which place there is to show, from 1 to 30, out of the same answers. Where nothing can be kept, it is the one that somebody new has.
export const ask = () => Promise.all((asked = wanted())).then(([, keep, place]) => firstVenue(keep, place));
// What they have made so far, as the same answer says it.
export const made = () => Promise.all(asked || wanted()).then(([, keep, place]) => (tried || placeFrom(keep, place)).pieces);
export const all = () => { const was = asked || wanted(); asked = null; return Promise.all(was); };
// turn: a save that had to make room first must not come after a newer one, or bring back a game that is over.
let turn = 0;
export const saveGame = (game) => { const mine = ++turn; return roomy((s) => (mine === turn ? s.put(game, 'game') : null)); };
export const clearGame = () => { turn++; return run('readwrite', (s) => s.delete('game')).catch(() => {}); };
