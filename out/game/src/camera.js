// There is no scrolling camera: the whole spire fits in the window, and the only movement is the
// stage's vertical lift as the shaft is dug. A stage coordinate maps straight back to a cell, with a
// fixed left gutter and one tile per column.
import { TILE } from './config.js';

export const GUTTER = 300;

export function createCamera() {
  return {
    gutter: GUTTER,
    toStage: (x) => x * TILE + GUTTER,
    toCell(stageX, stageY) {
      return { x: Math.floor((stageX - GUTTER) / TILE), y: Math.floor(stageY / TILE) };
    },
    pan: () => 0,
  };
}
