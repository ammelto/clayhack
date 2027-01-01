# ClayHack

All of NetHack 5.0.1, made of clay, in a browser. The rules are NetHack's own C code compiled to WebAssembly. The
rest of this repository gives it a face. It is a non-commercial toy, not made or endorsed by the NetHack DevTeam.

![The title screen: a drying rack in a clay class, with the name of the game, all thirteen heroes and some monsters on its shelves, work left half done on the tables, and the shadow of somebody with a steaming mug on the wall](docs/title.jpg)

![A clay Valkyrie stepping out of a room into a corridor](docs/dungeon.jpg)

```bash
npm install
npm run dev        # play at the address it prints
npm test           # plays real NetHack games, so it needs the built engine in src/engine/wasm
npm run build      # dist/ is a static site that works from any folder of any host
npm start          # serves dist/, with a picture for every shared dungeon (see below)
```

`gallery.html` on the dev server shows every model (`?show=creatures`, `letters`, `objects`, `terrain`, `corpses`,
`effects`, `outfits`, `worn`, `held`, `spells`, `class`, and `props`, from the front, with `&only=^belt` to choose).

## What is here

- Every role, race, gender and alignment NetHack allows. Whoever dies may keep playing in practice (explore) mode, but then the game does not count for the high scores.
- A tutorial of our own at the start of a game, until it has been played through once, after which it switches itself off (the settings can bring it back): two short levels that show how ClayHack is played, with a portal beside the start that skips them, with its signs in words for a mouse or for fingers. With the classic controls it is NetHack's own tutorial, which teaches its keys. A tutorial that is left starts over: NetHack does not save the hero's own things while they are in it.
- A hero who is who you chose: each of the 73 ways NetHack lets you put a role, a race, a gender and an alignment together has a figure of its own. If your alignment or gender changes on the way, so do they.
- A hero who wears what you wear: every helmet, suit, cloak, shirt, glove, boot and blindfold shows on them, in the bag and in the dungeon.
- What lies under the hero, a pet or a monster still shows, beside them. Stand on it for a moment and the hero looks it over: they read a scroll, sniff at food, knock on a chest, poke a corpse.
- A model for every monster, object, trap and piece of terrain. Each part of the dungeon has clay of its own.
- Everybody gets about in a way of their own: heroes hop until they have earned their walk, a part of it every ten levels, dogs bound, rats scurry, spiders patter, snakes wind, puddings flow, bats beat their wings, and the dead shamble.
- Spells, explosions, things in flight, riding, being swallowed, and being blind, invisible or underwater.
- A belt in clay for what can be fired and thrown: the Fire button opens it, with what is readied in its quiver, and a click fires.
- When NetHack asks for a direction, clay arrows stand round the hero, each with its key on it. Click or tap one, press its key, or push that way with a thumb or a stick (`src/view/ways.js`).
- Step onto a pile and a copy of that very tile slides in at the side, with everything on it: click what you want, or take everything at once. A chest in the pile opens from there too.
- A shop counter in clay for paying: what you owe lies on it with its prices, and one click pays for all of it, or for what you picked.
- What is engraved on the floor is cut into that very tile, as you last read it. When you read it, a piece of the tile with the words is held up at the side.
- Gravestones, scraps of paper, prophecies and passages from books are shown carved in clay.
- A spell book in clay: `Z` or the Cast button opens it, a click or a letter casts, and it can stay open while you walk about.
- The bag, the spell book and the belt can be carried to wherever they are least in the way, and stay open there while you play. Their things on the bar show which of them are open, and the quiver there what is readied and how much of it is left.
- All of NetHack's commands, menus and options, by keyboard, mouse, touch or gamepad. `More` finds any command by name.
- Controls that need no knowledge of NetHack's keys, and those keys for whoever knows them: Settings, or Esc at any time, has the choice. Zoom from a view from above to right up to the hero.
- The sounds NetHack can ask for, made in the browser as they play. There are no sound files.
- NetHack's always-open inventory list, for those who like it: turn on `perm_invent` in the options.
- A text map, for those who read letters better: `textmap`, among NetHack's own options (`O`, `/options` on the tablet, or More options in the settings). It uses NetHack's own symbol sets (`symset`, `roguesymset`, `S_...`).
- Colours of your own: `glyph:G_newt/255-0-0` or `glyph:S_room/90-150-230` in NetHack's options colours the clay as well as the letters. NetHack only applies them when a named symbol set, such as `symset:Enhanced1`, is chosen. `menucolors` and status highlights work too.
- An ending in clay: the hero goes into the kiln, and then into the middle of a finished diorama: every level they saw in one piece that belongs to that game alone, with the marks of their fights on it. It stands there in the evening, or at night if you got far, with three lamps on it.
- A game is one day of the clay class: it is early morning while you choose who to be, and the further down you get, the later it is.
- A building in the middle of it that belongs to the hero's class: a tower for the Wizard, a cave for the Caveman, a city for the Tourist, thirteen in all. It starts as a ruin and grows with each of NetHack's eight great deeds, and so does the land of that class around it. All eight make it a rainbow, and vows kept change that one further. Everything NetHack says at the end is on some treasure there.
- `Share` makes a link that holds the whole game. Whoever opens it can go round that diorama, and in a chat the link shows a picture of that building. It is copied with a name, as Discord writes links (`[Ann the Valkyrie ascended](…)`), so that nobody there sees how long it is. Under it is a button for the plain link.
- Whoever dies is a ghost in the next dungeon, always, on one of its first three levels and with what they had. There is a switch for it in the settings.
- High scores, bones, and a game that saves itself as you go. All of it stays in that browser.

## Controls

Everybody starts with the ClayHack controls. `Controls` in Settings changes them to Classic, which is NetHack's keys and nothing else.

| | ClayHack | Classic |
|---|---|---|
| Walk | W A S D or arrows (two at once for a diagonal), or number pad | arrows, number pad or `hjklyubn` |
| Run | Shift and a walk key | Shift and a walk key |
| Go there, fight, open | click | click |
| Right-click, or touch and hold | what can be done there, or with that thing in a bag or chest | look (on the map) |
| Space, Tab, Enter | wait and search, bag, what can be done here | as in NetHack |
| NetHack's own `w` `a` `s` `d` | Alt and the letter | the letter |

On a phone or a tablet the dungeon is the control pad:

| | |
|---|---|
| Push with a thumb, anywhere | walk that way: one step for a flick or a short push, on and on while it is held, quicker the further it is pushed. It slides along walls and into doorways, and stops when something hurts, turns up or comes close |
| Tap | go there, fight, open. On the hero: use what is at their feet |
| Touch and hold | what can be done there |
| Pinch, twist, slide two fingers | closer or further, round the hero, more or less steeply |
| Pull a drawer back to where it came from | puts it away: menus, the bag, the book, the belt, a pile, the dots, Settings, and the card of a hero. A flick will do, and a small pull springs back. The card under the map folds down to its name, and the map has the room; pull or tap it for the rest |
| When NetHack asks which way | push, and let go when the ring is on the right square. Or tap |

The big button at the right changes with where the hero stands: `Pick up`, `Eat`, `Open`, `Go down`, and `Search` when there is nothing (hold it for ten turns). The dots at the left hold everything else, and a tap on the hero's health shows
all of their card and the messages so far. On the map one finger moves about on the slab, or turns the Slab Rack. A pinch stays in the view it began in, however long it is; pinch again at the end of it to go on, out to the rack or back into the game. Whoever misses the arrow buttons can switch them on in Settings.

Every other key is NetHack's in both. Esc leaves whatever is open, and opens Settings when nothing is.

The Fire button puts your belt on the screen, and takes it away again. The quiver holds what is readied, and `f` still fires that at once. Click anything on the belt to
ready it and fire it; NetHack then asks which way. What is in your hands is thrown from there. The pouch at the end opens on everything else you carry: click a thing, or press its
letter, to toss it. Gold goes all at once, unless you type how many first. When nothing is readied, `f`
opens the belt and a letter or a click answers. What you have nothing to shoot with is grey. The belt can stay open while you walk about, next to the spell book if there is room.
On a phone it is one row: slide it with a finger to see the rest, which goes behind the quiver.

The button itself is the quiver of that belt, made small, and shows what is readied without the belt: the heads, feathers or hilts of that very kind stick out of it, fewer of them as they run low, and how many there are is cut into the slip of clay on it. With nothing readied it has the gold star there. On a phone it stands beside
the bag for as long as something is readied or the belt is open. While the belt is open its mouth is wide and they are fanned out.

Two more of them show how you are. The Kick button is the boot you wear, or a bare foot: low, high, of iron, or with a toe that turns up for all the magic ones, which look alike, as NetHack does not say which they are. The sack on the
Bag button hangs slack, and fills out, sags and bulges with every step of your burden, from Burdened to Overloaded.

With a mouse or on a tablet, drag the belt, the spell book or the bag to wherever you want it. Take the bag by its cloth: it gets smaller, and stays open where you let go, while you go about. Click or drag things in it as always; Esc, its bow or the Bag button
puts it away. They open where you left them, in the next game too. Let go over the bar to put one away, and it opens where it used to after that.

