'use strict';
/*
 * ocean.js — moving water. Two scrolling patterns make the surface, and waves are
 * drawn by tracing lines of equal depth along the coast and sliding them ashore.
 */
class Ocean {
  *build() {
    const tex = new NoiseTexture(7, 4, 303), tex2 = new NoiseTexture(11, 3, 404);
    yield;
    this.deep = this.tile((x, y) => {
      const n = tex.at(x, y), ridge = 1 - Math.abs(tex2.at(x, y) - 0.5) * 5;
      const c = mixColor([12, 46, 68], [24, 74, 94], smoothstep(0.25, 0.78, n));
      return [c[0] + Math.max(0, ridge) * 9, c[1] + Math.max(0, ridge) * 15, c[2] + Math.max(0, ridge) * 17, 255];
    });
    yield;
    this.glint = this.tile((x, y) => {
      const r = 1 - Math.abs(tex2.at(x, y) - 0.5) * 17, m = smoothstep(0.48, 0.7, tex.at(x + 80, y + 33));
      return [176, 224, 226, Math.max(0, r) * m * 120];
    });
    yield;
    // Scraps of foam: a thick scatter of bubbles with holes knocked through it.
    const r = makeRng(515);
    this.foam = Array.from({ length: 8 }, () => {
      const c = makeCanvas(96, 96), ctx = c.getContext('2d');
      for (let i = 0; i < 260; i++) {
        const a = r() * TAU, d = Math.pow(r(), 0.8) * 42; ctx.fillStyle = `rgba(240,249,245,${r.range(0.12, 0.62) * (1 - d / 50)})`;
        ctx.beginPath(); ctx.arc(48 + Math.cos(a) * d, 48 + Math.sin(a) * d * 0.62, r.range(1, 4.6), 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 34; i++) { ctx.fillStyle = `rgba(0,0,0,${r.range(0.3, 0.9)})`; ctx.beginPath(); ctx.ellipse(r.range(8, 88), r.range(16, 80), r.range(2, 7), r.range(1.5, 4.5), 0, 0, TAU); ctx.fill(); }
      return c;
    });
    yield;
  }
  tile(fn) {
    const c = makeCanvas(512, 512), ctx = c.getContext('2d'), img = ctx.createImageData(512, 512);
    for (let y = 0, i = 0; y < 512; y++) for (let x = 0; x < 512; x++, i += 4) { const p = fn(x, y); img.data[i] = p[0]; img.data[i + 1] = p[1]; img.data[i + 2] = p[2]; img.data[i + 3] = p[3]; }
    ctx.putImageData(img, 0, 0);
    return c;
  }
  fill(ctx, camera, tile, ox, oy, scale) {
    if (!tile.pattern) tile.pattern = ctx.createPattern(tile, 'repeat');
    ctx.save(); ctx.translate(ox, oy); ctx.scale(scale, scale * 0.75); ctx.fillStyle = tile.pattern;
    ctx.fillRect((camera.left - ox) / scale - 2, (camera.top - oy) / scale / 0.75 - 2, camera.viewW / scale + 4, camera.viewH / scale / 0.75 + 4);
    ctx.restore();
  }
  drawDeep(ctx, camera, time) {
    this.fill(ctx, camera, this.deep, time * 7, time * 4, 1.3);
  }
  /** Over the shallows, so the seabed shimmers. Skipped when there is no water in view. */
  drawSurface(ctx, camera, map, time) {
    const land = map.land, c = land.cell;
    const x0 = Math.max(0, Math.floor(camera.left / c) - 1), x1 = Math.min(land.cols - 2, Math.ceil((camera.left + camera.viewW) / c));
    const y0 = Math.max(0, Math.floor(camera.top / c) - 1), y1 = Math.min(land.rows - 2, Math.ceil((camera.top + camera.viewH) / c));
    let wet = false;
    for (let y = y0; y <= y1 && !wet; y += 2) for (let x = x0; x <= x1; x += 2) if (land.data[y * land.cols + x] < 24) { wet = true; break; }
    if (!wet) return false;
    const WAVES = 3; this.inland = map.inland; this.rock = map.cliff;
    for (let w = 0; w < WAVES; w++) {
      const t = (time / 8.5 + w / WAVES) % 1, level = lerp(-125, 13, Math.sin(Math.min(1, t * 1.18) * Math.PI / 2)), alpha = Math.sin(Math.PI * Math.pow(t, 0.85));
      // Trace the line once for a soft sheen, stamping lacy foam along it as we go.
      ctx.globalAlpha = alpha * 0.9;
      ctx.beginPath(); this.wave = w;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.traceCell(ctx, land, x, y, level, time, w);
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(206,234,230,0.12)'; ctx.lineWidth = 26; ctx.stroke(); ctx.lineWidth = 12; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    return true;
  }
  /** "Marching squares": where does a contour line cross this grid cell? */
  traceCell(ctx, f, x, y, level, time, w) {
    const i = y * f.cols + x, d = f.data, base = d[i];
    if (base < level - 70 || base > level + 70 || this.inland.sample(x * f.cell, y * f.cell) > 0.4 || this.rock.sample(x * f.cell, y * f.cell) < 10) return;      // ponds, streams and marsh are still, and surf never climbs rock
    const j = (px, py) => Math.sin(px * 0.9 + w * 2 + time * 0.3) * 7 + Math.sin(py * 0.7 + px * 0.37 - time * 0.2) * 7;
    const a = base - level + j(x, y), b = d[i + 1] - level + j(x + 1, y), c = d[i + f.cols + 1] - level + j(x + 1, y + 1), e = d[i + f.cols] - level + j(x, y + 1);
    const s = f.cell, X = x * s, Y = y * s; let n = 0, px = 0, py = 0;
    const hit = (hx, hy) => { if (n++ % 2 === 0) { px = hx; py = hy; } else {
      ctx.moveTo(px, py); ctx.lineTo(hx, hy);
      const r = hash2(x, y, w), s2 = 30 + r * 22, f2 = this.foam[Math.floor(r * 7.99)];
      ctx.drawImage(f2, (px + hx) / 2 - s2 / 2, (py + hy) / 2 - s2 * 0.36, s2, s2 * 0.72);
    } };
    if ((a > 0) !== (b > 0)) hit(X + s * a / (a - b), Y);
    if ((b > 0) !== (c > 0)) hit(X + s, Y + s * b / (b - c));
    if ((e > 0) !== (c > 0)) hit(X + s * e / (e - c), Y + s);
    if ((a > 0) !== (e > 0)) hit(X, Y + s * a / (a - e));
  }
}
