// The five screens a run can be in, kept apart from the run so the cards and boot code can ask what mode
// a run is in without loading the whole simulation.
const SCREENS = Object.freeze({
  title: 'title',
  run: 'run',
  pause: 'pause',
  win: 'win',
  lost: 'lost',
});

export const MODE_TITLE = SCREENS.title;
export const MODE_RUN = SCREENS.run;
export const MODE_PAUSE = SCREENS.pause;
export const MODE_WIN = SCREENS.win;
export const MODE_LOST = SCREENS.lost;
