// A single low-resolution sheet carries all of the spire's light. Open sky stays clear, rock under a lid
// gets darker with the depth below the nearest lit cell, a oneicle adds a faint glow, and the walker
// carries a small lamp. The sheet is rebuilt once a frame and then stretched over the stage.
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
        let shade = 0;
        if (!lit[x] || !lit[x][y]) {
          // How many rows separate this cell from the closest lit cell above it.
          let buried = 0;
          for (let row = y - 1; row >= 0; row--) {
            if (lit[x] && lit[x][row]) break;
            buried += 1;
          }
          shade = Math.min(LIGHT_CAP, 1 + Math.floor(buried / 9));
        }
        if (shade <= 0) continue;
        // A warm dust first, then the dark; two passes keep a buried wall from going flat.
        ctx.fillStyle = `rgba(255, 244, 214, ${0.2 * (1 - shade / LIGHT_CAP)})`;
        ctx.fillRect(x, y, 1, 1);
        ctx.fillStyle = `rgba(9, 5, 3, ${(shade / LIGHT_CAP) * DARKEST})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }

    // Every oneicle brightens its own cell a little.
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
