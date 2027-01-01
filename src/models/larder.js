// What was sculpted is kept in the browser, so whoever comes back finds it on the shelf. Only the workers use this (sculptor.js): nothing of it is done on the page.
// It has a database of its own and not a place in the one with the saved games (storage.js): it can be lost or thrown away at any time.
// A model is only good for the build that made it. The name of the worker's own file has a hash of all that is in it, and so of all that has a say in what a model is like. While the game is worked on there is none, and nothing is kept.
const MOST = 160e6;      // in bytes, all together; what was made longest ago goes first
export const buildOf = (url) => /-([\w-]{8,})\.js(?:$|[?#])/.exec(url)?.[1] || null;
export const sizeOf = (m) => m.pieces.reduce((n, p) => n + p.index.byteLength + Object.values(p.attributes).reduce((k, a) => k + a.byteLength, 0), 0) + m.tones.reduce((n, t) => n + t.byteLength, 0) + (m.less || []).reduce((n, l) => n + (l || []).reduce((k, a) => k + a.byteLength, 0), 0);
const asked = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

const LULL = 400;      // in milliseconds: how long a sculptor has had nothing to do before anything is written down

// Every question is answered, if only with null: without a database, or with a full one, everything is sculpted anew.
// Whoever writes keeps all the others waiting, even those who only want to know what there is. So a sculptor writes down what they made when there is nothing left to make, and all of it in one go: otherwise, on a first visit, each could only
// begin once those before them had written, and most of the time one of them sculpted alone.
export function larder(url, idb = globalThis.indexedDB) {
  const build = buildOf(url); if (!build || !idb) return { get: async () => null, put: () => {} };
  // What there was as the worker began: anything newer is on the page's own shelf already.
  let there = new Set(), mine = [], timer = 0; const db = (async () => {
    const r = idb.open('clayhack-models', 1); r.onupgradeneeded = () => { r.result.createObjectStore('models'); r.result.createObjectStore('about'); }; const d = await asked(r); d.onversionchange = () => d.close();
    const t = d.transaction(['models', 'about']), [was, keys] = await Promise.all([asked(t.objectStore('about').get('build')), asked(t.objectStore('models').getAllKeys())]); if (was === build) there = new Set(keys); return d;
  })(); db.catch(() => {});
  async function write() {
    const all = mine; mine = []; if (!all.length) return; const t = (await db).transaction(['models', 'about'], 'readwrite', { durability: 'relaxed' }), models = t.objectStore('models'), about = t.objectStore('about'); t.onabort = t.onerror = (e) => e.preventDefault?.();
    if ((await asked(about.get('build'))) !== build) { models.clear(); about.clear(); about.put(build, 'build'); }      // those of another build are of no use to anybody
    const names = new Set(all.map(([name]) => name)), list = ((await asked(about.get('list'))) || []).filter(([k]) => !names.has(k)); for (const [name, model, size] of all) { models.put(model, name); list.push([name, size]); }
    let sum = list.reduce((n, [, s]) => n + s, 0); while (sum > MOST) { const [k, s] = list.shift(); models.delete(k); sum -= s; } about.put(list, 'list');
  }
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => write().catch(() => {}), LULL); };
  return {
    async get(key) { if (mine.length) wait(); try { const d = await db, name = `${build} ${key}`; return there.has(name) ? (await asked(d.transaction('models').objectStore('models').get(name))) || null : null; } catch { return null; } },
    // The model is copied right away, so whoever made it may give it away then.
    put(key, model) { mine.push([`${build} ${key}`, structuredClone(model), sizeOf(model)]); wait(); },
  };
}
