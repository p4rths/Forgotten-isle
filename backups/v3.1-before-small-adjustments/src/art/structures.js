'use strict';
/*
 * structures.js — man-made things: the boat, the campsite, the ruins.
 * Same idea as sprites.js: each is painted once at load time.
 */
const StructurePainter = {
  /** A block of stone seen from above and in front: a lit top and a darker face. */
  block(ctx, rng, x, y, w, depth, h, moss = 0.6, colors = PALETTE.ruin) {
    // (x, y) is the front-left corner on the ground.
    const face = ctx.createLinearGradient(0, y - h, 0, y);
    face.addColorStop(0, rgb(...ramp(colors, 0.5))); face.addColorStop(1, rgb(...ramp(colors, 0.14)));
    ctx.fillStyle = face; ctx.fillRect(x, y - h, w, h);
    const top = ctx.createLinearGradient(x, 0, x + w, 0);
    top.addColorStop(0, rgb(...ramp(colors, 0.94))); top.addColorStop(1, rgb(...ramp(colors, 0.66)));
    ctx.fillStyle = top; ctx.fillRect(x, y - h - depth, w, depth);
    ctx.fillStyle = 'rgba(235,240,230,0.22)'; ctx.fillRect(x, y - h - 0.6, w, 1.2);
    for (let i = 0; i < w * (h + depth) / 20; i++) {
      ctx.fillStyle = rng.chance(0.6) ? 'rgba(8,12,16,0.24)' : 'rgba(225,230,215,0.13)';
      ctx.fillRect(x + rng() * w, y - rng() * (h + depth), rng.range(0.5, 2.2), rng.range(0.5, 1.5));
    }
    ctx.strokeStyle = 'rgba(6,9,12,0.55)'; ctx.lineWidth = 0.9;
    for (let i = 0; i < w / 34; i++) {
      let cx = x + rng() * w, cy = y - h - depth * rng();
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let k = 0; k < 5; k++) { cx = clamp(cx + rng.range(-5, 5), x, x + w); cy = Math.min(y, cy + rng.range(3, 8)); ctx.lineTo(cx, cy); }
      ctx.stroke();
    }
    this.mossOn(ctx, rng, x, y - h - depth, w, depth + h * 0.45, moss);
    ctx.strokeStyle = 'rgba(8,11,14,0.6)'; ctx.lineWidth = 0.8; ctx.strokeRect(x, y - h - depth, w, h + depth);
  },
  mossOn(ctx, rng, x, y, w, h, amount) {
    for (let i = 0; i < w * h * 0.05 * amount; i++) {
      const px = x + rng() * w, py = y + rng() * rng() * h;
      if (noise2(px * 0.08, py * 0.08, 9) < 0.45) continue;
      ctx.fillStyle = rgb(...ramp(PALETTE.moss, rng.range(0.1, 0.95)), 0.85);
      ctx.beginPath(); ctx.ellipse(px, py, rng.range(1.2, 3.6), rng.range(0.9, 2), 0, 0, TAU); ctx.fill();
    }
  },
  vines(ctx, rng, x, y, len, count) {
    for (let i = 0; i < count; i++) {
      let vx = x + rng.range(-1, 1) * count * 2.4, vy = y;
      const l = len * rng.range(0.4, 1);
      ctx.strokeStyle = rgb(...PALETTE.leafDeep[1]); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(vx, vy);
      const leaves = [];
      for (let d = 0; d < l; d += 4) { vx += rng.range(-1.4, 1.4); vy += 4; ctx.lineTo(vx, vy); leaves.push([vx, vy]); }
      ctx.stroke();
      for (const [lx, ly] of leaves) { ctx.fillStyle = rgb(...ramp(PALETTE.leafDeep, rng.range(0.3, 0.95))); ctx.beginPath(); ctx.ellipse(lx + rng.range(-2, 2), ly, 2.4, 1.4, rng() * 3, 0, TAU); ctx.fill(); }
    }
  },
  wall(rng, w, h, moss = 0.8, carved = false) {
    return new Sprite(w + 16, h + 40, 8, h + 34, (ctx) => {
      Brush.softEllipse(ctx, w / 2, 2, w * 0.56, 10, '0,0,0', 0.5);
      // Courses of irregular blocks with a broken top edge.
      const courses = Math.max(1, Math.round(h / 18)), ch = h / courses;
      for (let c = 0; c < courses; c++) {
        let x = 0;
        while (x < w - 4) {
          const bw = Math.min(w - x, rng.range(20, 40));
          const top = c === courses - 1;
          if (!(top && rng.chance(0.38))) this.block(ctx, rng, x, -c * ch, bw, 16, ch, top ? moss : moss * 0.4);
          x += bw;
        }
      }
      if (carved) { Sigil.carve(ctx, w / 2, -h * 0.5, Math.min(30, h * 0.7)); }
      this.vines(ctx, rng, w * rng.range(0.2, 0.8), -h - 8, h * 0.9, 4);
    });
  },
  pillar(rng, h, broken) {
    return new Sprite(62, h + 48, 31, h + 34, (ctx) => {
      Brush.softEllipse(ctx, 4, 2, 29, 12, '0,0,0', 0.5);
      this.block(ctx, rng, -21, 8, 42, 18, 8, 0.8);
      const r = 14, g = ctx.createLinearGradient(-r, 0, r, 0);
      g.addColorStop(0, rgb(...ramp(PALETTE.ruin, 0.6))); g.addColorStop(0.28, rgb(...ramp(PALETTE.ruin, 0.88))); g.addColorStop(1, rgb(...ramp(PALETTE.ruin, 0.1)));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r, -7);
      ctx.lineTo(-r, -h);
      if (broken) { ctx.lineTo(-r * 0.5, -h - 9); ctx.lineTo(0, -h + 3); ctx.lineTo(r * 0.4, -h - 5); ctx.lineTo(r, -h + 9); } else ctx.lineTo(r, -h);
      ctx.lineTo(r, -7); ctx.ellipse(0, -7, r, 5.5, 0, 0, Math.PI); ctx.fill();
      for (let i = -3; i <= 3; i++) { ctx.strokeStyle = 'rgba(8,12,16,0.3)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(i * 4, -6); ctx.lineTo(i * 4, -h + 8); ctx.stroke(); }
      for (let y = -20; y > -h + 6; y -= rng.range(20, 30)) { ctx.strokeStyle = 'rgba(6,9,12,0.6)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(0, y, r, 4.5, 0, 0, Math.PI); ctx.stroke(); }
      if (!broken) this.block(ctx, rng, -19, -h + 3, 38, 15, 9, 0.9);
      this.mossOn(ctx, rng, -r, -h * 0.5, r * 2, h * 0.5, 0.8);
      this.vines(ctx, rng, rng.range(-6, 6), -h + 2, h * 0.75, 4);
    });
  },
  fallenPillar(rng) {
    return new Sprite(150, 70, 75, 48, (ctx) => {
      Brush.softEllipse(ctx, 2, 4, 72, 14, '0,0,0', 0.5);
      for (const [x, l, a] of [[-68, 50, 0.06], [-12, 36, -0.1], [32, 32, 0.2]]) {
        ctx.save(); ctx.translate(x, rng.range(-3, 3)); ctx.rotate(a);
        const g = ctx.createLinearGradient(0, -26, 0, 4);
        g.addColorStop(0, rgb(...ramp(PALETTE.ruin, 0.9))); g.addColorStop(1, rgb(...ramp(PALETTE.ruin, 0.08)));
        ctx.fillStyle = g; ctx.fillRect(0, -26, l, 28);
        for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(8,12,16,0.3)'; ctx.fillRect(0, -22 + i * 4.4, l, 1.1); }
        ctx.fillStyle = rgb(...ramp(PALETTE.ruin, 0.45)); ctx.beginPath(); ctx.ellipse(l, -12, 6, 14, 0, 0, TAU); ctx.fill();
        this.mossOn(ctx, rng, 0, -27, l, 18, 1.5);
        ctx.restore();
      }
    });
  },
  stairs(rng, w, steps) {
    return new Sprite(w + 10, steps * 12 + 20, w / 2 + 5, steps * 12 + 12, (ctx) => {
      for (let i = steps - 1; i >= 0; i--) this.block(ctx, rng, -w / 2 + rng.range(-3, 3), -i * 11, w * rng.range(0.92, 1), 9, 5, 0.9);
    });
  },
  /** The sealed way underground, cut into the cliff. `open` shows the dark beyond. */
  gate(rng, open) {
    return new Sprite(190, 170, 95, 158, (ctx) => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) this.block(ctx, rng, s < 0 ? -80 + rng.range(-3, 1) : 44 + rng.range(-1, 3), -i * 22, 36, 12, 22, i === 4 ? 1 : 0.5);
      }
      if (open) {
        const g = ctx.createLinearGradient(0, -108, 0, 0); g.addColorStop(0, '#010204'); g.addColorStop(1, '#0a131b');
        ctx.fillStyle = g; ctx.fillRect(-44, -108, 88, 108);
        for (let i = 0; i < 5; i++) { ctx.fillStyle = rgb(...ramp(PALETTE.ruin, 0.5 - i * 0.1)); ctx.fillRect(-42 + i * 3, -4 - i * 9, 84 - i * 6, 5); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-42 + i * 3, 1 - i * 9, 84 - i * 6, 4); }
      } else {
        this.block(ctx, rng, -44, 0, 88, 2, 108, 0.35);
        ctx.strokeStyle = 'rgba(5,8,11,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(0, 0); ctx.stroke();
        ctx.strokeStyle = 'rgba(10,14,18,0.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -58, 31, 0, TAU); ctx.stroke();
        Sigil.carve(ctx, 0, -58, 48);
      }
      this.block(ctx, rng, -90, -108, 180, 14, 26, 1);
      for (let i = -3; i <= 3; i++) { ctx.strokeStyle = 'rgba(8,12,16,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(i * 22 - 5, -114); ctx.lineTo(i * 22, -128); ctx.lineTo(i * 22 + 5, -114); ctx.stroke(); }
      this.vines(ctx, rng, -64, -134, 92, 8); this.vines(ctx, rng, 66, -134, 74, 8);
    });
  },
  statue(rng) {
    return new Sprite(70, 124, 35, 112, (ctx) => {
      Brush.softEllipse(ctx, 4, 3, 32, 12, '0,0,0', 0.5);
      this.block(ctx, rng, -24, 8, 48, 18, 14, 0.9);
      // A robed figure, worn smooth. Where the face should be there is only a hollow.
      const g = ctx.createLinearGradient(-18, 0, 20, 0); g.addColorStop(0, rgb(...ramp(PALETTE.ruin, 0.9))); g.addColorStop(1, rgb(...ramp(PALETTE.ruin, 0.1)));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-17, -10); ctx.quadraticCurveTo(-19, -50, -12, -68); ctx.quadraticCurveTo(-10, -92, 0, -94); ctx.quadraticCurveTo(10, -92, 12, -68); ctx.quadraticCurveTo(19, -50, 17, -10); ctx.closePath(); ctx.fill();
      for (let i = -3; i <= 3; i++) { ctx.strokeStyle = 'rgba(6,10,14,0.45)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(i * 4.6, -11); ctx.quadraticCurveTo(i * 5, -42, i * 2.4, -64); ctx.stroke(); }
      ctx.fillStyle = '#080b0f'; ctx.beginPath(); ctx.ellipse(0, -80, 6.5, 8.5, 0, 0, TAU); ctx.fill();
      this.mossOn(ctx, rng, -18, -95, 36, 70, 0.9); this.vines(ctx, rng, 4, -70, 60, 4);
    });
  },
  standingStone(rng, h, lean) {
    return new Sprite(70, h + 34, 35, h + 18, (ctx) => {
      Brush.softEllipse(ctx, 4, 2, 24, 10, '0,0,0', 0.5);
      ctx.transform(1, 0, -lean, 1, 0, 0);
      const g = ctx.createLinearGradient(-16, 0, 17, 0); g.addColorStop(0, rgb(...ramp(PALETTE.rock, 0.85))); g.addColorStop(0.55, rgb(...ramp(PALETTE.rock, 0.5))); g.addColorStop(1, rgb(...ramp(PALETTE.rock, 0.08)));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-15, 3); ctx.lineTo(-16, -h * 0.5); ctx.lineTo(-11, -h * 0.94); ctx.lineTo(0, -h); ctx.lineTo(11, -h * 0.88); ctx.lineTo(15, -h * 0.45); ctx.lineTo(16, 3); ctx.closePath(); ctx.fill();
      ctx.save(); ctx.clip();
      for (let i = 0; i < h * 2; i++) { ctx.fillStyle = rng.chance(0.6) ? 'rgba(6,9,12,0.3)' : 'rgba(225,230,215,0.15)'; ctx.fillRect(rng.range(-17, 17), -rng() * h, rng.range(0.6, 2.4), rng.range(0.6, 2)); }
      this.mossOn(ctx, rng, -16, -h, 32, h, 0.9); ctx.restore();
      Sigil.carve(ctx, -1, -h * 0.55, 20);
    });
  },
  cairn(rng, n, open) {
    return new Sprite(80, 70, 40, 52, (ctx) => {
      if (open) {
        ctx.fillStyle = '#3a2c20'; ctx.beginPath(); ctx.ellipse(0, -2, 34, 16, 0, 0, TAU); ctx.fill();
        const g = ctx.createLinearGradient(0, -18, 0, 12); g.addColorStop(0, '#020202'); g.addColorStop(1, '#1a130e');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -2, 27, 11, 0, 0, TAU); ctx.fill();
        for (let i = 0; i < 16; i++) { const a = rng() * TAU; Brush.boulder(ctx, rng, Math.cos(a) * rng.range(31, 37), -2 + Math.sin(a) * rng.range(14, 17), rng.range(3, 6), rng.range(2.6, 4.6), PALETTE.rock, 0.5); }
        return;
      }
      Brush.softEllipse(ctx, 3, 2, 30, 12, '0,0,0', 0.45);
      for (let l = 0; l < n; l++) { const c = n - l; for (let i = 0; i < c; i++) Brush.boulder(ctx, rng, (i - (c - 1) / 2) * 11 + rng.range(-1, 1), -l * 8 - 4, 7.5, 6, PALETTE.rock, 1); }
    });
  },
  boat(rng) {
    return new Sprite(200, 130, 100, 84, (ctx) => {
      Brush.softEllipse(ctx, 4, 14, 92, 34, '30,20,12', 0.5);
      const wood = PALETTE.deadwood.map((c) => mixColor(c, [88, 62, 44], 0.45));
      // Dark interior, then the far side, ribs, and the stove-in near side.
      ctx.fillStyle = '#1d1612'; ctx.beginPath(); ctx.moveTo(-88, -14); ctx.quadraticCurveTo(-30, -44, 74, -30); ctx.quadraticCurveTo(50, 22, -20, 22); ctx.quadraticCurveTo(-64, 20, -88, -14); ctx.fill();
      for (let i = 0; i < 3; i++) Brush.plank(ctx, rng, -84 + i * 8, -18 - i * 7, 70 - i * 18, -36 - i * 3, 8, wood, true);
      for (let i = 0; i < 7; i++) { const x = -62 + i * 18; ctx.strokeStyle = rgb(...wood[i % 2 ? 2 : 1]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, -32); ctx.quadraticCurveTo(x - 7, 2, x + 8, 20 - Math.abs(i - 3) * 2.6); ctx.stroke(); }
      Brush.plank(ctx, rng, -30, -22, -22, 10, 9, wood);
      Brush.plank(ctx, rng, -86, -10, -26, 18, 10, wood, true); Brush.plank(ctx, rng, -80, 0, -38, 24, 9, wood, true);
      Brush.plank(ctx, rng, 70, -26, 22, 12, 10, wood, true); Brush.plank(ctx, rng, 60, -10, 30, 22, 9, wood, true);
      Brush.plank(ctx, rng, -8, 30, 38, 38, 7, wood, true); Brush.plank(ctx, rng, 54, 28, 86, 14, 6, wood, true);
      for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(190,164,118,${rng.range(0.3, 0.9)})`; ctx.beginPath(); ctx.ellipse(rng.range(-60, 50), rng.range(8, 26), rng.range(2, 8), rng.range(1, 3), 0, 0, TAU); ctx.fill(); }
    });
  },
  /** The bow of a much larger ship, jammed into the rocks. */
  wreck(rng) {
    return new Sprite(330, 270, 165, 214, (ctx) => {
      Brush.softEllipse(ctx, 8, 8, 150, 42, '10,8,8', 0.6);
      const wood = PALETTE.deadwood.map((c) => mixColor(c, [52, 42, 38], 0.55));
      ctx.fillStyle = '#100d0c'; ctx.beginPath(); ctx.moveTo(-130, 6); ctx.lineTo(-104, -84); ctx.quadraticCurveTo(10, -120, 126, -128); ctx.quadraticCurveTo(112, -36, 84, 10); ctx.closePath(); ctx.fill();
      for (let i = 0; i < 9; i++) { const x = -104 + i * 25; ctx.strokeStyle = rgb(...wood[1]); ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 6, -84 - i * 5); ctx.quadraticCurveTo(x - 8, -34, x + 2, 6); ctx.stroke(); }
      for (let i = 0; i < 9; i++) {
        const y = 2 - i * 13, x0 = -126 + i * 3.4, x1 = 88 + i * 5;
        const gap = rng.range(0.25, 0.6);
        if (i > 1 && i < 7) { Brush.plank(ctx, rng, x0, y, lerp(x0, x1, gap - 0.1), y - 4 - i, 12, wood, true); Brush.plank(ctx, rng, x1, y - 6 - i * 2, lerp(x0, x1, gap + 0.2), y - 4 - i, 12, wood, true); }
        else Brush.plank(ctx, rng, x0, y, x1, y - 6 - i * 2, 12, wood);
      }
      Brush.limb(ctx, rng, 92, 14, 136, -148, 9, 5, wood); Brush.limb(ctx, rng, -30, -70, -78, -206, 7, 4, wood); Brush.limb(ctx, rng, -96, -164, -22, -184, 3.4, 2, wood);
      ctx.fillStyle = 'rgba(128,122,108,0.9)'; ctx.beginPath(); ctx.moveTo(-94, -163); ctx.lineTo(-30, -181); ctx.lineTo(-36, -142); ctx.lineTo(-46, -154); ctx.lineTo(-56, -122); ctx.lineTo(-68, -146); ctx.lineTo(-84, -130); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,34,30,0.8)'; ctx.lineWidth = 1; for (const x of [-120, 110, 60]) { ctx.beginPath(); ctx.moveTo(-76, -202); ctx.quadraticCurveTo(x * 0.4, -70, x, -60); ctx.stroke(); }
      this.mossOn(ctx, rng, -126, -30, 214, 40, 0.7);
    });
  },
  shelter(rng) {
    return new Sprite(190, 150, 95, 122, (ctx) => {
      Brush.softEllipse(ctx, 6, 4, 86, 26, '0,0,0', 0.55);
      ctx.fillStyle = '#0f0c0a'; ctx.beginPath(); ctx.moveTo(-72, 0); ctx.lineTo(-58, -82); ctx.lineTo(62, -70); ctx.lineTo(74, 2); ctx.closePath(); ctx.fill();
      const wood = PALETTE.bark.map((c) => mixColor(c, [86, 74, 60], 0.35));
      for (const [x1, y1, x2, y2] of [[-74, 4, -56, -90], [76, 6, 60, -78], [2, 2, 2, -84]]) Brush.limb(ctx, rng, x1, y1, x2, y2, 4.4, 3.2, PALETTE.bark);
      // Lean-to roof: rows of branches and bark, with a collapsed corner.
      for (let i = 0; i < 17; i++) { const x = -70 + i * 8.6; if (i > 11 && i < 15) continue; Brush.plank(ctx, rng, x, -96 + i * 0.7, x + rng.range(-9, -4), -38 + rng.range(-6, 6), 9.5, wood, true); }
      Brush.plank(ctx, rng, 26, -82, 50, -6, 9, wood, true); Brush.plank(ctx, rng, 38, -84, 28, -2, 8, wood, true);
      Brush.limb(ctx, rng, -78, -92, 78, -80, 4, 3.4, PALETTE.bark);
      for (let i = 0; i < 130; i++) { ctx.fillStyle = rgb(...ramp(rng.chance(0.5) ? PALETTE.leafRust : PALETTE.leafDeep, rng.range(0.1, 0.7)), 0.95); ctx.beginPath(); ctx.ellipse(rng.range(-76, 30), rng.range(-98, -62), rng.range(2, 5), rng.range(1.2, 2.4), rng() * 3, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#4d4438'; ctx.beginPath(); ctx.moveTo(-58, -3); ctx.quadraticCurveTo(-34, -15, -6, -5); ctx.lineTo(-8, 3); ctx.lineTo(-56, 4); ctx.closePath(); ctx.fill();   // bedroll
      ctx.strokeStyle = 'rgba(20,16,12,0.7)'; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-50 + i * 11, 3); ctx.lineTo(-47 + i * 11, -8); ctx.stroke(); }
    });
  },
  campfire(rng) {
    return new Sprite(70, 54, 35, 34, (ctx) => {
      Brush.softEllipse(ctx, 0, 0, 32, 17, '10,8,8', 0.85);
      for (let i = 0; i < 12; i++) { const a = Math.PI + i / 12 * TAU; if (Math.sin(a) > 0) continue; Brush.boulder(ctx, rng, Math.cos(a) * 24, Math.sin(a) * 12, 5.4, 4.6, PALETTE.rock, 0); }
      for (const [a, b, c, d] of [[-13, 2, 12, -7], [-11, -7, 13, 3], [0, 6, 2, -10]]) Brush.limb(ctx, rng, a, b, c, d, 3, 2.2, [[8, 7, 7], [24, 21, 20], [44, 40, 37], [82, 78, 74]]);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI + 0.1; Brush.boulder(ctx, rng, Math.cos(a) * 24, Math.sin(a) * 12, 5.6, 4.8, PALETTE.rock, 0); }
    });
  },
  backpack(rng) {
    return new Sprite(44, 42, 22, 34, (ctx) => {
      Brush.softEllipse(ctx, 2, 2, 18, 6, '0,0,0', 0.5);
      const g = ctx.createLinearGradient(-14, -22, 14, 2); g.addColorStop(0, '#8a7350'); g.addColorStop(1, '#3a2e20');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-14, 1); ctx.quadraticCurveTo(-18, -18, -8, -23); ctx.quadraticCurveTo(4, -28, 12, -20); ctx.quadraticCurveTo(17, -8, 13, 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6a5639'; ctx.beginPath(); ctx.moveTo(-14, -13); ctx.quadraticCurveTo(-8, -27, 4, -26); ctx.quadraticCurveTo(14, -24, 15, -11); ctx.quadraticCurveTo(0, -5, -14, -13); ctx.fill();
      ctx.strokeStyle = '#2a2017'; ctx.lineWidth = 1.6; for (const x of [-6, 7]) { ctx.beginPath(); ctx.moveTo(x, -22); ctx.lineTo(x, -3); ctx.stroke(); }
      ctx.fillStyle = '#b8a05c'; ctx.fillRect(-7.5, -10, 3, 3); ctx.fillRect(5.5, -10, 3, 3);
      ctx.strokeStyle = '#4b3b28'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(12, -16); ctx.quadraticCurveTo(24, -8, 14, 2); ctx.stroke();
    });
  },
  lantern(rng) {
    return new Sprite(34, 36, 17, 28, (ctx) => {
      Brush.softEllipse(ctx, 1, 2, 13, 5, '0,0,0', 0.5);
      ctx.save(); ctx.rotate(0.95); ctx.translate(-3, 2);
      ctx.fillStyle = '#35302c'; ctx.fillRect(-6, -3, 12, 4); ctx.fillRect(-6, -19, 12, 3);
      ctx.fillStyle = 'rgba(150,175,175,0.35)'; ctx.fillRect(-5, -16, 10, 13);
      ctx.strokeStyle = '#6d6358'; ctx.lineWidth = 1.2; ctx.strokeRect(-5, -16, 10, 13); ctx.beginPath(); ctx.moveTo(-5, -5); ctx.lineTo(1, -11); ctx.lineTo(-2, -16); ctx.moveTo(1, -11); ctx.lineTo(5, -9); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -20, 5, Math.PI, 0); ctx.stroke(); ctx.restore();
      ctx.fillStyle = 'rgba(190,220,220,0.7)'; for (let i = 0; i < 6; i++) ctx.fillRect(rng.range(-12, 12), rng.range(-1, 5), 1.6, 1);
    });
  },
  chest(rng, open) {
    return new Sprite(60, 56, 30, 42, (ctx) => {
      Brush.softEllipse(ctx, 2, 3, 27, 8, '0,0,0', 0.5);
      const wood = PALETTE.bark.map((c) => mixColor(c, [120, 90, 60], 0.35));
      if (open) { for (let i = 0; i < 2; i++) Brush.plank(ctx, rng, -22, -32 + i * 8, 22, -32 + i * 8, 8, wood); ctx.fillStyle = '#0d0a08'; ctx.fillRect(-22, -25, 44, 11); }
      else for (let i = 0; i < 2; i++) Brush.plank(ctx, rng, -23, -23 + i * 7, 23, -23 + i * 7, 7.5, wood);
      for (let i = 0; i < 2; i++) Brush.plank(ctx, rng, -22, -10 + i * 8, 22, -10 + i * 8, 8, wood);
      ctx.fillStyle = '#2c2926'; for (const x of [-18, 14]) ctx.fillRect(x, -14, 4, 16);
      if (!open) { ctx.fillStyle = '#8f7f55'; ctx.fillRect(-3, -15, 6, 6); }
    });
  },
  papers(rng) {
    return new Sprite(50, 34, 25, 20, (ctx) => {
      for (const [x, y, a] of [[-12, -2, -0.4], [6, 3, 0.25], [12, -8, 0.9], [-3, -9, 0.1]]) {
        ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.72); ctx.rotate(a);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-5, -6.5, 12, 15); ctx.fillStyle = '#c9b98f'; ctx.fillRect(-6, -8, 12, 15);
        ctx.fillStyle = 'rgba(60,44,30,0.75)'; for (let i = 0; i < 5; i++) ctx.fillRect(-4.4, -5.6 + i * 2.5, rng.range(4, 9), 0.8); ctx.restore();
      }
    });
  },
  /** The strange metallic object, half out of the sand. */
  relic() {
    return new Sprite(36, 34, 18, 24, (ctx) => {
      Brush.softEllipse(ctx, 2, 1, 14, 6, '30,20,12', 0.6);
      ctx.save(); ctx.translate(0, -5); ctx.rotate(-0.3);
      const g = ctx.createLinearGradient(-10, -10, 10, 10); g.addColorStop(0, '#dfeaf0'); g.addColorStop(0.45, '#6f818d'); g.addColorStop(1, '#222d36');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, -6); ctx.lineTo(9, 5); ctx.lineTo(0, 11); ctx.lineTo(-9, 5); ctx.lineTo(-9, -6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#10171d'; ctx.lineWidth = 1; ctx.stroke(); Sigil.draw(ctx, 0, -0.5, 14, '#0f2536', 9); ctx.restore();
      ctx.fillStyle = '#b79c70'; ctx.beginPath(); ctx.ellipse(1, 4, 13, 4, 0, 0, TAU); ctx.fill();
    });
  },
  /** A spear, a bow and a few arrows, laid side by side in the sand. */
  startGear(rng) {
    return new Sprite(120, 60, 60, 34, (ctx) => {
      ctx.fillStyle = 'rgba(40,28,16,0.35)'; ctx.beginPath(); ctx.ellipse(2, 4, 52, 13, -0.06, 0, TAU); ctx.fill(); ctx.lineCap = 'round';
      const rod = (x0, y0, x1, y1, w, a, b) => { for (const [k, c] of [[w + 2, '#17110e'], [w, a], [w * 0.35, b]]) { ctx.strokeStyle = c; ctx.lineWidth = k; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } };
      rod(-50, 8, 40, -1, 3, '#8b6c48', '#c5a273'); rod(30, 0, 39, -1, 4, '#b4554a', '#d98a6a'); ctx.fillStyle = '#d4c6a6'; ctx.strokeStyle = '#17110e'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(39, -4.6); ctx.lineTo(54, -2.4); ctx.lineTo(40, 2.4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(232,225,207,0.8)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-34, -8); ctx.lineTo(20, -15); ctx.stroke(); for (const [w, c] of [[4.6, '#17110e'], [2.8, '#8f7650'], [0.9, '#c9ae80']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-34, -8); ctx.quadraticCurveTo(-8, -26, 20, -15); ctx.stroke(); }
      for (let i = 0; i < 4; i++) { rod(-26 + i * 2, 14 + i * 2.4, 8 + i * 3, 10 + i * 2.6, 1.1, '#b08b5d', '#d8bb8c'); ctx.strokeStyle = '#c3cbcf'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-26 + i * 2, 14 + i * 2.4); ctx.lineTo(-20 + i * 2, 13.3 + i * 2.4); ctx.stroke(); }
      for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(222,200,158,${rng.range(0.3, 0.8)})`; ctx.fillRect(rng.range(-52, 46), rng.range(-12, 20), 1.4, 1); }
    });
  },
  bloodRock(rng) {
    return new Sprite(92, 80, 46, 58, (ctx) => {
      Brush.softEllipse(ctx, 4, 2, 40, 13, '30,20,12', 0.55);
      Brush.boulder(ctx, rng, 0, -14, 33, 25, PALETTE.rock.map((c) => mixColor(c, [84, 74, 66], 0.25)), 0);
      ctx.fillStyle = 'rgba(84,18,16,0.82)'; ctx.beginPath(); ctx.ellipse(-7, -22, 11, 6, -0.3, 0, TAU); ctx.fill();
      for (const [x, l] of [[-14, 12], [-9, 20], [-3, 15], [2, 9]]) { ctx.strokeStyle = 'rgba(78,16,14,0.78)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, -21); ctx.lineTo(x + 1.4, -21 + l); ctx.stroke(); }
      for (let i = 0; i < 12; i++) { ctx.fillStyle = 'rgba(80,16,14,0.7)'; ctx.beginPath(); ctx.arc(rng.range(-24, 12), rng.range(-30, -5), rng.range(0.6, 1.7), 0, TAU); ctx.fill(); }
    });
  },
  woodPile(rng) {
    return new Sprite(96, 60, 48, 42, (ctx) => {
      Brush.softEllipse(ctx, 2, 2, 42, 13, '30,20,12', 0.5);
      for (const [a, b, c, d, w] of [[-38, 2, 26, -10, 4], [-28, -13, 38, 1, 4.5], [-20, 5, 16, -21, 3.4], [-34, -5, 32, -8, 3.6], [2, 5, 32, -18, 2.8]]) Brush.limb(ctx, rng, a, b, c, d, w, w * 0.6, PALETTE.deadwood);
    });
  },
  /** Living roots, woven shut across the pass until the Hollowfang falls. */
  roots(rng) {
    return new Sprite(230, 130, 115, 104, (ctx) => {
      Brush.softEllipse(ctx, 0, 2, 108, 20, '0,0,0', 0.6);
      const c = PALETTE.bark.map((b) => mixColor(b, [26, 24, 28], 0.4));
      for (let i = 0; i < 30; i++) { const x = rng.range(-102, 102), s = rng.chance(0.5) ? 1 : -1; let px = x, py = 4 - rng() * 8, w = rng.range(4, 8); for (let k = 0; k < 5; k++) { const nx = px + s * rng.range(4, 18), ny = py - rng.range(10, 22); Brush.limb(ctx, rng, px, py, nx, ny, w, w * 0.8, c); px = nx; py = ny; w *= 0.78; } }
    });
  },
  /** The stone tablet at the heart of the chamber. */
  tablet(rng) {
    return new Sprite(120, 150, 60, 122, (ctx) => {
      Brush.softEllipse(ctx, 0, 4, 58, 20, '0,0,0', 0.7);
      this.block(ctx, rng, -50, 14, 100, 34, 9, 0.2); this.block(ctx, rng, -38, 4, 76, 22, 9, 0.2);
      const g = ctx.createLinearGradient(-26, -100, 28, 0); g.addColorStop(0, '#8d9a9f'); g.addColorStop(0.5, '#4c585f'); g.addColorStop(1, '#161d23');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-27, -8); ctx.lineTo(-29, -82); ctx.lineTo(-18, -102); ctx.lineTo(17, -104); ctx.lineTo(29, -84); ctx.lineTo(27, -8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#0a0e12'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.strokeStyle = 'rgba(8,12,16,0.6)'; ctx.strokeRect(-21, -82, 42, 68);
      for (let i = 0; i < 7; i++) for (let k = 0; k < 6; k++) { if (Math.abs(i - 3) < 2.4 && k < 4) continue; ctx.beginPath(); ctx.moveTo(-18 + i * 6, -74 + k * 10); ctx.lineTo(-18 + i * 6 + rng.range(-2, 2), -69 + k * 10); ctx.stroke(); }
      Sigil.carve(ctx, 0, -56, 36);
    });
  },
  brazier(rng) {
    return new Sprite(44, 62, 22, 52, (ctx) => {
      Brush.softEllipse(ctx, 2, 2, 18, 7, '0,0,0', 0.6);
      this.block(ctx, rng, -10, 4, 20, 10, 24, 0.2); this.block(ctx, rng, -15, -20, 30, 14, 8, 0.1);
      ctx.fillStyle = '#07090c'; ctx.beginPath(); ctx.ellipse(0, -35, 11, 5, 0, 0, TAU); ctx.fill();
    });
  },
  buriedSymbol() {
    return new Sprite(84, 60, 42, 32, (ctx) => {
      Sigil.draw(ctx, 1, 1.4, 62, 'rgba(240,220,180,0.5)', 9, 0.66); Sigil.draw(ctx, 0, 0, 62, 'rgba(74,54,36,0.88)', 8, 0.66);
      for (const [x, y, rx, ry] of [[26, 12, 18, 9], [-28, 13, 11, 6], [12, -16, 8, 4]]) Brush.softEllipse(ctx, x, y, rx, ry, '190,166,122', 1);
    });
  }
};

