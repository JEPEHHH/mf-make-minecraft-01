// Small drawings worth keeping as data: the walker's eye, the beat of the far skyline's windows, and how
// many ink bars a written glyph carries.

const EYE_GRID = [
  '........',
  '..###...',
  '.#...#..',
  '.#...#..',
  '..###...',
  '...##...',
  '........',
  '........',
];

// A beat, repeated along a run of lit windows.
const BEAT = [3, 6, 2, 7, 4, 5, 3, 8];

export const EYE = EYE_GRID;

export const DASH = BEAT;

export const GLYPH_LINES = 3;

export function dashAt(i) {
  return BEAT[i % BEAT.length];
}
