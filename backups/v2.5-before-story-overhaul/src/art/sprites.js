'use strict';
/*
 * sprites.js — paints all the plants and rocks.
 *
 * Painting a tree takes thousands of brush strokes, far too many to repeat every
 * frame. So at start-up we paint a handful of variations of each thing onto
 * hidden canvases ("sprites"), and the game then just stamps those images.
 */
const SPRITE_RES = 2;     // sprite pixels per world unit

/** One pre-painted picture. (ax, ay) is the point that touches the ground. */
class Sprite {
  constructor(w, h, ax, ay, paint) {
    this.w = w; this.h = h; this.ax = ax; this.ay = ay;
    this.canvas = makeCanvas(w * SPRITE_RES, h * SPRITE_RES);
    const ctx = this.canvas.getContext('2d');
    ctx.scale(SPRITE_RES, SPRITE_RES);
    ctx.translate(ax, ay);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    paint(ctx);
  }
}

const PALETTE = {
  leafDeep:  [[20, 35, 27], [35, 58, 36], [56, 84, 45], [88, 114, 56], [134, 150, 76]],
  leafOlive: [[27, 36, 24], [50, 60, 32], [79, 88, 42], [114, 117, 56], [158, 150, 80]],
  leafBlue:  [[16, 32, 34], [27, 52, 50], [43, 76, 65], [70, 106, 84], [112, 142, 108]],
  leafRust:  [[48, 28, 20], [80, 43, 26], [118, 64, 34], [154, 92, 46], [190, 132, 72]],
  bark:      [[24, 18, 15], [46, 35, 27], [72, 56, 42], [104, 84, 63]],
  deadwood:  [[42, 38, 35], [78, 71, 64], [118, 108, 95], [160, 148, 130]],
  rock:      [[30, 33, 37], [56, 60, 63], [88, 92, 91], [128, 130, 123], [166, 165, 152]],
  ruin:      [[28, 33, 38], [54, 62, 67], [86, 95, 97], [122, 130, 127], [158, 163, 154]],
  moss:      [[24, 36, 20], [48, 64, 30], [80, 96, 42], [116, 128, 60]]
};

