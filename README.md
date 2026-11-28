# Sandcipher

A glyph sandbox game in a sealed spire, played in a desktop browser with mouse and keyboard. Dig glyphs
out of the pillars, spell words out of them, spiral columns down, and carry ten oneicles home through
the rune gate before the dusk eats the spire from its heads.

The twist: the sun pays you for nothing but the bare gate. Every pillar is capped by a glyph you mine
off, and the gate under the ceiling stands open only for as long as the hero column's door is bare, so
a shard comes home on your back and never past a block you placed yourself.

## Play

    node serve.ts            # serves game/ on http://localhost:8080

Open it in desktop Chrome. Left click reads a glyph or mines, right click spirals, SPACE forges the word
at the head of the rune column, A and D walk, SPACE jumps a chasm, P pauses.

Screenshot takes: `/?shot=title`, `/?shot=play`, `/?shot=spell`, `/?shot=gate`, `/?shot=lost&seed=31`.

## Hand in

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

That copies `game/` and `screenshots/` to the output folder and writes `dossier.json` from them with
`vendor/makefun-game.ts`, which stays the kit's copy unchanged.

## Layout

- `game/` holds the whole game as static ES modules; it loads no file from outside and makes no request.
- `screenshots/` holds the renders, the cover first by name.
- `serve.ts` is a loopback static server for the game folder only.

MIT, see LICENSE.
