// Drawings that are cheaper to keep as data than as code: the walker's eye, the rhythm of the lit
// windows on the far skyline, and how many ink bars a written glyph carries.

const EYE_ROWS = [
  '........',
  '..###...',
  '.#...#..',
  '.#...#..',
  '..###...',
  '...##...',
  '........',
  '........',
];

const WINDOW_RHYTHM = [3, 6, 2, 7, 4, 5, 3, 8];

export const EYE = EYE_ROWS;

export const DASH = WINDOW_RHYTHM;

export const GLYPH_LINES = 3;

// Repeat the window rhythm along any run of windows.
export function dashAt(i) {
  return WINDOW_RHYTHM[i % WINDOW_RHYTHM.length];
}
