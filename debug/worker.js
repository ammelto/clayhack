// The engine's web worker in a debug build, in place of src/engine/worker.js (plugin.js). The engine is its own too: debug/engine/build.sh makes it.
import createModule from './wasm/nethack.js';
import wasmUrl from './wasm/nethack.wasm?url';
import { DebugHost } from './host.js';

const host = new DebugHost((M) => createModule(Object.assign(M, { locateFile: () => new URL(wasmUrl, self.location.href).href })), (m) => self.postMessage(m));
self.onmessage = (e) => host.receive(e.data);
self.addEventListener('unhandledrejection', (e) => host.crash(e.reason, 'worker'));
