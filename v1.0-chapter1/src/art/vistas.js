'use strict';
/*
 * vistas.js — wide painted views: the title screen, the flash of somewhere
 * unfamiliar, and the figure on the cliff. Seen from the side, not from above.
 */
const Vistas = {
  cache: {},
  /** Mountain silhouette filled from its ridge line down to the bottom. */
  ridge(ctx, w, h, baseY, height, seed, color, freq = 3) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 3) ctx.lineTo(x, baseY - Math.pow(fbm(x / w * freq + seed, seed, 6, seed), 1.5) * height);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  },
  island(ctx, cx, baseY, halfW, height, seed, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(cx - halfW, baseY);
    for (let i = 0; i <= 240; i++) {
      const t = i / 240, dome = Math.pow(Math.sin(t * Math.PI), 0.85), peak = Math.exp(-Math.pow((t - 0.58) / 0.1, 2)) * 0.75 + Math.exp(-Math.pow((t - 0.36) / 0.13, 2)) * 0.28;
      ctx.lineTo(cx - halfW + t * halfW * 2, baseY - height * dome * (0.2 + fbm(t * 9 + seed, seed, 6, seed) * 0.3 + peak * (0.75 + fbm(t * 26, seed, 4, 9) * 0.4)));
    }
    ctx.lineTo(cx + halfW, baseY); ctx.closePath(); ctx.fill();
  },
  stars(ctx, w, h, n, seed) {
    const r = makeRng(seed);
    for (let i = 0; i < n; i++) { const y = r() * r() * h; ctx.fillStyle = `rgba(215,228,245,${r.range(0.15, 0.85) * (1 - y / h)})`; const s = r.range(0.5, 1.6); ctx.fillRect(r() * w, y, s, s); }
  },
  cached(name, w, h, paint) {
    const c = this.cache[name];
    if (c && c.width === w && c.height === h) return c;
    const n = makeCanvas(w, h); paint(n.getContext('2d'), w, h); this.cache[name] = n; return n;
  },
  moonX: 0.64,

  title(ctx, w, h, t) {
    const horizon = h * 0.63;
    ctx.drawImage(this.cached('title', w, h, (c) => {
      const g = c.createLinearGradient(0, 0, 0, horizon);
      g.addColorStop(0, '#070c18'); g.addColorStop(0.45, '#14273a'); g.addColorStop(0.8, '#3b5563'); g.addColorStop(1, '#8a8f84'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      this.stars(c, w, horizon, 320, 8);
      const mx = w * this.moonX, my = h * 0.25; Brush.softEllipse(c, mx, my, h * 0.5, h * 0.5, '150,190,205', 0.34); Brush.softEllipse(c, mx, my, h * 0.11, h * 0.11, '225,236,232', 0.7);
      c.fillStyle = '#e9ede2'; c.beginPath(); c.arc(mx, my, h * 0.042, 0, TAU); c.fill();
      for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(120,135,140,0.16)'; c.beginPath(); c.arc(mx + (hash2(i, 1) - 0.5) * h * 0.06, my + (hash2(i, 2) - 0.5) * h * 0.05, h * 0.008 * (0.5 + hash2(i, 3)), 0, TAU); c.fill(); }
      const r = makeRng(5); for (let i = 0; i < 26; i++) Brush.softEllipse(c, r() * w, h * r.range(0.28, 0.6), w * r.range(0.08, 0.24), h * r.range(0.008, 0.024), '165,180,180', r.range(0.05, 0.17));
      this.island(c, w * 0.17, horizon + 2, w * 0.2, h * 0.1, 7, '#34495a');
      this.island(c, w * 0.63, horizon + 2, w * 0.43, h * 0.42, 3, '#22384a');
      Brush.softEllipse(c, w * 0.6, horizon - h * 0.03, w * 0.5, h * 0.07, '140,160,162', 0.42);
      this.island(c, w * 0.69, horizon + 3, w * 0.4, h * 0.2, 12, '#122231');
      for (let i = 0; i < 330; i++) {                       // treeline on the nearest shore
        const x = w * (0.35 + r() * 0.68), k = Math.sin(clamp((x / w - 0.31) / 0.76, 0, 1) * Math.PI), th = h * r.range(0.012, 0.034) * (0.4 + k), by = horizon + 3 - h * 0.022 * k * r();
        c.fillStyle = '#0c1823'; c.beginPath(); c.moveTo(x - th * 0.26, by); c.lineTo(x, by - th); c.lineTo(x + th * 0.26, by); c.fill();
      }
      Brush.softEllipse(c, w * 0.66, horizon, w * 0.44, h * 0.026, '150,172,174', 0.4);
      const s = c.createLinearGradient(0, horizon, 0, h); s.addColorStop(0, '#56717a'); s.addColorStop(0.14, '#23414f'); s.addColorStop(1, '#050b13'); c.fillStyle = s; c.fillRect(0, horizon, w, h);
    }), 0, 0);
    // Moonlight on the water, one short dash at a time.
    const mx = w * this.moonX;
    for (let i = 0; i < 190; i++) {
      const d = Math.pow(hash2(i, 5), 1.5), y = horizon + 2 + d * (h - horizon), spread = w * (0.02 + d * 0.16), x = mx + (hash2(i, 6) - 0.5) * 2 * spread + Math.sin(t * 0.7 + i) * 6 * d;
      const a = (0.5 + 0.5 * Math.sin(t * (0.8 + hash2(i, 7) * 1.6) + i * 2.4)) * (0.62 - d * 0.42), l = w * (0.004 + d * 0.034);
      ctx.fillStyle = `rgba(205,226,222,${a})`; ctx.fillRect(x - l / 2, y, l, 1 + d * 2.2);
    }
    for (let i = 0; i < 70; i++) { const d = Math.pow(hash2(i, 15), 1.3), y = horizon + 6 + d * (h - horizon); ctx.fillStyle = `rgba(150,185,195,${(0.5 + 0.5 * Math.sin(t * 0.9 + i)) * 0.14})`; ctx.fillRect(((hash2(i, 16) * w + t * 5 * (0.3 + d)) % w), y, w * (0.01 + d * 0.05), 1 + d); }
    for (let i = 0; i < 4; i++) { const x = ((i * 0.31 * w + t * (5 + i * 2)) % (w * 1.5)) - w * 0.25; Brush.softEllipse(ctx, x, horizon - h * (0.01 + i * 0.018), w * 0.26, h * 0.03, '165,182,184', 0.13); }
    // The near beach, and the light that should not be there.
    ctx.drawImage(this.cached('titleFront', w, h, (c) => {
      c.fillStyle = '#05090e'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.86); for (let x = 0; x <= w * 0.62; x += 4) c.lineTo(x, h * (0.86 + 0.14 * Math.pow(x / (w * 0.6), 1.7)) + fbm(x / 60, 1, 4, 3) * h * 0.02 - h * 0.01); c.lineTo(w * 0.62, h); c.fill();
      const r = makeRng(12); c.strokeStyle = '#05090e'; c.lineCap = 'round';
      for (let i = 0; i < 130; i++) { const x = r() * w * 0.3, y = h * (0.875 + 0.14 * Math.pow(x / (w * 0.6), 1.7)), l = h * r.range(0.02, 0.075); c.lineWidth = r.range(1, 2.4); c.beginPath(); c.moveTo(x, y + 4); c.quadraticCurveTo(x + l * 0.1, y - l * 0.6, x + l * r.range(0.1, 0.6), y - l); c.stroke(); }
      const v = c.createRadialGradient(w / 2, h * 0.48, h * 0.35, w / 2, h * 0.5, w * 0.68); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,2,6,0.78)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    }), 0, 0);
    const blink = Math.pow(Math.max(0, Math.sin(t * 0.42)), 6), lx = w * 0.735, ly = horizon - h * 0.135;
    Brush.softEllipse(ctx, lx, ly, h * 0.04, h * 0.04, '70,170,255', 0.55 * blink); ctx.fillStyle = `rgba(215,242,255,${blink})`; ctx.beginPath(); ctx.arc(lx, ly, h * 0.0024, 0, TAU); ctx.fill();
  },

  /** "A mysterious flash of an unfamiliar location": a city under a wrong sky. */
  flash(ctx, w, h, t) {
    ctx.drawImage(this.cached('flash', w, h, (c) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#030914'); g.addColorStop(0.5, '#0f4d78'); g.addColorStop(0.72, '#a8dcec'); g.addColorStop(1, '#0a1c2c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const r = makeRng(44);
      c.save(); c.translate(w / 2, h * 0.4); Brush.softEllipse(c, 0, 0, h * 0.6, h * 0.6, '160,225,255', 0.5); c.fillStyle = '#02060c'; c.beginPath(); c.arc(0, 0, h * 0.17, 0, TAU); c.fill(); c.strokeStyle = '#e6f8ff'; c.lineWidth = h * 0.006; c.stroke(); c.restore();
      for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 34 - layer * 8; i++) {
        const x = r() * w, gap = Math.abs(x / w - 0.5), bw = w * r.range(0.008, 0.024) * (1 + layer * 0.6), bh = h * r.range(0.12, 0.4) * (0.4 + gap * 1.8) * (1 + layer * 0.16);
        c.fillStyle = ['#316a8a', '#12354c', '#040c16'][layer]; c.beginPath(); c.moveTo(x - bw, h); c.lineTo(x - bw * 0.7, h * (0.76 + layer * 0.07) - bh); c.lineTo(x, h * (0.72 + layer * 0.07) - bh * 1.22); c.lineTo(x + bw * 0.7, h * (0.76 + layer * 0.07) - bh); c.lineTo(x + bw, h); c.fill();
        if (layer === 1) for (let k = 0; k < 6; k++) if (r.chance(0.5)) { c.fillStyle = 'rgba(200,240,255,0.8)'; c.fillRect(x + r.range(-0.4, 0.4) * bw, h * 0.8 - r() * bh, 1.5, 3); }
      }
      const f = c.createLinearGradient(0, h * 0.8, 0, h); f.addColorStop(0, 'rgba(4,12,22,0)'); f.addColorStop(0.3, '#040c16'); c.fillStyle = f; c.fillRect(0, h * 0.8, w, h);
      c.fillStyle = '#0c2a40'; c.beginPath(); c.moveTo(w * 0.47, h * 0.8); c.lineTo(w * 0.53, h * 0.8); c.lineTo(w * 0.66, h); c.lineTo(w * 0.34, h); c.fill();
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const k = i / 9, x = w / 2 + s * w * lerp(0.035, 0.19, k * k), y = h * lerp(0.8, 1.02, k * k), sz = h * lerp(0.025, 0.12, k * k); c.fillStyle = '#01050a'; c.beginPath(); c.ellipse(x, y - sz * 0.8, sz * 0.13, sz * 0.15, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - sz * 0.22, y); c.quadraticCurveTo(x, y - sz * 1.2, x + sz * 0.22, y); c.fill(); }
    }), Math.sin(t * 41) * 5, Math.cos(t * 37) * 4);
    Sigil.glow(ctx, w / 2, h * 0.4, h * 0.2, 0.6 + Math.sin(t * 30) * 0.4);
  },

  /** The final glimpse. `figure` is how visible they are, 0..1. */
  cliff(ctx, w, h, t, figure) {
    ctx.drawImage(this.cached('cliff', w, h, (c) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#040812'); g.addColorStop(0.5, '#10233a'); g.addColorStop(0.8, '#3a5a6a'); g.addColorStop(1, '#0d1a24'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      this.stars(c, w, h * 0.8, 420, 77); Brush.softEllipse(c, w * 0.57, h * 0.36, h * 0.62, h * 0.62, '140,185,210', 0.36); Brush.softEllipse(c, w * 0.57, h * 0.36, h * 0.2, h * 0.2, '225,238,240', 0.5); c.fillStyle = '#e3ebe6'; c.beginPath(); c.arc(w * 0.57, h * 0.36, h * 0.125, 0, TAU); c.fill();
      for (let i = 0; i < 12; i++) Brush.softEllipse(c, w * 0.57 + (hash2(i, 1) - 0.5) * h * 0.19, h * 0.36 + (hash2(i, 2) - 0.5) * h * 0.17, h * 0.022 * (0.4 + hash2(i, 3)), h * 0.018 * (0.4 + hash2(i, 4)), '125,145,155', 0.35);
      this.ridge(c, w, h, h * 0.95, h * 0.4, 4, '#1d3546', 3); Brush.softEllipse(c, w * 0.5, h * 0.86, w * 0.7, h * 0.12, '150,180,190', 0.3);
      const top = h * 0.56, cg = c.createLinearGradient(0, top, 0, h); cg.addColorStop(0, '#060d15'); cg.addColorStop(1, '#010306'); c.fillStyle = cg; c.beginPath(); c.moveTo(w, h); c.lineTo(w, top - h * 0.06);
      for (let x = w; x > w * 0.5; x -= 4) c.lineTo(x, top - (x / w - 0.5) * h * 0.1 + fbm(x / 40, 2, 4, 6) * h * 0.02); c.lineTo(w * 0.502, top + h * 0.04); let cx = w * 0.515; for (let y = top + h * 0.05; y < h; y += h * 0.04) { c.lineTo(cx + fbm(y / 22, 3, 3, 2) * w * 0.035, y); cx += w * 0.006; } c.lineTo(cx, h); c.closePath(); c.fill();
      const r = makeRng(3); c.strokeStyle = '#060d15'; for (let i = 0; i < 150; i++) { const x = w * r.range(0.53, 1), y = top - (x / w - 0.5) * h * 0.1 + h * 0.014, l = h * r.range(0.008, 0.03); c.lineWidth = r.range(0.8, 2); c.beginPath(); c.moveTo(x, y); c.lineTo(x + l * r.range(-0.2, 0.6), y - l); c.stroke(); }
    }), 0, 0);
    if (figure > 0) {
      const x = w * 0.578, y = h * 0.562, s = h * 0.105, wind = Math.sin(t * 1.7) * 0.06;
      ctx.globalAlpha = figure; ctx.fillStyle = '#02050a';
      ctx.beginPath(); ctx.moveTo(x - s * 0.15, y); ctx.quadraticCurveTo(x - s * 0.2, y - s * 0.45, x - s * 0.1, y - s * 0.76); ctx.quadraticCurveTo(x - s * 0.1, y - s, x, y - s); ctx.quadraticCurveTo(x + s * 0.1, y - s, x + s * 0.1, y - s * 0.76); ctx.quadraticCurveTo(x + s * 0.17, y - s * 0.45, x + s * (0.3 + wind), y - s * 0.02); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x + s * 0.06, y - s * 0.72); ctx.quadraticCurveTo(x + s * 0.4, y - s * (0.74 + wind), x + s * 0.62, y - s * (0.56 - wind * 2)); ctx.quadraticCurveTo(x + s * 0.4, y - s * 0.6, x + s * 0.08, y - s * 0.62); ctx.fill();
      ctx.lineWidth = Math.max(1.5, s * 0.03); ctx.strokeStyle = '#02050a'; ctx.beginPath(); ctx.moveTo(x - s * 0.24, y + s * 0.02); ctx.lineTo(x - s * 0.25, y - s * 1.18); ctx.stroke();
      ctx.globalAlpha = 1;
      const e = Math.max(0, figure * 2 - 1) * (0.7 + 0.3 * Math.sin(t * 3)); Sigil.glow(ctx, x - s * 0.005, y - s * 0.5, s * 0.15, e);
    }
    for (let i = 0; i < 5; i++) { const x = ((i * 0.27 * w + t * (12 + i * 3)) % (w * 1.5)) - w * 0.25; Brush.softEllipse(ctx, x, h * (0.83 + i * 0.03), w * 0.3, h * 0.05, '140,170,185', 0.12); }
  }
};
