// The spire always fits the stage, so nothing scrolls. The camera is a fixed left gutter plus the two
// conversions the pointer code needs.
import { TILE } from './config.js';

const LEFT_GUTTER = 300;

export const GUTTER = LEFT_GUTTER;

export function createCamera() {
  const toStage = (x) => x * TILE + LEFT_GUTTER;

  const toCell = (stageX, stageY) => ({
    x: Math.floor((stageX - LEFT_GUTTER) / TILE),
    y: Math.floor(stageY / TILE),
  });

  return {
    gutter: LEFT_GUTTER,
    toStage,
    toCell,
    pan: () => 0,
  };
}
