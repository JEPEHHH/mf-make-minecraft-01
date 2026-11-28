// Tiny drawings kept as data: the walker's eye, the beat of the far skyline's windows, and the number of
// ink bars a written glyph carries.

// The eye, one letter per pixel, '#' lit.
const EYE_SHEET = ['........', '..###...', '.#...#..', '.#...#..', '..###...', '...##...', '........', '........'];

// The beat that runs along a row of lit windows.
const WINDOW_BEAT = [3, 6, 2, 7, 4, 5, 3, 8];

export const EYE = EYE_SHEET;

export const DASH = WINDOW_BEAT;

export const GLYPH_LINES = 3;

// The beat value at a position, wrapping around.
export function dashAt(i) {
  return WINDOW_BEAT[i % WINDOW_BEAT.length];
}
