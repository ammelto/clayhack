// Somebody's dungeon and its treasure room, all of clay, from a link they shared (trophies.html?run=...). Everything in it is in the link (game/run.js). There is no game here, only that.
import './style.css';
import { earned } from './game/earned.js';
import { about } from './game/facts.js';
import { open as read } from './game/run.js';
import { fromLink } from './game/venue.js';
import * as shelf from './models/shelf.js';
import { sheets } from './ui/clay.js';
import { graphics } from './ui/graphics.js';
import { inWords, tour } from './ui/trophy.js';
import { View } from './view/sculpture/view.js';
import { Stage } from './view/stage.js';

const $ = (id) => document.getElementById(id), show = (screen) => { document.body.dataset.screen = screen; };
const fail = (title, text, e) => { console.error(e); $('troubleTitle').textContent = title; $('troubleText').textContent = text; show('trouble'); };
async function visit() {
  let run, treasures; try { run = { ...await read(new URLSearchParams(location.search).get('run')), place: fromLink(location.search) }; ({ treasures } = earned(run)); } catch (e) { fail('Nobody is here', 'This link is not whole, so there is no telling whose dungeon this is. Ask for it again.', e); return; }
  let stage, view; try { stage = new Stage($('view')); view = new View(stage); } catch (e) { fail('Oh no', 'The dungeon needs WebGL, and this browser could not start it.', e); return; }
  document.title = about(run).title; inWords(treasures); tour(view); $('missing').textContent = run.left.length ? `Not in the link: ${run.left.join(', ')}.` : ''; window.clayhack = { stage, view, run, shelf };      // for tests and tinkering
  try { await view.open(run); } catch (e) { fail('Oh no', 'This dungeon could not be put together.', e); return; } show('over'); $('overScreen').focus({ preventScroll: true }); view.begin();
}
const held = graphics('Look anyway'); if (held) await held;
visit(); sheets().catch((e) => console.warn('The page could not be made of clay.', e));