/* ---------- Reusable brushes ---------- */
const Brush = {
  /**
   * A ball of leaves. Each leaf is coloured by how much it faces the light
   * (upper left), which is what makes a flat scatter of dabs look round.
   */
  leafBall(ctx, rng, x, y, rx, ry, colors, count, leaf = 4) {
    ctx.fillStyle = rgb(...colors[0]);
    ctx.beginPath();
    for (let i = 0; i <= 18; i++) {
      const a = i / 18 * TAU, k = 0.86 + 0.16 * Math.sin(a * 5 + x) + 0.05 * Math.sin(a * 9 + y);
      ctx.lineTo(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k);
    }
    ctx.fill();
    for (let i = 0; i < count; i++) {
      const a = rng() * TAU, d = Math.sqrt(rng());
      const nx = Math.cos(a) * d, ny = Math.sin(a) * d;
      const nz = Math.sqrt(1 - Math.min(1, d * d));
      const light = clamp(-nx * 0.42 - ny * 0.62 + nz * 0.42, 0, 1);
      // Draw dim leaves first and bright ones later by biasing on progress.
      const t = light * (0.45 + 0.55 * i / count) + rng.range(-0.1, 0.1);
      ctx.fillStyle = rgb(...ramp(colors, t));
      const s = leaf * rng.range(0.6, 1.2);
      ctx.beginPath();
      ctx.ellipse(x + nx * rx * 1.04, y + ny * ry * 1.04, s, s * 0.48, rng() * Math.PI, 0, TAU);
      ctx.fill();
    }
  },
  /** A tapering, slightly bent limb with bark lines. */
  limb(ctx, rng, x1, y1, x2, y2, w1, w2, colors) {
    const a = Math.atan2(y2 - y1, x2 - x1), px = -Math.sin(a), py = Math.cos(a);
    const mx = (x1 + x2) / 2 + px * rng.range(-3, 3), my = (y1 + y2) / 2 + py * rng.range(-3, 3);
    const g = ctx.createLinearGradient(x1 - Math.abs(px) * w1, y1 - Math.abs(py) * w1, x1 + Math.abs(px) * w1, y1 + Math.abs(py) * w1);
    g.addColorStop(0, rgb(...colors[3])); g.addColorStop(0.4, rgb(...colors[2])); g.addColorStop(1, rgb(...colors[0]));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x1 + px * w1, y1 + py * w1);
    ctx.quadraticCurveTo(mx + px * (w1 + w2) / 2, my + py * (w1 + w2) / 2, x2 + px * w2, y2 + py * w2);
    ctx.lineTo(x2 - px * w2, y2 - py * w2);
    ctx.quadraticCurveTo(mx - px * (w1 + w2) / 2, my - py * (w1 + w2) / 2, x1 - px * w1, y1 - py * w1);
    ctx.closePath();
    ctx.fill();
    const len = distance(x1, y1, x2, y2);
    for (let i = 0; i < len * w1 / 18; i++) {
      const t = rng(), k = rng.range(-0.8, 0.8) * lerp(w1, w2, t);
      const sx = lerp(x1, x2, t) + px * k, sy = lerp(y1, y2, t) + py * k;
      ctx.strokeStyle = rgb(...colors[rng.chance(0.65) ? 0 : 3], 0.5);
      ctx.lineWidth = rng.range(0.4, 1);
      ctx.beginPath(); ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * rng.range(3, 9), sy + Math.sin(a) * rng.range(3, 9));
      ctx.stroke();
    }
  },
  /** A faceted boulder. Each edge becomes a plane shaded by its direction. */
  boulder(ctx, rng, x, y, rx, ry, colors, moss = 0) {
    const n = rng.int(8, 11), pts = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rng.range(-0.16, 0.16), k = rng.range(0.84, 1.08);
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k * (Math.sin(a) > 0 ? 0.82 : 1)]);
    }
    const top = pts.map(([px, py]) => [lerp(x - rx * 0.1, px, 0.6) + rng.range(-2, 2), lerp(y - ry * 0.4, py, 0.5) + rng.range(-1.5, 1.5)]);
    const poly = (list) => { ctx.beginPath(); list.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath(); };
    ctx.fillStyle = rgb(...colors[0]); poly(pts); ctx.fill();
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = (i + 0.5) / n * TAU;
      const light = clamp(0.34 - Math.cos(a) * 0.22 - Math.sin(a) * 0.34 + rng.range(-0.07, 0.07), 0.03, 0.9);
      ctx.fillStyle = rgb(...ramp(colors, light)); ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.5;
      poly([pts[i], pts[j], top[j], top[i]]); ctx.fill(); ctx.stroke();
    }
    const g = ctx.createLinearGradient(x - rx, y - ry, x + rx * 0.7, y + ry * 0.5);
    g.addColorStop(0, rgb(...ramp(colors, 0.92))); g.addColorStop(1, rgb(...ramp(colors, 0.52)));
    ctx.fillStyle = g; poly(top); ctx.fill();
    ctx.save(); poly(pts); ctx.clip();
    for (let i = 0; i < rx * ry / 9; i++) {
      const px = x + rng.range(-rx, rx), py = y + rng.range(-ry, ry);
      ctx.fillStyle = rng.chance(0.55) ? 'rgba(10,12,16,0.22)' : 'rgba(230,230,215,0.14)';
      ctx.fillRect(px, py, rng.range(0.5, 1.9), rng.range(0.5, 1.4));
    }
    ctx.strokeStyle = 'rgba(8,10,14,0.5)'; ctx.lineWidth = 0.8;
    for (let i = 0; i < 1 + rx / 14; i++) {
      let cx = x + rng.range(-rx, rx) * 0.6, cy = y - ry * 0.4;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) { cx += rng.range(-5, 5); cy += rng.range(2, 7); ctx.lineTo(cx, cy); }
      ctx.stroke();
    }
    for (let i = 0; i < moss * rx * 2.4; i++) {
      const a = rng.range(Math.PI * 0.95, Math.PI * 2.05), d = rng.range(0.25, 1);
      ctx.fillStyle = rgb(...ramp(PALETTE.moss, rng.range(0.15, 0.95)), 0.8);
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * rx * d, y - ry * 0.12 + Math.sin(a) * ry * d, rng.range(1.4, 4.2), rng.range(1, 2.2), 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
  grassBlades(ctx, rng, x, y, count, height, spread, colors) {
    for (let i = 0; i < count; i++) {
      const bx = x + rng.range(-spread, spread) * 0.5, lean = rng.range(-spread, spread), h = height * rng.range(0.5, 1);
      ctx.strokeStyle = rgb(...ramp(colors, rng.range(0.25, 1)));
      ctx.lineWidth = rng.range(0.7, 1.5);
      ctx.beginPath(); ctx.moveTo(bx, y + rng.range(-1.5, 1.5));
      ctx.quadraticCurveTo(bx + lean * 0.2, y - h * 0.6, bx + lean, y - h);
      ctx.stroke();
    }
  },
  /** A single plank with grain, and a broken end if wanted. */
  plank(ctx, rng, x1, y1, x2, y2, w, colors = PALETTE.deadwood, broken = false) {
    const a = Math.atan2(y2 - y1, x2 - x1), len = distance(x1, y1, x2, y2);
    ctx.save(); ctx.translate(x1, y1); ctx.rotate(a);
    const shape = () => {
      ctx.beginPath(); ctx.moveTo(0, -w / 2); ctx.lineTo(len, -w / 2);
      if (broken) { ctx.lineTo(len + rng.range(1, 5), -w * 0.2); ctx.lineTo(len - 3, 0); ctx.lineTo(len + rng.range(2, 6), w * 0.25); }
      ctx.lineTo(len - 1, w / 2); ctx.lineTo(0, w / 2); ctx.closePath();
    };
    const tone = rng.range(0.4, 0.75);
    ctx.fillStyle = rgb(...ramp(colors, tone)); shape(); ctx.fill();
    ctx.clip();
    for (let i = 0; i < w * 0.9; i++) {
      const gy = rng.range(-w / 2, w / 2);
      ctx.strokeStyle = rng.chance(0.6) ? 'rgba(20,14,10,0.4)' : 'rgba(225,210,185,0.2)';
      ctx.lineWidth = rng.range(0.3, 0.9);
      ctx.beginPath(); ctx.moveTo(rng.range(0, len * 0.5), gy); ctx.lineTo(rng.range(len * 0.5, len), gy + rng.range(-0.8, 0.8)); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-2, w / 2 - Math.max(1, w * 0.22), len + 8, w);
    ctx.fillStyle = 'rgba(255,240,215,0.2)'; ctx.fillRect(-2, -w / 2, len + 8, Math.max(0.6, w * 0.12));
    ctx.restore();
  },
  /** Soft round blob used for shadows and lights. */
  softEllipse(ctx, x, y, rx, ry, color, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(0.25, `rgba(${color},${alpha * 0.78})`); g.addColorStop(0.5, `rgba(${color},${alpha * 0.42})`); g.addColorStop(0.75, `rgba(${color},${alpha * 0.13})`); g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
    ctx.restore();
  }
};

