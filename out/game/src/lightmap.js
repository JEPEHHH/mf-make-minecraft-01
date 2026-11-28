// What the sky tells you: open sky is bright, a cell under anything falls into the dark, and a shard
// lights its own cell. The ladder is baked into an offscreen sheet once a frame, so a wall of a hundred
// cells costs a single image.
import { LIGHT_CAP, LIGHT_LAMP, SHARD } from './config.js';

const DARKEST = 0.6;

export function createLightMap(cols, rows) {
  const sheet = document.createElement('canvas');
  sheet.width = cols;
  sheet.height = rows;
  const ctx = sheet.getContext('2d');

  // Level 0 is open sky and level cap is the darkest; only the dark is painted.
  function bake(world, walker) {
    const lit = world.litMap() ?? [];
    const pockets = true;
    ctx.clearRect(0, 0, cols, rows);
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        let level = 0;
        if (!lit[x] || !lit[x][y]) {
          // How deep under the open air the cell sits, counted up its own column.
          let depth = 0;
          for (let row = y - 1; row >= 0; row--) {
            if (lit[x] && lit[x][row]) break;
            depth += 1;
          }
          level = Math.min(LIGHT_CAP, 1 + Math.floor(depth / 9));
        }
        if (level > 0) {
          // A little light of its own, so a wall reads as the light-veined bed it is.
          ctx.fillStyle = `rgba(255, 244, 214, ${0.2 * (1 - level / LIGHT_CAP)})`;
          ctx.fillRect(x, y, 1, 1);
          ctx.fillStyle = `rgba(9, 5, 3, ${(level / LIGHT_CAP) * DARKEST})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    if (pockets) {
      for (let x = 0; x < cols; x++) {
        for (let y = 0; y < rows; y++) {
          if (world.at(x, y) !== SHARD) continue;
          ctx.fillStyle = 'rgba(255, 228, 160, 0.16)';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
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
