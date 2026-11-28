// One tiny sheet carries all of the spire's light. Open sky stays clear, a rock under a lid darkens with
// how far it sits below the nearest lit cell, a oneicle adds a faint glow, and the walker carries a lamp.
// The sheet is repainted once a frame and then stretched over the stage.
import { LIGHT_CAP, LIGHT_LAMP, SHARD } from './config.js';

const DARKEST = 0.6;

export function createLightMap(cols, rows) {
  const sheet = document.createElement('canvas');
  sheet.width = cols;
  sheet.height = rows;
  const sheetCtx = sheet.getContext('2d');

  // Zero for a cell in open sky, otherwise the depth to the nearest lit cell above it.
  function shadeAt(lit, x, y) {
    if (lit[x] && lit[x][y]) return 0;
    let buried = 0;
    for (let row = y - 1; row >= 0; row--) {
      if (lit[x] && lit[x][row]) break;
      buried += 1;
    }
    return Math.min(LIGHT_CAP, 1 + Math.floor(buried / 9));
  }

  function bake(world, walker) {
    const lit = world.litMap() ?? [];
    sheetCtx.clearRect(0, 0, cols, rows);

    // A warm dust, then the dark: two passes keep a buried wall from reading flat.
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const shade = shadeAt(lit, x, y);
        if (shade <= 0) continue;
        sheetCtx.fillStyle = `rgba(255, 244, 214, ${0.2 * (1 - shade / LIGHT_CAP)})`;
        sheetCtx.fillRect(x, y, 1, 1);
        sheetCtx.fillStyle = `rgba(9, 5, 3, ${(shade / LIGHT_CAP) * DARKEST})`;
        sheetCtx.fillRect(x, y, 1, 1);
      }
    }

    // Every oneicle brightens its own cell a little.
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if (world.at(x, y) !== SHARD) continue;
        sheetCtx.fillStyle = 'rgba(255, 228, 160, 0.16)';
        sheetCtx.fillRect(x, y, 1, 1);
      }
    }

    // The walker's lamp reaches two cells out.
    if (walker && !walker.dead) {
      for (let dx = -2; dx <= 2; dx++) {
        for (let dy = -1; dy <= 2; dy++) {
          const x = walker.x + dx;
          const y = walker.y + dy;
          if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
          const away = Math.abs(dx) + Math.abs(dy);
          if (away > LIGHT_LAMP - 4) continue;
          sheetCtx.fillStyle = `rgba(9, 5, 3, ${away === 0 ? 0.1 : 0.2})`;
          sheetCtx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  function blit(target, tile, camX, camY) {
    target.imageSmoothingEnabled = false;
    target.drawImage(sheet, 0, 0, cols, rows, camX, camY, cols * tile, rows * tile);
  }

  return { bake, blit };
}