/* ---------- The painters ---------- */
const PlantPainter = {
  broadleaf(rng, R, colors) {
    const trunk = R * 0.78, w = R * 2.9, h = R * 2.6 + trunk;
    return new Sprite(w, h, w / 2, h - R * 0.25, (ctx) => {
      const tw = R * 0.12, cy = -trunk - R * 0.62;
      for (const s of [-1, -0.35, 0.4, 1]) Brush.limb(ctx, rng, 0, -tw, s * tw * 2.7, tw * 0.5 + rng.range(-2, 2), tw * 0.8, 1.2, PALETTE.bark);
      Brush.limb(ctx, rng, 0, 2, rng.range(-4, 4), -trunk - R * 0.3, tw * 1.25, tw * 0.72, PALETTE.bark);
      for (const s of [-1, 1]) Brush.limb(ctx, rng, 0, -trunk * 0.78, s * R * 0.5, -trunk - R * 0.45, tw * 0.6, tw * 0.25, PALETTE.bark);
      const clumps = [];
      const n = 15;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + rng.range(-0.3, 0.3), d = i % 3 === 0 ? 0.28 : rng.range(0.56, 0.74);
        clumps.push({ x: Math.cos(a) * R * d * 1.12, y: cy + Math.sin(a) * R * d * 0.86, r: R * rng.range(0.34, 0.48) });
      }
      clumps.sort((a, b) => b.y - a.y);      // lower clumps first; sunlit crown goes on top
      for (const c of clumps) {
        // The higher the clump, the more light it catches.
        const up = clamp((cy + R * 0.8 - c.y) / (R * 1.6), 0, 1);
        const lit = colors.map((col, i) => mixColor(col, colors[Math.max(0, i - 1)], (1 - up) * 0.5));
        Brush.leafBall(ctx, rng, c.x, c.y, c.r * 1.12, c.r * 0.92, lit, Math.round(c.r * 8), clamp(R / 18, 2.6, 4.4));
      }
      for (let i = 0; i < 90; i++) {        // stray leaves break up the outline
        const a = rng() * TAU;
        ctx.fillStyle = rgb(...ramp(colors, rng.range(0.15, 0.7)));
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * R * rng.range(0.98, 1.2), cy + Math.sin(a) * R * rng.range(0.85, 1.05), 3, 1.5, rng() * 3, 0, TAU);
        ctx.fill();
      }
    });
  },
  conifer(rng, H, colors) {
    const W = H * 0.36, w = W * 2.5, h = H * 1.14;
    return new Sprite(w, h, w / 2, h - 12, (ctx) => {
      Brush.limb(ctx, rng, 0, 2, 0, -H * 0.5, H * 0.032, H * 0.02, PALETTE.bark);
      const tiers = 10;
      for (let t = 0; t < tiers; t++) {
        const k = t / (tiers - 1), y = -H * lerp(0.2, 0.95, k), half = W * Math.pow(1 - k, 0.82) + 4;
        const strokes = Math.round(half * 2.7);
        for (let i = 0; i < strokes; i++) {
          const u = rng.range(-1, 1), droop = (1 - Math.abs(u) * 0.35) * H * 0.085;
          const light = clamp(0.3 + k * 0.32 - u * 0.22 + (i / strokes) * 0.2 + rng.range(-0.13, 0.13), 0, 1);
          ctx.strokeStyle = rgb(...ramp(colors, light));
          ctx.lineWidth = rng.range(1.2, 2.7);
          ctx.beginPath();
          ctx.moveTo(u * half * 0.22, y - H * 0.055);
          ctx.quadraticCurveTo(u * half * 0.7, y - H * 0.01, u * half * rng.range(0.85, 1.1), y + droop * rng.range(0.6, 1.1));
          ctx.stroke();
        }
      }
    });
  },
  deadTree(rng, H) {
    return new Sprite(H * 1.1, H * 1.15, H * 0.55, H * 1.08, (ctx) => {
      for (const s of [-1, 0.2, 1]) Brush.limb(ctx, rng, 0, -3, s * H * 0.085, 3, H * 0.035, 1, PALETTE.deadwood.map((c) => mixColor(c, [34, 30, 30], 0.45)));
      const colors = PALETTE.deadwood.map((c) => mixColor(c, [38, 34, 33], 0.45));
      const grow = (x, y, a, len, w, depth) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
        Brush.limb(ctx, rng, x, y, x2, y2, w, w * 0.6, colors);
        if (depth === 0) return;
        const n = depth > 2 ? 2 : rng.int(2, 3);
        for (let i = 0; i < n; i++) grow(x2, y2, a + rng.range(0.25, 0.75) * (i % 2 ? 1 : -1), len * rng.range(0.55, 0.75), w * 0.55, depth - 1);
      };
      grow(0, 2, -Math.PI / 2 + rng.range(-0.1, 0.1), H * 0.4, H * 0.036, 4);
    });
  },
  bush(rng, R, colors, berries) {
    return new Sprite(R * 2.8, R * 2.3, R * 1.4, R * 1.9, (ctx) => {
      const clumps = [];
      for (let i = 0; i < 7; i++) clumps.push({ x: rng.range(-0.62, 0.62) * R, y: rng.range(-1.05, -0.3) * R, r: R * rng.range(0.4, 0.58) });
      clumps.sort((a, b) => a.y - b.y);
      for (const c of clumps) Brush.leafBall(ctx, rng, c.x, c.y, c.r * 1.1, c.r * 0.85, colors, Math.round(c.r * 8), 2.9);
      if (berries) for (let i = 0; i < 16; i++) {
        const x = rng.range(-0.8, 0.8) * R, y = rng.range(-1.2, -0.3) * R;
        ctx.fillStyle = berries; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(x - 0.8, y - 0.9, 0.7, 0.7);
      }
    });
  },
  fern(rng, R, colors) {
    return new Sprite(R * 2.6, R * 1.9, R * 1.3, R * 1.5, (ctx) => {
      const n = 11;
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1), a = lerp(-Math.PI * 1.06, Math.PI * 0.06, k) + rng.range(-0.08, 0.08), len = R * rng.range(0.85, 1.15);
        const ex = Math.cos(a) * len, ey = Math.sin(a) * len * 0.8 + len * 0.12, mx = ex * 0.5, my = ey * 0.5 - R * 0.35;
        for (let t = 0.12; t < 1; t += 0.065) {
          const q = 1 - t, x = 2 * q * t * mx + t * t * ex, y = 2 * q * t * my + t * t * ey;
          const dir = Math.atan2(2 * q * my + 2 * t * (ey - my), 2 * q * mx + 2 * t * (ex - mx)), l = (1 - t) * R * 0.3 + 1.5;
          for (const s of [-1, 1]) {
            ctx.strokeStyle = rgb(...ramp(colors, 0.3 + t * 0.4 + (s < 0 ? 0.15 : 0) + rng.range(-0.1, 0.1)));
            ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y);
            ctx.lineTo(x + Math.cos(dir + s * 1.05) * l, y + Math.sin(dir + s * 1.05) * l); ctx.stroke();
          }
        }
      }
    });
  },
  tallGrass(rng, H, colors) {
    return new Sprite(H * 1.8, H * 1.3, H * 0.9, H * 1.15, (ctx) => Brush.grassBlades(ctx, rng, 0, 0, 24, H, H * 0.55, colors));
  },
  flowers(rng, petals, centre) {
    return new Sprite(34, 30, 17, 25, (ctx) => {
      Brush.grassBlades(ctx, rng, 0, 0, 9, 11, 10, PALETTE.leafDeep);
      for (let i = 0; i < 6; i++) {
        const x = rng.range(-11, 11), y = rng.range(-17, -5), s = rng.range(1.4, 2.1);
        ctx.strokeStyle = rgb(...PALETTE.leafDeep[2]); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x * 0.5, 0); ctx.lineTo(x, y); ctx.stroke();
        for (let p = 0; p < 5; p++) {
          const a = p / 5 * TAU + i;
          ctx.fillStyle = p % 2 ? petals[0] : petals[1];
          ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s * 0.8, s, s * 0.65, a, 0, TAU); ctx.fill();
        }
        ctx.fillStyle = centre; ctx.beginPath(); ctx.arc(x, y, s * 0.5, 0, TAU); ctx.fill();
      }
    });
  },
  mushrooms(rng, cap, glow) {
    return new Sprite(34, 30, 17, 24, (ctx) => {
      for (let i = 0; i < 5; i++) {
        const x = -11 + i * 5.5 + rng.range(-1, 1), y = rng.range(-2, 3), h = rng.range(5, 12), r = rng.range(2.6, 5);
        ctx.strokeStyle = glow ? '#8fb6c4' : '#b9ad95'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - h); ctx.stroke();
        const g = ctx.createLinearGradient(x - r, y - h - r, x + r, y - h + r); g.addColorStop(0, cap[0]); g.addColorStop(1, cap[1]);
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x + 1, y - h, r, r * 0.72, 0, Math.PI, TAU); ctx.ellipse(x + 1, y - h, r, r * 0.25, 0, 0, Math.PI); ctx.fill();
      }
    });
  },
  rock(rng, rx, ry, colors, moss) {
    return new Sprite(rx * 2.4, ry * 2.6, rx * 1.2, ry * 1.8, (ctx) => Brush.boulder(ctx, rng, 0, -ry * 0.45, rx, ry, colors, moss));
  },
  log(rng, len, w) {
    return new Sprite(len * 1.2, len * 0.62 + w * 2, len * 0.6, len * 0.35 + w, (ctx) => {
      const tilt = rng.range(-0.28, 0.28), x = Math.cos(tilt) * len / 2, y = Math.sin(tilt) * len / 2;
      Brush.limb(ctx, rng, x * 0.2, -w * 0.6, x * 0.5, -w * 2.1 - 5, 2.4, 1, PALETTE.bark);
      Brush.limb(ctx, rng, -x, -y - w * 0.3, x, y - w * 0.3, w, w * 0.82, PALETTE.bark);
      ctx.save(); ctx.translate(-x, -y - w * 0.3); ctx.rotate(tilt);
      ctx.fillStyle = rgb(...PALETTE.bark[1]); ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, w, 0, 0, TAU); ctx.fill();
      for (let r = 0.85; r > 0.1; r -= 0.2) { ctx.strokeStyle = rgb(...PALETTE.deadwood[r > 0.5 ? 1 : 2]); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52 * r, w * r, 0, 0, TAU); ctx.stroke(); }
      ctx.restore();
      for (let i = 0; i < len * 0.6; i++) {
        const t = rng.range(-0.9, 0.95), patch = noise2(t * 4, len, 3);
        if (patch < 0.45) continue;
        ctx.fillStyle = rgb(...ramp(PALETTE.moss, rng.range(0.1, 0.95)), 0.85);
        ctx.beginPath(); ctx.ellipse(x * t, y * t - w * 0.3 - w * rng.range(0.25, 0.95), rng.range(1.3, 3.2), rng.range(0.9, 1.8), 0, 0, TAU); ctx.fill();
      }
    });
  },
  stump(rng, r) {
    return new Sprite(r * 4, r * 3.4, r * 2, r * 2.4, (ctx) => {
      for (const s of [-1.5, -0.6, 0.8, 1.6]) Brush.limb(ctx, rng, s * r * 0.4, -r * 0.3, s * r * 0.95, r * 0.35, r * 0.3, 1, PALETTE.bark);
      Brush.limb(ctx, rng, 0, r * 0.2, 0, -r * 1.0, r * 1.05, r * 0.95, PALETTE.bark);
      ctx.fillStyle = rgb(...PALETTE.deadwood[1]); ctx.beginPath(); ctx.ellipse(0, -r, r * 0.96, r * 0.55, 0, 0, TAU); ctx.fill();
      for (let k = 0.85; k > 0.1; k -= 0.2) { ctx.strokeStyle = 'rgba(36,26,20,0.6)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0.5, -r, r * 0.94 * k, r * 0.53 * k, 0, 0, TAU); ctx.stroke(); }
    });
  },
  driftwood(rng, len) {
    return new Sprite(len * 1.3, len * 0.8, len * 0.65, len * 0.55, (ctx) => {
      const tilt = rng.range(-0.4, 0.4), x = Math.cos(tilt) * len / 2, y = Math.sin(tilt) * len / 2;
      Brush.softEllipse(ctx, 3, 3, len * 0.55, len * 0.14, '20,14,10', 0.4);
      Brush.limb(ctx, rng, -x, -y, x, y, len * 0.062, len * 0.03, PALETTE.deadwood);
      Brush.limb(ctx, rng, x * 0.1, y * 0.1, x * 0.6, y - len * 0.22, len * 0.03, 1, PALETTE.deadwood);
      Brush.limb(ctx, rng, -x * 0.4, -y * 0.4, -x * 0.75, -y - len * 0.16, len * 0.026, 1, PALETTE.deadwood);
    });
  },
  /** Bitterleaf: the healing plant. Pale, silvery, easy to spot. */
  bitterleaf(rng) {
    return new Sprite(44, 40, 22, 33, (ctx) => {
      for (let i = 0; i < 13; i++) {
        const a = -Math.PI * (0.08 + 0.84 * (i / 12)), l = rng.range(13, 20);
        ctx.save(); ctx.translate(0, 0); ctx.rotate(a);
        const g = ctx.createLinearGradient(0, 0, l, 0); g.addColorStop(0, '#2f5248'); g.addColorStop(1, '#bcdcc4');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.5, -5.4, l, 0); ctx.quadraticCurveTo(l * 0.5, 5.4, 0, 0); ctx.fill();
        ctx.strokeStyle = 'rgba(235,255,240,0.6)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(l - 1, 0); ctx.stroke();
        ctx.restore();
      }
      for (let i = 0; i < 5; i++) { ctx.fillStyle = '#eef4e2'; ctx.beginPath(); ctx.arc(rng.range(-7, 7), rng.range(-24, -15), 1.7, 0, TAU); ctx.fill(); }
    });
  }
};