const Structures = {
  set: {},
  *build() {
    const r = makeRng(777), P = StructurePainter, S = this.set;
    S.boat = P.boat(r); S.wreck = P.wreck(r); yield;
    S.shelter = P.shelter(r); S.campfire = P.campfire(r); S.backpack = P.backpack(r); S.lantern = P.lantern(r);
    S.chest = P.chest(r, false); S.chestOpen = P.chest(r, true); S.papers = P.papers(r); yield;
    S.startGear = P.startGear(r); S.relic = P.relic(); S.bloodRock = P.bloodRock(r); S.woodPile = P.woodPile(r); S.buriedSymbol = P.buriedSymbol(); yield;
    S.pillars = [P.pillar(r, 104, false), P.pillar(r, 78, true), P.pillar(r, 46, true), P.pillar(r, 118, false)];
    S.fallenPillar = P.fallenPillar(r); S.stairs = P.stairs(r, 96, 4); S.statue = P.statue(r); yield;
    S.walls = [P.wall(r, 150, 52), P.wall(r, 110, 34), P.wall(r, 190, 62, 0.8, true), P.wall(r, 84, 22)]; yield;
    S.gate = P.gate(makeRng(31), false); S.gateOpen = P.gate(makeRng(31), true); yield;
    S.stones = [P.standingStone(r, 84, 0.12), P.standingStone(r, 98, -0.1), P.standingStone(r, 72, 0.04), P.standingStone(r, 90, -0.16)];
    S.cairns = [P.cairn(r, 4), P.cairn(r, 3), P.cairn(r, 4)]; S.openGrave = P.cairn(r, 0, true); yield;
    S.roots = P.roots(r); S.tablet = P.tablet(r); S.brazier = P.brazier(r); yield;
  }
};
