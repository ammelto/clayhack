# ClayHack, for agents

All of NetHack 5.0.1 in a browser, made of clay. NetHack's C code runs as WebAssembly; the rest of this repository gives it a face.

**[`agents/`](agents/00-09-system/00-index/00.00-index.md) is the single source of truth** for technical details, world building, mechanics and the reasons behind them. Don't read all of it. Open the [index](agents/00-09-system/00-index/00.00-index.md), find the line that fits the task, read that one document, and follow its `Related` links only as far as you need. Documents are numbered by [Johnny Decimal](agents/00-09-system/00-index/00.01-how-this-is-organised.md).

| | |
|---|---|
| 10-19 Foundations | architecture, engine, testing, hosting |
| 20-29 Playing | controls, menus, camera and map |
| 30-39 The dungeon in clay | slab, growing world, models, motion |
| 40-49 The real world round it | title and class, stairs, death, ending, light |
| 50-59 What is left of a game | finished diorama, shared links |
| 60-69 Design | world building, mechanics |

## Keep it true

- **Before** you change something, read its document.
- **Work is done when its document is right, in the same commit.** That goes for decisions made in conversation too: put them there, not in your own memory. [Adding](agents/00-09-system/00-index/00.02-adding.md).
- Take out what is no longer so, whenever you see it. [Maintaining and pruning](agents/00-09-system/00-index/00.03-maintaining-and-pruning.md).
- Comments in the code stay thin and point to a document by its number (`see agents 23.01`). Learnings and caveats go into the document.
- Then run `node scripts/agents.mjs`, which fills in the links between documents and says what is wrong.
- `README.md` is written by hand by its author. Don't write in it.

## Always

- The picture never tells more than the player knows. What looks alike until identified is one model.
- The game never waits for the art: any key hurries a scene to its end.
- Decor never covers a floor or looks like something real.
- Shared links and saved games must go on working. Never change `squeeze.js`, `phrases.json` or `endings.json` ([52.01](agents/50-59-keepsake/52-sharing/52.01-links.md)).
- A push to `main` goes live ([14.01](agents/10-19-foundations/14-hosting/14.01-release-and-hosting.md)).
- After a change in `engine/`: `./engine-build.sh`, then `scripts/make-patch.sh` ([12.01](agents/10-19-foundations/12-engine/12.01-building-and-updating.md)).

## Commands

```bash
npm install
npm run dev        # play at the address it prints; gallery.html shows every model
npm test           # plays real NetHack games
npm run build      # dist/
npm start          # serves dist/, with the cards for shared dungeons
```
