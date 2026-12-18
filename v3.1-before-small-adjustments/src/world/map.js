'use strict';
/*
 * map.js — GameMap (what every map has in common) and IslandMap (the island).
 *
 * The terrain is not made of tiles. Instead we calculate "fields": grids that
 * answer questions such as "how far is this spot from the sea?" or "how thick is
 * the forest here?". Colours, trees and collision are all decided from those
 * answers, which is why nothing lines up on a visible grid.
 */

/** A coarse grid of numbers covering the map, read back smoothly in between. */
class Field {
  constructor(width, height, cell = 20) {
    this.cell = cell;
    this.cols = Math.ceil(width / cell) + 2;
    this.rows = Math.ceil(height / cell) + 2;
    this.data = new Float32Array(this.cols * this.rows);
  }
  fill(fn) {
    for (let r = 0, i = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++, i++) this.data[i] = fn(c * this.cell, r * this.cell);
    return this;
  }
  sample(x, y) {
    const gx = clamp(x / this.cell, 0, this.cols - 1.001), gy = clamp(y / this.cell, 0, this.rows - 1.001);
    const ix = gx | 0, iy = gy | 0, fx = gx - ix, fy = gy - iy, i = iy * this.cols + ix, d = this.data;
    const a = d[i] + (d[i + 1] - d[i]) * fx, b = d[i + this.cols] + (d[i + this.cols + 1] - d[i + this.cols]) * fx;
    return a + (b - a) * fy;
  }
  blur(times) {
    const { cols, rows } = this;
    for (let t = 0; t < times; t++) {
      const src = this.data.slice();
      for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
        const i = r * cols + c;
        this.data[i] = (src[i] * 4 + (src[i - 1] + src[i + 1] + src[i - cols] + src[i + cols]) * 2 + src[i - cols - 1] + src[i - cols + 1] + src[i + cols - 1] + src[i + cols + 1]) / 16;
      }
    }
    return this;
  }
  /**
   * Fill with the distance to the edge of a shape: positive inside, negative
   * outside. Two sweeps over the grid pass distances along from neighbour to
   * neighbour (a "chamfer distance transform").
   */
  signedDistance(isInside) {
    const { cols, rows, cell } = this, n = cols * rows, FAR = 1e6;
    const inside = new Uint8Array(n), toOut = new Float32Array(n), toIn = new Float32Array(n);
    for (let r = 0, i = 0; r < rows; r++) for (let c = 0; c < cols; c++, i++) {
      inside[i] = isInside(c * cell, r * cell) ? 1 : 0;
      toOut[i] = inside[i] ? FAR : 0; toIn[i] = inside[i] ? 0 : FAR;
    }
    const D = cell * 1.36, S = cell * 0.96;
    for (const d of [toOut, toIn]) {
      for (let r = 1; r < rows; r++) for (let c = 1; c < cols - 1; c++) {
        const i = r * cols + c;
        d[i] = Math.min(d[i], d[i - 1] + S, d[i - cols] + S, d[i - cols - 1] + D, d[i - cols + 1] + D);
      }
      for (let r = rows - 2; r >= 0; r--) for (let c = cols - 2; c > 0; c--) {
        const i = r * cols + c;
        d[i] = Math.min(d[i], d[i + 1] + S, d[i + cols] + S, d[i + cols + 1] + D, d[i + cols - 1] + D);
      }
    }
    for (let i = 0; i < n; i++) this.data[i] = inside[i] ? toOut[i] - cell / 2 : cell / 2 - toIn[i];
    return this;
  }
}