Step onto a pile and a copy of the tile slides in with what lies there. Click things to gather them and then `Take these`, or press Enter for everything. A double click takes just that one, or opens it if it is a
chest. Walking on leaves it all there. `,` brings it back, with NetHack's letters and counts. It comes up for five things and more too, where NetHack itself only says that there are several. It never comes up when only one thing lies there, while you type ahead, or right after you have been hurt.

The spell book opens with `Z`. Click a spell, or press its letter while the book asks `Cast which one?`. Any other key or click does what it always does and leaves the
book open; then a click on a spell casts it, and letters mean what they usually do. `Z` twice, the Cast button or the red pebble shuts it. Spells there is too little power for are grey.

As close as it goes, the camera is right up to the hero and goes along with them. Everything else is as it is from above: the same keys, clicks, taps and cards. It never turns by itself: it looks the way it did from further off, so `D` is
always to the right in the picture, whichever way the hero walks. Drag to turn it, and it stays like that, close by and further off. When NetHack asks for a spot on the map, the camera goes up for as long as that takes.

A gamepad works in both: point with the left stick and press A to step (hold LT to run), or walk with the D-pad. B is the
menu for that square, or back; X waits and searches; Y is the bag; hold LB for a ring of actions; Start is Settings; the right stick looks or zooms, and pressing it
goes right up to the hero or up again.

The wheel, or two fingers, brings the camera closer and lower, or further off and higher. At the near end a little more goes right up to the hero, and up again the other way; at the far end a little more opens the map.

## How it fits together

```
engine/ (C, wasm) → src/engine/host.js → src/protocol.js → src/game/ → src/view/ and src/ui/
                    in a web worker       plain messages     no three.js   clay and dialogs
```

- `src/protocol.js` describes every message, using names ("newt", "S_vwall"), never NetHack's numbers.
- `src/engine/host.js` is the only file that touches the engine's memory.
- `src/game/tutorial.js` holds the two levels of our tutorial, as maps, signs and NetHack's own level scripts. `src/engine/pages.js` puts them in the place of NetHack's in the engine's files as a game starts, so the engine is the same for both. `test/lessons.test.js` plays them from the first sign to the portal.
- `src/game/state.js` is what the hero knows; `director.js` turns a turn's events into acting cues.
- `src/models/bodies/kin.js` is what a race, a gender and an alignment do to a hero: the race makes the outline, the gender the hair, and the alignment a strip of cloth at the belt, in the colour NetHack gives the altars of that god. `kinOf()` in
  `src/game/roles.js` says what they are now. `gallery.html?show=kin` has everybody, and `&hero=`, `&race=`, `&level=` and `&wear=` choose from them. On the title's shelf and on the picture of a shared link a hero is only their role.
- `src/ui/graphics.js` looks, before anything is made, whether the browser draws with a graphics card. Without one the game would hardly move or not start at all, so the player is told where to switch on hardware acceleration. `main.js`, `visit.js` and `ui/bench` wait for their answer.
- `src/ui/bag.js` is the hero's sack: NetHack's inventory menu, laid out by `src/game/pack.js` and drawn by
  `src/view/sack.js`. It is only a picture: every click or drag picks from NetHack's own menus, nothing takes up room
  that NetHack does not count, and what an item really is stays secret until NetHack names it. Put down beside the game it stays open: `src/game/satchel.js` then keeps it true, with NetHack's own `i`
  (which takes no time) whenever something may have changed. NetHack's `^A` then repeats that look.
- `src/ui/carry.js` is how the bag, the spell book and the belt are dragged about, and where they were put: a share of the window, kept in the settings. On a phone they are drawers instead.
- `src/ui/box.js` is an open chest, box, ice box or bag, beside the hero's sack. Things are dragged (or clicked) from one to the other,
  or dropped on the floor; a number typed first moves that many. In the ClayHack scheme a right-click lists what else can be done with a thing: for what the hero
  has, that is NetHack's own list with the container on top. `src/game/loot.js` does it all by answering NetHack's own container
  menus, so everything takes the time NetHack says: a turn for each thing moved, one more to throw it out, one for `Take everything`,
  and none to look. `More ways` hands over to those menus. It closes when something hurts the hero. `src/view/box.js` draws it, with the lids and
  necks in `src/models/props/box.js`; which of them is shown goes by what NetHack calls the thing, so a bag stays a bag until it is identified.
- `src/ui/belt.js` is the belt. NetHack has no menu for it, so `clay_shots()` in `winshim.c` tells what could be fired whenever it waits for a command (`shots` in
  `src/protocol.js`). `src/game/belt.js` fires with NetHack's own `#fire`, `#quiver` and `#throw`, and works out how the belt is laid out; `src/view/belt.js` draws it,
  only when something on it moves. Its parts, and the missiles that had no shape of their own, are in `src/models/props/belt.js`. The quiver on the bar is in `src/models/props/quiver.js`, the boots there in `feet.js` and the sack in `carried.js`.
- `src/ui/pouch.js` is the pouch at the end of the belt: all that can be thrown but is not on the belt or worn. It is NetHack's own list for `#throw`, which `src/game/belt.js` asks for
  and sorts out, and `src/view/box.js` draws it like an open bag, with everything lying as it fell.
- `src/ui/pile.js` is what lies at the hero's feet, on a copy of their tile that `src/view/pile.js` slides in at the side; the camera stays where it is. The tile is made
  the way the piece with an engraving on it is (`pieceOf` in `src/view/reading.js`). `src/game/pile.js` says where it goes, asks for the list with NetHack's own
  `#pickup` after NetHack has said "Things that are here", and picks from that menu, so looking takes no time and taking takes as long as ever. While it is open the keys still walk. It stays away when keys are waiting, or when something has just hurt the hero.
- `src/ui/counter.js` is the counter in a shop, in place of NetHack's menu of what to pay for. `src/game/bill.js` reads that menu, `src/view/counter.js` draws it and
  `src/models/props/counter.js` is the counter. `src/ui/gather.js` is what it and the pile have in common: picking several things, with NetHack's own menu keys.
- `src/ui/reading.js` shows what there is to read. `src/game/reading.js` finds it in what NetHack says, `src/view/reading.js` carves it, once, into one of the
  stones and papers in `src/models/props/tablet.js`. Help and lists stay plain text.
- `src/game/carvings.js` keeps the words on the floors, by level and square, with the saved game. `src/view/inscribe.js` cuts them into the top of a tile, for the
  dungeon and for the piece at the side. After the hero has written something it looks at the square once (`:`, which takes no time), but never when they are blind.
- `src/ui/spellbook.js` is the spell book. It takes the place of NetHack's menu of spells and picks from it, so it knows and does no more than that menu.
  `src/game/spells.js` reads the menu, casts from it when the book is clicked later, and looks at NetHack's `#showspells` again (which takes no time) when
  something may have changed the chances: other clothes, a new level, a spell learnt or lost, or 200 turns. NetHack's `^A` then repeats that look.
  `src/view/spellbook.js` draws it, only when something in it moves. The squares are in `src/models/props/spellbook.js` and a picture for each spell, by NetHack's
  name for it, in `spells.js` next to it. A spell without one gets a star.
- `src/ui/tower.js` is the map, which opens looking down on the slab that this level is dug into (zoom out past the end of the game, `Ctrl+O`, or the Map button). There is no small map in the corner: zooming out
  does its work. A drag goes round it. Zooming in on the hero goes back into the game. Zooming out past the whole slab, or the Slab Rack button, goes out to the rack (the tower, in the code), which has the slab of every
  level so far and which you can turn. Zooming in from there, or a click on the slab on the table, goes back to that slab. What is on the rack is NetHack's own `#overview`
  menu, read by `src/game/tower.js`, so notes are NetHack's level annotations, and a click on the flag of a room sends the hero there with its travel command.
  `src/game/atlas.js` remembers what the hero has seen of each level and is saved with the game. It keeps what kind of thing
  lies where, never its name.
- The game, the map and the rack all show the same slabs, and the diorama at the end is built from them. `src/view/tablet.js` makes the small ones by the same rules as the big
  one (`dig.js`), only as far as the level has been seen: what nobody has seen is untouched clay. `src/view/rack.js` says where each stands on the tower,
  level 1 at the top, and makes the posts that hold them. `src/view/tower.js` draws it. The slab of the level being played is not on the tower: its place is
  empty, and it lies in front on the sculptors' table (`src/view/table.js`), which is the one the game is played on.
  Round the level lie the tools of somebody who makes miniatures, as big as they really are (`src/models/props/mini.js`): brushes thicker than a wall is high, paints, a knife, a stand with clips and a lens. From low down they stand out of the dark behind it.
