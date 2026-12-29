// The Share button in the hall of trophies: makes the link (game/run.js) and hands it over, by the phone's own list of places to
// send things, or by copying it. Nothing is sent anywhere until the player does so.
import { seal } from '../game/run.js';
const $ = (id) => document.getElementById(id), LONGEST = 1950;      // of the whole link: see MOST in game/run.js
export async function linkTo(run, from = location.href, engine = undefined) { const at = new URL('trophies', from); at.hash = at.search = ''; const { code, left } = await seal(run, LONGEST - at.href.length - 5, engine); return { url: `${at.href}?run=${code}`, left }; }
const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
let going = 0; function say(text) { const s = $('shareNote'); s.textContent = text; clearTimeout(going); going = setTimeout(() => { s.textContent = ''; }, 7000); }
// Making it takes a moment, because all the levels are built again, so it is only done once for each run.
const made = new WeakMap(), link = (run) => { if (!made.has(run)) { const l = linkTo(run); made.set(run, l); l.catch(() => made.delete(run)); } return made.get(run); };
// Browsers only let a page copy as long as it is still busy with a click. Some wait for what is to be copied, if they are told at once that it will come.
const copy = (url) => { try { return navigator.clipboard.write([new ClipboardItem({ 'text/plain': url.then((u) => new Blob([u], { type: 'text/plain' })) })]).catch(async () => navigator.clipboard.writeText(await url)); } catch { return url.then((u) => navigator.clipboard.writeText(u)); } };
export async function share(run) {
  const making = link(run), touch = navigator.share && matchMedia('(pointer: coarse)').matches, copied = touch ? null : copy(making.then((l) => l.url)).then(() => true, () => false); say('Making the link…');
  let l; try { l = await making; } catch (e) { console.error(e); say('The link could not be made.'); return; } const { url, left } = l, less = left.length ? ` It had no room for ${list(left)}.` : '';
  if (touch) { try { await navigator.share({ title: 'ClayHack', url }); say(less.trim()); return; } catch (e) { if (e.name === 'AbortError') { say(''); return; } } }
  if (await (copied ?? copy(Promise.resolve(url)).then(() => true, () => false))) say(`Link copied.${less}`); else { $('link').value = url; $('linkCard').showModal(); $('link').select(); say(less.trim()); }      // some browsers do not let a page copy
}
