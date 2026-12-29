// The Share button in the hall of trophies: makes the link (game/run.js) and hands it over, by the phone's own list of places to
// send things, or by copying it. Nothing is sent anywhere until the player does so.
import { pack } from '../game/run.js';
const $ = (id) => document.getElementById(id), LONGEST = 1950;      // of the whole link: see MOST in game/run.js
export function linkTo(run, from = location.href) { const at = new URL('trophies', from); at.hash = at.search = ''; const { code, left } = pack(run, LONGEST - at.href.length - 5); return { url: `${at.href}?run=${code}`, left }; }
const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
let going = 0; function say(text) { const s = $('shareNote'); s.textContent = text; clearTimeout(going); going = setTimeout(() => { s.textContent = ''; }, 7000); }
export async function share(run) {
  const { url, left } = linkTo(run), less = left.length ? ` It had no room for ${list(left)}.` : '';
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'ClayHack', url }); say(less.trim()); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); say(`Link copied.${less}`); } catch { $('link').value = url; $('linkCard').showModal(); $('link').select(); say(less.trim()); }      // some browsers do not let a page copy
}
