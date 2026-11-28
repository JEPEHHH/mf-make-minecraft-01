// The five screens a run can sit in, kept apart from the run itself so the cards and the boot code can
// ask what mode a run is in without loading the whole simulation.

export const MODE_TITLE = 'title';
export const MODE_RUN = 'run';
export const MODE_PAUSE = 'pause';
export const MODE_WIN = 'win';
export const MODE_LOST = 'lost';

// Handy for a caller that wants to test a mode against the whole set.
export const SCREENS = Object.freeze([MODE_TITLE, MODE_RUN, MODE_PAUSE, MODE_WIN, MODE_LOST]);
