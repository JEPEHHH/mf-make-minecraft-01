// The handful of drawings that live as plain data: the walker's eye, the rhythm of the lit windows on
// the far skyline, and the number of ink bars cut into a written glyph. Strings and numbers only, so
// they stay easy to edit by hand.

export const EYE = ['........', '..###...', '.#...#..', '.#...#..', '..###...', '...##...', '........', '........'];

export const DASH = [3, 6, 2, 7, 4, 5, 3, 8];

export const GLYPH_LINES = 3;

// Repeat the window rhythm along any run of windows.
export function dashAt(i) {
  return DASH[i % DASH.length];
}
