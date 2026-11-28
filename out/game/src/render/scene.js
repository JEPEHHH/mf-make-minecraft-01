// The frame factory: it owns the canvas and the light sheet, and nothing else. Backdrop, baked light, the
// spire tiles, the light sheet over them, the walker with its motes, then the red hurt wash.
import { ROWS, TILE, VIEW_H, VIEW_W } from '../config.js';
import { createLightMap } from '../lightmap.js';
import { drawBackdrop, drawEmbers } from './backdrop.js';
import { drawCeiling, drawSpireTiles, drawWalkerSprite } from './layers.js';

export function createPaint(canvas) {
  const ctx = canvas.getContext('2d');
  const light = createLightMap(VIEW_W / TILE, ROWS);

  function drawFrame(game) {
    const camX = Math.round(game.camX ?? 0);
    const lift = Math.round(game.pan ?? 0);
    const level = game.clockNight ?? 0;

    // The far layer and the light sheet are outside the stage offset.
    drawBackdrop(ctx, level, lift);

    light.bake(game.world, game.walker);

    // The spire moves with the stage offset.
    ctx.save();
    ctx.translate(-camX, lift);
    drawCeiling(ctx, game.world);
    drawSpireTiles(ctx, game);
    ctx.restore();

    light.blit(ctx, TILE, -camX, lift);

    // The walker and its motes share the same offset.
    ctx.save();
    ctx.translate(-camX, lift);
    drawWalkerSprite(ctx, game.walker);
    game.fx.draw(ctx);
    ctx.restore();

    drawEmbers(ctx, game.tick, game.clockNight);

    if (game.hurt > 0) {
      ctx.fillStyle = `rgba(200, 40, 30, ${game.hurt * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { ctx, drawFrame };
}
