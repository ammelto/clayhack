// Our own tutorial: two short levels that teach how ClayHack is played, in place of the two of NetHack's that teach its keys. Those are still what
// whoever picks the classic controls gets. A level is made by NetHack, from a script like any of its own (engine/dat/tut-1.lua), which engine/pages.js puts
// in their place. Its lessons are signs on the floor, read by walking over them, so nobody is stopped and anybody can walk past.
// No three.js and no page, so the tests can play it.
import { hotkey } from '../ui/controls/schemes.js';

// Whether somebody has just played all of a tutorial: they were at `was` in it, and are out of it now. Ours ends on its second level, and the portal on the first one only skips it. NetHack's own can be left where it ends.
export const taken = (was, now, lessons) => /^Tutorial/.test(was || '') && !!now && !/^Tutorial/.test(now) && (lessons !== 'clayhack' || was === 'Tutorial:2');

// What to press, so that no sign can say one thing and the keyboard do another.
const key = (k) => hotkey(k, 'clayhack'), BAG = key('i'), WAIT = key('s'), FIRE = key('f'), HERE = key('\r'), SETTINGS = key('\x1b');

// One room after another, each for one thing, and one way through. After the hidden door it goes back to the left, to the stairs.
export const FIRST = {
  map: `
-------------------------------------------
|.......|.......|.......|.......|.....F...|
|.......+.......+.......+.......+.....F...|
|.......|.......|.......|.......|.....F...|
-----------------------------------+-------
        |.......|.......--------|.........|
        |.......|...............S.........|
        |.......+.......--------|.........|
        -----------------------------------`,
  start: [3, 2],
  // [x, y, for a mouse and a keyboard, for fingers if that is something else]
  signs: [
    [3, 2, 'Walk with W A S D', 'Push anywhere with your thumb to walk'], [5, 2, 'Hold two of them to go diagonally', 'Push at a slant to go diagonally'], [7, 2, 'Walk into a door to open it. Some take a few tries'], [1, 2, 'The portal below skips the lessons and starts the real game'],
    [10, 2, 'You can also click where you want to go', 'You can also tap where you want to go'], [12, 2, 'Drag to look around, and use the wheel to come closer', 'Two fingers move the camera: pinch, twist or slide them'], [15, 2, 'This door is locked. Right-click it and choose to kick it. That may take a few kicks', 'This door is locked. Touch and hold it, and choose to kick it. That may take a few kicks'],
    [18, 2, 'Step onto things to see them up close, and take them all'], [21, 2, `${BAG} opens your bag. Drag the dagger to your hand, and put on the rest`, 'The sack in the tray is your bag. Drag the dagger to your hand, and put on the rest'], [23, 2, 'Walk into a monster to fight it. One waits behind this door'],
    [33, 2, `Step onto the darts and press ${HERE} to see all you can do there. Pick them up`, 'Step onto the darts, and tap yourself. That always does what fits the place where you stand'], [36, 2, `Throw a dart: press ${FIRE}, pick the darts, then click the yellow mold`, 'Throw a dart: tap the arrow in the tray, pick the darts, and tap the yellow mold'],
    [35, 5, `Step onto the chest, press ${HERE}, and loot it`, 'Step onto the chest, and tap yourself to open it'], [34, 6, 'Hungry? Click food in your bag, and choose to eat it', 'Hungry? Tap food in your bag, and choose to eat it'], [33, 6, `No way on? ${WAIT} searches the walls around you. Keep at it`, 'No way on? The magnifying glass looks for what is hidden around you. Hold it to keep at it'],
    [31, 6, 'Walk into a boulder to push it'], [17, 7, 'Nobody fits through a doorway diagonally. Go straight through'], [14, 7, 'Stand on the stairs and click yourself to go down', 'Stand on the stairs, and tap yourself to go down'],
  ],
  rest: `
des.trap({ type = "magic portal", coord = { 1,3 }, seen = true });
des.door({ coord = { 8,2 }, state = "closed" });
des.door({ coord = { 16,2 }, state = "locked" });
des.object({ id = "dagger", spe = 0, buc = "uncursed", coord = { 19,2 } });
des.object({ id = (u.role == "Monk") and "leather gloves" or "leather armor", spe = 0, buc = "uncursed", coord = { 19,2 } });
des.door({ coord = { 24,2 }, state = "closed" });
des.monster({ id = "lichen", coord = { 29,2 }, waiting = true, countbirth = false });
des.door({ coord = { 32,2 }, state = "closed" });
des.object({ id = "dart", quantity = 8, spe = 0, buc = "uncursed", coord = { 34,2 } });
des.monster({ id = "yellow mold", coord = { 39,2 }, waiting = true, countbirth = false });
des.door({ coord = { 35,4 }, state = "closed" });
des.object({ id = "chest", coord = { 36,6 }, locked = false, broken = true, trapped = false, contents = function(obj)
   des.object({ id = "fortune cookie", quantity = 2, buc = "blessed" });
   des.object({ id = "lembas wafer", buc = "blessed" });
end });
des.object({ id = "boulder", coord = { 29,6 } });
des.door({ coord = { 16,7 }, state = "nodoor" });
des.stair({ dir = "down", coord = { 10,6 } });`,
};
export const SECOND = {
  map: `
--------------
|............|
|............|
|............|
|............|
|............|
--------------`,
  signs: [
    [4, 2, 'Hold Shift as you walk to run', 'Keep pushing to keep walking. The further you push, the quicker you go'], [6, 3, `${SETTINGS} opens Settings, with a list of all the controls`, 'Tap the tablet for every other command. Settings, at the end of the tray, has a list of all the controls'],
    [8, 3, 'Turn the wheel all the way out to see the whole dungeon', 'Pinch all the way out to see the whole dungeon'], [10, 4, 'Past the portal your game is kept as you play. But whoever dies there stays dead, so look before you leap'], [11, 5, 'The portal leads to the real dungeon. Good luck!'],
  ],
  rest: `
des.stair({ dir = "up", coord = { 2,2 } });
des.trap({ type = "magic portal", coord = { 12,5 }, seen = true });`,
};

// Nothing comes along by itself. What there is to eat is what never goes bad: any other food is as old as the level, and may be rotten by the time the hero has it.
const script = ({ map, start, signs, rest }, touch) => `des.level_init({ style = "solidfill", fg = " " });
des.level_flags("mazelevel", "noflip", "nomongen", "nodeathdrops", "noautosearch");
des.map([[${map}
]]);
des.region(selection.area(0,0, 75,18), "lit");
des.non_diggable();
${start ? `des.teleport_region({ region = { ${start},${start} } });\n` : ''}${signs.map(([x, y, keys, fingers = keys]) => `des.engraving({ coord = { ${x},${y} }, type = "engrave", text = ${JSON.stringify(touch ? fingers : keys)}, degrade = false });`).join('\n')}
${rest}
`;
// What to give the engine as its pages. touch: whether it is played with fingers.
export const lessons = ({ touch = false } = {}) => ({ 'tut-1.lua': script(FIRST, touch), 'tut-2.lua': script(SECOND, touch) });
