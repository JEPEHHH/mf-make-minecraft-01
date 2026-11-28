// The camera is fixed: no side scroll, the whole pillar width sits in the window and only the shafts
// scroll up and down. Ten columns of 30 px make a 330 px stage; the last column keeps a little room on
// its right, so every stage x converts straight back to a cell.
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