/** Paints every variation once. Called during loading; `yield` lets the loading bar move. */
const Sprites = {
  set: {},
  *build() {
    const rng = makeRng(4242), S = this.set;
    const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    S.oak = [];
    for (const [R, c] of [[62, 'leafDeep'], [74, 'leafDeep'], [84, 'leafOlive'], [68, 'leafOlive'], [92, 'leafDeep'], [56, 'leafBlue'], [66, 'leafRust']]) {
      S.oak.push(PlantPainter.broadleaf(rng, R, PALETTE[c])); yield;
    }
    S.pine = [];
    for (const [H, c] of [[170, 'leafBlue'], [205, 'leafBlue'], [235, 'leafDeep'], [150, 'leafDeep'], [190, 'leafBlue']]) {
      S.pine.push(PlantPainter.conifer(rng, H, PALETTE[c])); yield;
    }
    S.dead = many(4, (i) => PlantPainter.deadTree(rng, 120 + i * 18)); yield;
    S.bush = [
      PlantPainter.bush(rng, 22, PALETTE.leafDeep), PlantPainter.bush(rng, 27, PALETTE.leafBlue), PlantPainter.bush(rng, 19, PALETTE.leafOlive),
      PlantPainter.bush(rng, 24, PALETTE.leafOlive, '#a5382f'), PlantPainter.bush(rng, 30, PALETTE.leafDeep)
    ]; yield;
    S.fern = many(4, (i) => PlantPainter.fern(rng, 18 + i * 4, i % 2 ? PALETTE.leafDeep : PALETTE.leafBlue));
    S.grass = many(5, (i) => PlantPainter.tallGrass(rng, 14 + i * 3, i % 2 ? PALETTE.leafOlive : PALETTE.leafDeep));
    S.duneGrass = many(4, (i) => PlantPainter.tallGrass(rng, 18 + i * 4, [[70, 66, 42], [112, 106, 64], [156, 144, 88], [194, 180, 120]])); yield;
    S.flower = [
      PlantPainter.flowers(rng, ['#d9d3e6', '#b9aed2'], '#e0c060'), PlantPainter.flowers(rng, ['#d8b45a', '#b98d3a'], '#6a4420'),
      PlantPainter.flowers(rng, ['#b46a74', '#8d4656'], '#e6cf9c'), PlantPainter.flowers(rng, ['#7fa4cf', '#5a7fb4'], '#f0ead0')
    ];
    S.glowFlower = many(2, () => PlantPainter.flowers(rng, ['#9fe4ff', '#54a9ea'], '#ffffff'));
    S.mushroom = [PlantPainter.mushrooms(rng, ['#a8674a', '#5e3226']), PlantPainter.mushrooms(rng, ['#c2b08c', '#75654c'])];
    S.glowMushroom = [PlantPainter.mushrooms(rng, ['#a5ecff', '#2c78b0'], true)]; yield;
    S.rock = many(7, (i) => PlantPainter.rock(rng, 14 + i * 4.5, 11 + i * 3.3, PALETTE.rock, 0.7)); yield;
    S.shoreRock = many(7, (i) => PlantPainter.rock(rng, 13 + i * 6, 10 + i * 4.4, PALETTE.rock.map((c) => mixColor(c, [84, 74, 66], 0.25)), 0)); yield;
    S.pebble = many(4, (i) => PlantPainter.rock(rng, 4 + i, 3 + i * 0.7, PALETTE.rock, 0));
    S.log = many(4, (i) => PlantPainter.log(rng, 72 + i * 14, 9 + i)); yield;
    S.stump = many(3, (i) => PlantPainter.stump(rng, 12 + i * 2));
    S.driftwood = many(5, (i) => PlantPainter.driftwood(rng, 46 + i * 13));
    S.bitterleaf = [PlantPainter.bitterleaf(rng)];
    yield;
  }
};
