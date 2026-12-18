'use strict';
/*
 * vistaScenes.js — more painted views, used by the opening and by memories:
 *   storm     a small boat in a storm, seen from the side
 *   hand      a hand holding the metallic object
 *   stranger  somebody standing in the rain
 *   coast     the whole island from the sea, at dawn, in four layers that slide past each other
 * Each is called as Vistas.name(ctx, w, h, secondsSinceItAppeared, options).
 */
Object.assign(Vistas, {
  rain(ctx, w, h, t, n, alpha) {
    ctx.strokeStyle = `rgba(190,212,226,${alpha})`; ctx.lineWidth = Math.max(1, h / 700); ctx.beginPath();
    for (let i = 0; i < n; i++) { const s = 0.7 + hash2(i, 2) * 0.6, x = ((hash2(i, 1) * 1.3 - t * 0.35 * s) % 1.3 + 1.3) % 1.3 * w, y = ((hash2(i, 3) + t * 1.9 * s) % 1) * h * 1.1; ctx.moveTo(x, y); ctx.lineTo(x - h * 0.012 * s, y + h * 0.055 * s); }
    ctx.stroke();
  },
  /** One band of sea: a wavy edge, filled down to the bottom. Returns its height at x. */
  swell(ctx, w, h, y, size, t, seed, color, crest) {
    const at = (x) => y + (Math.sin(x / w * 9 + t * 0.9 + seed) * 0.6 + Math.sin(x / w * 21 - t * 1.4 + seed * 2) * 0.26 + Math.sin(x / w * 47 + t * 2.1 + seed) * 0.12) * size;
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w + 8; x += 8) ctx.lineTo(x, at(x)); ctx.lineTo(w, h); ctx.fill();
    if (crest) { ctx.strokeStyle = crest; ctx.lineWidth = h * 0.003; ctx.beginPath(); let pen = false; for (let x = 0; x <= w + 8; x += 8) { if (at(x) < at(x + 30) - size * 0.02 || at(x) < y - size * 0.3) { if (pen) ctx.lineTo(x, at(x)); else ctx.moveTo(x, at(x)); pen = true; } else pen = false; } ctx.stroke(); }
    return at;
  },

  /** o: zoom, bolt (lightning 0..1), glow (the object in the boat 0..1). */
  storm(ctx, w, h, t, o) {
    const zoom = o.zoom || 1, bolt = o.bolt || 0, glow = o.glow || 0; ctx.save(); ctx.fillStyle = '#04070c'; ctx.fillRect(0, 0, w, h);
    ctx.translate(w * 0.5, h * 0.56); ctx.scale(zoom, zoom); ctx.rotate(Math.sin(t * 0.7) * 0.02); ctx.translate(-w * 0.5, -h * 0.56);
    ctx.drawImage(this.cached('stormSky', w, h, (c) => {
      const g = c.createLinearGradient(0, 0, 0, h * 0.7); g.addColorStop(0, '#05080e'); g.addColorStop(0.7, '#16222d'); g.addColorStop(1, '#33444d'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = makeRng(61);
      for (let i = 0; i < 70; i++) Brush.softEllipse(c, r() * w, r() * h * 0.42, w * r.range(0.07, 0.2), h * r.range(0.03, 0.1), r.chance(0.5) ? '8,12,18' : '62,78,90', r.range(0.1, 0.34));
      this.island(c, w * 0.74, h * 0.56, w * 0.2, h * 0.1, 5, '#101a23');
    }), 0, 0);
    if (bolt > 0.01) {
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(120,150,185,${bolt * 0.4})`; ctx.fillRect(-w, -h, w * 3, h * 1.6); ctx.strokeStyle = `rgba(228,240,255,${bolt})`; ctx.lineWidth = h * 0.004; ctx.lineJoin = 'round';
      for (const [sx, n, seed] of [[0.78, 13, 1], [0.765, 5, 7]]) { let x = w * sx, y = n > 10 ? 0 : h * 0.2; ctx.beginPath(); ctx.moveTo(x, y); for (let i = 0; i < n; i++) { x += (hash2(i, seed) - 0.55) * w * 0.035; y += h * 0.043; ctx.lineTo(x, y); } ctx.stroke(); } ctx.globalCompositeOperation = 'source-over';
    }
    this.swell(ctx, w, h, h * 0.57, h * 0.02, t * 0.8, 1, '#1a2b36', 'rgba(150,180,190,0.16)'); this.swell(ctx, w, h, h * 0.6, h * 0.032, t, 4, '#13222d', 'rgba(170,200,208,0.22)');
    const line = this.swell(ctx, w, h, h * 0.65, h * 0.045, t * 1.05, 2, '#0e1b25', 'rgba(190,215,220,0.3)'), bx = w * 0.5, by = line(bx), tilt = Math.atan2(line(bx + w * 0.05) - line(bx - w * 0.05), w * 0.1), s = h * 0.17;
    ctx.save(); ctx.translate(bx, by + s * 0.1); ctx.rotate(tilt * 1.25); this.boatAndTwo(ctx, s, t, glow); ctx.restore();
    this.swell(ctx, w, h, h * 0.735, h * 0.06, t * 1.25, 6, '#09141c', 'rgba(200,222,226,0.36)'); this.swell(ctx, w, h * 1.4, h * 0.88, h * 0.08, t * 1.5, 9, '#050c12', 'rgba(170,200,206,0.2)');
    ctx.restore(); this.rain(ctx, w, h, t, 240, 0.3 + bolt * 0.3);
  },
  /** An open boat with one person rowing and one bent over something. Their faces are hidden. */
  boatAndTwo(ctx, s, t, glow) {
    const row = Math.sin(t * 2.1); ctx.lineCap = ctx.lineJoin = 'round';
    if (glow > 0.01) { Brush.softEllipse(ctx, s * 0.3, -s * 0.2, s * 0.9, s * 0.7, '70,165,255', 0.5 * glow); }
    ctx.fillStyle = '#020508';
    const body = (x, lean, size) => { ctx.beginPath(); ctx.moveTo(x - s * 0.16 * size, 0); ctx.quadraticCurveTo(x - s * 0.17 * size + lean, -s * 0.36 * size, x - s * 0.07 * size + lean, -s * 0.46 * size); ctx.quadraticCurveTo(x - s * 0.08 * size + lean, -s * 0.62 * size, x + s * 0.02 * size + lean, -s * 0.62 * size); ctx.quadraticCurveTo(x + s * 0.12 * size + lean, -s * 0.6 * size, x + s * 0.09 * size + lean, -s * 0.44 * size); ctx.quadraticCurveTo(x + s * 0.19 * size + lean * 0.5, -s * 0.3 * size, x + s * 0.17 * size, 0); ctx.fill(); };
    body(-s * 0.3, row * s * 0.06, 1); body(s * 0.34, -s * 0.07, 0.92);
    ctx.strokeStyle = '#020508'; ctx.lineWidth = s * 0.035; ctx.beginPath(); ctx.moveTo(-s * 0.24 + row * s * 0.05, -s * 0.28); ctx.lineTo(-s * 0.05, -s * 0.16); ctx.lineTo(s * 0.18 - row * s * 0.18, s * 0.24); ctx.stroke();
    if (glow > 0.01) { ctx.globalCompositeOperation = 'lighter'; Brush.softEllipse(ctx, s * 0.17, -s * 0.19, s * 0.2, s * 0.2, '120,200,255', 0.8 * glow); Sigil.glow(ctx, s * 0.17, -s * 0.19, s * 0.13, glow * (0.8 + 0.2 * Math.sin(t * 7))); ctx.globalCompositeOperation = 'source-over'; }
    const g = ctx.createLinearGradient(0, -s * 0.14, 0, s * 0.24); g.addColorStop(0, '#1b2730'); g.addColorStop(1, '#04080c'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-s * 0.98, -s * 0.2); ctx.quadraticCurveTo(0, -s * 0.02, s * 1.02, -s * 0.26); ctx.quadraticCurveTo(s * 0.74, s * 0.26, s * 0.2, s * 0.26); ctx.lineTo(-s * 0.4, s * 0.26); ctx.quadraticCurveTo(-s * 0.82, s * 0.2, -s * 0.98, -s * 0.2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,175,185,0.4)'; ctx.lineWidth = s * 0.016; ctx.beginPath(); ctx.moveTo(-s * 0.98, -s * 0.2); ctx.quadraticCurveTo(0, -s * 0.02, s * 1.02, -s * 0.26); ctx.stroke(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; for (const k of [0.08, 0.16]) { ctx.beginPath(); ctx.moveTo(-s * 0.86, -s * 0.2 + s * k); ctx.quadraticCurveTo(0, -s * 0.02 + s * k, s * 0.88, -s * 0.24 + s * k); ctx.stroke(); }
  },

  /** o.glow 0..1. A wet hand, palm up, and the object lying in it. */
  hand(ctx, w, h, t, o) {
    const glow = o.glow || 0, s = h * 0.5, tremble = Math.sin(t * 23) * h * 0.0014; ctx.fillStyle = '#03060a'; ctx.fillRect(0, 0, w, h);
    Brush.softEllipse(ctx, w * 0.5, h * 0.46, h * 0.7, h * 0.6, '38,92,140', 0.35 * glow); Brush.softEllipse(ctx, w * 0.5, h * 0.9, w * 0.5, h * 0.4, '46,60,72', 0.3);
    ctx.save(); ctx.translate(w * 0.5 + tremble, h * 0.6 + Math.sin(t * 0.8) * h * 0.006); ctx.scale(1 + t * 0.012, 1 + t * 0.012); ctx.rotate(-0.12); ctx.lineCap = ctx.lineJoin = 'round';
    const skin = (x0, y0, x1, y1) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#8f7059'); g.addColorStop(0.55, '#5d4639'); g.addColorStop(1, '#241b19'); return g; };
    const finger = (pts, wide) => { for (const [k, c] of [[1.18, '#0b0807'], [1, null]]) { ctx.lineWidth = wide * k; ctx.strokeStyle = c || skin(pts[2][0], pts[2][1], pts[0][0], pts[0][1]); ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.quadraticCurveTo(...pts[1], ...pts[2]); ctx.stroke(); } ctx.strokeStyle = 'rgba(20,12,10,0.5)'; ctx.lineWidth = wide * 0.05; for (const k of [0.4, 0.68]) { const x = lerp(lerp(pts[0][0], pts[1][0], k), lerp(pts[1][0], pts[2][0], k), k), y = lerp(lerp(pts[0][1], pts[1][1], k), lerp(pts[1][1], pts[2][1], k), k); ctx.beginPath(); ctx.arc(x, y, wide * 0.4, 0.2, 2.6); ctx.stroke(); } };
    // The sleeve and wrist come in from below.
    const g = ctx.createLinearGradient(-s * 0.4, 0, s * 0.4, 0); g.addColorStop(0, '#22353c'); g.addColorStop(0.5, '#3a545c'); g.addColorStop(1, '#101b21'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-s * 0.36, s * 1.1); ctx.lineTo(-s * 0.27, s * 0.5); ctx.quadraticCurveTo(0, s * 0.6, s * 0.28, s * 0.47); ctx.lineTo(s * 0.44, s * 1.1); ctx.fill();
    for (const [i, x] of [[0, -0.25], [1, -0.085], [2, 0.08], [3, 0.235]]) { const l = [0.5, 0.58, 0.55, 0.42][i]; finger([[x * s, -s * 0.02], [x * s * 1.25, -s * l * 0.7], [x * s * 1.08, -s * l]], s * 0.135); }
    ctx.fillStyle = skin(-s * 0.2, -s * 0.2, s * 0.2, s * 0.55); ctx.beginPath(); ctx.moveTo(-s * 0.32, -s * 0.06); ctx.quadraticCurveTo(0, -s * 0.16, s * 0.31, -s * 0.06); ctx.quadraticCurveTo(s * 0.36, s * 0.28, s * 0.2, s * 0.55); ctx.lineTo(-s * 0.19, s * 0.57); ctx.quadraticCurveTo(-s * 0.36, s * 0.3, -s * 0.32, -s * 0.06); ctx.fill();
    ctx.strokeStyle = 'rgba(24,14,11,0.55)'; ctx.lineWidth = s * 0.012; for (const [a, b, c, d, e, f] of [[-0.24, 0.02, -0.02, 0.1, 0.22, 0], [-0.22, 0.12, 0, 0.18, 0.16, 0.1], [-0.12, -0.02, -0.16, 0.26, -0.02, 0.46]]) { ctx.beginPath(); ctx.moveTo(a * s, b * s); ctx.quadraticCurveTo(c * s, d * s, e * s, f * s); ctx.stroke(); }
    // The object: the same shape as its picture in the backpack.
    ctx.save(); ctx.translate(0, s * 0.1); const k = s * 0.0082; ctx.scale(k, k); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(3, 8, 24, 22, 0, 0, TAU); ctx.fill(); ITEMS.relic.icon(ctx); ctx.restore();
    finger([[-s * 0.3, s * 0.3], [-s * 0.46, s * 0.06], [-s * 0.2, s * 0.02]], s * 0.15);
    ctx.globalCompositeOperation = 'lighter'; Brush.softEllipse(ctx, 0, s * 0.1, s * 0.5, s * 0.46, '80,170,255', 0.55 * glow); Sigil.glow(ctx, 0, s * 0.1, s * 0.25, glow); ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    this.rain(ctx, w, h, t, 60, 0.24);
  },

  /** o.seen 0..1: lit from behind for an instant. Very tall, and the head is wrong. */
  stranger(ctx, w, h, t, o) {
    const seen = o.seen === undefined ? 1 : o.seen; ctx.drawImage(this.cached('strangerSky', w, h, (c) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#26323d'); g.addColorStop(0.6, '#8ba0ab'); g.addColorStop(1, '#2a363f'); c.fillStyle = g; c.fillRect(0, 0, w, h); const r = makeRng(15); for (let i = 0; i < 40; i++) Brush.softEllipse(c, r() * w, r() * h * 0.7, w * r.range(0.08, 0.2), h * r.range(0.04, 0.12), r.chance(0.5) ? '30,40,50' : '170,188,198', r.range(0.1, 0.3));
      for (let i = 0; i < 17; i++) { const x = w * (i / 16 + r.range(-0.02, 0.02)), b = h * r.range(0.008, 0.022); if (Math.abs(x / w - 0.52) < 0.09) continue; c.fillStyle = '#0b1117'; c.beginPath(); c.moveTo(x - b * 1.6, h); c.lineTo(x - b, 0); c.lineTo(x + b, 0); c.lineTo(x + b * 1.6, h); c.fill(); } }), 0, 0);
    const x = w * 0.52, y = h * 1.02, s = h * 0.82; ctx.fillStyle = '#020407'; ctx.beginPath(); ctx.moveTo(x - s * 0.17, y); ctx.quadraticCurveTo(x - s * 0.15, y - s * 0.5, x - s * 0.1, y - s * 0.74); ctx.quadraticCurveTo(x - s * 0.06, y - s * 0.82, x - s * 0.035, y - s * 0.83); ctx.lineTo(x + s * 0.035, y - s * 0.83); ctx.quadraticCurveTo(x + s * 0.07, y - s * 0.82, x + s * 0.1, y - s * 0.74); ctx.quadraticCurveTo(x + s * 0.14, y - s * 0.45, x + s * 0.19, y); ctx.fill();
    ctx.lineCap = 'round'; ctx.strokeStyle = '#020407'; ctx.lineWidth = s * 0.028; for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + k * s * 0.09, y - s * 0.72); ctx.quadraticCurveTo(x + k * s * 0.17, y - s * 0.46, x + k * s * 0.135, y - s * 0.2); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, y - s * 0.91, s * 0.062, s * 0.088, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#7f95a1'; ctx.beginPath(); ctx.ellipse(x, y - s * 0.905, s * 0.03, s * 0.05, 0, 0, TAU); ctx.fill();        // you can see the sky through where its face should be
    this.rain(ctx, w, h, t, 170, 0.35); ctx.fillStyle = `rgba(2,4,8,${0.97 * (1 - seen)})`; ctx.fillRect(0, 0, w, h);
  },

  /** o.k 0..1: how far the view has travelled along the coast. */
  coast(ctx, w, h, t, o) {
    const k = o.k || 0, W = Math.round(w * 1.7), layer = (name, speed, paint) => ctx.drawImage(this.cached(name, W, h, paint), -k * (W - w) * speed, 0), horizon = h * 0.6;
    layer('coastSky', 0.12, (c) => {
      const g = c.createLinearGradient(0, 0, 0, horizon); g.addColorStop(0, '#6d8a9b'); g.addColorStop(0.55, '#b9c4bd'); g.addColorStop(1, '#e8d3ac'); c.fillStyle = g; c.fillRect(0, 0, W, h); const r = makeRng(33); Brush.softEllipse(c, W * 0.22, horizon * 0.82, h * 0.7, h * 0.5, '255,232,184', 0.6);
      for (let i = 0; i < 46; i++) Brush.softEllipse(c, r() * W, h * r.range(0.05, 0.5), W * r.range(0.05, 0.16), h * r.range(0.01, 0.035), r.chance(0.6) ? '238,232,214' : '120,140,150', r.range(0.1, 0.34));
      this.ridge(c, W, h, horizon * 1.02, h * 0.62, 21, '#93a6a8', 4.4);                        // the heights, far away
    });
    layer('coastFar', 0.4, (c) => {
      const r = makeRng(8); this.ridge(c, W, h, horizon * 1.03, h * 0.5, 34, '#6c8482', 6); Brush.softEllipse(c, W * 0.5, horizon, W * 0.6, h * 0.1, '214,214,196', 0.5);
      // The falls, and what is left of the ruins, standing on the skyline.
      c.fillStyle = 'rgba(236,242,238,0.85)'; c.fillRect(W * 0.3, horizon - h * 0.15, h * 0.008, h * 0.12);
      const stone = (x, top, wide) => { const X = W * x, y0 = horizon - h * 0.05, y1 = horizon - h * top, b = h * wide; c.fillStyle = '#5b7073'; c.beginPath(); c.moveTo(X - b * 1.15, y0); c.lineTo(X - b * 0.9, y1 + h * 0.012); c.lineTo(X - b * 0.3, y1); c.lineTo(X + b * 0.2, y1 + h * 0.016); c.lineTo(X + b * 0.92, y1 + h * 0.004); c.lineTo(X + b * 1.15, y0); c.fill(); c.fillStyle = 'rgba(40,56,60,0.45)'; c.fillRect(X + b * 0.2, y1 + h * 0.02, b * 0.8, y0 - y1 - h * 0.02); };
      for (const [x, top, wide] of [[0.575, 0.14, 0.013], [0.6, 0.27, 0.016], [0.622, 0.19, 0.014], [0.646, 0.28, 0.016], [0.7, 0.2, 0.05], [0.745, 0.25, 0.015], [0.765, 0.15, 0.014]]) stone(x, top, wide);
      c.fillStyle = '#5b7073'; c.beginPath(); c.moveTo(W * 0.589, horizon - h * 0.265); c.lineTo(W * 0.657, horizon - h * 0.282); c.lineTo(W * 0.658, horizon - h * 0.252); c.lineTo(W * 0.59, horizon - h * 0.238); c.fill(); Sigil.draw(c, W * 0.7, horizon - h * 0.145, h * 0.06, 'rgba(34,48,54,0.85)', 8);
      Brush.softEllipse(c, W * 0.67, horizon - h * 0.1, W * 0.14, h * 0.09, '196,202,190', 0.4);
      for (let i = 0; i < 340; i++) { const x = r() * W, th = h * r.range(0.02, 0.05), by = horizon - h * 0.05 + h * 0.05 * r(); c.fillStyle = '#47605c'; c.beginPath(); c.moveTo(x - th * 0.28, by); c.lineTo(x, by - th); c.lineTo(x + th * 0.28, by); c.fill(); }
    });
    layer('coastNear', 1, (c) => {
      const r = makeRng(19), edge = (x) => horizon - h * 0.06 - fbm(x / W * 7, 3, 5, 12) * h * 0.1; c.fillStyle = '#1c3230'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= W; x += 5) c.lineTo(x, edge(x)); c.lineTo(W, h); c.fill();
      for (let i = 0; i < 760; i++) { const x = r() * W, d = r(), th = h * r.range(0.05, 0.11) * (0.7 + d * 0.6), by = lerp(edge(x), horizon + h * 0.05, d) + h * 0.02; c.fillStyle = rgb(...mixColor([44, 70, 62], [14, 28, 28], d * 0.7 + r() * 0.3)); c.beginPath(); if (i % 3) { c.moveTo(x - th * 0.24, by); c.lineTo(x, by - th); c.lineTo(x + th * 0.24, by); } else c.ellipse(x, by - th * 0.5, th * 0.34, th * 0.5, 0, 0, TAU); c.fill(); if (d < 0.55) { c.fillStyle = 'rgba(188,190,140,0.16)'; c.beginPath(); c.ellipse(x - th * 0.08, by - th * 0.74, th * 0.13, th * 0.2, 0.2, 0, TAU); c.fill(); } }
      const g = c.createLinearGradient(0, horizon + h * 0.02, 0, horizon + h * 0.15); g.addColorStop(0, '#b59f78'); g.addColorStop(1, '#e0caa0'); c.fillStyle = g; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= W; x += 6) c.lineTo(x, horizon + h * 0.045 + fbm(x / W * 12, 7, 4, 3) * h * 0.03); c.lineTo(W, h); c.fill();
      for (let i = 0; i < 60; i++) { const x = r() * W, s = h * r.range(0.006, 0.026); c.fillStyle = '#3c4443'; c.beginPath(); c.ellipse(x, horizon + h * r.range(0.07, 0.12), s * 1.4, s, 0, 0, TAU); c.fill(); }
      const bx = W * 0.8, by = horizon + h * 0.1, s = h * 0.05; c.fillStyle = '#2a211b'; c.beginPath(); c.moveTo(bx - s, by - s * 0.3); c.quadraticCurveTo(bx - s * 0.5, by + s * 0.2, bx - s * 0.05, by); c.lineTo(bx - s * 0.2, by - s * 0.3); c.fill(); c.beginPath(); c.moveTo(bx + s * 0.2, by - s * 0.1); c.quadraticCurveTo(bx + s * 0.7, by + s * 0.1, bx + s * 1.1, by - s * 0.6); c.lineTo(bx + s * 0.4, by - s * 0.4); c.fill();
      c.fillStyle = '#b2402f'; c.beginPath(); c.ellipse(bx + s * 3.1, by + s * 0.1, s * 0.22, s * 0.08, 0, 0, TAU); c.fill(); c.fillStyle = '#2b3a40'; c.beginPath(); c.ellipse(bx + s * 3.5, by + s * 0.1, s * 0.4, s * 0.11, 0, 0, TAU); c.fill();       // you, very small
    });
    // The sea in front, running up the sand and back.
    const run = Math.sin(t * 0.9) * h * 0.008; this.swell(ctx, w, h, h * 0.75 - run, h * 0.008, t, 3, '#a9c2ba', 'rgba(255,255,250,0.9)'); this.swell(ctx, w, h, h * 0.775 - run * 0.6, h * 0.009, t * 1.1, 5, '#5f8c8c', 'rgba(235,245,240,0.5)'); this.swell(ctx, w, h, h * 0.83, h * 0.012, t * 1.2, 7, '#2f5a61', 'rgba(200,225,222,0.3)'); this.swell(ctx, w, h, h * 0.9, h * 0.016, t * 1.3, 9, '#1b3c45', 'rgba(170,205,205,0.2)');
    ctx.strokeStyle = 'rgba(40,52,56,0.8)'; ctx.lineWidth = h * 0.0024; for (let i = 0; i < 7; i++) { const x = ((hash2(i, 8) * 1.4 + t * (0.016 + hash2(i, 9) * 0.01)) % 1.4 - 0.2) * w, y = h * (0.2 + hash2(i, 10) * 0.2) + Math.sin(t + i) * h * 0.006, f = Math.sin(t * 5 + i * 2) * 0.5 + 0.5, s = h * 0.012; ctx.beginPath(); ctx.moveTo(x - s, y - s * f); ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.5 * f, x, y); ctx.quadraticCurveTo(x + s * 0.3, y - s * 0.5 * f, x + s, y - s * f); ctx.stroke(); }
    for (let i = 0; i < 4; i++) Brush.softEllipse(ctx, ((i * 0.37 + t * 0.012) % 1.5 - 0.25) * w, h * (0.5 + i * 0.03), w * 0.28, h * 0.035, '225,225,210', 0.16);
  }
});
