// The unsealed spire fits the stage at once, so the camera never scrolls. It is one fixed left gutter
// plus the two conversions the pointer code needs.
import { TILE } from './config.js';

const LEFT_GUTTER = 300;

export const GUTTER = LEFT_GUTTER;

export function createCamera() {
  // A cell coordinate to a stage pixel.
  function toStage(x) {
    return x * TILE + LEFT_GUTTER;
  }

  // A stage pixel back to the cell under it.
  function toCell(stageX, stageY) {
    return {
      x: Math.floor((stageX - LEFT_GUTTER) / TILE),
      y: Math.floor(stageY / TILE),
    };
  }

  return {
    gutter: LEFT_GUTTER,
    toStage,
    toCell,
    pan: () => 0,
  };
}
