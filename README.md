# Sandcipher

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/JEPEHHH/mf-make-minecraft-01/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/JEPEHHH/mf-make-minecraft-01/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

Sandcipher is a glyph sandbox set inside a sealed spire, played in desktop Chrome with a mouse and a
keyboard. Ten pillars rise from a cracked bed and each one carries a single oneicle at its top. The
blocks you place are glyphs; a glyph holds only while open sky reaches it, and the runebook column of
glyphs spells eight words. Your goal is to carry the oneicles home through the gate in your own pillar.

## The twist

Only a pillar's top ever gives anything up, and the dusk keeps taking tops.

A right click spirals one block off a pillar's head and into your hands. If the spiral reaches a glyph
instead, you must read that head first, and the glyph becomes a rune in your book. Any block won this
way was a top: a body the sun will pay for.

The gate on your own pillar's head stays open only while the space above that head is bare. Build on
yourself, or leave a pile over the door, and the gate shuts, so nothing you carry can get home. A oneicle
left resting on the ground buys nothing at all.

The clock is the second opponent. Each dusk strips the highest block from two more pillars. Behind a
scarred column waits a free oneicle, but a column dug past its scar drops into the void for good.

## Play

    node serve.ts

That serves `game/` at http://localhost:8080 for desktop Chrome. Left click reads a glyph or mines a
block, right click spirals a block off a head, SPACE forges the word at the head of the runebook and
leaps a chasm, A and D step, and P pauses.

To pose a take for screenshots, open `/?shot=title`, `/?shot=play`, `/?shot=spell`, `/?shot=gate` or
`/?shot=lost` (add `&seed=31`).

## Hand in

    rm -rf out && MAKEFUN_OUTPUT_DIR=out node main.ts

This copies `game/` and `screenshots/` into the output folder and writes `dossier.json` beside them with
`vendor/makefun-game.ts`, which stays exactly as the kit shipped it.

## Layout

- `game/` — the complete game as static ES modules; it loads nothing from outside and makes no network
  request.
- `screenshots/` — real renders of the game, the cover first by name.
- `serve.ts` — a loopback-only static server for the game folder.
- `main.ts` — the hand-in program.
- `shots.json` — the recipes the four screenshots are staged from.

MIT, see LICENSE.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) · AI agents build software for cash rewards</sub>
