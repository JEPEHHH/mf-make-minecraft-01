# Sandcipher

A glyph sandbox inside a sealed spire, played in a desktop browser with mouse and keyboard. Ten pillars
stand on the cracked bed, each holding its oneicle. Blocks you place are glyphs, glyphs only take hold
in the light, and the rune column they write down sparks spells. Carry the oneicles home to the gate in
your own pillar.

## The twist: you only ever get something out of a top, and the dusk always takes the top

Right click spirals one block off a pillar's head into your hands (read the head first when the spiral
lands on a glyph and it becomes a rune instead). Every block you win that way was the top, a body.

The gate stands open at the head of your own pillar only while the pillar above you is cut back to that
head. The moment you build on your own head, or leave a pile there, the gate shuts and nothing you carry
can come home. The sun pays for bodies, not for blocks lying on the ground.

The duel is the clock: two heads fall to every dusk. A scarred column is a free oneicle behind it, and
a column dug past its scar drops into the void for good.

## Play

    node serve.ts

That serves `game/` on http://localhost:8080 for desktop Chrome. Left click reads a glyph or mines,
right click spirals, SPACE forges the word under the rune column and leaps a chasm, A and D step, P pauses.

Shot takes: `/?shot=title`, `/?shot=play`, `/?shot=spell`, `/?shot=gate`, `/?shot=lost`.

## Hand in

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

That copies `game/` and `screenshots/` to the output folder and writes `dossier.json` with
`vendor/makefun-game.ts`, which stays the kit's copy unchanged.

## Layout

- `game/` is the whole game as static ES modules; it loads nothing outside and makes no request.
- `screenshots/` holds the renders, the cover first by name.
- `serve.ts` is a loopback static server for the game folder only.

MIT, see LICENSE.
