'use strict';
/*
 * sigil.js — the symbol that ties the mystery together.
 *
 * It appears on the metallic object, the Hollowfang, the ruins and the tablet.
 * It is defined once, here, so it is always *exactly* the same symbol.
 * The path is drawn in a box from -50 to 50.
 */
const SIGIL_PATH = 'M 31 -17 A 36 36 0 1 0 31 19 M 0 -50 L 0 50 M 0 -12 L 22 -30 M 0 6 L -22 24 M 44 -3 L 44 5';

const Sigil = {
  path: new Path2D(SIGIL_PATH),

  /** Draw it centred on (x, y). `squash` flattens it onto the ground. */
  draw(ctx, x, y, size, color, width = 7, squash = 1, rotation = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 100, size / 100 * squash);
    ctx.rotate(rotation);
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke(this.path);
    ctx.restore();
  },
  /** A glowing version: wide faint strokes under a thin bright one. */
  glow(ctx, x, y, size, alpha, squash = 1) {
    if (alpha <= 0.01) return;
    this.draw(ctx, x, y, size, `rgba(40,130,255,${0.16 * alpha})`, 26, squash);
    this.draw(ctx, x, y, size, `rgba(70,170,255,${0.35 * alpha})`, 14, squash);
    this.draw(ctx, x, y, size, `rgba(190,235,255,${0.95 * alpha})`, 5, squash);
  },
  /** Carved into stone: a light edge under a dark groove. */
  carve(ctx, x, y, size, squash = 1) {
    this.draw(ctx, x + 0.8, y + 0.9, size, 'rgba(200,210,215,0.35)', 8, squash);
    this.draw(ctx, x, y, size, 'rgba(12,16,20,0.85)', 8, squash);
  },
  svg(size = 24) {
    return `<svg class="sigil" viewBox="-54 -54 108 108" width="${size}" height="${size}" aria-hidden="true"><path d="${SIGIL_PATH}"/></svg>`;
  }
};