- The title is a clay class. Yesterday's work stands on a rack to dry, with every hero you can be on it: choose a role, and the camera goes along the boards to that one.
  On a small screen the shelf itself is the menu: touch somebody, and they come close, with what there is to choose about them; a swipe leads to the next. Nothing on the page says so. An upright screen has a taller rack with fewer on each board (`TALL` in `classroom.js`).
  This is the real world, where clay is clay: nobody on the shelves moves or blinks, and they only come alive in play. The people of the class are never seen. A cardigan over a stool, tea, glasses, a drawing and half-made figures tell of them.
  It is early in the morning, and they are just coming in: all there is of them are their shadows on the wall, two friends saying hello, somebody with a hot coffee in both hands, somebody tying an apron. It is quiet: half of the time there is only the sun on the wall. Nobody touches the figures yet.
  `src/view/classroom.js` says where everything is, `src/view/title.js` moves the camera, and `src/models/props/classroom.js` has what lies around. `src/view/arrivals.js` says who comes in when, and how they move;
  they walk and drink as real people did, who were recorded at Carnegie Mellon (`src/data/shadow-motion.json`, made by `scripts/shadow-motion.mjs`);
  `src/view/shadows.js` has the bodies that throw the shadows, which are not drawn themselves, and `src/view/softness.js` makes the edges of all shadows there smooth. In a tall window they are bigger, so that they go by above the rack. With reduced motion they stand still. `test/classroom.test.js` checks that every role has a place, that the camera sees each
  of them and goes from any to any other through nothing, and that those who walk past are put together like people.
- `src/game/venue.js` is where the sculptor works. Everybody begins in a leaky shed, and what their heroes do takes the sculptor on from there, one step at most for each game: the shed is looked after (1 to 5), and then there is the clay class (6).
  `src/game/progress.js` has what a finished game is worth. It changes nothing in the dungeon, and nobody is ever told: no number, no name and no announcement, only another room when the next game begins. A piece remembers where it was made, and so does its link.
  `src/view/shed.js` is the shed of the title, and `src/view/shack.js` the same one round the table, the kiln and the finished diorama. What came out of the kiln stands on the lowest shelf of the title (`src/view/pieces.js`). `?place=1` to `6` shows each step while developing.
  The title is a tiny rack on the workbench, with the heroes as small as they are in play. `src/view/desk.js` has what stands round it, and `src/view/yonder.js` draws the workshop behind it, out of focus.
- `src/view/room.js` is what the class and the workshop are both built of: walls of painted block, tables, racks and cards with words on them.
- The game ends in the same place. `src/view/plinth.js` has the corner with the small kiln, which stands on a table, and the room the finished diorama stands in: on a board in the middle of a table, with brushes, paints and
  picks beside it. The diorama is a miniature that two hands can carry, at one scale for every game, so a longer one makes a larger piece (`roomFor`). A shared link opens on the same table. All else stands along a wall and goes away with it, so nothing
  is ever in front of the diorama. `test/plinth.test.js` keeps it so.
- All of it is in the sculptors' workshop. The tower stands on a stand as high as the table, so its lowest slab is always above the tabletop.
  `src/view/shop.js` says where the kiln, the potter's wheel, a table of the class and the rest go, and makes the room as wide and as high as the tower needs; the models
  are in `src/models/props/shop.js`. A wall is only there for a camera on the inner side of it, so nothing comes between when you go round the table.
  `test/shop.test.js` checks that no two things are in the same place. In the game itself the floor can be seen, far down, past the edge of the table.
- `src/game/meadow.js` makes up the land on the slab at the very top, with the way into the dungeon: trees, hills, a stream, a path.
  Each game has its own, from a number kept in its atlas. `src/models/props/meadow.js` has what stands on it and `src/models/bodies/lawn.js` is the grass.
- `src/view/journey.js` is what happens when the hero takes some stairs, and `src/view/passage.js` shows it on the stage of the game itself: the slabs are the two
  levels as they are played on, in the same light, so nothing changes its looks on the way. For that `src/view/terrain.js` keeps the level the hero leaves
  while it makes the next one beside it, and puts it away afterwards. The slabs are miniatures, two hands and a half wide, so one sculptor is enough: `src/view/size.js` says how much bigger the real world is than what is on them.
  A pair of tweezers picks up the hero and holds them in the air. A peel goes under the old slab and puts it in its place on the rack, and brings the next one: a new one from the front, or one that was there before from the rack.
  - Nobody is ever seen, nor an arm or a hand. `src/view/carry.js` has the two tools, and both are held from outside of the picture. Whatever does not stand or lie on something is on the peel or between the tweezers, and so is every pet that comes along.
  - `test/journey.test.js` goes through every pose, on every shape of screen, so that no slab, tool or hero goes through anything else, nothing floats, and the far ends of the tools are never seen. `ends()` in `test/browser-tower.js` looks for them in the real page. Any key skips it,
  and "Stairs animation" in the settings turns it off. `src/game/stairs.js` notices the stairs being taken; it costs no time in the game.
- `src/view/ending.js` is the end of a game. NetHack asks nothing any more. A pair of tweezers takes the hero out of the dungeon and puts them in the kiln, and an iron hook shuts its door.
  Nothing changes its size from one scene to the next: the hero, the tweezers and the kiln, which is as big as a loaf of bread, are always as big as they really are (`src/view/size.js`), and the hero takes up as much of the picture in the kiln as they did in the dungeon just before. The camera draws back to where all of the kiln is seen while it is shut and burns, and comes close again, and the tweezers take them out. The cones are bent by then.
  A hero who died below experience level 5 bursts, one who had more cracks, and one who got out alive comes out glazed. By then the sculptor has made the diorama: it is
  shown finished, and the tweezers set them down in front of the building of their class. Of whoever burst, the shards lie there already, and the last one is their face. Who gives up has no statue. Holding any key, button or finger down for two seconds skips the acting (`src/ui/hold.js`): a ring fills meanwhile, and a tap does nothing, as whoever has just died is often still pressing keys. With reduced motion there is no acting. `host.js` collects NetHack's last windows once
  the game is over, `src/game/closing.js` reads them, and `src/game/earned.js` puts every line on one treasure or another. A part the player has turned off with NetHack's
  `disclose` option (`-v`, say) is not there.
- `src/game/clock.js` says what time it is: a game is one day, whatever the player's own clock says. It is just before seven on the title, eight on the first level, and later with every level further down that the hero
  has been to. Going back up does not turn it back. When the game is over it is evening, or night for whoever got far. It is worked out from the levels in the atlas, so a shared link shows the same hour to everybody.
- `src/view/daylight.js` is the light at that hour: night, dawn, morning, noon, golden hour or dusk, with every step in between. It lights the class, the workshop with the tower, and the slab that is played on, which only
  gets a tint and other shadows, so that it is as easy to see at any hour. It also sets the clock on the wall and what is seen in the windows. `src/view/lamps.js` has the three lamps on the finished diorama once the sun is low:
  a warm key, a cooler fill, and one behind that draws its edge. They go round with whoever looks. To see another hour: `clayhack.finale.clock = () => 21` before the end of the game. `test/daylight.test.js` keeps all this so.
- `src/view/dream.js` is the light of the imagination, as in the old clay films. It is there only while the game is played: flames bleed a little warmth, there is a pool of lamplight round the hero, and the edge of the picture
  goes off into a dusk with the colour of the place. The lamps on the stage change with it (`dim()` in `stage.js`). It fades as the camera draws back on the stairs, and when the hand comes for the hero; the title, the class, the
  kiln and the finished sculpture are real, and have none of it. Whoever takes over the camera is real too, unless it has a `dream` that says how much (`passage.js`). Near the hero no colour may change, since NetHack
  tells things apart by them: `cards()` in `test/browser-dream.js` measures that in the real page, `pair()` shows the game with it and without, `detail()` how much of the clay's marks is left, and `cost()` how long it takes. It may only take light away: when it added some, the marks in light clay were washed out.
- `src/view/sculpture/` is the finished piece, all of it made from the game's own number and what happened in it, so it comes out the same for whoever opens a link.
  `layout.js` says where everything stands. The levels are built together into places (`builds.js`): a castle, a citadel on its rock, a mountain with caves, a monastery, a city, a graveyard with its crypts, a temple, a hollow tree,
  and slabs laid into the hills. There is a way from every stairs to where they lead (`route.js`). `halves.js` cuts each level of a place in two, between the way in and the way out where it can, and what was cut through goes on by a
  door and the stairs of the place. `bodies/` has the place itself, a file to each: its walls, roofs, rock and stairs, made round the floors so that each one lies in a hall, a cave, a crypt or an open yard, and can be seen into.
  `test/places.test.js` walks from the foot of every place to each of its doors, and checks that nothing stands in a room and nothing hangs in the air. `scenes.js` gives each stretch of land a fairytale, which is also why its clay
  has another colour, and `marks.js` what stands in the
  middle of it. `styles.js` and `shells.js` have three insides and three outsides for each part of the dungeon. `storey.js`, `open.js`, `rest.js` and `land.js` cut the clay, in workers (`cutters.js`),
  coarse at first and finer where one looks. `test/sculpture.test.js` checks that it would stand, and could be fired.
  Everything in it is fired and matt. `glaze.js` is the one place that makes clay shine, for one of two reasons: it was a liquid (water, lava, spilled blood), or it is the hero who got away, a statue now. `test/glaze.test.js` goes through all
  there is and lets nothing else shine. The figures are the ones of the game with less on them, since nobody makes a fingernail as fine as they saw it: the hero keeps a full face, the slain in the building of the treasure a hint of one, and the
  first of each kind, where they fell, only what tells them apart (`KILN` in `models/form/figure.js`). `test/fired.js` measures that each of the 383 creatures keeps its outline. `gallery.html?show=fired&who=newt,gnome` shows them side by side.
  The worlds the sculptors built are on it too: `world.js` works them out again from the game's number and what was explored, so a link need not hold them, `wilds.js` has the land between the levels, and
  `town.js` draws it all, plainer from far off. `test/browser-sculpture.js` shows the piece for a made-up game of any size. `view.js` is the camera, and `src/ui/trophy.js` the keys, mouse and touch for it.
  `path.js` is the zoom: one motion from all of it to the level or the trophy room under the pointer, on to a figure, and back out. There are no buttons for
  it: a click on a figure holds up its tablet, one on the tablet turns its pages, and zooming out puts it down. What there is to tell about a level is on a sign that stands in the ground beside it (`signs.js`), and
  a click on that, or going closer, takes the camera up to it. `test/closer.test.js` checks it.
