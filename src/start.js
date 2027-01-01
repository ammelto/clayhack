// The very first thing that runs: it has the lump of clay that is there from the start made into a creature (ui/kneading.js), looks whether there is a game to carry on with, asks for the graphics card, has the title's models begun (models/early.js), and only then sends for the game. It has to stay small.
import { begin } from './models/early.js';
import { ask, made } from './storage.js';
import * as kneading from './ui/kneading.js';
import { sculptsAt } from './view/shed.js';

const where = ask(), had = made();      // the shed or the class (game/venue.js): what there is to sculpt goes by that, and the answer is there in no time
// A canvas gives whoever asks later the same way onto the card, so this has to be just what three.js asks for with what the stage wants of it (view/stage.js).
document.getElementById('view').getContext('webgl2', { alpha: true, depth: true, stencil: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
Promise.all([where, had]).catch(() => []).then(([step, pieces]) => { begin(sculptsAt(step, innerWidth / innerHeight, pieces), kneading.to); return import('./all.js'); }).catch((e) => { kneading.fail(); throw e; });
