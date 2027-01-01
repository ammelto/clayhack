If you're an agent, start with AGENTS.md. The post below is written by a human, for other humans.

# ClayHack

The other day on HN I saw the [claymation](https://news.ycombinator.com/item?id=51090336) library and new [NetHack](https://news.ycombinator.com/item?id=51084462) were on the front page at the same time, I figured "huh why not try and combine these" as a fun combination of the two.

Yes, this is entirely vibecoded. It's not meant to be a serious game as much as it is my own personal way of wanting to enjoy nethack. I never played it as a kid, but I've heard about it and given how spoiled I've become with modern game graphics and controls I figured this would be a fun way for me, personally, to enjoy nethack for the first time.

[Give it a try here](https://clayhack.melton.io)

[![The title screen: the name of the game and all thirteen heroes on a little shelf made of matchsticks](docs/title.jpg)](https://clayhack.melton.io)

I tried my best to keep all the original nethack mechanics in the game, with just tweaks on UX. I use WASD controls along with some helpers for firing and spellcasting, definitely makes ranger and wizard way more fun to play.

<p>
  <img src="docs/belt.gif" width="49%" alt="A ranger picks arrows from a belt and shoots at an orc">
  <img src="docs/spell-book.gif" width="49%" alt="A wizard picks fireball from a spell book and casts it at some orcs">
</p>

Mechanically, tons of things got cut from the final game that didn't work like first person mode. The controls were jank and I couldn't maintain two different ways of play.

![First person mode, walking nose first into a wall](docs/first-person.gif)

When working with agents on a project like this, I find they often add too much. Most of my work on this has been an exercise of taking away than adding.

In a way, it's a little like clay. You're given a block of material and your job is to remove stuff until the piece emerges from the clay. Whereas normally when writing code, it's a more additive process more akin to painting.

I had a lot of fun playing with the animations and trying to mirror actual sculpting techniques in the game, but agents are always eager to do so much it was hard to not make it feel noisy.

![Giant striped arms putting up mushroom houses among trees, rocks, paths and fences](docs/noisy-decor.gif)

Another thing that's immediately obvious when having AI help with art direction is it's a struggle to maintain consistency on the little things. Character sizes, sculpting styles, animations, magical effects, etc are all made in context isolated conversation threads with very little to provide actual direction to all of these assets. AI is great at raw production, but I can tell something is "missing" in terms of art and I think that's akin to a consistent vision for the concept.

The hands were very hard to get right, so I ended up removing them in the final game and having implied shadows of work instead

![Tweezers set the hero down on the stairs as a miniature, and throw a long shadow over the floor](docs/miniature.jpg)

I'm not an artist, I'm a programmer. But I do respect artists quite a lot, it's hard to get right. I'm also not a purist when it comes to usage of AI in art.

![A row of heroes and monsters that do not match: some finely sculpted, some with googly eyes, and a giant no taller than the heroes](docs/mismatched.gif)

I do think that someone with actual sculpting skills who has been working with the material for years would have a way better intuition on how to make this work. It's a confusing time for everyone right now on where the lines are and I do find myself more and more in the camp of wanting art to come from people and not agents. But that comes more from a place of aptitude than a purely moralistic argument against AI agents. I kept going back and forth on what the style of this should be, but eventually landed on miniatures.

<p>
  <img src="docs/old-titles.gif" width="49%" alt="The title screen, from the first version to now">
  <img src="docs/old-dungeons.gif" width="49%" alt="The dungeon, from the first version to now">
</p>

I find this in my own work often where I give a ton of feedback and revisions to work in domains where I'm knowledgeable but often don't have as many revisions in areas I'm not. I take that more as a clue that I don't know when the agent needs correcting and just accept what it gives me rather than a signal it's better in that domain than mine. I see this in my conversations with the bot and how I talk to it. My feedback on technical corrections are specific, whereas the art is more vibe-based and agreeable to the model. It does make me wish more artists would engage with these tools as even knowing and experiencing the techniques yourself makes you a better director for these bots.

I did decide to take some creative liberties with the nethack "tower" and rethink them as slabs for a diorama

![A finished dungeon as a clay diorama on a workbench](docs/diorama.gif)

Appreciate the read, hope you enjoy this a little bit.
Also shoutout to Claymation for putting this in the showcase :)

## Licence

The NetHack General Public License. See [LICENSE.md](LICENSE.md).
