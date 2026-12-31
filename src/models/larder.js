// What was sculpted is kept in the browser, so whoever comes back finds it on the shelf. Only the workers use this (sculptor.js): nothing of it is done on the page.
// It has a database of its own and not a place in the one with the saved games (storage.js): it can be lost or thrown away at any time.
// A model is only good for the build that made it. The name of the worker's own file has a hash of all that is in it, and so of all that has a say in what a model is like. While the game is worked on there is none, and nothing is kept.
const MOST = 160e6;      // in bytes, all together; what was made longest ago goes first
export const buildOf = (url) => /-([\w-]{8,})\.js(?:$|[?#])/.exec(url)?.[1] || null;
export const sizeOf = (m) => m.pieces.reduce((n, p) => n + p.index.byteLength + Object.values(p.attributes).reduce((k, a) => k + a.byteLength, 0), 0) + m.tones.reduce((n, t) => n + t.byteLength, 0) + (m.less || []).reduce((n, l) => n + (l || []).reduce((k, a) => k + a.byteLength, 0), 0);
const asked = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

// Every question is answered, if only with null: without a database, or with a full one, everything is sculpted anew.
export function larder(url, idb = globalThis.indexedDB) {
  const build = buildOf(url); if (!build || !idb) return { get: async () => null, put: () => {} };
  // What there was as the worker began: anything newer is on the page's own shelf already. A question about it would have to wait for all that the others are writing.
  let there = new Set(); const db = (async () => {
    const r = idb.open('clayhack-models', 1); r.onupgradeneeded = () => { r.result.createObjectStore('models'); r.result.createObjectStore('about'); }; const d = await asked(r); d.onversionchange = () => d.close();
    // Those of another build are of no use to anybody.
    const t = d.transaction(['models', 'about'], 'readwrite'), about = t.objectStore('about'); if ((await asked(about.get('build'))) !== build) { t.objectStore('models').clear(); about.clear(); about.put(build, 'build'); } else there = new Set(await asked(t.objectStore('models').getAllKeys())); return d;
  })(); db.catch(() => {});
  return {
    async get(key) { try { const d = await db, name = `${build} ${key}`; return there.has(name) ? (await asked(d.transaction('models').objectStore('models').get(name))) || null : null; } catch { return null; } },
    // Whoever waits for it may give the model away then: it has been copied.
    put(key, model) {
      let copied; const done = new Promise((ok) => { copied = ok; }), size = sizeOf(model);
      (async () => {
        const t = (await db).transaction(['models', 'about'], 'readwrite', { durability: 'relaxed' }), models = t.objectStore('models'), about = t.objectStore('about'), name = `${build} ${key}`; t.onabort = t.onerror = (e) => e.preventDefault?.(); models.put(model, name); copied();
        const list = ((await asked(about.get('list'))) || []).filter(([k]) => k !== name); list.push([name, size]); let all = list.reduce((n, [, s]) => n + s, 0); while (all > MOST) { const [k, s] = list.shift(); models.delete(k); all -= s; } about.put(list, 'list');
      })().catch(copied); return done;
    },
  };
}
