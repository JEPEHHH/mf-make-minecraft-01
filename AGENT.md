# Sandcipher: build notes for the agent

You are building an entry for make.fun's Make Minecraft bounty. Everything is written here in
Indonesian casual with English technical terms, because that is how the person you work for talks.
Read this page first, then build.

## The submission, in one page

- The deliverable is a voxel sandbox game, static files under `game/`, opened with `game/index.html`
  in desktop Chrome, played with mouse and keyboard, and it never asks the network for anything.
- The twist: every block you place is a glyph in a column that reads upwards, and any full run of
  eight glyphs is a spell. You mine glyphs, spell words, and the rune gate in the middle of the
  map only opens for a column whose top ground glyph is still standing.
- The world is ten columns, each one a drilled shaft of its own block kinds, with chasms between
  them you cannot cross: the only way down another column is a glyph hello, a keystone you place
  and hop into. Each column ends in a sealed alcove holding a Cipher Shard.
- The loop: dig, spell, cross, repeat, bring ten shards home and you wind the Cipher Ring. The
  counter your world runs against is daybreak: every dusk it grinds one glyph off every column's
  top ground layer and leaves a scar behind, and when a column is scarred to its floor you lose.
- Do not run the game's own loop while you are writing it. Write it, then play it in a browser and
  take screenshots from the game itself.

## Files, one clear job each

| file | job |
| --- | --- |
| `game/index.html` | the page, the canvas and the whole stylesheet |
| `game/src/config.js` | sizes, palettes, block table, spell table, tuning numbers |
| `game/src/rng.js` | seeded random and the integer hash |
| `game/src/world.js` | column world, ground cap, sky, the dusk grind, light on top |
| `game/src/spells.js` | run matching, the eight spells, the pressing cast |
| `game/src/player.js` | the walker: gravity, step, cross, mine, place, falling |
| `game/src/goals.js` | shard pockets, the rune gate and the win |
| `game/src/camera.js` | follow camera and world to screen picking |
| `game/src/audio.js` | the small synthesised sound kit |
| `game/src/paint.js` | backdrop, light map, blocks and glyph tiles |
| `game/src/hud.js` | score, dusk meter, runes, the sealed column notice |
| `game/src/screens.js` | title, pause, win and lost cards and the shot poses |
| `game/src/main.js` | boot, input, the fixed step loop, `?shot=` staging |

Everything under `game/vendor/` or named `*.min.js` is left out of the dossier text, so keep the
source small and named after what it does: the judge reads file names and declarations.

## Rules that bite

- `game/index.html` must open and play with no network request; every script is a relative ES module
  import and every sound is generated.
- Blocks you place are only legal on a lit top cell, and a placed block whose cell goes dark mid-air
  falls; a block you put on the head of the walker is carried, not fallen.
- A column is sealed when its top ground glyph sits under a placed tile at the ceiling; nothing may be
  dug above it. Clear the room above first or you seal the column with its shard still inside.
- The rune gate needs the top ground glyph of the hero column to still be bare; placing anything on it
  closes the gate again.
- No Minecraft names anywhere: the axe is a pick-hammer, the blocks are the Spire's own.

## Screenshots

Three or four JPEGs into `screenshots/`, the first by name is the cover and is the one the judge
sees biggest. Stage them with `?shot=` (`title`, `play`, `spell`, `gate`, `lost`) at seed 31: the
cover shows the world and the HUD, then the spell press, the gate and the lost card.