- `src/view/sculpture/halls/` has the building of each class, a file to each, at nine stages: a ruin, and one for every great deed. `index.js` says what such a file gives: its shapes, and where the slain, the prizes,
  the hero and the name have their places. `raise.js` makes clay of it, and `places.js` finds room on its ledges. `test/browser-halls.js` shows any of them. How far the land of the class spreads is in `scenes.js`.
- `src/view/sculpture/room/` is what stands there. `plan.js` says what goes where, `cut.js` cuts the clay, `furnish.js` and `hoard.js` put in the treasure, `vows.js` what each kept vow brings, and `pose.js` measures how a
  hero can hold their things without any of it going through them. `test/browser-rooms.js` shows the building of any class in its diorama, however much was won.
- The shapes are the same for all thirteen heroes, and the surface is the style of that miniature (`finish` in `src/view/sculptor.js`): thumbed, burnished, scored with a fork, coiled, hacked, dragged, sponged, paddled, brushed, pinched, fletched, combed or
  swirled. `src/models/form/finish.js` draws it on the graphics card, so nothing is sculpted twice. It is only a trace on figures and buildings, so that the shape comes first: the marks run down the form and leave faces and small things alone. The clay that a level is dug into has it too, much larger, and so has the diorama. Tiles and walls have none, or they would be too busy to play on. On the title, each hero has the surface of its own sculptor, and more of it, so that they can be told apart. `gallery.html?show=surfaces&by=all&side=3` shows all of them.
- How a floor is divided and a wall is built is the sculptor's own too, and no tile is modelled again for it. `src/models/form/ways.js` has one short rule for each hand, which bends the lines that a form is cut along and says how they are cut: they curl for the wizard and are
  ruled for the priest. It rounds the corners of a tile more or less, and goes for the patterns in it too (`src/models/bodies/marks.js`), but only a little, so that each is still the same pattern. Every floor and wall goes through it (`flag~swirled`), so a new one has all the hands from the start, and only those of whoever plays are ever made. So far this is only in play: the small slabs and the diorama have the forms as they are.
- Nothing the slabs had in play is lost on the diorama. `press.js` bakes the game's own tiles and wall blocks into small stamps, and `worked.js` draws them on the clay, along with the marks of the tools on the ground, coils on the cliffs and stones on the roads. Every point of the clay only says what was done there, so it costs no triangles. At most 256 stamps fit; a dungeon that needs more shares the copies of a pattern.
- `lore.js` works out what stands on the land between the levels, for each game its own: a village by every level, the larger the more happened there, with fields and an orchard; a standing stone for each creature first slain there; what was carried off, in rows; and a broken wall for each close call. The houses are made up as well (`src/models/form/bespoke.js`): how they are built is in their name, `own:mines:7:hall`, and `gallery.html?show=own&only=mines,knight&game=7` shows them. Where the class of the hero has come to, they are built as that class builds. It all follows from what is in a link already, and moves nothing that was there before.
- The columns, winding stairs and towers of the sculpture stand on the slab while it is played: `src/view/centers.js` says
  where, and how far each has come by how much of what is round it has been explored: one is begun when a little over half of it is known, and is whole when nearly all of it is, but on clay that is as good as known (see `safeOf` below) it is begun at once and whole when half of it is. There are up to seven, each in its own stretch of the slab, so that none waits for the far end of the level. Where the clay is wide the tower and the stair are great ones, as large as a room. `src/models/form/landmark.js` has the models.
  Which place each takes goes by what was known when it was begun. The player's own diorama has them where they stood (`stood`, out of the atlas). A link does not hold that, so there one may stand a little way off in the same stretch. A room of the
  sculpture rests its roof on the columns that stood there. `gallery.html?show=lots&centers=1&kind=mines,crypt&part=1` shows them half built.
- `src/game/deeds.js` notes where the hero fought, where their health fell to yellow or red, the first of each kind they slew, and what they picked up. `src/view/sculpture/fights.js` puts it on the floors: glaze, scars and small figures.
- `src/view/plaque.js` cuts words into clay, as grooves that catch the light. `src/view/strokes.js` is the alphabet: the way
  the tool goes for each letter, not a font. A letter it does not have is cut as an empty box.
- `src/game/run.js` packs a finished game into the link itself (`/trophies?run=...`), so nothing is stored anywhere. `src/game/squeeze.js` does the
  squeezing, starting from what NetHack usually says (`src/data/phrases.json`). A link stays under 2000 characters, the most Discord takes. It holds no maps if it can help it: only the few facts each level
  was made from, and `src/game/rebuild.js` has the engine make the level again. Before a link is given out every level is made again and compared, and one that differs, or has bones in it, goes in with its map.
  When a game is too long all the same, detail is left out in this order: plain glaze, the edge of what was explored, the figures of first kills, things picked up, monsters met, yellow scars. Red scars always stay. The names in the high scores are never in a link.
  Links must go on working, so **never change `squeeze.js`, `phrases.json` or `endings.json`**: give a new way of packing a new first letter (`run2.js` is the second). If a new NetHack builds
  levels otherwise, raise `CLAY_RULES_NOW` in `winshim.c` and keep the old way beside the new one, under `clay_rules`. Tests keep old links to check. `src/visit.js` is the page that opens one, with no game in it.
- `server/` makes the cards, see [below](#shared-dungeons). `src/game/facts.js` picks what goes on one.
- `src/models/bodies/eyes.js` has the blinks and twitches of a hero who stands still.
- A blow leaves a dent where it lands. `src/view/aim.js` picks a spot on the body and solves the arm backwards from it, so that the blade, fist or
  teeth are there as it lands. `src/models/bodies/dented.js` presses the clay in: a cut, a stab, a dent, claws or teeth. `memory.js` keeps the dents of each creature.
  Whoever dies falls into the very pose of their corpse (`src/models/bodies/laid.js`), which has the same dents. Whoever leaves no corpse sinks into the floor. The hero is not dented.
  The hero slumps over instead (`src/view/slump.js`), and the dream blows away from where they lie, out past the edge of the map (`src/view/waking.js`). It leaves the clay as it is on the table: the daylight and the dough of the map (`doughOf` in
  `src/view/tablet.js`), and no lamps. While the edge is on its way the place is drawn twice, once each way. What the dream has left is solid clay and stands still: creatures (`sets` in `src/view/actors.js`), traps and fountains, flames, water and the finger marks (`Halt` in `src/view/waking.js`), and the walls, which do not duck for the camera. All of it, and whatever the game does next (`held` in `src/view/actors.js`), waits until the dream is back and the hero stands. Only then comes the question whether to keep playing: if so, the dream comes in again from all sides as a fog, and the hero is pushed up as it
  gets to them; if not, the tweezers draw the figure up straight and takes it to the kiln (`src/view/ending.js`).
- What is thrown, shot or kicked goes all the way from the hand to where it ends. `src/game/throws.js` finds it in what NetHack shows, one square after another, and tells it as one flight.
  `src/view/flight.js` is how it moves, and `src/view/missiles.js` moves the clay: a rock thuds, leaves a dent and rolls to where it lies, a bottle bursts and stains the floor, an arrow or a stone marks whoever it hits.
  Shards sink into the floor within two seconds, for nothing may seem to lie there that does not. `test/browser-throws.js` lays the poses side by side.
- `src/view/actors.js` acts them out. The game never waits for the art: a new key hurries the old scene to its end.
- `src/ui/bench/` is the bottom row of the window: the bench with the heart, the star and the things to take up, and the clay tablet beside it, with what the game says and the line commands are written on. `places.js` says
  where everything stands, `view.js` and `words.js` draw it, `commands.js` finds commands, and the real buttons lie unseen on top. Short questions are asked on the tablet too: `asking.js` says what there is to answer, and `questions.js` lays it out.
  A choice between a few answers, such as yes or no, takes all of the tablet, with a pat of clay for each answer.
- No menu is a panel: each is a thing one handles. `src/view/object.js` puts such a thing together out of models and carved words, and the plain buttons and inputs of the page lie unseen on top of it, so clicks, keys and screen readers work.
  The settings are the box on the side of the small kiln beside the title's rack (`src/view/kiln.js`, `src/ui/kilnbox.js`), and the camera goes there. The latch on it opens the box: inside are all of NetHack's own options, sorted by what they are about (`src/game/options.js`) and drawn by `src/ui/wiring.js`. `src/game/wiring.js` sets them, by
  asking the game that is being played (`#optionsfull`) and having it write them down for the next ones (`#saveoptions`); on the title it asks a game that is begun only for that, which nobody sees. What there is to choose on the title is on cards on the rack itself (`cards` in `src/view/title.js`), and the real buttons lie unseen on top.
  `src/game/extras.js` puts ClayHack's own options among NetHack's. A long list is strips on a ware board (`src/ui/board.js`), and a page to read is on a clipboard (`src/ui/clipboard.js`).
  What is said about something is on a paper tag that is tied to it (`src/ui/string.js`): a creature, a level on the map. The tag of a hero on the shelf hangs by itself, without a string. `src/ui/clay.js` makes the font from the sculptor's strokes (`src/view/hand.js`) and the pictures of clay and paper that `clay.css` stretches behind words.
- `src/ui/controls/` turns keys, mouse, touch and gamepad into the same few actions. `fingers.js` tells a tap from a push from a pinch, and `thumb.js` walks; `src/game/footing.js` bends a push along walls and says when a walk has to stop. `test/browser-thumb.js` plays fingers in a browser. `src/ui/drawer.js` pulls away whatever comes up: `main.js` has the one list of what is a drawer, and what closing each of them means, so anything new that comes up belongs in it (`test/browser-drawer.js` pulls at them). `schemes.js` says what each key means and
  needs no page, so `test/controls.test.js` can check that Classic is NetHack's keys exactly.
- `src/view/zoom.js` is one dial, from right behind the hero's head, through the game, to the slab on the table and the whole of it. How steeply the camera looks down (40° right behind the hero, 36° nearest from above, 49° as a rule, 66° furthest in the game, 70° on the
  map), how much of the map lies over the game and how much is left of the light of the imagination (`dream.js`) go by where the dial stands and by nothing else, so all of it is one motion, there and back. Where the game ends, at
  either end, the dial resists a little: a nudge gives way and comes back, and two or three turns of the wheel go through.
