'use strict';
/*
 * terrainPainter.js — paints the ground in square pieces called "chunks".
 *
 * Painting the whole island at once would take seconds and a lot of memory, so we
 * only paint chunks near the camera and throw away the ones left far behind.
 *
 * A chunk takes a few milliseconds to paint. To avoid a visible stutter the work
 * is written as a *generator* (function*): it can pause at each `yield` and carry
 * on next frame. update() gives it a small time budget per frame.
 */
class TerrainPainter {
  constructor() {
    this.chunks = new Map();
    this.map = null;
    this.job = null;              // the chunk being painted right now
    this.frame = 0;
    this.maxChunks = 48;
    this.shadow = makeCanvas(128, 128);
    Brush.softEllipse(this.shadow.getContext('2d'), 64, 64, 64, 64, '6,10,14', 1);
    this.grain = this.makeGrain();
    this.forcedMs = 0;
  }
  /** A tile of speckles laid over the ground so it stays crisp up close. */
  makeGrain() {
    const c = makeCanvas(512, 512), ctx = c.getContext('2d'), img = ctx.createImageData(512, 512), rng = makeRng(88);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rng(); const light = v > 0.5;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = light ? 255 : 0;
      img.data[i + 3] = Math.abs(v - 0.5) * (light ? 26 : 52);
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }
  setMap(map) { if (this.map !== map) { this.map = map; this.chunks.clear(); this.job = null; } }
  key(cx, cy) { return cx * 1000 + cy; }

  *paint(cx, cy) {
    const C = CONFIG.world.chunkSize, RES = 2, STEP = 2, map = this.map;
    const x0 = cx * C, y0 = cy * C, n = C / STEP + 2;
    const base = makeCanvas(n, n), bctx = base.getContext('2d');
    const img = bctx.createImageData(n, n);
    yield* map.paintBase(img.data, x0 - STEP / 2, y0 - STEP / 2, n, n, STEP);

    let empty = true;
    for (let i = 3; i < img.data.length; i += 64) if (img.data[i]) { empty = false; break; }
    if (empty) return null;                       // nothing but open sea
    bctx.putImageData(img, 0, 0);

    const canvas = makeCanvas(C * RES, C * RES), ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(base, -STEP * RES / 2, -STEP * RES / 2, n * STEP * RES, n * STEP * RES);
    ctx.globalCompositeOperation = 'source-atop';  // only draw where there is already ground
    ctx.drawImage(this.grain, 0, 0); ctx.drawImage(this.grain, 512, 0); ctx.drawImage(this.grain, 0, 512); ctx.drawImage(this.grain, 512, 512);
    ctx.setTransform(RES, 0, 0, RES, -x0 * RES, -y0 * RES);
    ctx.lineCap = 'round';
    yield;
    for (let layer = 0; layer < 2; layer++) {
      for (let gy = Math.floor(y0 / 48) - 1; gy <= Math.floor((y0 + C) / 48) + 1; gy++) {
        for (let gx = Math.floor(x0 / 48) - 1; gx <= Math.floor((x0 + C) / 48) + 1; gx++) map.paintDetail(ctx, gx, gy, layer);
        yield;
      }
    }
    if (map.paintOverlay) map.paintOverlay(ctx);
    map.props.forEach(x0 - 150, y0 - 150, x0 + C + 150, y0 + C + 150, (p) => {
      if (!p.shadow) return;
      const r = p.shadow * p.scale;
      ctx.globalAlpha = 0.5;
      ctx.drawImage(this.shadow, p.x - r * 0.72, p.y - r * 0.44, r * 2.1, r * 1.16);
      ctx.globalAlpha = 1;
    });
    return canvas;
  }

  ensure(cx, cy) {
    // This chunk is already visible: finish it now, whatever it costs.
    const t0 = performance.now();
    const k = this.key(cx, cy);
    const gen = this.job && this.job.key === k ? this.job.gen : this.paint(cx, cy);
    if (this.job && this.job.key === k) this.job = null;
    let step = gen.next();
    while (!step.done) step = gen.next();
    this.chunks.set(k, { canvas: step.value, cx, cy, used: this.frame });
    this.forcedMs += performance.now() - t0;
    return this.chunks.get(k);
  }

  /** Paint ahead of the camera, a few milliseconds at a time. */
  update(camera) {
    const t0 = performance.now(), budget = CONFIG.world.chunkBudgetMs;
    while (performance.now() - t0 < budget) {
      if (!this.job) {
        this.job = this.nextJob(camera);
        if (!this.job) return;
      }
      const step = this.job.gen.next();
      if (step.done) {
        this.chunks.set(this.job.key, { canvas: step.value, cx: this.job.cx, cy: this.job.cy, used: this.frame });
        this.job = null;
        this.evict();
      }
    }
  }
  nextJob(camera) {
    const C = CONFIG.world.chunkSize, margin = 560;
    let best = null, bestD = Infinity;
    const x0 = Math.max(0, Math.floor((camera.left - margin) / C)), x1 = Math.min(Math.ceil(this.map.width / C) - 1, Math.floor((camera.left + camera.viewW + margin) / C));
    const y0 = Math.max(0, Math.floor((camera.top - margin) / C)), y1 = Math.min(Math.ceil(this.map.height / C) - 1, Math.floor((camera.top + camera.viewH + margin) / C));
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      if (this.chunks.has(this.key(cx, cy))) continue;
      const d = distance(camera.x, camera.y, (cx + 0.5) * C, (cy + 0.5) * C);
      if (d < bestD) { bestD = d; best = { cx, cy }; }
    }
    return best && { key: this.key(best.cx, best.cy), cx: best.cx, cy: best.cy, gen: this.paint(best.cx, best.cy) };
  }
  evict() {
    while (this.chunks.size > this.maxChunks) {
      let oldK = null, old = Infinity;
      for (const [k, c] of this.chunks) if (c.used < old) { old = c.used; oldK = k; }
      if (old >= this.frame - 1) return;
      this.chunks.delete(oldK);
    }
  }
  draw(ctx, camera) {
    this.frame++;
    const C = CONFIG.world.chunkSize, s = camera.scale, left = camera.left, top = camera.top;
    const x0 = Math.max(0, Math.floor(left / C)), x1 = Math.min(Math.ceil(this.map.width / C) - 1, Math.floor((left + camera.viewW) / C));
    const y0 = Math.max(0, Math.floor(top / C)), y1 = Math.min(Math.ceil(this.map.height / C) - 1, Math.floor((top + camera.viewH) / C));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
      const chunk = this.chunks.get(this.key(cx, cy)) || this.ensure(cx, cy);
      chunk.used = this.frame;
      if (!chunk.canvas) continue;
      // Round edges to whole pixels so there are no hairline gaps between chunks.
      const px = Math.round((cx * C - left) * s), py = Math.round((cy * C - top) * s);
      ctx.drawImage(chunk.canvas, px, py, Math.round(((cx + 1) * C - left) * s) - px, Math.round(((cy + 1) * C - top) * s) - py);
    }
    camera.apply(ctx);
  }
}
