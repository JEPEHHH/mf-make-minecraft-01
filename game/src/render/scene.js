// The frame factory: it owns the canvas and the light sheet, and nothing else. Each frame paints the
// vault, the backdrop, bakes the light, the ceiling and spire tiles, the bed, the light sheet over them,
// the dusk's bite, the walker with its motes, the embers, then the red hurt wash.
import { ROWS, TILE, VIEW_H, VIEW_W } from '../config.js';
import { createLightMap } from '../lightmap.js';
import { drawBackdrop, drawEmbers, drawVault } from './backdrop.js';
import { drawBed, drawBite, drawCeiling, drawGlyphBloom, drawSpireTiles, drawWalkerSprite } from './layers.js';

export function createPaint(canvas) {
  const ctx = canvas.getContext('2d');
  const light = createLightMap(VIEW_W / TILE, ROWS);

  // Everything the spire draws shares the stage offset; the backdrop and light sheet do not.
  function withStageOffset(camX, lift, paintSpire) {
    ctx.save();
    ctx.translate(-camX, lift);
    paintSpire();
    ctx.restore();
  }

  function drawFrame(game) {
    // Everything is painted in the fixed stage's own pixels, whatever size the page gives the canvas.
    ctx.setTransform(game.scale || 1, 0, 0, game.scale || 1, 0, 0);

    const camX = Math.round(game.camX ?? 0);
    const lift = Math.round(game.pan ?? 0);
    const level = game.clockNight ?? 0;

    drawVault(ctx);
    drawBackdrop(ctx, level, lift);
    light.bake(game.world, game.walker);

    withStageOffset(camX, lift, () => {
      drawCeiling(ctx, game.world);
      drawSpireTiles(ctx, game);
      drawGlyphBloom(ctx, game.world);
      drawBed(ctx, game.world);
      drawBite(ctx, game.bite);
    });

    light.blit(ctx, TILE, -camX, lift);

    withStageOffset(camX, lift, () => {
      drawWalkerSprite(ctx, game.walker);
      game.fx.draw(ctx);
    });

    drawEmbers(ctx, game.tick, game.clockNight);

    if (game.hurt > 0) {
      ctx.fillStyle = `rgba(200, 40, 30, ${game.hurt * 0.35})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  }

  return { ctx, drawFrame };
}
