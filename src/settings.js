// The few things that belong to this browser rather than to NetHack. NetHack's own options are under O.
const KEY = 'clayhack', START = { volume: 0.6, walked: false, text: false, stairs: true, tutorial: true, ghosts: true, name: 'Clay', hero: null, controls: 'clayhack', asked: true, view: 'third', bar: 'large', spots: {} };      // spots: where the player put down what stays open (ui/carry.js).
// view: 'third', or 'follow' for right behind the hero
// asked: the controls were chosen, and not left behind by something else. What older versions kept is put right here: see agents 11.04.
export function kept(text) { try { const was = JSON.parse(text || '{}'); if (!was.asked) delete was.controls; if (was.view !== 'follow') was.view = was.view === 'first' ? 'follow' : 'third'; return { ...START, ...was, asked: true }; } catch { return { ...START }; } }
let now; try { now = kept(localStorage.getItem(KEY)); } catch { now = { ...START }; }
const heard = [];
export const settings = {
  get: (k) => now[k],
  set(k, v) { now[k] = v; try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* this visit only */ } for (const f of heard) f(k, v); },
  onChange: (f) => heard.push(f),
};
// What a new game is to begin with: the tutorial, unless it is switched off, as it is once a game has begun with it. again: for a game that was left in its tutorial, and goes back to it. Which one it is goes by the controls: ours, or NetHack's own for the classic ones.
export const teaching = (again = false) => { const tutorial = again || !!settings.get('tutorial'); return { tutorial, lessons: tutorial && settings.get('controls') !== 'classic' ? 'clayhack' : undefined }; };
// Whether this is a screen for fingers: a phone or a tablet.
export const touch = { get matches() { return matchMedia('(pointer: coarse)').matches; } };