- None of these ways is a cut. `src/view/rigs.js` puts the camera where it belongs, from high above the diorama to right behind the hero, and how wide the lens is and where the dark begins go by the same dial. The map has the camera of the game until all of it is there. The game never waits for the
  camera: a key only makes it hurry, and with reduced motion it is there at once. `test/browser-moves.js` films it, frame by frame.
- Dragging goes round the hero (`swing` in `stage.js`), with a finger, the mouse or the right stick. Up on the keys is always away from the camera, to the nearest of the eight ways. What stands between the camera and a floor sinks as
  one comes round to it, walls and clay alike (`nearOf` in `dig.js`). The small clay camera among the buttons puts the camera back, and is faint while it is where it belongs.
- The map belongs to the real world. The hero stands still on it, as big as in the finished sculpture (`figureOf` in `tablet.js`), and the tag that says "You are here" is tied to them. Paper flags on skewers
  (`src/view/flags.js`) say what the rooms are: the entrance, the exit, a shop and what it sells, a temple. The names come from `src/game/rooms.js`: what NetHack says on the way in, a shopkeeper seen among the wares, and the stairs, so they never say more than the player knows (`test/rooms.test.js`). A click on one, on the hero's own level, walks there. The rooms keep what is in them, there and in the
  sculpture: `src/view/tiles.js` lays their floors with the same tiles, patterns and turns as in the game, and `src/view/interior.js` puts up the same decor, doors and furniture, only where the hero has seen it.
- Right up to the hero the camera is the one from above, only closer: the walls, the clay and the controls know nothing of it. It used to come round behind the hero at every turn, which made the same key mean another way after each step, so only the player turns it now.
  What stands on the slab between the camera and the hero is pressed flat (`before` in `crew.js`). `test/orbit.test.js` checks that the clay never hides the hero, from any side. `test/browser-follow.js` walks about like that in a browser.
- `src/ui/prompts.js` says what can be done with what is underfoot, for the button under a thumb, from what the player can already see. `hotkey` in `schemes.js` says which key does a thing, and a test presses every one.
- `src/sound/recipes.js` says how each sound is made, and `player.js` plays it.
- `src/view/themes.js` gives each part of the dungeon its look (walls, floors, props, the colour of its clay) and says
  where decor goes. Decor is only a picture: it is worked out from what the player can already see, never from the engine,
  and nothing is ever put on a floor (patterns are part of the tiles, `src/models/bodies/marks.js`): `test/decor.test.js` checks that it hides nothing, hints at nothing and looks like nothing real.
- What makes the set feel alive is only in the picture too, and `test/living.test.js` keeps it so. It goes by what the player has seen, never holds up a
  key, and is over soon; with the system's "reduce motion" on, only the blinks are left.
  - `src/view/memory.js` is what the clay remembers of each level: footprints, the furrows of whatever crawls, dents from blows and from
    heavy things that were thrown, the groove behind a boulder, scorched craters, what was in a bottle that broke, the colour of whoever sank into the floor there. Whoever flies or floats leaves nothing. They smooth out as the hero walks on. Footprints that a boulder rolls over are smeared along its groove, and later ones are pressed into it. `src/view/worked.js` presses them into the tiles themselves, makes clay wet by water and
    cracked by lava, and leaves the marks of the tool that goes with the hero's style (`tool` in `src/view/sculptor.js`) along the foot of the walls, where they were joined to the slab.
  - `src/view/feet.js` finds what a doll stands on, chooses where its feet come down and has the legs reach for that spot. A print is pressed there as the foot lands.
    How a creature gets about (`moves`) and how heavy a thing is (`heft`) come from `scripts/gen-tables.c`. Things that look alike have the same heft, so that a dent gives nothing away.
- `src/models/late.js` says how far along the game a creature belongs, from 0 to 1, by the difficulty NetHack gives it. Early things are to be heavy and warm, later ones more intricate and uneasy.
  A creature keeps its place wherever it is met. Only the hero moves along it, one step with each of NetHack's nine rank titles.
- `src/models/form/` is how everything is to be made in the end, instead of with the kit's own animals and eyes: `shapes.js` has what hands make of clay, `marks.js` what fingers leave on it,
  `rules.js` the measures from early to late, and `figure.js` puts it together, with seams rubbed over. Every creature is made this way, and so are the walls, the floors, the decor, the doors, the stairs, the furniture, the traps, the objects, the buildings and the props. `prop.js` measures the props in their own size and knows how a potter works: pots with grooves, glaze that stops short of the foot, coils, slabs, and leather with stitches. `test/props.test.js` keeps to it.
  Magic (`src/models/effects/magic.js`) never gets onto a shelf, so it is impossible clay: strands wound round a light, that glow and float, with no thumbprint in them. It keeps NetHack's colours.
  `wall.js` has the ways to build a wall, one for each part of the dungeon (loaves, scooped earth, field stones under turf, blind arches, coils, basalt, ribs), and `floor.js` those to lay a floor. Walls turn and join to whatever wall or door the
  player can see beside them, and run a little into it, so there is no seam; rock and squares nobody has seen look alike to them. Patterns that a hand pressed in are laid out in rows, and only what comes of itself, like moss, spreads in patches. `test/walls.test.js` keeps to all that, and `ornament.js` is the kit for decor.
  `way.js` has the doors, stairs and ladders. A frame is made as the walls of that place are, and its door is brown wood cut to the same arch; when it is shut the wood shows on top too, as that is all one sees of it in a side wall. NetHack does not say which way a doorway without a door goes, so it goes by the
  walls that have been seen beside it (`across` in `src/view/terrain.js`). Stairs down go through a hole in the floor tile into the slab, which `dig.js` digs deeper there, and stairs to another part of the dungeon have two posts with gold on them. `gallery.html?show=ways` has them all, and `test/ways.test.js` keeps to it.
  `fixture.js` has what stands in a room: fountains, altars, thrones, graves, sinks, trees, iron bars and drawbridges. Outline and colours say what a thing is and are the same everywhere, but it is built as the walls of its place are. Traps (`src/models/terrain/snares.js`) look the same in every place, so that they are known at once; contraptions stand still but for a twitch now and then, and only magic never rests. Pits, holes and trap doors go down through a real hole in the floor (`edgeOf` in `way.js`), and whoever or whatever is in a pit is at the bottom of it.
  Objects (`src/models/objects/`) are formed with `item.js`, and `bits.js` has the small parts they share with the traps. The outline says what kind of thing it is, and one feature which: orcs make dark notched blades with bone, elves pale ones with gold, dwarves broad ones with bronze. How finely a thing
  is made never says more than NetHack does: what looks alike until it is identified is one model, and what is told apart by its colour has that colour. `gallery.html?show=objects&only=blades` has those of one file, `?show=held` puts each in a hand, and `test/items.test.js` keeps to all that.
  `bodies/person.js` is the two-legged body: one trunk, and all that is worn is that trunk a little bigger, so it fits whoever wears it (`bodies/hats.js` has the hats,
  `hair.js` hair and beards, `held.js` what is in a hand, `kit.js` straps, bags and beads that go over armour). The other bodies are `beast.js` (four legs), `drake.js`, `serpent.js`, `lizard.js` and `bug.js`; `parts.js` has the horns, wings and eyes they share.
  Whoever fits none of them is in `creatures/blobs.js` or `oddities.js`.
