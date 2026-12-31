// The very first thing that runs: it looks whether there is a game to carry on with, asks for the graphics card, has the title's models begun (models/early.js), and only then sends for the game. It has to stay small.
import { begin } from './models/early.js';
import { ask } from './storage.js';
import { onRack, rackFor } from './view/classroom.js';

ask();
// A canvas gives whoever asks later the same way onto the card, so this has to be just what three.js asks for with what the stage wants of it (view/stage.js).
document.getElementById('view').getContext('webgl2', { alpha: true, depth: true, stencil: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
begin(onRack(rackFor(innerWidth / innerHeight)));
import('./all.js');
