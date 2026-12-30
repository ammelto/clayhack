// Where the pictures of shared dungeons are kept: a folder of files, each called after the link it belongs to. Whoever shares a dungeon sends a picture of it along (src/ui/share.js), as only their browser can
// draw it. Anybody can send one, so it has to be a picture and nothing else, of the right size, for a link that can be read, and the first one stays. There is only so much room: the oldest go first,
// and then their links have the card that is made without one (card.js).
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { HIGH, WIDE } from './card.js';
import { readJpeg } from './picture.js';

export const LARGEST = 500_000; const HOUR = 3600_000, NAME = /^[\w-]{22}$/;
export const nameOf = (code) => createHash('sha256').update(code).digest('base64url').slice(0, 22);
// folder: where. room: how many bytes there are for all of them. each, all: how many a sender, and how many all of them together, may send in an hour.
export function shelfIn(folder, { room = 1e9, each = 30, all = 600, now = Date.now } = {}) {
  const at = (name) => join(folder, `${name}.jpg`), sent = new Map(); let since = now(), many = 0, held = null, busy = Promise.resolve();
  const list = async () => (await Promise.all((await readdir(folder)).map(async (f) => { const s = await stat(join(folder, f)).catch(() => null); return s && { f, size: s.size, t: s.mtimeMs }; }))).filter(Boolean);
  async function tidy(more) { held = held === null ? (await list()).reduce((n, o) => n + o.size, 0) : held + more; if (held <= room) return; for (const o of (await list()).sort((a, b) => a.t - b.t)) { if (held <= room * 0.9) break; await rm(join(folder, o.f), { force: true }); held -= o.size; } }
  return {
    has: async (name) => NAME.test(name) && !!(await stat(at(name)).catch(() => null)),
    get: async (name) => (NAME.test(name) ? readFile(at(name)).catch(() => null) : null),
    // Whether somebody may send another one now.
    may(from) { if (now() - since > HOUR) { since = now(); many = 0; sent.clear(); } const n = sent.get(from) || 0; if (n >= each || many >= all) return false; sent.set(from, n + 1); many++; return true; },
    // One after the other, since reading a picture is work. False: it is no picture that can be kept.
    put(name, bytes) {
      const job = busy.then(async () => { if (!NAME.test(name) || bytes.length > LARGEST) return false; if (await this.has(name)) return true; try { readJpeg(bytes, { w: WIDE, h: HIGH }); } catch { return false; } await mkdir(folder, { recursive: true }); const part = join(folder, `${randomUUID()}.part`); await writeFile(part, bytes); await rename(part, at(name)); await tidy(bytes.length); return true; });
      busy = job.catch(() => {}); return job;
    },
  };
}
