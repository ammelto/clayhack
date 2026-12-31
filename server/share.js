// What a server has to do for the links people share. All of a run is in its link (src/game/run.js), so nothing has to be stored here, but for a picture that only the player's browser could draw:
//
//   /trophies?run=...        the page, with the run's own words and picture in its head. Chats read no more of a page than that,
//                            and never run what is in it, which is why the browser cannot do this part.
//   /trophies.jpg?card=...   that picture. Its address holds only what is on it (src/game/facts.js), to keep it short.
//                            After a dot comes the name of a picture of the real sculpture, if whoever shared it sent one. Without it, the card is laid together here (card.js).
//   POST /trophies.jpg?run=...   takes in such a picture, for a link (shelf.js).
//
// share(request, { page, art, shelf }) answers a web Request with a Response, or null when it is not about one of these. page() gives the built
// trophies.html as text, art(name) a file of server/art, and shelf is where pictures are kept, if there is such a place. See server/serve.js for a server that uses it, and server/dev.js for Vite.
import { facts, inShort, packFacts, unpackFacts } from '../src/game/facts.js';
import { unpack } from '../src/game/run.js';
import { HIGH, WIDE, card } from './card.js';
import { nameOf } from './shelf.js';

const safe = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), drawn = new Map();
async function head(url, shelf) {
  const code = url.searchParams.get('run'); let f; try { f = facts(unpack(code, { maps: false })); } catch { return null; }      // the page itself says that the link is broken
  const { title, text } = inShort(f), picture = new URL('trophies.jpg', url); const own = shelf && nameOf(code); picture.search = `card=${packFacts(f)}${own && (await shelf.has(own)) ? `.${own}` : ''}`; const meta = (key, name, v) => `<meta ${key}="${name}" content="${safe(String(v))}">`;
  return [`<title>${safe(title)}</title>`, meta('name', 'description', text), meta('name', 'theme-color', '#f0893a'), ...Object.entries({ 'og:site_name': 'ClayHack', 'og:type': 'website', 'og:title': title, 'og:description': text, 'og:image': picture.href, 'og:image:type': 'image/jpeg', 'og:image:width': WIDE, 'og:image:height': HIGH, 'og:image:alt': `The clay treasure room of a game of NetHack. ${title}.` }).map(([k, v]) => meta('property', k, v)), ...Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': text, 'twitter:image': picture.href }).map(([k, v]) => meta('name', k, v))].join('');
}
// The same card is asked for again and again as a link goes round, so the last few are kept.
function draw(code, art) {
  if (!drawn.has(code)) { const f = unpackFacts(code); drawn.set(code, card(f, art).catch((e) => { drawn.delete(code); throw e; })); if (drawn.size > 60) drawn.delete(drawn.keys().next().value); } return drawn.get(code);
}
// Somebody shares a dungeon and sends a picture of it along. request.body: its bytes, or null if there were too many. request.from: who they are.
async function keep(url, request, shelf) {
  const say = (status) => new Response(null, { status, headers: { 'cache-control': 'no-store' } }), code = url.searchParams.get('run'); if (!shelf.may(request.from)) return say(429); try { facts(unpack(code, { maps: false })); } catch { return say(400); }
  const bytes = await request.read(); return say(!bytes ? 413 : (await shelf.put(nameOf(code), bytes)) ? 204 : 415);
}
export async function share(request, { page, art, shelf = null }) {
  const url = new URL(request.url), name = url.pathname.split('/').at(-1); if (!/^trophies(\.html|\.jpg)?$/.test(name)) return null; if (request.method === 'POST' && name === 'trophies.jpg' && shelf) return keep(url, request, shelf); if (!/^(GET|HEAD)$/.test(request.method)) return null;
  if (name === 'trophies.jpg') { let code, name; try { [code, name] = url.searchParams.get('card').split('.'); unpackFacts(code); } catch { return new Response('There is no such card.', { status: 404 }); } const own = name && shelf ? await shelf.get(name) : null; return new Response(own || (await draw(code, art)), { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': `public, max-age=${name && !own ? 300 : 604800}` } }); }
  const html = await page(), card = await head(url, shelf); return new Response(card ? html.replace(/<!--card-->[\s\S]*<!--\/card-->/, () => card) : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}
