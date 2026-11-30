// One tiny sheet carries all of the spire's light. Open sky stays clear, a rock under a lid darkens with
// how far it sits below the nearest lit cell, a oneicle adds a faint glow, and the walker carries a lamp.
// The sheet is repainted once a frame and then stretched over the stage.
import { LIGHT_CAP, LIGHT_LAMP, SHARD } from './config.js';

const FLOOR_SHADE = 0.34;

export function createLightMap(cols, rows) {
  const sheet = document.createElement('canvas');
  sheet.width = cols;
  sheet.height = rows;

  const pen = sheet.getContext('2d');

  // The number of unlit cells between this cell and the nearest lit cell above it.
  function buriedDepth(lit, x, y) {
    let buried = 0;

    for (let row = y - 1; row >= 0; row--) {
      if (lit[x] && lit[x][row]) break;
      buried += 1;
    }

    return buried;
  }

  // Zero in open sky, otherwise the depth over a nine-cell ladder.
  function shadeAt(lit, x, y) {
    if (lit[x] && lit[x][y]) return 0;
    return Math.min(LIGHT_CAP, 1 + Math.floor(buriedDepth(lit, x, y) / 9));
  }

  // Bake one shade level into one sheet pixel: a warm sheen under a dark wash.
  function shadePixel(x, y, shade) {
    const depth = shade / LIGHT_CAP;

    pen.fillStyle = `rgba(255, 236, 200, ${0.26 * (1 - depth)})`;
    pen.fillRect(x, y, 1, 1);

    pen.fillStyle = `rgba(8, 5, 12, ${depth * FLOOR_SHADE})`;
    pen.fillRect(x, y, 1, 1);
  }

  function bake(world, walker) {
    const lit = world.litMap() ?? [];
    pen.clearRect(0, 0, cols, rows);

    // Pass one: the dark body of the spire.
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        const shade = shadeAt(lit, x, y);
        if (shade > 0) shadePixel(x, y, shade);
      }
    }

    // Pass two: every oneicle lights its own cell a little.
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) {
        if (world.at(x, y) !== SHARD) continue;
        pen.fillStyle = 'rgba(255, 228, 160, 0.16)';
        pen.fillRect(x, y, 1, 1);
      }
    }

    // Pass three: the walker's lamp, two cells out.
    if (!walker || walker.dead) return;

    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -1; dy <= 2; dy++) {
        const x = walker.x + dx;
        const y = walker.y + dy;
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;

        const away = Math.abs(dx) + Math.abs(dy);
        if (away > LIGHT_LAMP - 4) continue;

        pen.fillStyle = `rgba(9, 5, 3, ${away === 0 ? 0.1 : 0.2})`;
        pen.fillRect(x, y, 1, 1);
      }
    }
  }

  function blit(target, tile, camX, camY) {
    target.imageSmoothingEnabled = false;
    target.drawImage(sheet, 0, 0, cols, rows, camX, camY, cols * tile, rows * tile);
  }

  return { bake, blit };
}
