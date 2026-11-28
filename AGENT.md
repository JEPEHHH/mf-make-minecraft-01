# Sandcipher: build notes for the agent

You are building an entry for make.fun's Make Minecraft bounty. Written in Indonesian casual with the
English technical terms left alone, because that is how the person you work for talks. Read it first.

## The game, in one page

Sandcipher is a glyph sandbox in a sealed spire. Ten pillars stand on a cracked bed, each a stepped
tower of its own block kind and each holding one oneicle. Blocks you place are glyphs, they take hold
only in the light of the sky, and the column of glyphs you write down your rune reads a spell two glyphs
at a time.

The twist: **you only ever get something out of a pillar top, and the dusk always takes the top.**
Right click spirals one block off a pillar's head and sends it into the runebook; read the head instead
when the spiral hits a glyph. The sun pays you for that body only: the gate in the hero pillar stands
open only while the pillar above you is still cut back to its head, so the moment you build on top of
your own head, or leave a pile over it, the gate shuts and every oneicle you carry has no way home.

The duel is with the clock: the dusk bites two heads every few seconds, a pile of scarred columns is a
free oneicle behind it, and a column dug past its scar falls into the void for good.

## Files, one clear job each

| file | job |
| --- | --- |
| `game/index.html` | the page, the canvas and the stylesheet |
| `game/src/config.js` | sizes, palettes, block table, spell table, clock tuning |
| `game/src/rng.js` | seeded random and the integer hash |
| `game/src/world.js` | pillars, ground cap, sky stacks, the dusk bite and the fall |
| `game/src/spells.js` | run matching, the eight spells, the press |
| `game/src/player.js` | the walker: step, carry, fall, leap |
| `game/src/goals.js` | the gate and the oneicles home |
| `game/src/camera.js` | stage points to cells and back |
| `game/src/lightmap.js` | the light ladder baked per frame |
| `game/src/paint.js` | sky, tiles, walker, aim, embers |
| `game/src/hud.js` | counters, clock, help lines |
| `game/src/runebook.js` | the rune column and the pair spelled out |
| `game/src/screens.js` | title, pause, win and lost cards, the shot takes |
| `game/src/main.js` | boot, input, fixed step loop, `?shot=` staging |

`game/vendor/` and `*.min.js` never show in the dossier text, so keep the source named after what it
does: the judge reads file names and declarations.

## Rules that bite

- A glyph takes hold in the light only, and a placed glyph whose cell goes dark mid-air falls.
- A picked oneicle leaves a hole and the walker drops on it; the gate pays only for a body, never for a
  oneicle resting on the ground.
- The gate cell sits in the hero head: placing over your own head shuts your only way home.
- The dusk only ever gives what stands over a grave, so a pillar is never stripped for free.

## Screenshots

Three JPEGs into `screenshots/`, the first by name is the cover and the one the judge sees biggest.
Stage them with `?shot=` (`title`, `play`, `spell`, `gate`, `lost`) at seed 31.
