'use strict';
/*
 * landmarks.js (world) — puts the far-seen places on the island, and draws the
 * things about them that change: lanterns, smoke, lit windows, lights on the sea.
 *
 * None of these places is marked for you. They are meant to be noticed:
 *   - smoke rises high above the trees, so it can be seen from far away
 *   - the Lantern Tree and the Ribs are tall enough to show over the forest
 *   - at night, a light just off the edge of the screen glows faintly at that edge
 *
 * `build` runs once, after the camps, while the island is being made. It clears
 * the ground the same way the camps do, so nothing else on the island moves.
 */
const Landmarks = {
  SITES: {
    lanternTree: { x: 4300, y: 2180, r: 260 },
    ribs:        { x: 5600, y: 4480, r: 250 },
    lodge:       { x: 760,  y: 3020, r: 210 },
    observatory: { x: 7400, y: 1560, r: 150 }
  },

  build(map) {
    const A = LandmarkArt.set, P = map.places, S = this.SITES;
    for (const id in S) { const s = S[id]; P[id] = { x: s.x, y: s.y, rx: s.r, ry: s.r * 0.8 }; CampBuilder.clear(map, s); }

    // --- The Lantern Tree ---
    const t = P.lanternTree;
    map.addProp(CampPainter.ground(makeRng(31), 220, 130), t.x, t.y + 10, { flat: true });
    map.addProp(A.lanternTree, t.x, t.y, { canopy: true, tall: 820, wide: 420 });
    map.addCircle(t.x, t.y - 8, 44); for (const s of [-1, 1]) map.addCircle(t.x + s * 70, t.y + 4, 16, { low: true });
    map.lanternProp = map.addProp(null, t.x, t.y + 1, { tall: 400, wide: 300, draw: (ctx) => Landmarks.drawLanterns(ctx, t) });
    P.lanternFoot = { x: t.x, y: t.y + 56 };

    // --- The Ribs: a skull to the north, seven ribs you can walk under, and a spine along the ground ---
    const r = P.ribs, top = r.y - 200;
    map.addProp(A.spine, r.x, top + 470, { flat: true });
    map.addProp(A.skull, r.x + 10, top, {}); map.addBox(r.x - 110, top - 30, 240, 36);
    A.ribs.forEach((rib, i) => { const y = top + 70 + i * 50, w = 120 * (1 - i * 0.1); map.addProp(rib, r.x, y, { tall: 220, wide: 160 }); for (const s of [-1, 1]) map.addCircle(r.x + s * w, y - 2, 11); });
    P.skull = { x: r.x + 10, y: top + 30 }; P.ribsInside = { x: r.x, y: top + 200 };

    // --- Pike's lodge ---
    const l = P.lodge; map.addProp(CampPainter.ground(makeRng(32), 190, 110), l.x, l.y + 20, { flat: true });
    map.addProp(A.lodge, l.x, l.y); map.addBox(l.x - 122, l.y - 40, 244, 40); map.addProp(A.rack, l.x + 170, l.y + 40); map.addCircle(l.x + 170, l.y + 36, 14, { low: true });
    map.addProp(CampPainter.set.firepit, l.x - 150, l.y + 60); map.addCircle(l.x - 150, l.y + 58, 18, { low: true }); map.addProp(Structures.set.woodPile, l.x - 196, l.y + 12);
    P.lodgeDoor = { x: l.x, y: l.y + 10 }; P.lodgeFire = { x: l.x - 150, y: l.y + 60 };
    map.stations.push({ kind: 'fire', x: l.x - 150, y: l.y + 60 });
    this.smoke(map, l.x + 72, l.y + 1, 164, 1);

    // --- The Observatory ---
    const o = P.observatory; map.addProp(A.observatory, o.x, o.y, { tall: 340, wide: 160 }); map.addBox(o.x - 92, o.y - 46, 184, 46);
    P.obsDoor = { x: o.x, y: o.y + 12 }; P.obsShutter = { x: o.x - 73, y: o.y + 8 }; P.obsWindow = { x: o.x + 49, y: o.y - 137 };

    // --- Smoke where people live ---
    const h = P.fenhut; if (h) this.smoke(map, h.x + 46, h.y - 20, 116, 0.75);
    const f = P.falls; if (f) this.smoke(map, f.x - 40, f.y - 140, 40, 0.55, () => !game.state.has('maren-gone'));

    // --- Lights out on the water, after dark. Nobody has ever rowed out to them. ---
    map.seaLights = [];
    for (const x of [1500, 2300, 3900, 4600]) map.seaLights.push({ x, y: map.shoreY(x) + 260 + hash2(x, 3) * 160, p: hash2(x, 9) * TAU });
    for (const y of [2500, 3300, 4100]) { let x = 600; while (x > 80 && map.land.sample(x, y) > -200) x -= 40; map.seaLights.push({ x, y, p: hash2(y, 5) * TAU }); }
  },

  /** A column of smoke. It rises far above the trees, so it can be seen long before the fire. */
  smoke(map, x, y, lift, size, when) {
    (map.smokes || (map.smokes = [])).push({ x, y: y - lift, when });
    map.addProp(null, x, y, { tall: 900 * size + lift, wide: 260, visible: when, draw: (ctx) => this.drawSmoke(ctx, x, y - lift, size) });
  },
  drawSmoke(ctx, x, y, size) {
    const t = game.time, night = smoothstep(0.4, 0.85, game.dusk), N = 16, H = 820 * size;
    for (let i = 0; i < N; i++) {
      const k = (t * 0.045 + i / N) % 1, h = k * H, drift = h * 0.32 + Math.sin(t * 0.4 + i * 1.7) * 14 * k, r = (8 + k * 70) * size, a = (k < 0.08 ? k / 0.08 : 1) * (1 - k) * 0.32;
      const c = night > 0.5 ? '70,76,86' : '170,172,168';
      Brush.softEllipse(ctx, x + drift, y - h, r, r * 0.8, c, a * (night > 0.5 ? 0.8 : 1));
    }
  },

  /** Twelve hooks on the lowest limbs. Eleven have lanterns. They are lit one name at a time. */
  drawLanterns(ctx, t) {
    const g = game, lit = Tales.lanternsLit(g.state), fade = 1, T = g.time;
    LandmarkArt.hooks.forEach((h, i) => {
      const x = t.x + h.x, y = t.y + h.y, sw = Math.sin(T * 1.2 + i) * 2.4;
      ctx.globalAlpha = fade; ctx.strokeStyle = 'rgba(30,24,18,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + sw, y - 6); ctx.stroke();
      if (i === 11) { ctx.strokeStyle = '#3a302a'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x + sw, y - 4, 3, 0, Math.PI); ctx.stroke(); return; }   // the twelfth hook is empty
      const on = i < lit;
      ctx.fillStyle = '#17120e'; ctx.fillRect(x + sw - 5, y - 6, 10, 15); ctx.fillStyle = on ? '#ffd58a' : '#2c3134'; ctx.fillRect(x + sw - 3.4, y - 4, 6.8, 11);
      ctx.fillStyle = '#3d3027'; ctx.beginPath(); ctx.moveTo(x + sw - 6, y - 6); ctx.lineTo(x + sw, y - 11); ctx.lineTo(x + sw + 6, y - 6); ctx.fill();
    });
    ctx.globalAlpha = 1;
  },

  /* ---------- Glow, lights, and lights you can almost see ---------- */
  beacons(g) {
    const P = g.maps.island.places, has = (f) => g.state.has(f), out = [];
    if (Tales.lanternsLit(g.state)) out.push([P.lanternTree.x, P.lanternTree.y - 220, '255,200,120']);
    if (has('opening-done')) out.push([P.lodge.x + 61, P.lodge.y - 49, '255,170,90']);
    if (!has('oda-gone')) out.push([P.obsWindow.x, P.obsWindow.y, '255,190,110']);
    if (P.fenhut) out.push([P.fenhut.x, P.fenhut.y - 30, '255,170,90']);
    return out;
  },
  drawGlow(ctx, t, g) {
    const map = g.map; if (map.id !== 'island') return;
    const night = smoothstep(0.45, 0.8, g.dusk), P = map.places;
    if (night > 0.02 && map.seaLights) for (const s of map.seaLights) { const k = night * (0.55 + 0.45 * Math.sin(t * 0.8 + s.p)); Brush.softEllipse(ctx, s.x + Math.sin(t * 0.3 + s.p) * 10, s.y, 22, 9, '120,230,210', 0.35 * k); Brush.softEllipse(ctx, s.x + Math.sin(t * 0.3 + s.p) * 10, s.y - 2, 5, 3, '220,255,245', 0.8 * k); }
    // Lanterns glow; so does the observatory window and the lodge.
    const lit = Tales.lanternsLit(g.state), tr = P.lanternTree;
    for (let i = 0; i < lit; i++) { const h = LandmarkArt.hooks[i]; Brush.softEllipse(ctx, tr.x + h.x + Math.sin(g.time * 1.2 + i) * 2.4, tr.y + h.y + 2, 18, 18, '255,190,100', 0.4); }
    if (night > 0.02) {
      if (!g.state.has('oda-gone')) Brush.softEllipse(ctx, P.obsWindow.x, P.obsWindow.y, 14, 18, '255,190,110', 0.5 * night);
      Brush.softEllipse(ctx, P.lodge.x + 61, P.lodge.y - 49, 20, 14, '255,170,90', 0.45 * night);
    }
    // A light just past the edge of the view shows as a faint glow at that edge.
    if (night < 0.05) return; const c = g.camera, L = c.left, T = c.top, R = L + c.viewW, B = T + c.viewH;
    for (const [x, y, col] of this.beacons(g)) {
      if (x > L && x < R && y > T && y < B) continue; const d = distance(x, y, g.player.x, g.player.y); if (d > 1700) continue;
      const ex = clamp(x, L + 24, R - 24), ey = clamp(y, T + 24, B - 24), k = night * smoothstep(1700, 700, d);
      Brush.softEllipse(ctx, ex, ey, 220, 150, col, 0.2 * k); Brush.softEllipse(ctx, ex, ey, 70, 50, col, 0.26 * k);
    }
  },
  /**
   * Smoke from a fire just out of sight, drawn at the edge of the screen in its direction,
   * as if it were rising over the trees. Drawn over everything else, by day.
   */
  drawAbove(ctx, t, g) {
    const map = g.map; if (map.id !== 'island' || !map.smokes) return;
    const day = 1 - smoothstep(0.5, 0.85, g.dusk); if (day < 0.05) return; const c = g.camera, L = c.left, T = c.top, R = L + c.viewW, B = T + c.viewH, p = g.player;
    for (const s of map.smokes) {
      if (s.when && !s.when()) continue; if (s.x > L - 40 && s.x < R + 40 && s.y > T - 40 && s.y < B + 820) continue;   // the real column is in view
      const d = distance(s.x, s.y, p.x, p.y); if (d > 1900) continue;
      // Puffs drift up and to the east inside a band along that edge, then thin out.
      const k = day * smoothstep(1900, 800, d), ex = clamp(s.x, L + 60, R - 60), ey = clamp(s.y, T + 70, B - 50);
      for (let i = 0; i < 8; i++) { const q = (t * 0.05 + i / 8) % 1, r = 30 + q * 70; Brush.softEllipse(ctx, ex + q * 60 + Math.sin(t * 0.5 + i) * 12, ey + 40 - q * 110, r, r * 0.75, '190,192,188', 0.34 * k * (1 - q) * Math.min(1, q * 6)); }
    }
  },
  addLights(L, t, g) {
    if (g.map.id !== 'island') return; const P = g.map.places, lit = Tales.lanternsLit(g.state), night = smoothstep(0.4, 0.8, g.dusk);
    if (lit) L.add(P.lanternTree.x, P.lanternTree.y - 60, 260 + lit * 14, '255,190,110', 0.5 + lit * 0.04);
    if (!g.state.has('oda-gone')) L.add(P.obsWindow.x, P.obsWindow.y + 40, 120, '255,190,110', 0.5 * night);
    L.add(P.lodge.x + 61, P.lodge.y - 10, 140, '255,170,90', 0.55 * night); L.add(P.lodgeFire.x, P.lodgeFire.y - 10, 220, '255,160,80', 0.8);
  }
};
