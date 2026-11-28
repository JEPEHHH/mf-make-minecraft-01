# Sandcipher

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/JEPEHHH/mf-make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/JEPEHHH/mf-make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

A glyph sandbox inside a sealed spire, played in desktop Chrome with a mouse and a keyboard. Ten
pillars stand on a cracked bed, each with a oneicle at its top. Blocks you place are glyphs, a glyph
only takes hold in the light of the sky, and the rune column they leave behind spells words. Carry the
oneicles home to the gate in your own pillar.

## The twist: only a top ever pays out, and the dusk always takes the top

Right click spirals a single block off a pillar's head into your hands. When the spiral lands on a
glyph, read that head first instead and it becomes a rune. Every block you win that way was a top, a
body the sun will pay for.

The gate stands open at the head of your own pillar only while the pillar above you is cut back to
that head. Build on your own head, or leave a pile over it, and the gate shuts: nothing you carry can
come home. A oneicle resting on the ground buys nothing.

The clock is the other opponent. Every dusk takes the top of two more pillars. A scarred column is a
free oneicle waiting behind it, and a column dug past its scar drops into the void for good.

## Play

    node serve.ts

That serves `game/` at http://localhost:8080 for desktop Chrome. Left click reads a glyph or mines,
right click spirals a block, SPACE forges the word under the rune column and leaps a chasm, A and D
step, P pauses.

Staged takes for screenshots: `/?shot=title`, `/?shot=play`, `/?shot=spell`, `/?shot=gate`,
`/?shot=lost`.

## Hand in

    rm -rf out && MAKEFUN_OUTPUT_DIR=out node main.ts

That puts `game/` and `screenshots/` into the output folder and writes `dossier.json` beside them with
`vendor/makefun-game.ts`, which stays the kit's copy untouched.

## Layout

- `game/` — the whole game as plain static ES modules; it loads nothing from outside and makes no
  network request.
- `screenshots/` — the game's own renders, the cover first by name.
- `serve.ts` — a loopback-only static server for the game folder.
- `main.ts` — the hand-in program.
- `shots.json` — the shot recipes the screenshots are taken from.

MIT, see LICENSE.


---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
