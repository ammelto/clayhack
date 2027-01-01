// The Share button at the end of a game: makes the link (game/run.js) and hands it over, by the phone's own list of places to
// send things, or by copying it. Nothing is sent anywhere until the player does so. The link holds the whole game, so it is very
// long. What is copied is therefore a link with a name, the way Discord writes it: only the name shows there. Other places would
// show all of it, brackets too, so a button gives the bare link, and on a phone the other way round.
import { about, facts } from '../game/facts.js';
import { seal } from '../game/run.js';
import { inLink } from '../game/venue.js';
const $ = (id) => document.getElementById(id), LONGEST = 1950;      // of the whole link with its name: see MOST in game/run.js
// The name of a link: only what Discord does not take for a mark, a mention, an emoji or an address of its own, since then it would show the link as it was typed.
export const nameOf = (title) => { const t = title.replace(/[^\p{L}\p{M}\p{N} ,'!?&-]+/gu, ' ').replace(/ +/g, ' ').trim(); return (t.length > 90 ? t.slice(0, 90).replace(/ \S*$/, '') : t) || 'A dungeon in ClayHack'; };
export async function linkTo(run, from = location.href, engine = undefined) { const at = new URL('trophies', from); at.hash = at.search = ''; const name = nameOf(about(run).title), made = inLink(run.place), { code, left } = await seal(run, LONGEST - at.href.length - 5 - made.length - name.length - 4, engine), url = `${at.href}?run=${code}${made}`; return { url, named: `[${name}](${url})`, left }; }
const list = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
// other: what the button under the words says and does, if there is one.
let going = 0; function say(text, other = null) { const s = $('shareNote'), b = $('shareOther'); s.textContent = text; b.hidden = !other; if (other) { b.textContent = other.says; b.onclick = other.does; } clearTimeout(going); going = setTimeout(() => { s.textContent = ''; b.hidden = true; }, other ? 20000 : 7000); }
// The picture that a chat shows for the link: of the sculpture as it stands there, which no server could draw (view/sculpture/view.js). It has to be there before the link is, as chats look only once. But
// the link is good without it, so nothing that goes wrong with it matters, and nobody waits for long.
const PATIENCE = 2500;      // a phone only shows its list of places soon after a tap
async function sent(url, run, photo) {
  if (!photo) return; const stop = new AbortController(); let late; const send = async () => { const c = await photo(facts(run)), body = c && (await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88))); if (body && !stop.signal.aborted) await fetch(url.replace('/trophies?', '/trophies.jpg?'), { method: 'POST', body, headers: { 'content-type': 'image/jpeg' }, signal: stop.signal }); };
  await Promise.race([send().catch((e) => console.warn('The link goes without its picture:', e)), new Promise((ok) => { late = setTimeout(ok, PATIENCE); })]); clearTimeout(late); stop.abort();
}
// Making it takes a moment, because all the levels are built again, so it is only done once for each run.
const made = new WeakMap(), link = (run, photo) => { if (!made.has(run)) { const l = linkTo(run).then(async (l) => { await sent(l.url, run, photo); return l; }); made.set(run, l); l.catch(() => made.delete(run)); } return made.get(run); };
// Browsers only let a page copy as long as it is still busy with a click. Some wait for what is to be copied, if they are told at once that it will come.
const copy = (url) => { try { return navigator.clipboard.write([new ClipboardItem({ 'text/plain': url.then((u) => new Blob([u], { type: 'text/plain' })) })]).catch(async () => navigator.clipboard.writeText(await url)); } catch { return url.then((u) => navigator.clipboard.writeText(u)); } };
// Some browsers do not let a page copy. There the player does it.
const show = (text) => { $('link').value = text; $('linkCard').showModal(); $('link').select(); };
const bare = (url) => ({ says: 'Copy the plain link', does: async () => { if (await copy(Promise.resolve(url)).then(() => true, () => false)) say('Plain link copied.'); else { say(''); show(url); } } });
const forDiscord = (named, url) => ({ says: 'Copy for Discord', does: async () => { if (await copy(Promise.resolve(named)).then(() => true, () => false)) say('Copied. Paste it in Discord.', bare(url)); else { say('', bare(url)); show(named); } } });
// photo(facts): a canvas with the picture, or null.
export async function share(run, photo = null) {
  const making = link(run, photo), touch = navigator.share && matchMedia('(pointer: coarse)').matches, copied = touch ? null : copy(making.then((l) => l.named)).then(() => true, () => false); say('Making the link…');
  let l; try { l = await making; } catch (e) { console.error(e); say('The link could not be made.'); return; } const { url, named, left } = l, less = left.length ? ` It had no room for ${list(left)}.` : '';
  if (touch) { try { await navigator.share({ title: 'ClayHack', url }); say(less.trim(), forDiscord(named, url)); return; } catch (e) { if (e.name === 'AbortError') { say('', forDiscord(named, url)); return; } } }
  if (await (copied ?? copy(Promise.resolve(named)).then(() => true, () => false))) say(`Link copied. Paste it in Discord.${less}`, bare(url)); else { say(less.trim(), bare(url)); show(named); }
}
