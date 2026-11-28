# Sandcipher

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/JEPEHHH/mf-make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/JEPEHHH/mf-make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

Sandcipher is a glyph sandbox inside a sealed spire, played with a mouse and keyboard in desktop Chrome.
Ten pillars stand on a cracked bed, each topped by a single oneicle. The blocks you place are glyphs: a
glyph holds only where the sky can see it, and the glyphs in your runebook spell eight words. Carry every
oneicle home through the gate in your own pillar.

## The twist

A pillar only ever gives from its top, and the dusk never stops taking tops.

Right click spirals one block off a pillar's head into your hands. If the spiral meets a glyph, the head
must be read first, and that glyph becomes a rune in the book. Every block won this way was a top: a body
the sun will pay for.

Your gate opens only while the air above your own pillar's head is clear. Place a block on yourself, or
leave a pile over the doorway, and the gate shuts, so whatever you carry has no way home. A oneicle left
lying on the ground is worth nothing.

The second opponent is the clock. Every dusk bites the highest block off two more pillars. A scarred
column hides a free oneicle behind it, but a column dug past its scar falls into the void for good.

## Play

    node serve.ts

This serves `game/` at http://localhost:8080 for desktop Chrome. Left click reads a glyph or mines a
block; right click spirals a block off a head; SPACE forges the word at the head of the runebook and
leaps a chasm; A and D step; P pauses.

Staged takes for screenshots: `/?shot=title`, `/?shot=play`, `/?shot=spell`, `/?shot=gate`,
`/?shot=lost` (append `&seed=31`).

## Hand in

    rm -rf out && MAKEFUN_OUTPUT_DIR=out node main.ts

This copies `game/` and `screenshots/` into the output folder and writes `dossier.json` beside them using
`vendor/makefun-game.ts`, which stays untouched from the kit.

## Layout

- `game/` — the whole game as plain static ES modules, loading nothing from outside and making no network
  request.
- `screenshots/` — the game's own renders, the cover first by name.
- `serve.ts` — a loopback-only static server for the game folder.
- `main.ts` — the hand-in program.
- `shots.json` — the recipes behind the four screenshots.

MIT, see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
