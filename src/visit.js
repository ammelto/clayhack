// Somebody's hall of trophies, from a link they shared (trophies.html?run=...). Everything in it is in the link (game/run.js). There is
// no game here, only the hall.
import './style.css';
import { open as read } from './game/run.js';
import { about } from './game/facts.js';
import { trophies } from './game/trophies.js';
import * as shelf from './models/shelf.js';
import { inWords, tour } from './ui/hall.js';
import { arm } from './view/hands.js';
import { Hall } from './view/hall.js';
import { Stage } from './view/stage.js';
import { tint } from './view/tint.js';

const $ = (id) => document.getElementById(id), show = (screen) => { document.body.dataset.screen = screen; };
const fail = (title, text, e) => { console.error(e); $('troubleTitle').textContent = title; $('troubleText').textContent = text; show('trouble'); };
// The hero, in what they wore, with their own weapon and shield in hand. Those come first, for the hall squashes what it is given.
async function model(who) {
  const { name, letter, color, wears } = who, [me] = await Promise.all([{ kind: 'creature', name, letter, color, wears }, wears.weapon, wears.shield].map((s) => s && shelf.want(s))), hero = tint(me.clone(), who.tint);
  arm(hero, (slot) => wears[slot], true); return hero;
}
async function visit() {
  let run, room; try { run = await read(new URLSearchParams(location.search).get('run')); room = trophies(run.m); } catch (e) { fail('Nobody is here', 'This link is not whole, so there is no telling whose trophies these are. Ask for it again.', e); return; }
  let stage, hall; try { stage = new Stage($('view')); hall = new Hall(stage); } catch (e) { fail('Oh no', 'The hall needs WebGL, and this browser could not start it.', e); return; }
  document.title = about(run).title; inWords(room); tour(hall); $('missing').textContent = run.left.length ? `Not in the link: ${run.left.join(', ')}.` : '';
  const { who, atlas } = run, hero = who && (await model(who)); show('over'); $('overScreen').focus({ preventScroll: true });
  hall.open({ room, atlas, who, at: { x: 0, y: 0 }, hero, quick: true }); window.clayhack = { stage, hall, run, room, shelf };      // for tests and tinkering
}
visit();
