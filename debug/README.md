# Debug mode

For trying ClayHack out while working on it. It is only in debug builds:

```bash
npm run debug          # a dev server; the first time it also builds the engine, which takes about a minute
```

`npm run debug:build` makes a built copy of the same in `dist-debug/`. Both need Emscripten (`brew install emscripten`).

Start or take up any game, then type these on the message tablet:

| Command | What it does |
|---|---|
| `/debug` | Switches the mode on, and off again |
| `/exit` | Walks to the way down. Any key, click or turn of the wheel stops it |
| `/entrance` | Walks to the way up |
| `/testroom` | To the test place: all the gear there is, by type, and the artifacts |
| `/creatures` | To its other floors: every creature there is, by type. The stairs at the bottom of the hallway lead to the last of them |
| `/back` | Back to where you came from |

All but the first are only there while the mode is on. While it is:

- You know every spell, none fails, and power is always full. You do not go hungry.
- You cannot die. Whatever would have killed you says so, and you are well again.
- You can carry anything. What comes after the letters have run out is under `#`, as NetHack does it.
- What you have not seen lies on top of the clay as a plan, with the letters NetHack uses. The game does not count any of it as
  seen, so exploring, the decor and the map go on as they would.
- On the way to the exit, what is hidden is found, locks open and boulders go. Where nothing leads there on foot (water, say), you are simply put there.
- In the test place everybody stands still and is at peace until you attack them, and then only the one you attacked minds. It is made
  afresh each time you come. Your pet waits for you where you left. What happens there does not count for your god, your quest or what is extinct.

## What stays when it is off

The rules are as they were at once: you can die, your spells and power are what they were, and what you carry has its weight. Spells you
learned yourself from a book stay. So does everything else that happened: what you picked up, your level and experience, what you dug,
opened or killed, and where you are. If you switch it off in the test place, you are brought back first.

## A debug game never counts

The moment you type `/debug`, your real game is kept as it is, and from then on nothing of this one is: no save, no score, no ghost, no
fired sculpture to share, no progress. Switching the mode off does not change that, and a sign at the top says so. Resume on the title
takes you back to the moment before you typed `/debug`. Ghosts that were waiting for your next hero still are. At the end of a debug game you still see what was made
of it, and then it is gone. Whatever is added that outlives a game has to ask for `playing.playmode !== 'debug'` first, as `main.js` does.

## How it stays out of the game that ships

- Everything is in this folder. `vite.config.js` loads `plugin.js` only for `--mode debug`; no setting of the environment can do that.
- The engine is another one. `engine/build.sh` copies `engine/` of the repository, puts the calls in `engine/hooks.mjs` and the code in
  `engine/claydebug.c` into the copy, and builds it into `wasm/`, which git ignores. `src/engine/wasm` is never touched.
- `.dockerignore` leaves this folder out, so the machine that builds the live site does not even have it.
- `test/debug.test.js` makes a production build and looks through every file of it, the engine included. If `engine/` changes where a
  hook goes, the same test says which one.

## What is where

- `engine/claydebug.c`: the powers, the test place, and telling the page what the level is really like
- `host.js`, `worker.js`: between that and the page
- `index.js`: the commands, walking by itself, and keeping a debug game from counting
- `walk.js` finds the way, `chart.js` draws the plan

What the page asks for is only noted while NetHack waits for a key, and done once it goes on. Nothing in `claydebug.c` that can write or
draw may be called straight from the page: Asyncify does not survive it.
