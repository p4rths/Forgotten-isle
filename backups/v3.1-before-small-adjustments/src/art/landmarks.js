'use strict';
/*
 * landmarks.js (art) — the big things you can see from a long way off: the Lantern
 * Tree, the Ribs, Pike's lodge and the Observatory. Drawn once while the game loads,
 * like every other sprite. Anything that changes (lanterns, smoke, windows) is drawn
 * each frame by world/landmarks.js instead.
 */
const LandmarkArt = {
  set: {},
  *build() {
    const rng = makeRng(9090), S = this.set;
    S.lanternTree = this.lanternTree(rng); yield;
    S.ribs = [0, 1, 2, 3, 4, 5, 6].map((i) => this.rib(rng, i)); S.skull = this.skull(rng); S.spine = this.spine(rng); yield;
    S.lodge = this.lodge(rng); S.rack = this.rack(rng); S.observatory = this.observatory(rng); yield;
    S.tribute = this.tribute(rng); S.traps = this.traps(rng); S.pack = this.pack(rng);
  },

  /** A tree older than anything else on the island. Twelve hooks hang from its lowest limbs. */
  lanternTree(rng) {
    const R = 230, trunk = 250, w = R * 2.8, h = R * 2.3 + trunk;
    return new Sprite(w, h, w / 2, h - 40, (c) => {
      Brush.softEllipse(c, 0, 0, R * 1.05, 70, '0,0,0', 0.45);
      // Buttress roots, spread like fingers.
      for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + i / 8 * 0.9), len = rng.range(70, 130); Brush.limb(c, rng, Math.cos(a) * 30, -12, Math.cos(a) * len, 8 + Math.sin(a) * 18, 20, 4, PALETTE.bark); }
      Brush.limb(c, rng, 0, 6, 6, -trunk - 30, 52, 34, PALETTE.bark);
      for (const s of [-1, 1]) Brush.limb(c, rng, s * 10, -trunk * 0.55, s * 46, -trunk - 40, 22, 12, PALETTE.bark);
      // The low limbs the lanterns hang from.
      for (const s of [-1, 1]) { Brush.limb(c, rng, s * 20, -trunk * 0.72, s * 215, -trunk * 0.78, 16, 6, PALETTE.bark); Brush.limb(c, rng, s * 30, -trunk * 0.88, s * 175, -trunk * 1.02, 12, 4, PALETTE.bark); }
      // Bark seams and a carved sigil, old enough to have healed over.
      c.strokeStyle = 'rgba(10,8,6,0.55)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = rng.range(-22, 22); c.beginPath(); c.moveTo(x, -10); c.quadraticCurveTo(x + rng.range(-8, 8), -trunk * 0.5, x * 0.7, -trunk * rng.range(0.5, 0.95)); c.stroke(); }
      Sigil.carve(c, 2, -trunk * 0.42, 24);
      // The crown: huge and dark, with a cold blue-green on top.
      const cy = -trunk - R * 0.55, clumps = [];
      for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rng.range(-0.2, 0.2), d = i % 4 === 0 ? rng.range(0.1, 0.35) : rng.range(0.52, 0.8); clumps.push({ x: Math.cos(a) * R * d * 1.18, y: cy + Math.sin(a) * R * d * 0.78, r: R * rng.range(0.3, 0.42) }); }
      clumps.sort((a, b) => b.y - a.y);
      const leaf = PALETTE.leafBlue;
      for (const k of clumps) { const up = clamp((cy + R * 0.7 - k.y) / (R * 1.4), 0, 1), lit = leaf.map((col, i) => mixColor(col, leaf[Math.max(0, i - 1)], (1 - up) * 0.55)); Brush.leafBall(c, rng, k.x, k.y, k.r * 1.1, k.r * 0.9, lit, Math.round(k.r * 7), 4.4); }
      for (let i = 0; i < 160; i++) { const a = rng() * TAU; c.fillStyle = rgb(...ramp(leaf, rng.range(0.15, 0.7))); c.beginPath(); c.ellipse(Math.cos(a) * R * rng.range(1, 1.22), cy + Math.sin(a) * R * rng.range(0.7, 0.92), 3.4, 1.7, rng() * 3, 0, TAU); c.fill(); }
      // Hanging moss, so the limbs below the crown read clearly.
      c.strokeStyle = 'rgba(96,120,96,0.55)'; c.lineWidth = 1.4; for (let i = 0; i < 40; i++) { const x = rng.range(-R, R), y = cy + R * rng.range(0.35, 0.7); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y + 16, x + rng.range(-3, 3), y + rng.range(18, 44)); c.stroke(); }
    });
  },
  /** Where each of the twelve hooks hangs, relative to the foot of the tree. */
  hooks: (() => { const out = []; for (let i = 0; i < 12; i++) { const s = i < 6 ? -1 : 1, k = (i % 6) / 5; out.push({ x: s * lerp(60, 205, k), y: -250 * lerp(0.74, 0.79, k) + 46 + (i % 2) * 16 }); } return out; })(),

  /** One rib of something enormous, arching over the path. Smaller towards the tail. */
  rib(rng, i) {
    const k = 1 - i * 0.1, W = 120 * k, H = 190 * k, broken = i === 2 ? 1 : i === 5 ? -1 : 0;   // two ribs have snapped on one side
    return new Sprite(W * 2 + 60, H + 40, W + 30, H + 20, (c) => {
      for (const s of [-1, 1]) Brush.softEllipse(c, s * W, 4, 20, 7, '0,0,0', 0.5);
      // Each side is a curve from the ground to the top, drawn thick at the foot and thin at the top.
      const side = (s, upto) => { const pts = []; for (let j = 0; j <= 16; j++) { const t = j / 16 * upto, a = (1 - t) * Math.PI / 2; pts.push({ x: s * (W * Math.cos(a) * (1 + 0.12 * Math.sin(t * Math.PI))), y: 2 - H * Math.sin(a) * (0.96 + 0.06 * t) + s * t * 3 }); } return pts; };
      const stroke = (pts, w0, w1, col) => { for (let j = 1; j < pts.length; j++) { c.strokeStyle = col; c.lineWidth = lerp(w0, w1, j / pts.length); c.lineCap = 'round'; c.beginPath(); c.moveTo(pts[j - 1].x, pts[j - 1].y); c.lineTo(pts[j].x, pts[j].y); c.stroke(); } };
      for (const s of [-1, 1]) {
        const snapped = broken === s, pts = side(s, snapped ? 0.55 : 1).reverse();
        stroke(pts, 18 * k + 4, 8 * k + 2, '#2d2a24'); stroke(pts, 15 * k + 2, 6 * k + 1, '#8f887a'); stroke(pts, 9 * k, 3.6 * k, '#cdc4ad'); stroke(pts.map((p) => ({ x: p.x - s * 1.5, y: p.y - 1.5 })), 2.6, 1, 'rgba(240,233,214,0.8)');
        if (snapped) { const e = pts[pts.length - 1]; c.fillStyle = '#e6ddc7'; c.beginPath(); c.moveTo(e.x - 5, e.y); c.lineTo(e.x + 2, e.y - 9); c.lineTo(e.x + 5, e.y + 2); c.fill(); }   // the jagged end
        for (let j = 0; j < 7; j++) { c.fillStyle = rgb(...ramp(PALETTE.moss, rng.range(0.3, 0.95))); c.beginPath(); c.ellipse(s * W + rng.range(-12, 12), rng.range(-8, 4), rng.range(4, 9), rng.range(2, 4), 0, 0, TAU); c.fill(); }
      }
      if (broken) { const x = -broken * W * 0.2; Brush.limb(c, rng, x - 30, 10, x + 26, 6, 6 * k + 2, 4, [[45, 42, 36], [143, 136, 122], [205, 196, 173], [236, 228, 207]]); }   // the broken piece, lying in the grass
      c.strokeStyle = 'rgba(40,34,26,0.45)'; c.lineWidth = 1; for (let j = 0; j < 8; j++) { const t = rng.range(0.15, 0.85), s = rng.chance(0.5) ? -1 : 1, a = (1 - t) * Math.PI / 2, x = s * W * Math.cos(a), y = -H * Math.sin(a); c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y + 2); c.stroke(); }
    });
  },
  /** The skull lies on its side at the head of the ribs, big enough to stand in. */
  skull(rng) {
    return new Sprite(300, 170, 150, 130, (c) => {
      Brush.softEllipse(c, 4, 4, 130, 26, '0,0,0', 0.5);
      const g = c.createLinearGradient(0, -120, 0, 0); g.addColorStop(0, '#e6ddc7'); g.addColorStop(0.6, '#a99f8a'); g.addColorStop(1, '#5d574b');
      c.fillStyle = '#26231e'; c.beginPath(); c.moveTo(-132, 0); c.quadraticCurveTo(-140, -70, -70, -96); c.quadraticCurveTo(10, -126, 70, -80); c.quadraticCurveTo(128, -50, 136, -6); c.quadraticCurveTo(0, 14, -132, 0); c.fill();
      c.fillStyle = g; c.beginPath(); c.moveTo(-126, -2); c.quadraticCurveTo(-132, -66, -68, -90); c.quadraticCurveTo(8, -118, 66, -76); c.quadraticCurveTo(122, -48, 130, -8); c.quadraticCurveTo(0, 8, -126, -2); c.fill();
      c.fillStyle = '#0d0b09'; c.beginPath(); c.ellipse(-34, -56, 24, 18, -0.2, 0, TAU); c.fill(); c.beginPath(); c.ellipse(70, -32, 30, 22, 0.1, 0, Math.PI, true); c.fill();
      for (let i = 0; i < 9; i++) { c.fillStyle = '#d6ccb4'; c.beginPath(); c.moveTo(18 + i * 11, -8); c.lineTo(23 + i * 11, 12); c.lineTo(28 + i * 11, -8); c.fill(); }
      // Horns, swept back, and a symbol cut between the eyes.
      for (const [x, s] of [[-80, -1], [-20, 1]]) { c.strokeStyle = '#4a4438'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, -92); c.quadraticCurveTo(x + s * 40, -150, x - 60, -158); c.stroke(); c.strokeStyle = '#b8ae96'; c.lineWidth = 5; c.stroke(); }
      Sigil.carve(c, 6, -82, 11);
    });
  },
  spine(rng) {
    return new Sprite(80, 560, 40, 540, (c) => {
      for (let i = 0; i < 26; i++) { const y = -i * 21, s = 1 - i / 40; c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(2, y + 3, 15 * s, 7 * s, 0, 0, TAU); c.fill(); c.fillStyle = i % 2 ? '#b3aa94' : '#c9c0a8'; c.beginPath(); c.ellipse(0, y, 13 * s, 6 * s, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(60,54,44,0.55)'; c.beginPath(); c.ellipse(0, y - 1, 4 * s, 2 * s, 0, 0, TAU); c.fill(); }
    });
  },

  /** Pike's lodge: logs, a turf roof, antlers over the door and a chimney that never stops smoking. */
  lodge(rng) {
    return new Sprite(300, 230, 150, 184, (c) => {
      Brush.softEllipse(c, 4, 6, 132, 28, '0,0,0', 0.55);
      for (let i = 0; i < 9; i++) Brush.limb(c, rng, -112, -6 - i * 11, 112, -6 - i * 11 + rng.range(-1, 1), 6.4, 6.4, PALETTE.bark);
      for (const x of [-112, 112]) for (let i = 0; i < 9; i++) { c.fillStyle = '#5c4632'; c.beginPath(); c.arc(x, -6 - i * 11, 5.6, 0, TAU); c.fill(); c.strokeStyle = '#2a1e15'; c.lineWidth = 1; c.beginPath(); c.arc(x, -6 - i * 11, 3, 0, TAU); c.stroke(); }
      // Turf roof
      c.fillStyle = '#1d2216'; c.beginPath(); c.moveTo(-132, -92); c.lineTo(0, -150); c.lineTo(132, -92); c.lineTo(126, -84); c.lineTo(-126, -84); c.closePath(); c.fill();
      for (let i = 0; i < 260; i++) { const t = rng(), s = rng.chance(0.5) ? -1 : 1, x = s * t * 128, y = -92 - (1 - t) * 56 + rng.range(-3, 8); c.fillStyle = rgb(...ramp(PALETTE.leafOlive, rng.range(0.2, 0.85))); c.beginPath(); c.ellipse(x, y, rng.range(3, 7), rng.range(1.5, 3.5), 0, 0, TAU); c.fill(); }
      // Chimney
      for (let i = 0; i < 7; i++) Brush.boulder(c, rng, 72 + rng.range(-3, 3), -104 - i * 10, 12, 7, PALETTE.rock, 0.2);
      // Door, window, antlers
      c.fillStyle = '#0b0807'; c.fillRect(-20, -66, 40, 62); c.strokeStyle = '#6b5038'; c.lineWidth = 3; c.strokeRect(-20, -66, 40, 62);
      c.fillStyle = '#0b0807'; c.fillRect(46, -60, 30, 22); c.strokeStyle = '#6b5038'; c.lineWidth = 2.4; c.strokeRect(46, -60, 30, 22); c.beginPath(); c.moveTo(61, -60); c.lineTo(61, -38); c.stroke();
      c.strokeStyle = '#d8cdb2'; c.lineWidth = 3; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -76); c.quadraticCurveTo(s * 20, -84, s * 30, -100); c.moveTo(s * 12, -80); c.lineTo(s * 16, -96); c.moveTo(s * 22, -88); c.lineTo(s * 34, -92); c.stroke(); }
      c.fillStyle = '#e4dac2'; c.beginPath(); c.ellipse(0, -74, 6, 5, 0, 0, TAU); c.fill();
      // Tally marks on the logs: Pike counts too.
      c.strokeStyle = 'rgba(230,214,180,0.6)'; c.lineWidth = 1.2; for (let i = 0; i < 17; i++) { const x = -96 + i * 4 + Math.floor(i / 5) * 4; c.beginPath(); c.moveTo(x, -44); c.lineTo(x + (i % 5 === 4 ? -15 : 0), -32); c.stroke(); }
    });
  },
  /** A drying rack with a hide stretched on it. */
  rack(rng) {
    return new Sprite(110, 110, 55, 96, (c) => {
      Brush.softEllipse(c, 0, 2, 44, 9, '0,0,0', 0.45);
      for (const x of [-40, 40]) Brush.limb(c, rng, x, 0, x + rng.range(-3, 3), -86, 3, 2.4, PALETTE.bark); Brush.limb(c, rng, -46, -80, 46, -82, 3, 2.6, PALETTE.bark);
      c.fillStyle = '#8d6a46'; c.strokeStyle = '#3a291b'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-30, -74); c.quadraticCurveTo(0, -84, 30, -74); c.quadraticCurveTo(38, -40, 24, -12); c.quadraticCurveTo(0, -4, -24, -12); c.quadraticCurveTo(-38, -40, -30, -74); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(60,40,26,0.6)'; for (let i = 0; i < 8; i++) { c.beginPath(); c.moveTo(-34 + i * 1, -72 + i * 8); c.lineTo(-40, -74 + i * 8); c.stroke(); c.beginPath(); c.moveTo(34 - i, -72 + i * 8); c.lineTo(40, -74 + i * 8); c.stroke(); }
    });
  },
  /** A round stone tower with a green copper dome, split open along one side. */
  observatory(rng) {
    return new Sprite(250, 360, 125, 320, (c) => {
      Brush.softEllipse(c, 6, 4, 112, 30, '0,0,0', 0.55);
      const wall = PALETTE.ruin.map((k) => mixColor(k, [118, 110, 98], 0.25));
      for (let r = 0; r < 14; r++) for (let i = 0; i < 9; i++) { const y = -8 - r * 15, off = (r % 2) * 11; Brush.boulder(c, rng, -86 + i * 22 + off - (off && i === 8 ? 22 : 0), y, 12.5, 8.6, wall, r < 3 ? 0.9 : 0.25); }
      // Dome: verdigris copper, with the slit open to the sky.
      const g = c.createLinearGradient(-80, -290, 80, -210); g.addColorStop(0, '#9fc7b1'); g.addColorStop(0.5, '#5d8f7c'); g.addColorStop(1, '#2a4a42');
      c.fillStyle = '#15201d'; c.beginPath(); c.ellipse(0, -214, 98, 20, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-96, -214); c.quadraticCurveTo(-96, -310, 0, -312); c.quadraticCurveTo(96, -310, 96, -214); c.fill();
      c.fillStyle = g; c.beginPath(); c.moveTo(-90, -216); c.quadraticCurveTo(-90, -304, 0, -306); c.quadraticCurveTo(90, -304, 90, -216); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(20,40,34,0.5)'; c.lineWidth = 1.4; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(i * 20, -216); c.quadraticCurveTo(i * 16, -296, 0, -306); c.stroke(); }
      c.fillStyle = '#05080b'; c.beginPath(); c.moveTo(10, -304); c.lineTo(30, -302); c.lineTo(36, -220); c.lineTo(14, -220); c.closePath(); c.fill();
      // The telescope, poking out of the slit.
      c.save(); c.translate(24, -262); c.rotate(-0.7); c.fillStyle = '#2b2622'; c.fillRect(-4, -8, 66, 16); c.fillStyle = '#7d6a4a'; c.fillRect(-4, -8, 66, 3); c.fillStyle = '#c9a95c'; c.fillRect(58, -9, 8, 18); c.restore();
      // Door (barred), two narrow windows.
      c.fillStyle = '#0a0807'; c.beginPath(); c.moveTo(-22, 0); c.lineTo(-22, -54); c.quadraticCurveTo(0, -74, 22, -54); c.lineTo(22, 0); c.fill(); c.strokeStyle = '#4b3a2a'; c.lineWidth = 3; c.stroke();
      for (const y of [-18, -38]) { c.strokeStyle = '#6b5038'; c.lineWidth = 5; c.beginPath(); c.moveTo(-24, y); c.lineTo(24, y + 2); c.stroke(); }
      for (const [x, y] of [[-50, -120], [44, -150]]) { c.fillStyle = '#080b0e'; c.fillRect(x, y, 10, 26); c.strokeStyle = '#3a3a36'; c.lineWidth = 2; c.strokeRect(x, y, 10, 26); }
      // The loose shutter at the back, low on the left.
      c.fillStyle = '#3d2e20'; c.fillRect(-82, -56, 18, 22); c.strokeStyle = '#1c140e'; c.lineWidth = 1.4; c.strokeRect(-82, -56, 18, 22); c.beginPath(); c.moveTo(-82, -45); c.lineTo(-64, -46); c.stroke();
      StructurePainter.vines(c, rng, -80, -180, 120, 4); StructurePainter.mossOn(c, rng, -90, -30, 180, 26, 0.7);
    });
  },
  /** A post at the edge of the Reed Ring where gifts are left. */
  tribute(rng) {
    return new Sprite(70, 110, 35, 98, (c) => {
      Brush.softEllipse(c, 0, 2, 22, 7, '0,0,0', 0.45); Brush.limb(c, rng, 0, 2, 2, -84, 5, 3.4, PALETTE.bark);
      c.strokeStyle = '#9a8f5c'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-10, -70 + i * 6); c.lineTo(10, -72 + i * 6); c.stroke(); }
      c.fillStyle = '#5d6a3a'; c.beginPath(); c.ellipse(0, -88, 9, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#d8d0b8'; c.beginPath(); c.arc(0, -96, 6, 0, TAU); c.fill(); c.fillStyle = '#100c0a'; for (const s of [-2.2, 2.2]) { c.beginPath(); c.arc(s, -97, 1.2, 0, TAU); c.fill(); }
    });
  },
  /** Nan's eel traps: woven funnels, tied in a bundle. */
  traps(rng) {
    return new Sprite(80, 50, 40, 36, (c) => {
      Brush.softEllipse(c, 0, 2, 30, 8, '0,0,0', 0.4);
      for (const [x, y, a] of [[-12, -6, -0.2], [10, -8, 0.25], [0, -18, 0]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#6d5a34'; c.beginPath(); c.moveTo(-20, -7); c.lineTo(16, -4); c.lineTo(16, 4); c.lineTo(-20, 7); c.closePath(); c.fill(); c.strokeStyle = '#3a2e1a'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-18 + i * 6, -6.5 + i * 0.5); c.lineTo(-18 + i * 6, 6.5 - i * 0.5); c.stroke(); } c.restore(); }
    });
  },
  /** A peddler's pack, dropped in a hurry. */
  pack(rng) {
    return new Sprite(70, 60, 35, 46, (c) => {
      Brush.softEllipse(c, 0, 2, 26, 8, '0,0,0', 0.45);
      c.fillStyle = '#7d6853'; c.strokeStyle = '#2d2723'; c.lineWidth = 1.6; c.beginPath(); c.ellipse(0, -16, 22, 17, -0.2, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#b9a789'; c.beginPath(); c.ellipse(-3, -30, 16, 5, -0.2, 0, TAU); c.fill(); for (const [x, y, col] of [[14, -6, '#c9a95c'], [-14, -4, '#8a9aa0'], [4, 2, '#b04a3a']]) { c.fillStyle = col; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill(); }
    });
  }
};
