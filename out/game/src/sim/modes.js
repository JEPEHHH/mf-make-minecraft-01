// The five screens a run can be in. They live apart from the run so cards and boot code can ask what
// mode a run is in without loading the simulation.
export const MODE_TITLE = 'title';
export const MODE_RUN = 'run';
export const MODE_PAUSE = 'pause';
export const MODE_WIN = 'win';
export const MODE_LOST = 'lost';
