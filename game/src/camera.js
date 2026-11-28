// The spire fits the stage whole, so the camera never scrolls. It is one fixed left gutter and the two
// conversions the pointer code needs.
import { TILE } from './config.js';

const GUTTER_LEFT = 300;

export const GUTTER = GUTTER_LEFT;

export function createCamera() {
  // A cell coordinate to a stage pixel.
  function toStage(x) {
    return x * TILE + GUTTER_LEFT;
  }

  // A stage pixel back to the cell under it.
  function toCell(stageX, stageY) {
    return {
      x: Math.floor((stageX - GUTTER_LEFT) / TILE),
      y: Math.floor(stageY / TILE),
    };
  }

  return {
    gutter: GUTTER_LEFT,
    toStage,
    toCell,
    pan: () => 0,
  };
}
