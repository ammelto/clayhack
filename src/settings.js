// The few things that belong to this browser rather than to NetHack. NetHack's own options are under O.
const KEY = 'clayhack', START = { volume: 0.6, arrows: false, walked: false, text: false, stairs: true, name: 'Clay', hero: null, controls: 'clayhack', view: 'third' };      // view: 'third', or 'follow' for right behind the hero
let now; try { now = { ...START, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { now = { ...START }; }
if (now.view !== 'follow') now.view = now.view === 'first' ? 'follow' : 'third';      // there used to be a first person
const heard = [];
export const settings = {
  get: (k) => now[k],
  set(k, v) { now[k] = v; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* this visit only */ } for (const f of heard) f(k, v); },
  onChange: (f) => heard.push(f),
};
// Whether this is a screen for fingers: a phone or a tablet.
export const touch = { get matches() { return matchMedia('(pointer: coarse)').matches; } };