/** Everything a place you can walk around in needs. The chamber also extends this. */
class GameMap {
  constructor(id, width, height) {
    this.id = id; this.width = width; this.height = height;
    this.colliders = new SpatialHash(128);
    this.props = new SpatialHash(256);
    this.propCount = 0;
    this.places = {};
    this.rays = [];
  }
  addCircle(x, y, r, extra) { const c = Object.assign({ x, y, r }, extra); this.colliders.insert(c, x - r, y - r, x + r, y + r); return c; }
  addBox(x, y, w, h, extra) { const c = Object.assign({ x, y, w, h }, extra); this.colliders.insert(c, x, y, x + w, y + h); return c; }
  /**
   * Put a picture in the world. Options: scale, flip, sway (how much wind moves
   * it), shadow (radius of the shadow on the ground), flat (lies on the ground),
   * canopy (fades when the player walks behind it), visible(), draw(), and tall (how far
   * above its foot it reaches, so it is drawn even when its foot is below the screen).
   */
  addProp(sprite, x, y, options) {
    const p = Object.assign({ sprite, x, y, scale: 1, flip: false, sway: 0, phase: (x * 0.013 + y * 0.007) % TAU, shadow: 0, flat: false, canopy: false, fade: 1 }, options);
    p.sortY = p.flat ? -1e6 + y : y + (p.sortBias || 0);
    // Very tall things (a giant tree, a column of smoke) can be seen long before their foot is on screen.
    if (p.tall) { (this.tall || (this.tall = [])).push(p); this.propCount++; return p; }
    this.props.insert(p, x - 1, y - 1, x + 1, y + 1);
    this.propCount++;
    return p;
  }
  /** Overridden by each map. */
  clearance() { return 1000; }
  surfaceAt() { return 'stone'; }
  isWater() { return false; }
}

/* Noise images shared by the terrain painters. */
const Grain = {
  fine: null, coarse: null,
  build() { this.fine = new NoiseTexture(64, 3, 5); this.coarse = new NoiseTexture(6, 5, 11); }
};

const CLIFF_HEIGHT = 92;

class IslandMap extends GameMap {
  constructor() {
    super('island', ISLAND.width, ISLAND.height);
    this.places = ISLAND.places;
  }

