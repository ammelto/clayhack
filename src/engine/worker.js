// The engine's web worker. A new game gets a new worker, because NetHack keeps its state in globals.
import createModule from './wasm/nethack.js';
import wasmUrl from './wasm/nethack.wasm?url';
import { Host } from './host.js';

const host = new Host((M) => createModule(Object.assign(M, { locateFile: () => new URL(wasmUrl, self.location.href).href })), (m) => self.postMessage(m));
self.onmessage = (e) => host.receive(e.data);
self.addEventListener('unhandledrejection', (e) => host.crash(e.reason, 'worker'));
