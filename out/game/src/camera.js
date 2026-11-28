// The whole spire fits on the stage, so the camera never scrolls. All it carries is the fixed left
// gutter and the two coordinate conversions the pointer code needs.
import { TILE } from './config.js';

const LEFT_GUTTER = 300;

export const GUTTER = LEFT_GUTTER;

export function createCamera() {
  function toStage(x) {
    return x * TILE + LEFT_GUTTER;
  }

  function toCell(stageX, stageY) {
    return { x: Math.floor((stageX - LEFT_GUTTER) / TILE), y: Math.floor(stageY / TILE) };
  }

  return {
    gutter: LEFT_GUTTER,
    toStage,
    toCell,
    pan: () => 0,
  };
}
