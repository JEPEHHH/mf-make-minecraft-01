// The whole spire fits the stage at once, so the camera never scrolls. It is a fixed left gutter plus the
// two conversions the pointer code needs.
import { TILE } from './config.js';

const GUTTER_WIDTH = 300;

export const GUTTER = GUTTER_WIDTH;

export function createCamera() {
  const toStage = (x) => x * TILE + GUTTER_WIDTH;

  const toCell = (stageX, stageY) => ({
    x: Math.floor((stageX - GUTTER_WIDTH) / TILE),
    y: Math.floor(stageY / TILE),
  });

  return {
    gutter: GUTTER_WIDTH,
    toStage,
    toCell,
    pan: () => 0,
  };
}
