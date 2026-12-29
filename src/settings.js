// The few things that belong to this browser rather than to NetHack. NetHack's own options are under O.
const KEY = 'clayhack', START = { volume: 0.6, arrows: null, text: false, map: true, stairs: true, name: 'Clay', hero: null, controls: 'clayhack', view: 'third', lookSpeed: 1 };
let now; try { now = { ...START, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { now = { ...START }; }
const heard = [];
export const settings = {
  get: (k) => now[k],
  set(k, v) { now[k] = v; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* this visit only */ } for (const f of heard) f(k, v); },
  onChange: (f) => heard.push(f),
};
export const arrowsOn = () => now.arrows ?? matchMedia('(pointer: coarse)').matches;
