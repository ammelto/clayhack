// What a server has to do for the links people share. All of a run is in its link (src/game/run.js), so nothing is stored here:
//
//   /trophies?run=...        the page, with the run's own words and picture in its head. Chats read no more of a page than that,
//                            and never run what is in it, which is why the browser cannot do this part.
//   /trophies.jpg?card=...   that picture. Its address holds only what is on it (src/game/facts.js), to keep it short.
//
// share(request, { page, art }) answers a web Request with a Response, or null when it is not about one of these. page() gives the built
// trophies.html as text, and art(name) a file of server/art. See server/serve.js for a server that uses it, and server/dev.js for Vite.
import { facts, inShort, packFacts, unpackFacts } from '../src/game/facts.js';
import { unpack } from '../src/game/run.js';
import { HIGH, WIDE, card } from './card.js';

const safe = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), drawn = new Map();
function head(url) {
  let f; try { f = facts(unpack(url.searchParams.get('run'), { maps: false })); } catch { return null; }      // the page itself says that the link is broken
  const { title, text } = inShort(f), picture = new URL('trophies.jpg', url); picture.search = `card=${packFacts(f)}`; const meta = (key, name, v) => `<meta ${key}="${name}" content="${safe(String(v))}">`;
  return [`<title>${safe(title)}</title>`, meta('name', 'description', text), meta('name', 'theme-color', '#f0893a'), ...Object.entries({ 'og:site_name': 'ClayHack', 'og:type': 'website', 'og:title': title, 'og:description': text, 'og:image': picture.href, 'og:image:type': 'image/jpeg', 'og:image:width': WIDE, 'og:image:height': HIGH, 'og:image:alt': `The clay treasure room of a game of NetHack. ${title}.` }).map(([k, v]) => meta('property', k, v)), ...Object.entries({ 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': text, 'twitter:image': picture.href }).map(([k, v]) => meta('name', k, v))].join('');
}
// The same card is asked for again and again as a link goes round, so the last few are kept.
function draw(code, art) {
  if (!drawn.has(code)) { const f = unpackFacts(code); drawn.set(code, card(f, art).catch((e) => { drawn.delete(code); throw e; })); if (drawn.size > 60) drawn.delete(drawn.keys().next().value); } return drawn.get(code);
}
export async function share(request, { page, art }) {
  const url = new URL(request.url), name = url.pathname.split('/').at(-1); if (!/^trophies(\.html|\.jpg)?$/.test(name) || !/^(GET|HEAD)$/.test(request.method)) return null;
  if (name === 'trophies.jpg') { let code; try { code = url.searchParams.get('card'); unpackFacts(code); } catch { return new Response('There is no such card.', { status: 404 }); } return new Response(await draw(code, art), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=604800' } }); }
  const html = await page(), card = head(url); return new Response(card ? html.replace(/<!--card-->[\s\S]*<!--\/card-->/, () => card) : html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}
