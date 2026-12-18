'use strict';
/*
 * lighting.js — cheap but effective lighting.
 *
 * We paint light onto a tiny hidden canvas (1/6 of the size): first the overall
 * colour of the daylight, then a soft circle for each lamp or fire. That picture
 * is stretched over the finished scene with "multiply" blending: white leaves the
 * scene alone, dark blue turns it into night. Being tiny, it costs almost nothing,
 * and the stretching makes it beautifully soft.
 */
class Lighting {
  constructor() {
    this.canvas = makeCanvas(8, 8);
    this.ctx = this.canvas.getContext('2d');
    this.lights = []; this.count = 0;
    this.ambient = [255, 255, 255];
    this.stamps = new Map();
  }
  resize(w, h) { this.canvas.width = Math.max(8, Math.ceil(w / 6)); this.canvas.height = Math.max(8, Math.ceil(h / 6)); }
  begin() { this.count = 0; }
  add(x, y, r, color, power = 1) {
    const l = this.lights[this.count] || (this.lights[this.count] = {});
    l.x = x; l.y = y; l.r = r; l.color = color; l.power = power; this.count++;
  }
  /** A soft round light of one colour, made once and reused. */
  stamp(color) {
    if (!this.stamps.has(color)) {
      const c = makeCanvas(128, 128), ctx = c.getContext('2d'), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, `rgba(${color},1)`); g.addColorStop(0.3, `rgba(${color},0.6)`); g.addColorStop(0.65, `rgba(${color},0.17)`); g.addColorStop(1, `rgba(${color},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
      this.stamps.set(color, c);
    }
    return this.stamps.get(color);
  }
  /** Daylight for a given time: 0 = bright day, 1 = night. */
  static daylight(dusk) {
    return ramp([[255, 251, 240], [255, 230, 196], [212, 172, 172], [146, 148, 190], [106, 124, 174]], dusk);
  }
  composite(ctx, camera, canvasW, canvasH) {
    const L = this.ctx, w = this.canvas.width, h = this.canvas.height, s = camera.scale * w / canvasW, a = this.ambient;
    L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.fillStyle = rgb(a[0], a[1], a[2]); L.fillRect(0, 0, w, h);
    L.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.count; i++) {
      const l = this.lights[i], x = (l.x - camera.left) * s, y = (l.y - camera.top) * s, r = l.r * s;
      if (x < -r || y < -r || x > w + r || y > h + r) continue;
      L.globalAlpha = Math.min(1, l.power); L.drawImage(this.stamp(l.color), x - r, y - r * 0.8, r * 2, r * 1.6);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.canvas, 0, 0, canvasW, canvasH);
    ctx.globalCompositeOperation = 'source-over';
  }
}
