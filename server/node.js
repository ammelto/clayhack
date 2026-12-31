// Between Node's own requests and share.js, for the server (serve.js) and for Vite (dev.js).
import { readFile } from 'node:fs/promises';
import { share } from './share.js';
import { LARGEST } from './shelf.js';
const art = (name) => readFile(new URL(`./art/${name}`, import.meta.url));
// All that was sent, or null if it is more than a picture may be.
async function read(req) { const parts = []; let n = 0; if (+req.headers['content-length'] > LARGEST) return null; for await (const p of req) { n += p.length; if (n > LARGEST) return null; parts.push(p); } return Buffer.concat(parts); }
// site: where the world finds this, if the request cannot tell. Answers true when it was about a shared run.
export async function answer(req, res, { page, site = null, shelf = null }) {
  const from = site || `${req.headers['x-forwarded-proto']?.split(',')[0] || (req.socket.encrypted ? 'https' : 'http')}://${req.headers['x-forwarded-host'] || req.headers.host || 'localhost'}`, r = await share({ method: req.method, url: new URL(req.url, from).href, from: req.headers['x-real-ip'] || req.socket.remoteAddress, read: () => read(req) }, { page, art, shelf }); if (!r) return false;
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(req.method === 'HEAD' ? undefined : Buffer.from(await r.arrayBuffer())); return true;
}
