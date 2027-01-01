// Saved games: NetHack's own save files, kept in the browser's IndexedDB. If that is blocked (some private
// windows), the game still plays, it just cannot be resumed.
import { firstVenue, mended, placeFrom, tried } from './game/venue.js';
import { shownOf } from './view/whoops.js';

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
// What outlives any one game: high scores, bones, the ghosts of those who died and NetHack's options file.
// Bones and ghosts are gone once somebody has met them. So what a game has now replaces them, or they would come again.
export const carry = (keep, now) => ({ ...Object.fromEntries(Object.entries(keep).filter(([f]) => !/^\/(bon|ghost)/.test(f))), ...now });
export const loadKeep = () => run('readonly', (s) => s.get('keep')).then((k) => k || {}, () => ({}));
export const saveKeep = (files) => (files && Object.keys(files).length ? run('readwrite', (s) => s.put(files, 'keep')).catch(() => {}) : null);
export const loadGame = () => run('readonly', (s) => s.get('game')).catch(() => null);
// Where the sculptor works by now (game/venue.js). It is beside the saved game and not in `keep`, which is replaced whenever a game ends. Somebody who has none yet gets null.
export const loadPlace = () => run('readonly', (s) => s.get('place')).then((p) => p || null, () => null);
// to(place) gives the new one. It is read and written in one go, so that of two games in two tabs both count. Gives what is kept now, or null if nothing can be.
export const movePlace = (to) => { let now = null; return run('readwrite', (s) => { const r = s.get('place'); r.onsuccess = () => { now = to(r.result || null); s.put(now, 'place'); }; }).then(() => now, () => null); };
// A finished piece itself (view/keepsake.js), each in a place of its own, as it is large. Its size is noted with what is known of it, and from then on it is out. Those that have had to make room for it are thrown away. Gives the place as it is then, or null if nothing can be kept.
export const savePiece = (id, piece) => { let now = null; return run('readwrite', (s) => { const r = s.get('place'); r.onsuccess = () => {
  if (!r.result?.pieces?.some((p) => p.id === id)) return; now = mended(r.result); now.pieces = now.pieces.map((p) => (p.id === id ? { ...p, size: piece.size } : p)); s.put(piece, `piece:${id}`); const { lost, won } = shownOf(now.pieces), out = new Set([...lost, ...won].map((p) => p.id)); for (const p of now.pieces) if (p.size && !out.has(p.id)) { delete p.size; s.delete(`piece:${p.id}`); } s.put(now, 'place');
}; }).then(() => now, () => null); };
export const loadPiece = (id) => run('readonly', (s) => s.get(`piece:${id}`)).then((p) => p || null, () => null);
// The title wants them all, and asks before anything else is begun (start.js): the browser answers one question after the other, and the sculptors have many (models/larder.js).
let asked = null; const wanted = () => [loadGame(), loadKeep(), loadPlace()];
// Promises which place there is to show, from 1 to 6, out of the same answers. Where nothing can be kept, it is the one that somebody new has.
export const ask = () => Promise.all((asked = wanted())).then(([, keep, place]) => firstVenue(keep, place));
// What they have made so far, as the same answer says it.
export const made = () => Promise.all(asked || wanted()).then(([, keep, place]) => (tried || placeFrom(keep, place)).pieces);
export const all = () => { const was = asked || wanted(); asked = null; return Promise.all(was); };
export const saveGame = (game) => run('readwrite', (s) => s.put(game, 'game')).then(() => true, () => false);
export const clearGame = () => run('readwrite', (s) => s.delete('game')).catch(() => {});
