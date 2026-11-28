// Light in one tiny sheet: open sky is unshaded, a cell buried under anything is darkened by how far
// it sits below the nearest lit cell, a oneicle glows a little, and the walker carries a small lamp.
// The sheet is baked once a frame and scaled over the stage in a single draw.
import { LIGHT_CAP, LIGHT_LAMP, SHARD } from './config.js';

const DARKEST = 0.6;

export function createLightMap(cols, rows) {
  const sheet = document.createElement('canvas');
  sheet.width = cols;
  sheet.height = rows;
  const ctx = sheet.getContext('2d');

  function bake(world, walker) {
    const lit = world.litMap() ?? [];
    ctx.clearRect(0, 0, cols, rows);

    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        let level = 0;
        if (!lit[x] || !lit[x][y]) {
          // Count the rows between this cell and the nearest lit cell above it.
          let buried = 0;
          for (let row = y - 1; row >= 0; row--) {
            if (lit[x] && lit[x][row]) break;
            buried += 1;
          }
          level = Math.min(LIGHT_CAP, 1 + Math.floor(buried / 9));
        }
        if (level <= 0) continue;
        // A faint warm dust first, then the dark; together they keep a wall from going flat.
        ctx.fillStyle = `rgba(255, 244, 214, ${0.2 * (1 - level / LIGHT_CAP)})`;
        ctx.fillRect(x, y, 1, 1);
        ctx.fillStyle = `rgba(9, 5, 3, ${(level / LIGHT_CAP) * DARKEST})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Every oneicle lifts its own cell a touch.
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if (world.at(x, y) !== SHARD) continue;
        ctx.fillStyle = 'rgba(255, 228, 160, 0.16)';
        ctx.fillRect(x, y, 1, 1);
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
          ctx.fillStyle = `rgba(9, 5, 3, ${away === 0 ? 0.1 : 0.2})`;
          ctx.fillRect(x, y, 1, 1);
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