  *build() {
    const { width: W, height: H, places: P } = ISLAND;

    // Which parts are marsh, and which are high ground. Both fade out before the sea.
    const blob = (p, kx, ky, seed) => (x, y) => smoothstep(1.04, 0.72, Math.hypot((x - p.x) / (p.rx * kx), (y - p.y) / (p.ry * ky)) + (fbm(x / 240, y / 240, 3, seed) - 0.5) * 0.4);
    const ridge1 = ISLAND.ridges[0].points, belowRidge = (x, y) => { let k = 0; while (k < ridge1.length - 2 && x > ridge1[k + 1][0]) k++; const [ax, ay] = ridge1[k], [bx, by] = ridge1[k + 1]; return y - lerp(ay, by, clamp((x - ax) / (bx - ax), 0, 1)); };
    const fenBlob = blob(ISLAND.extraLand[2], 0.9, 0.86, 131);
    this.fen = new Field(W, H).fill((x, y) => (x < 5900 || y < 2300 ? 0 : fenBlob(x, y) * smoothstep(120, 330, belowRidge(x, y)) * (inPlace('cove', x, y, 1.9) && polylineDistance(ISLAND.ridges[2].points, x, y) > 40 && y > 4150 ? 0 : 1)));
    this.heights = new Field(W, H).fill((x, y) => (x < 5250 || y > 2800 ? 0 : smoothstep(5280, 5480, x) * smoothstep(60, -60, belowRidge(x, y))));
    yield;
    // Fresh and standing water. It has no waves, and no wide beach around it.
    this.inland = new Field(W, H).fill((x, y) => Math.max(smoothstep(2.1, 1.3, Math.hypot((x - P.pond.x) / P.pond.rx, (y - P.pond.y) / P.pond.ry)), x < 2800 && y > 1700 && y < 2900 ? smoothstep(190, 120, polylineDistance(ISLAND.stream, x, y)) * smoothstep(820, 1000, x) : 0, smoothstep(0.05, 0.3, this.fen.sample(x, y))));
    yield;

    // 1. The outline of the island: ellipses with their edges pushed about by noise.
    this.land = new Field(W, H).signedDistance((x, y) => {
      const wx = x + (fbm(x / 760, y / 760, 4, 1) - 0.5) * 1000, wy = y + (fbm(x / 760, y / 760, 4, 2) - 0.5) * 820;
      const dx = (wx - ISLAND.centre.x) / ISLAND.radius.x, dy = (wy - ISLAND.centre.y) / ISLAND.radius.y;
      if (dx * dx + dy * dy > 1 && !ISLAND.extraLand.some((e) => ((wx - e.x) / e.rx) ** 2 + ((wy - e.y) / e.ry) ** 2 < 1)) return false;
      if (x < 2800 && y > 1840 && y < 2900 && polylineDistance(ISLAND.stream, x, y) < 38 + fbm(x / 60, y / 60, 2, 141) * 24 + smoothstep(130, 20, distance(x, y, P.falls.x, 1893)) * 46) return false;
      // Pools in the fen, kept off the paths so there is always a dry way through.
      if (this.fen.sample(x, y) > 0.35 && fbm(x / 150, y / 130, 3, 151) > 0.565 && trailDistance(x, y) > 105 && !inAnyPlace(x, y, 1.2)) return false;
      const px = (x - P.pond.x) / (P.pond.rx * 0.72), py = (y - P.pond.y) / (P.pond.ry * 0.72);
      return px * px + py * py > 0.82 + fbm(x / 70, y / 70, 2, 3) * 0.4;
    }).blur(3);
    yield;

    // 2. High ground: mountains to the north and a ridge with one gap, the pass.
    const high = (x, y) => {
      const n = (fbm(x / 260, y / 260, 4, 21) - 0.5) * 200;
      const nearGate = smoothstep(260, 90, Math.abs(x - P.gate.x));
      if (y < lerp(720 + n, P.gate.y - CLIFF_HEIGHT, nearGate)) return true;
      if (x > 5200) for (const r of ISLAND.ridges) {          // the newer walls of rock
        if (polylineDistance(r.points, x, y) > 190 || polylineDistance(r.points, x + (fbm(y / 90, 3, 2, 161) - 0.5) * 70, y + (fbm(x / 90, 7, 2, 162) - 0.5) * 70) > 72 + n * 0.16) continue;
        if (!r.gaps.some((q) => distance(x, y, q.x, q.y) < q.r || (Math.abs(x - q.x) < q.r && Math.abs(y - q.y) < 150 && r.points[0][0] !== r.points[1][0]))) return true;
      }
      if (x > 5480) {                                        // broken crags across the heights, never on a path
        return this.heights.sample(x, y) > 0.6 && fbm(x / 210, y / 150, 3, 171) > 0.585 && trailDistance(x, y) > 120 && trailDistance(x, y + CLIFF_HEIGHT) > 95 && !inAnyPlace(x, y, 1.25) && !inAnyPlace(x, y + CLIFF_HEIGHT, 1.2);
      }
      const ridge = 1690 + (fbm(x / 420, 5, 3, 31) - 0.5) * 240 * smoothstep(120, 700, Math.abs(x - P.pass.x)) * smoothstep(90, 320, Math.abs(x - P.falls.x));
      return Math.abs(y - ridge) < 74 + n * 0.22 && Math.abs(x - P.pass.x) > 84 + (fbm(y / 60, 2, 2, 8) - 0.5) * 34;
    };
    this.cliffTop = new Field(W, H).signedDistance(high).blur(1);
    yield;
    // The rock face hangs below the top edge, so the solid area is larger than the top.
    this.cliff = new Field(W, H).signedDistance((x, y) => {
      for (let d = 0; d <= CLIFF_HEIGHT; d += 18) if (this.cliffTop.sample(x, y - d) > 0) return false;
      return true;
    }).blur(1);
    yield;

    // 3. How worn the ground is by trails.
    const boxes = ISLAND.trails.map((t) => { const xs = t.points.map((q) => q[0]), ys = t.points.map((q) => q[1]); return [Math.min(...xs) - 150, Math.min(...ys) - 150, Math.max(...xs) + 150, Math.max(...ys) + 150]; });
    this.trail = new Field(W, H).fill((x, y) => {
      if (!boxes.some((b) => x > b[0] && y > b[1] && x < b[2] && y < b[3])) return 0;       // nowhere near a trail
      const wx = x + (fbm(x / 130, y / 130, 2, 41) - 0.5) * 90, wy = y + (fbm(x / 130, y / 130, 2, 42) - 0.5) * 90;
      let best = 0;
      for (const t of ISLAND.trails) {
        for (let i = 1; i < t.points.length; i++) {
          const [ax, ay] = t.points[i - 1], [bx, by] = t.points[i];
          if (wx < Math.min(ax, bx) - 90 || wx > Math.max(ax, bx) + 90 || wy < Math.min(ay, by) - 90 || wy > Math.max(ay, by) + 90) continue;
          const k = clamp(((wx - ax) * (bx - ax) + (wy - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
          best = Math.max(best, smoothstep(72, 8, distance(wx, wy, lerp(ax, bx, k), lerp(ay, by, k))) * t.worn);
        }
      }
      return best;
    });
    yield;

    // 4. Stone underfoot around the ruins.
    this.ruin = new Field(W, H).fill((x, y) => {
      const dx = (x - P.ruins.x) / P.ruins.rx, dy = (y - P.ruins.y) / P.ruins.ry;
      return smoothstep(1.1, 0.35, Math.hypot(dx, dy) + (fbm(x / 110, y / 110, 3, 51) - 0.5) * 0.9);
    });

    // 5. Forest thickness: none on the sand or in clearings, patchy elsewhere.
    this.forest = new Field(W, H).fill((x, y) => {
      const land = this.land.sample(x, y);
      if (land < 20) return 0;
      let f = smoothstep(this.beachWidth(x, y) - 10, this.beachWidth(x, y) + 170, land + (fbm(x / 180, y / 180, 3, 61) - 0.5) * 140);
      f *= smoothstep(0.24, 0.46, fbm(x / 330, y / 330, 3, 71));
      if (f <= 0) return 0;
      for (const id in P) {
        const p = P[id], near = Math.hypot((x - p.x) / p.rx, (y - p.y) / p.ry);
        if (near > 1.5 || id === 'ruins' || id === 'gate' || id === 'pass') continue;
        f *= smoothstep(0.86, 1.28, near + (fbm(x / 70, y / 70, 2, 81) - 0.5) * 0.24);
      }
      f *= (1 - this.ruin.sample(x, y) * 0.9) * (1 - this.fen.sample(x, y) * 0.62) * (1 - this.heights.sample(x, y) * 0.72);
      return f * smoothstep(-10, 40, this.cliff.sample(x, y));
    });
    yield;

    this.places = Object.assign({}, P, {
      wake: { x: 3300, y: this.shoreY(3300) - 74 },
      beachTop: { x: 3290, y: this.shoreY(3300) - 400 }
    });
  }

  /** Width of the sand, which varies around the coast. */
  beachWidth(x, y) {
    const south = smoothstep(4200, 4700, y) * smoothstep(1900, 2600, x) * smoothstep(4700, 3900, x);
    const drift = smoothstep(3700, 4300, y) * smoothstep(4200, 4700, x);
    return lerp(70 + south * 300 + drift * 170 * smoothstep(6900, 6300, x), 20, this.inland.sample(x, y));
  }
  /** The y position where land meets sea, looking south from the middle of the island. */
  shoreY(x) {
    let y = 4400;
    while (y < this.height && this.land.sample(x, y) > 0) y += 4;
    return y;
  }
  /** Distance to the nearest impassable ground: deep water or cliff. */
  clearance(x, y) { return Math.min(this.land.sample(x, y) + 46, this.cliff.sample(x, y)); }
  isWater(x, y) { return this.land.sample(x, y) < 2; }
  surfaceAt(x, y) {
    const land = this.land.sample(x, y);
    if (land < 3) return 'water';
    if (this.ruin.sample(x, y) > 0.6) return 'stone';
    if (this.fen.sample(x, y) > 0.45 && this.trail.sample(x, y) < 0.16) return 'mud';
    return land < this.beachWidth(x, y) ? 'sand' : 'grass';
  }

  /**
   * Colour one block of ground. `px` is raw RGBA data, w by h pixels, each
   * covering `step` world units, starting at world position (x0, y0).
   */
  *paintBase(px, x0, y0, w, h, step) {
    const fine = Grain.fine, coarse = Grain.coarse, { land, cliff, cliffTop, trail, ruin, forest, fen, heights } = this;
    const wild = x0 + w * step > 5200;                          // skip the marsh and height sums on the old half of the island
    let i = 0;
    for (let j = 0; j < h; j++) {
      if (j % 12 === 0) yield;
      const y = y0 + j * step;
      for (let k = 0; k < w; k++, i += 4) {
        const x = x0 + k * step, tx = Math.round(x / 2), ty = Math.round(y / 2);
        const n = fine.at(tx, ty), big = coarse.at(tx >> 1, ty >> 1), mid = coarse.at(ty + 90, tx + 37);
        const ld = land.sample(x, y) + (n - 0.5) * 16;
        let r, g, b, a = 255;

        const top = cliffTop.sample(x, y) + (n - 0.5) * 16;
        if (ld < -175 && top < -110) { px[i + 3] = 0; continue; }       // open sea shows through

        // --- ground ---
        const f = forest.sample(x, y), bw = this.beachWidth(x, y);
        const sand = smoothstep(bw + 55, bw - 45, ld + (mid - 0.5) * 190);
        const leaf = smoothstep(0.42, 0.62, mid);
        r = lerp(lerp(76, 96, big), lerp(46, 66, leaf), f); g = lerp(lerp(88, 104, big), lerp(57, 54, leaf), f); b = lerp(lerp(45, 52, big), lerp(34, 36, leaf), f);
        const fe = wild ? fen.sample(x, y) : 0, hi = wild ? heights.sample(x, y) : 0;
        if (hi > 0.01) { const sh = smoothstep(0.38, 0.6, mid); r = lerp(r, lerp(94, 106, sh), hi * 0.8); g = lerp(g, lerp(97, 103, sh), hi * 0.8); b = lerp(b, lerp(72, 96, sh), hi * 0.8); }
        if (fe > 0.01) { const mud = smoothstep(0.4, 0.62, mid); r = lerp(r, lerp(64, 55, mud), fe * 0.9); g = lerp(g, lerp(72, 47, mud), fe * 0.9); b = lerp(b, lerp(44, 36, mud), fe * 0.9); }
        const st = ruin.sample(x, y) * smoothstep(0.3, 0.6, mid + 0.15);
        if (st > 0.01) { r = lerp(r, 84, st * 0.8); g = lerp(g, 89, st * 0.8); b = lerp(b, 80, st * 0.8); }
        if (sand > 0) {
          const ripple = Math.sin((y + mid * 130 + x * 0.16) * 0.21) * 4 * (1 - f);
          r = lerp(r, 192 + (big - 0.5) * 20 + ripple, sand); g = lerp(g, 167 + (big - 0.5) * 19 + ripple, sand); b = lerp(b, 122 + (big - 0.5) * 18 + ripple, sand);
        }
        const t = trail.sample(x, y) * (1 - sand * 0.75) * (1 - st * 0.5);
        if (t > 0.02) { const tt = smoothstep(0.12, 0.7, t + (n - 0.5) * 0.5); r = lerp(r, 104, tt * 0.85); g = lerp(g, 85, tt * 0.85); b = lerp(b, 59, tt * 0.85); }

        // Dappled light: the ground under trees is never evenly lit.
        const dapple = 1 - f * 0.3 + smoothstep(0.5, 0.72, coarse.at(tx + 200, ty + 77)) * f * 0.36;
        const grit = 0.86 + n * 0.28;
        r *= dapple * grit; g *= dapple * grit; b *= dapple * grit;

        // --- wet sand, then shallow water fading into the sea ---
        if (ld < 34) {
          const wet = smoothstep(34, 8, ld) * 0.36;
          r *= 1 - wet; g *= 1 - wet * 0.92; b *= 1 - wet * 0.78;
          if (ld < 0) {
            const d = smoothstep(0, -90, ld);
            r = lerp(r, 28, d * 0.9); g = lerp(g, 92, d * 0.86); b = lerp(b, 108, d * 0.9);
            a = 255 * (1 - smoothstep(-38, -172, ld));
            if (fe > 0.02) { const q = fe * smoothstep(2, -26, ld), scum = smoothstep(0.5, 0.62, big) * 26; r = lerp(r, 30 + scum, q); g = lerp(g, 44 + scum, q); b = lerp(b, 36 + scum * 0.3, q); a = lerp(a, 255, fe); }
          }
        }

        // --- cliffs ---
        if (top > 0) {
          const edge = smoothstep(26, 0, top), m = smoothstep(0.4, 0.6, mid);
          r = lerp(58, 46, m) + edge * 52; g = lerp(64, 60, m) + edge * 52; b = lerp(60, 40, m) + edge * 46;
          const s = 0.7 + n * 0.6; r *= s; g *= s; b *= s; a = 255;
        } else if (top > -CLIFF_HEIGHT - 30) {
          let drop = -1;
          for (let d = 4; d <= CLIFF_HEIGHT; d += 6) if (cliffTop.sample(x, y - d) + (fine.at(tx, (y - d) >> 1) - 0.5) * 16 > 0) { drop = d / CLIFF_HEIGHT; break; }
          if (drop >= 0) {
            const crack = fine.at(tx * 2 + (big * 40 | 0), ty >> 2), strata = fine.at(tx >> 2, ty + (big * 60 | 0));
            let s = lerp(96, 34, drop) * (0.55 + crack * 0.62 + strata * 0.36);
            if (drop < 0.09) s += 34;
            const m = smoothstep(0.55, 0.72, mid) * (1 - drop) * 0.7;
            r = lerp(s * 0.98, 48, m); g = lerp(s * 1.02, 62, m); b = lerp(s * 1.04, 34, m); a = 255;
          } else {
            const shade = smoothstep(46, 0, cliff.sample(x, y)) * 0.5;
            r *= 1 - shade; g *= 1 - shade; b *= 1 - shade;
          }
        }
        px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
      }
    }
  }

  /** Small details stamped into one 48x48 cell: leaves, pebbles, shells, paving. */
  paintDetail(ctx, cx, cy, layer) {
    const S = 48, rng = makeRng(hash2(cx, cy, 991 + layer) * 4294967296), x = cx * S, y = cy * S, mx = x + S / 2, my = y + S / 2;
    const ld = this.land.sample(mx, my);
    if (ld < -30 || this.cliff.sample(mx, my) < 14) return;
    const ru = this.ruin.sample(mx, my);
    if (layer === 0) {
      if (ru > 0.42 && rng.chance(ru * 0.95)) this.paintFlagstone(ctx, rng, mx, my, S);
      return;
    }
    const f = this.forest.sample(mx, my), sand = ld < this.beachWidth(mx, my), t = this.trail.sample(mx, my);
    if (sand) {
      const stony = smoothstep(0.52, 0.8, noise2(mx / 150, my / 150, 7));                 // pebbles gather in drifts
      for (let i = 0; i < 9; i++) if (rng.chance(0.05 + stony * 0.75)) this.stampPebble(ctx, rng, x + rng() * S, y + rng() * S, rng.range(0.5, 1) + rng() * rng() * 2.2);
      for (let i = 0; i < 2; i++) { const rx = x + rng() * S, ry = y + rng() * S, l = rng.range(14, 34); ctx.strokeStyle = 'rgba(108,84,52,0.16)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.quadraticCurveTo(rx + l / 2, ry - 4, rx + l, ry + 1); ctx.stroke(); ctx.strokeStyle = 'rgba(255,236,196,0.16)'; ctx.beginPath(); ctx.moveTo(rx, ry + 1.6); ctx.quadraticCurveTo(rx + l / 2, ry - 2.4, rx + l, ry + 2.6); ctx.stroke(); }
      if (ld > 0 && ld < 70 && rng.chance(0.45)) {            // seaweed along the tide line
        const sx = x + rng() * S, sy = y + rng() * S;
        for (let k = 0; k < 7; k++) { const a = rng() * TAU, l = rng.range(5, 15); ctx.strokeStyle = rng.chance(0.6) ? 'rgba(50,56,30,0.8)' : 'rgba(84,52,32,0.75)'; ctx.lineWidth = rng.range(0.8, 2); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.quadraticCurveTo(sx + Math.cos(a + 0.7) * l * 0.6, sy + Math.sin(a + 0.7) * l * 0.4, sx + Math.cos(a) * l, sy + Math.sin(a) * l * 0.55); ctx.stroke(); }
      }
      if (rng.chance(0.1)) {                                  // a shell
        const sx = x + rng() * S, sy = y + rng() * S;
        ctx.fillStyle = 'rgba(60,44,30,0.35)'; ctx.beginPath(); ctx.ellipse(sx + 1, sy + 1, 3.4, 2, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = rng.pick(['#e6d8c2', '#cfa894', '#d9cfd0']); ctx.beginPath(); ctx.arc(sx, sy, 2.8, Math.PI, TAU); ctx.lineTo(sx, sy + 1.6); ctx.closePath(); ctx.fill();
      }
      return;
    }
    const litter = Math.round(lerp(3, 17, f) * (1 - t * 0.6));
    for (let i = 0; i < litter; i++) {
      const c = rng.pick(rng.chance(0.55) ? PALETTE.leafRust : PALETTE.leafOlive);
      ctx.fillStyle = rgb(...c, 0.62); ctx.beginPath(); ctx.ellipse(x + rng() * S, y + rng() * S, rng.range(1.4, 3), rng.range(0.7, 1.4), rng() * 3.1, 0, TAU); ctx.fill();
    }
    const tufts = t > 0.5 ? 0 : rng.int(1, 4);
    for (let i = 0; i < tufts; i++) Brush.grassBlades(ctx, rng, x + rng() * S, y + rng() * S, rng.int(3, 7), rng.range(5, 11), 5, f > 0.5 ? PALETTE.leafDeep : PALETTE.leafOlive);
    if (rng.chance(0.25 + t * 0.5)) this.stampPebble(ctx, rng, x + rng() * S, y + rng() * S, rng.range(1, 3.4));
    if (f > 0.4 && rng.chance(0.2)) {
      const sx = x + rng() * S, sy = y + rng() * S, a = rng() * 3;
      ctx.strokeStyle = 'rgba(30,22,16,0.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * 14, sy + Math.sin(a) * 9); ctx.moveTo(sx + Math.cos(a) * 6, sy + Math.sin(a) * 4); ctx.lineTo(sx + Math.cos(a + 0.8) * 11, sy + Math.sin(a + 0.8) * 8); ctx.stroke();
    }
  }
  stampPebble(ctx, rng, x, y, r) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x + r * 0.4, y + r * 0.4, r * 1.2, r * 0.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = rgb(...ramp(PALETTE.rock, rng.range(0.4, 0.8))); ctx.beginPath(); ctx.ellipse(x, y, r * 1.1, r * 0.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,0.22)'; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.3, 0, 0, TAU); ctx.fill();
  }
  paintFlagstone(ctx, rng, x, y, S, tone = 0.5) {
    const hw = S * 0.49, j = () => rng.range(-3.5, 2);
    const pts = [[-hw - j(), -hw - j()], [hw + j(), -hw - j()], [hw + j(), hw + j()], [-hw - j(), hw + j()]];
    const draw = (ox, oy) => { ctx.beginPath(); pts.forEach((p) => ctx.lineTo(x + p[0] + ox, y + p[1] + oy)); ctx.closePath(); };
    ctx.globalAlpha = 0.82;
    ctx.fillStyle = '#1c2320'; draw(1, 1.6); ctx.fill();
    ctx.fillStyle = rgb(...ramp(PALETTE.ruin, tone + rng.range(-0.13, 0.1))); draw(-0.6, -0.8); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.save(); draw(0, 0); ctx.clip();
    for (let i = 0; i < 34; i++) { ctx.fillStyle = rng.chance(0.55) ? 'rgba(6,10,12,0.2)' : 'rgba(225,232,220,0.12)'; ctx.fillRect(x + rng.range(-hw, hw), y + rng.range(-hw, hw), rng.range(0.6, 3), rng.range(0.6, 1.8)); }
    if (rng.chance(0.5)) { let lx = x + rng.range(-hw, hw), ly = y - hw; ctx.strokeStyle = 'rgba(8,12,14,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lx, ly); for (let i = 0; i < 6; i++) { lx += rng.range(-8, 8); ly += 9; ctx.lineTo(lx, ly); } ctx.stroke(); }
    ctx.restore();
    if (tone > 0.4) for (let i = 0; i < 12; i++) { ctx.fillStyle = rgb(...ramp(PALETTE.moss, rng()), 0.7); const e = rng.chance(0.5); ctx.beginPath(); ctx.ellipse(x + (e ? rng.range(-hw, hw) : rng.pick([-hw, hw])), y + (e ? rng.pick([-hw, hw]) : rng.range(-hw, hw)), rng.range(1.5, 4), rng.range(1, 2.4), 0, 0, TAU); ctx.fill(); }
  }
}
