// The Spire's own art files are tiny, but a few things the paint needs are built once here: the bubble
// face used by the walker's head and the far skyline dashes.

// A single tile of the walker: a lamp-green body with one darker eye, drawn as an 8 by 8 grid.
export const EYE = ['........', '..###...', '.#...#..', '.#...#..', '..###...', '...##...', '........', '........'];

// A dash pattern for the far towers, so a silhouette is never one flat fill.
export const DASH = [3, 6, 2, 7, 4, 5, 3, 8];

export const GLYPH_LINES = 3;

export function dashAt(i) {
  return DASH[i % DASH.length];
}
