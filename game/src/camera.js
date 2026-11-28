// The spire is shown whole, so the camera never scrolls. Its only job is the fixed left gutter and the
// conversion between a cell and a point on the stage.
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