- The hero grows with their level: one with `grows: true` has a shape for each of NetHack's nine rank titles (`gallery.html?show=ranks&hero=tourist`, and `?show=heroes&levels=1,30` for everyone). The director says `grow` when the level changes.
  A link does not hold the level, since NetHack's own last line does.
  A creature has to stay under 20,000 points, since it is sculpted while you play (`test/form.test.js`).
- `src/models/identity.js` says whose outline a creature has and the one thing that tells it from the rest of its family. No two may share both, and every monster has a model of its own.
  - `src/view/boulder.js` is how a boulder lies and turns over. Where nothing has been dug yet it shoves the clay up before it (`shoving` in `stir.js`, drawn by `slab.js`).
  - `src/view/stir.js` has how new squares come up out of the clay, and how banners, mushrooms and urns give when somebody passes or something explodes.
  - `src/view/rooms.js` tells shops, temples and throne rooms apart, once the player can, so that their walls get a trim (`src/models/decor/trims.js`).
  - Flames come in three takes (`flame.js`), swapped like an animator would. So does the water of a fountain (`src/models/bodies/spout.js`), in six, shown in order so that it runs.
- `src/view/slab.js` is the slab of clay that the level is dug into, on the sculptors' table (`src/view/table.js`). `src/view/dig.js` has the rules: where it
  is cut, how deep, and how high it may stand without hiding a floor. Clay that nobody has dug is as high everywhere, so nothing sinks to promise a way on
  or rises to take one back. Rock the hero has looked at beside a floor is a finished wall, with courses pressed into it and a rolled rim. Where a floor borders on squares nobody has
  looked at yet the clay is left raw, and its rim is still being pinched open like that of a pot, thumb press beside thumb press; a hidden passage looks like rock to the player, so it has a finished wall. `test/slab.test.js` keeps it so. The graphics card works out its shape, and only again where something changed.
- `src/view/grip.js` is how clay changes in the dungeon. That is the sculptor's imagination, so nobody is seen at it: the clay is dented, squeezed and smeared as if something held it that you can't see. Whoever comes into view is
  kneaded out of a lump, whoever dies and leaves nothing is pressed flat, and whoever turns into something else goes through one lump of clay, both bodies having the same one. If they grew up it is plain clay; if it was magic it
  comes loose from the floor, glows, and runs. `director.js` says which (`cause`), and a hero who is hallucinating sees no change at all, only something else. The game waits for none of it, and any key ends it. At the end the body has
  the very shape it shares with all others of its kind again: only a wound leaves a dent (`dented.js`). No more than six are gripped at once, and with reduced motion none. `test/grip.test.js` and `test/dying.test.js` keep to all that.
- `src/view/crew.js` lets a world grow on the clay nobody walks on, while the game is played. This is imagination, so no hand is seen (`test/crew.test.js`), but it is made as a potter makes it, in the stop motion the walls come up in: the ground of a building
  is scored and slipped, its foot is pinched up in three goes, drawn up too high each time and left to settle, and its roof is stuck on and worked in. A tree or a rock takes two pinches, the stone of a path is pushed in with a thumb, and what is small is rolled, drawn up or pressed flat, by what shape it is (`pinched`, `stuck`, `pushed` and `made` in `grip.js`). Whatever is joined on is scored crosswise first, and the seam of all but the buildings is rubbed away again.
  The ground gets its texture by hand, too, patch by patch, the nearest to the hero first (`src/view/scratches.js`): with the marks of whoever plays (`src/models/form/finish.js`), and here and there, where it was worked again, with what the place is like: tufts of grass cut with a needle, the marks of a pick, a cracked crust, rows of thumbs, sackcloth. `grain` in `slab.js` draws each stroke as far as it has come.
  It comes in two goes, so that exploring is rewarded and not disturbed. While the hero explores, what comes up goes by how much they found (`discover`): in a passage a small thing now and then (`isSmall`), softly, behind the wall as it opens, and with a room as many things as it is large (`first`).
  Only what is there to stay is ever put down, and the rest fills in with time (`work`).
  Both are the work of one pair of hands that nobody sees, and that are always somewhere (`src/view/making.js`), so it looks like somebody making something and not like things that turn up. Round a room the houses near it go up first, then the other large forms are blocked in on every side, and once the houses stand they go round again with the small things. In a passage they stay on the side they are on.
  While the hero stands still they finish one spot before they go on to the next one near it: its ground is worked, the largest thing is made, lesser ones are set against it, a path is laid from its door, and small things come last, one beside the other. Then they stand back for a moment. What is in the picture comes before what is not.
  `test/making.test.js` keeps to that, and `order()` in `test/browser-diorama.js` measures it: how far it is from one thing to the next, and how many large things came after the small ones round them.
  Where all that lies round a place has been explored it fills in more than twice as fast (`sooner`), so that no such place stays bare for long.

  Where four or more small things have come up within two squares of each other, and all round them is explored, they are pressed into one (`src/view/heaps.js`): they get soft, their clay is pushed together, and out of it comes a thing of middling size, a mound, a hollow, or a stretch of ground worked with another tool. Which of these goes by the place, so that no two stretches look alike. Only one heap at a time, with seconds between, and never during a fight. What is that large has no scoring: that is for large pieces and centerpieces. `gathering` in `diorama.js` finds the room, and what was pressed together is kept in `from` of the road it became, so that nothing comes up there again. The finished sculpture has the same mounds and hollows on its floors when they are seen from near by.

  Nothing on the clay is suddenly there or suddenly gone while it is in the picture. What stands where a passage is dug, and is small or of middling size, gets soft and is pushed along the way the hero is going (`src/view/plough.js`): it rolls before them as a lump, turning just as far as it goes, is pushed on if they dig on, leaves some of itself behind each time, and is pressed and smeared into the clay until it has its colour and its seam is rubbed away. What comes up swells out of the clay of the slab and only then takes its own colour, and what comes of a heap begins with as much clay as the heap had. What is large is pressed flat where it stands. `through()` in `test/browser-diorama.js` films a passage being dug through all that, and `pops()` counts whatever breaks this rule.
  Nothing that came up has to make way for anything later: small things keep off the clay that is kept for buildings and centerpieces, and seven steps away from where nobody has looked, so only about one in two hundred has to go because there was a passage after all. Buildings and centerpieces wait until what is round them has been explored, or until nobody would expect a way on there. The wider the bare clay round something is, the sooner it comes up (`bareAt`), and centerpieces come before houses. All that is large comes up one after another,
  for whoever stops to watch. None does during a fight. Whoever goes on misses nothing: by the time they are on the stairs all of it is there. With reduced motion the pieces are just there. Besides the strokes of the fingers that smeared the slab smooth, which go round whatever was dug (`handled` in `slab.js`), those are the only marks there are on it.
  - The map is the real slab, and there it is only being planned: nothing new comes up while it is open. `src/view/students.js` is the shadows of two students who work on it, as on the title. They sit across from each other, just outside of the picture, so all there is of them is what leans in over the ends of the slab. They are at work from the first moment the map is to be seen until the last, and never come or go. One of them carves, rubs a seam or shows where something could go, while the other one looks, or thinks with their chin in one hand or both, with folded arms, or bent low over the slab. How they think is as real people did it who were recorded (`scripts/shadow-motion.mjs`). They begin with something else each time, and keep still for half of the time.
  - Where the two of them sit is never in the picture, or their shadows would be nobody's. However the map is turned, moved or zoomed, the camera stays clear of the ends of the table (`hidden` in `src/view/cross.js`). To the Slab Rack it goes as on a film set: it looks up from the slab and on over the table, no wider than before, until all of the table is below the picture. Only then does it see the whole rack, and the table is not there any more, for it is behind the camera. The place of the slab that is on the table is empty on the rack. `test/browser-seats.js` goes through all of that in the browser and counts the moments in which a seat is to be seen.
  - The tools on that table (`leftAt` in `src/view/table.js`) are somewhere else after every room or so that is found, as if somebody had been at it in between. Whoever finds nothing sees no change.
  - There is one sculptor, always the same, and every hero is made in a style of their own, which goes for all of that game's miniature. `src/view/sculptor.js` has the thirteen of them: what the clay is worked with and how its surface is left.
    `gallery.html?show=surfaces&by=all` shows them side by side, and `?show=tools` the peel and the tweezers.
  - `src/view/diorama.js` has the rules: what is built in each part of the dungeon, where, and what comes next. One home becomes a hamlet, a village, a town and a city, or whatever a level's own
    creatures have instead, with wild land round it. What belongs where is settled by the game's number before anybody has been there, and exploring only shows it. The ground rises and dips, and `finish()` fills in what is left for the finished sculpture, so that no slab has bare clay. Clay left over between floors gets a texture up to its rim, and small things all over it.
    How much of it has come up goes by how much of the land round it has been explored (`sharesOf`): each piece asks for a share of its own, and round the way the hero walked there is more of it (`nearer`). Clay nobody can get into has the share of what lies round it, so there it spreads out from where the player has been, and has all of it once it has been gone round. So bare clay
    says that something near it is still to be explored, and who explores all of a level sees all that belongs there. `test/diorama.test.js` keeps it so.
  - `src/view/unseen.js` works out, from what the player has seen and nothing else, which clay may still hide a room or a passage. That goes as in Minesweeper: no building stands on clay until it and the eight squares round it are known to be safe, or as good as (`safeOf` in `diorama.js`): so many steps from every place where nobody has looked that hardly any way on goes there. On 84 levels the game made such a spot was needed about once in fifty times, and fewer than one building in a hundred has to go again. Without that the widest clay stayed bare until nine tenths of a level were explored. The ground may be worked sooner, and tiny things may stand along the edge of what was found, but neither next to where nobody has looked yet. What looks finished is
    built on even if there is a secret room under it, so nothing gives one away. A boulder stuck in a corner, or in the last passage there is, may keep somebody from ever seeing all of a level. So what is left over behind it counts as looked at (`leftOf`) as soon as the hero has gone away from it, but a gap that may be a way on does not. `test/unseen.test.js` explores real levels to see how often it is wrong. When it is, the piece is pressed back into the clay, its scar is smoothed, and it comes up again somewhere else.
  - It must never be in the way of the game: it covers no floor, holds up no key, and makes no sound.
  - With every great deed of the game (the eight in `src/game/feats.js`) the class of the hero takes over another eighth of every level, from its city outwards, until there is nothing left that is not theirs: a Tourist leaves a small New York with cabs and a casino behind, even in Gehennom.
    `src/view/claim.js` says which places those are, by the game's number, the level and how many deeds there were, so whoever opens a link sees what the player saw. Where things stand and how much room they have never changes, and what is kept with the game does not either. `src/view/holds.js` has what each of the thirteen classes builds:
    a building for each rank a place can have, and what grows and lies about in their land. The models are in `src/models/scenery/`, a file for each class, made with `src/models/form/village.js`: `gallery.html?show=holds&who=tourist`. What is in the picture when the deed is done is squeezed down and comes up as theirs, one after another;
    the rest is theirs at once. `test/claim.test.js` keeps to all that, and to the sizes in `holds.js`: whoever changes a model there has to change its size too.
  - `src/view/garnish.js` puts the same world on the small slabs of the map: lumps on the rack, the real pieces on the slab that is open.
  - What is built on each level is kept with the game (`src/game/atlas.js`). The pieces are in `src/models/scenery/`: `gallery.html?show=scenery` has them one by one, and `gallery.html?show=lots&kind=mines` whole, as they stand in one place and in its colour (`&wild=1`: what lies about there).
    `src/models/form/house.js` is the kit for them: walls laid in rows, doors, windows and roofs. In a piece with `tint: true` only the first `put` takes the colour of the level, and leaves need `own: true` so that the diorama can dye them. `test/buildings.test.js` keeps to all that. `test/browser-diorama.js` shows them on a level, and the making of one, pose by pose.
