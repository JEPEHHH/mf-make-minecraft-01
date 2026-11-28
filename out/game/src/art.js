// The few art scraps the paint reads as data: the walker's eye pattern and the rhythm of the far
// skyline's lit windows. Kept as plain strings and numbers so they can be edited by eye.

export const EYE = ['........', '..###...', '.#...#..', '.#...#..', '..###...', '...##...', '........', '........'];

export const DASH = [3, 6, 2, 7, 4, 5, 3, 8];

export const GLYPH_LINES = 3;

export function dashAt(i) {
  return DASH[i % DASH.length];
}
