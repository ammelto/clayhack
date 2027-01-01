// Saved games: NetHack's own save files, kept in the browser's IndexedDB. If that is blocked (some private
// windows), the game still plays, it just cannot be resumed.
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
// The title wants both, and asks before anything else is begun (start.js): the browser answers one question after the other, and the sculptors have many (models/larder.js).
let asked = null;
export const ask = () => { asked = [loadGame(), loadKeep()]; };
export const both = () => { const was = asked || [loadGame(), loadKeep()]; asked = null; return Promise.all(was); };
export const saveGame = (game) => run('readwrite', (s) => s.put(game, 'game')).then(() => true, () => false);
export const clearGame = () => run('readwrite', (s) => s.delete('game')).catch(() => {});