- NetHack draws the hero over whatever is on their square, so the engine also says what it remembers there (`clay_feet` in `winshim.c`).
  `src/view/terrain.js` nudges it aside, and `src/view/inspect.js` has the poses for looking it over: one for each class of thing, never for
  what a thing really is, and quite still between one gesture and the next.
- `src/view/pocket.js` is how the hero picks things up: down, a hand on it, a look at it, and into the pocket. The engine says what is taken off the floor
  (`clay_pickup` in `winshim.c`), `take` in `actors.js` acts it out, and nothing waits for it: whoever walks off has it in their pocket at once.
- `src/view/gaits.js` is how everybody gets from one square to the next, pose by pose: a hero walks with a bounce, heavy landing and swinging arms, a dog bounds, a rat scurries, a snake winds, a pudding runs out flat and heaps itself up again. `gaitFor` picks it by
  what NetHack says of a creature and by the body it has. A step is three poses and a landing; what the clay does after that is cut short by the next step, so nobody waits for it. The hero earns their walk: a plain hop at first, legs and weight at level 10, arms at 20 and the whole of it at 30 (`learnt`). `src/view/limber.js` bends the clay for it, point by point: only people have joints in
  their legs, so everybody else's legs, wings, coils and hems are bent there, on a copy, and given back as they were made. With reduced motion it is left out. `test/browser-gaits.js` lays the poses side by side: `await m.rows(['hero', 'jackal', 'cobra'])`.
- `src/view/moves.js` holds the attack poses, picked by how NetHack says a creature fights (bite, claw, sting, engulf...).
  Bodies have joints (`F.part` in `src/models/bodies/tools.js`) for the arms, head or tail to turn on. A trap brings its own
  `move`. `src/view/liquid.js` makes lava and water flow, and `src/view/heat.js` is the shimmer over lava.
- `src/models/` holds the clay. `bodies/` has shared body plans (two legs, four legs, scales, bugs) and the sculpting
  bench; `effects/` has beams, blasts and clouds. Carving happens in workers (`sculptor.js`); `shelf.js` keeps finished models. The title's are begun before the game has even been fetched: `src/start.js` is the first thing that runs, and `early.js` hires the workers for it. Until all of the title is there, and not a piece sooner, one sees a table of the class by lamplight, where a lump of clay is made into one of a dozen of the title's creatures, another one every time (`src/ui/kneading.js`), as far as the title has got. Then the lights come up on the title, where that dragon stands on top of the rack. The table with the lump is put into `index.html` itself (`server/ahead.js`), so it is there before anything else.
  A finished model is thinned out (`form/thin.js`): points that nobody can tell from their neighbours go, and a tile, a creature or a building gets lists of fewer triangles for when it is far off, which `terrain.js` picks by how many
  dots there are to a square. `test/browser-thin.js` compares all of them with how they were sculpted. The site keeps what was sculpted in the browser for the next visit (`larder.js`), for as long as the build stays the same.
  What somebody waits for is made before what is only made ahead of time.
- `src/models/bodies/outfit.js` dresses the hero: worn things change the options of the two-legged body, so they fit everyone who
  has one. Where nothing is worn heroes keep their own clothes, except what they really start with and can take off (`real` in
  `heroes.js`), and what NetHack starts them in looks as their sculptor made it (`cloak`, `helm` and `shirt` there). Amulets and rings show in the bag only. `gallery.html?show=outfits` and `?show=worn&hero=knight` show it all.
  Nothing may poke through: `test/gear.test.js` looks at every hero in 40 outfits from all round, and `test/held.test.js` tries every weapon and shield. `test/covers.test.js` does it for what somebody comes with: no face through a mask, no cheek through a hood, no ear through a brim, no hair through a helmet or a high collar.

## Adding a model

Add one file. Nothing else needs to change.

```js
// src/models/creatures/cockatrice.js
export default { name: 'cockatrice', make: ({ THREE, sd, op, piece, eye }) => {
  const g = new THREE.Group();
  g.add(piece(sd.ellipsoid(0, 0.25, 0, 0.2, 0.25, 0.2), [-0.25, 0, -0.25, 0.25, 0.55, 0.25], 0xf3cd4b, { detail: 40 }));
  return g;
} };
```

It faces +z, stands on y = 0 and fits one square. `name` can be a list, and must match NetHack's name (`npm test` checks).
Every monster has one now; a monster
new to NetHack would be its letter with googly eyes until someone sculpts it. `objects/` match by `name` or by class (`cls`),
and `terrain/` by NetHack's symbol names (`sym`). An object that lies flat with its point at +z says `flat: true`, and
`yaw` if it is turned, so the sack can hang it straight. `props/` holds the sack itself and the loose parts of the map.

Things that look alike until they are identified must share one model, or the clay would give the secret away. A test
checks this too.

## Shared dungeons

Chats do not run a page, they only read its head, so the words and the picture of a card have to come from a server. `server/share.js` is that
part. It takes a web `Request` and gives a `Response`, and needs no database and no packages.

The picture is of the real sculpture. No server can draw that, so `Share` has the player's own browser do it (`photo()` in `src/view/sculpture/view.js`): on the left the hero as they were, over a slab with how far they got
(`portrait.js`), and on the right the whole diorama. It is sent along when the link is made, and `server/shelf.js` keeps it in a folder (`SHARED`). Anybody can send one, so it has to be a JPEG of the right size for a link that can be
read, the first one for a link stays, each sender may only send so many in an hour, and the oldest go when there is no more room (1 GB).

A link without such a picture, because it is from before there were any, or the sending failed, or the folder is gone, has a card that the server lays together in plain JavaScript from
pictures of the real clay in `server/art`: the building of each class at every stage, the prizes, the heroes, and all that can be slain.

