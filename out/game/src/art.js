// Small drawings worth keeping as data: the walker's eye, the beat of the far skyline's windows, and how
// many ink bars a written glyph carries.

// The eye is drawn one letter per pixel; '#' is lit.
const EYE_PIXELS = `........
..###...
.#...#..
.#...#..
..###...
...##...
........
........`.split('\n');

// The beat repeated along a run of lit windows.
const BEAT = Array.of(3, 6, 2, 7, 4, 5, 3, 8);

export const EYE = EYE_PIXELS;

export const DASH = BEAT;

export const GLYPH_LINES = 3;

// The beat value at a position, wrapping around.
export function dashAt(i) {
  return BEAT[i % BEAT.length];
}
