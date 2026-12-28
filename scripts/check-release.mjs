import { SOURCE_URL } from '../src/source.js';
if (!/^https:\/\//.test(SOURCE_URL)) { console.error('Set SOURCE_URL in src/source.js to the public source first. NetHack’s licence requires a link to it.'); process.exit(1); }