- `npm start` runs it with the built site on plain Node, which is how it is [hosted](#hosting). `PORT` says where (8080). Set `SITE` (`https://example.com`) if a proxy in front hides the real address.
- `npm run dev` and `npm run preview` answer the same links.
- Some hosts serve files and also run functions: send `/trophies` and `/trophies.jpg` to `share()` and leave the rest to them.
- On a host that only serves files, a shared dungeon still opens if `/trophies` gives `trophies.html`, but every link has the same plain card.

A link to the game itself shows `public/title.jpg`: the rack of the title, with the heroes together under the name as for a class photograph. `node scripts/card-art.mjs` prints the address that makes it again (`scripts/title-art.js`), after a hero or the title has changed. Another address it prints makes the pictures of the lump that becomes a dragon, a newt and ten others (`scripts/first-clay.js`): `src/ui/first.webp` and the sheets in `src/ui/kneading/`. Any creature can be added to its list: it is roughed out of the lump by itself (`scripts/roughed.js`).

After changing how a hero, a creature or the building of a class looks, `node scripts/card-art.mjs` makes the pictures again: open the address it prints and wait a few minutes. `?only=halls` there makes only some of them, `?only=heroes,statues` those that show a hero or a creature, and `?only=halls&who=wizard,knight` only those of some classes. There are pictures of each hero early, midway and late, and a card takes the one for the level they got to.

## Checking a change

`npm test` plays real games in Node. More tools go further:

- `node scripts/play-every-role.mjs [turns]` has a simple explorer play every role, race and gender.
- `node test/tour.mjs [moves] [role ...]` takes a strong hero to every special level, from the Oracle to the Astral Plane,
  and `node test/ascend.mjs` wins the game.
- `node test/everything.mjs` makes one of every object, creature, trap and fixture in the engine and says which reach the screen.
- `node test/commands.mjs` runs every command NetHack has and says what came of each.
- `test/browser-debug.js` starts a wizard-mode game in the page, to wish for things and visit any level:
  `const d = await import('/test/browser-debug.js'); await d.start({ role: 'Wizard' })`. These games are never saved.
- `npm run debug` starts a dev server with a debug mode: `/debug` on the message tablet gives every spell, no death, no weight, a plan of what is unexplored, and a test place with all the gear and every creature. It is in no other build and its games never count: see [debug/README.md](debug/README.md).
- `test/browser-perf.js` says how long every frame takes, in play, on the stairs, at the end of a game and on the title, and what made a slow one slow. `test/browser-same.js` says how far two pictures of the same moment are apart.
- `test/browser-underfoot.js` shows the hero looking over one of everything: `await u.start(); await u.sheet()`.
- `test/browser-pocket.js` shows the hero picking things up, pose by pose: `await p.start(); await p.sheet(['apple'], ['long sword', 'gold piece'])`.
- `test/browser-box.js` opens containers in one: `await b.chest()`, `await b.chest('ice box')` or `await b.sack()`, with things in them.
- `test/browser-pile.js` does so for piles, shops and things to read: `await p.pile(['3 potions of healing', 'chest'])`, `await p.shop()`, `await p.grave()`, `await p.dust('Elbereth')`.
- `test/browser-belt.js` opens the belt in one: `await b.start(); await b.get('9 darts')`, then `b.click('quiver', 'l')`, or `b.fake(14)` to see a full belt.
- `test/browser-work.js` lays the icons on the bar over the page: `await w.icons('bag', [[{ stage: 3 }], [{ stage: 3 }, true]])` in the states you name, and `poses()` as they change from one to another.
- `test/browser-spells.js` opens the spell book in one: `await s.start(); await s.learn('fireball', 'sleep')`, or `s.fake(41)` to see a full book.
- `test/browser-death.js` has the hero die, and `film()` lays a row of small pictures of it over the page. `test/browser-ways.js` starts a game that asks for a direction.
- `test/browser-ending.js` ends such a game: `await h.start(); await h.tour('2', '3'); await h.quit()`, or `await h.shown('died', { xl: 4 })`, `'escaped'` or `'ascended'` for an ending with everything in it. The peel, the tweezers and the hook by themselves are in `gallery.html?show=tools`.

After changing anything in `engine/`, run `./engine-build.sh`, then `scripts/make-patch.sh` to refresh `clayhack.patch`.

## Updating NetHack

1. Replace `engine/` with the new release's source.
2. `patch -p1 < clayhack.patch`, and fix anything that no longer fits.
3. `npm run engine -- --clean` (needs Emscripten: `brew install emscripten`). This also regenerates the names in
   `src/data/tables.json`.
4. `npm test`. It checks the callbacks, that fight events match NetHack's messages, saving, and model names. Update the
   version in `test/engine.test.js`. It also carries on with a game kept by an earlier build (`test/old-game.json`). If that
   fails, the update would strand every game in progress, so find a way to read the old ones before it goes out.

## What we change in NetHack

One game rule, the ghosts, and nothing else about how it plays. [clayhack.patch](clayhack.patch) has it all:

- `src/bones.c`: whoever dies is a ghost early in the next dungeon. NetHack leaves bones on some levels only, never on the first three, and a later game finds one in three of them. So every hero who dies also leaves a small file,
  `ghost0.<depth>`, with themselves and their things in it. The depth is where they fell, or the second or third level if that was deeper. The next hero meets them on the first new level that is as deep as that, whichever way they went.
  Then the file is gone, so nobody is met twice, and whoever is not met waits on. NetHack's bones still come with the same dice, but without that hero and their things, which would be there twice. The ghosts come after a level is made and
  do not touch its dice, so shared links are as they were. With the switch for ghosts off in the settings all of it is as in NetHack (`clay_ghosts_on`). Four functions in `save.c` and `restore.c` are no longer private for it, and
  `files.c`, `mklev.c` and `end.c` call it. `test/ghost.test.js` keeps to all that.
- `include/clayevent.h`, and calls in `display.c`, `uhitm.c`, `mhitu.c`, `mhitm.c` and `mon.c`: say which creature is
  drawn, attacks or dies. A creature the hero cannot perceive is reported as 0. One in `pickup.c` says what the hero takes off the floor. Those in `dothrow.c`, `mthrowu.c`,
  `potion.c` and `uhitm.c` say who lets go of something, whom it hits, and whether it breaks, as far as the hero can see it.
- `include/sndprocs.h` and `src/sounds.c`: a sound library that passes NetHack's sounds and tunes to the page.
- `win/shim/winshim.c`: send those events, what the hero wears and wields, what could be fired or thrown, the trap, furniture or water under the hero, what lies under them and every other creature, which level
  they are on and the style of its walls, and which status fields are switched on, let callbacks answer at once, take a count for part of a stack, choose whether the right mouse
  button looks or lists what can be done (NetHack's own `#therecmdmenu`), copy the game as it goes so it can be recovered,
  and report crashes.
- `src/mklev.c`, `src/makemon.c`, `src/mkobj.c` and `src/artifact.c`: a new level is seeded by the number of the game and its place in the dungeon, and what else it depends on (the hero's experience,
  alignment and luck, which artifacts exist, which creatures are gone) is told to the page, so that it can be made again for a shared link. `clay_arrive()` and `clay_build()` in `winshim.c` do that.
- `sys/libnh/libnhmain.c`: messages go to the message window; expose the input state, and whether the game is over; seed from real randomness (the
  clock alone gave every game begun in the same second the same dungeon).
- `src/end.c`: a hero who dies in a normal game may go on in explore mode, which was only offered to those who had begun in it. `sys/libnh/libnhmain.c` does not ask whether to keep the save file of such a game, as the page keeps it.
- `src/dungeon.c`: the list of levels shown at the end says which level each line is about, as the `#overview` menu does.
- `src/mail.c`: a browser has no mailbox, so the mail daemon brings NetHack's own joke letters now and then, as it does
  under MS-DOS. The `mail` option turns it off.
- `include/config.h`: `SAVECONFIG`, so that there is `#saveoptions`. What it writes about one game only (role, race, pet and the like) `src/engine/host.js` leaves out.
- `sys/unix/hints/include/cross-pre2.501`: memory sizes, web worker support, the mail daemon and the `showscore` option.

## Before putting it online

NetHack's licence needs the source, with these changes, to be public. The About page links to `SOURCE_URL` in
`src/source.js`; if you host your own version, point it at your source. Push what you are about to host, then use
`npm run release`, which will not build without that link.

## Hosting

The site is one service on [Railway](https://railway.com), at `clayhack.melton.io`. `Dockerfile` builds it with `npm run release`, and
`server/serve.js` sends the game and makes the cards for shared dungeons, so the two always come from the same commit.
**Whatever is pushed to `main` goes live.** To try the same thing here:

```bash
docker build -t clayhack . && docker run --rm -p 8080:8080 clayhack
```

The service needs these settings, which are kept in Railway:

- `SITE` is `https://clayhack.melton.io`. The pictures of shared links are looked for there. The home page has that address in its head too (`index.html`), for its own picture.
- `SHARED` is the folder for the pictures of shared dungeons, on a volume, so that they outlive a deploy. Railway gives a volume to root, so `RAILWAY_RUN_UID` has to be `0`.
- The health check is `/`.
- Sleeping is off, since the first visitor to a sleeping service can get an error, and a chat only asks for a card once.
- The CDN is on. It keeps the built files and the cards. The page of a shared dungeon is `no-cache`, so that is always made afresh.

`npm run release` also puts a Brotli copy of the game beside it (`scripts/compress.mjs`), a quarter of the size, for browsers that can read it.
Shared links hold the address they were made at, and saved games stay in the browser under it, so moving the site strands both.

## Licence

The NetHack General Public License. See [LICENSE.md](LICENSE.md).
