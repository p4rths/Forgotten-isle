'use strict';
/*
 * caves.js — underground places, described as plain data.
 *
 * A cave is a set of `rooms` (ovals) joined by `halls` (wide lines), with optional
 * `pools` of shallow water. CaveMap turns that description into a map you can walk
 * around in. To add one, add an entry to CAVES, a name in regions.js, and something
 * in the story that calls g.travel('its-id', { x, y }).
 */
const CAVES = {
  fallscave: {
    width: 1500, height: 1300, tone: [104, 112, 114], ambient: [92, 110, 128],
    rooms: [[740, 860, 250, 170], [420, 560, 190, 140], [1060, 520, 210, 150], [740, 290, 190, 110]],
    halls: [[740, 1180, 740, 900, 62], [640, 780, 440, 600, 58], [860, 780, 1040, 560, 58], [740, 800, 740, 330, 52]],
    pools: [[590, 900, 100, 54]],
    places: { entry: { x: 740, y: 1110 }, exit: { x: 740, y: 1195 }, hermit: { x: 420, y: 560 }, vault: { x: 740, y: 270 }, carving: { x: 1060, y: 440 } }
  },
  lake: {
    width: 2200, height: 1700, tone: [96, 100, 104], ambient: [30, 38, 52], dark: true,
    rooms: [[440, 1320, 240, 170], [1060, 820, 560, 420], [1760, 1260, 230, 170], [1080, 250, 180, 110]],
    halls: [[440, 1610, 440, 1380, 60], [520, 1260, 800, 1020, 66], [1480, 1010, 1720, 1230, 60], [1080, 520, 1080, 270, 54]],
    pools: [[1060, 820, 400, 270]],
    isles: [[1060, 830, 84, 58]],
    causeways: [[[1080, 470], [1000, 610], [1070, 780]]],
    places: { entry: { x: 440, y: 1530 }, exit: { x: 440, y: 1620 }, isle: { x: 1060, y: 825 }, seaward: { x: 1800, y: 1290 }, bones: { x: 520, y: 1270 }, ledge: { x: 1080, y: 240 } }
  }
};

class CaveMap extends GameMap {
  constructor(id) {
    const d = CAVES[id]; super(id, d.width, d.height);
    this.plan = d; this.places = Object.assign({}, d.places); this.ambient = d.ambient; this.dark = !!d.dark;
  }
  *build() {
    const d = this.plan, wobble = (x, y, s) => (fbm(x / 85, y / 85, 3, s) - 0.5);
    const oval = (o, x, y, k) => { const dx = (x - o[0]) / (o[2] * (1 + k)), dy = (y - o[1]) / (o[3] * (1 + k)); return dx * dx + dy * dy < 1; };
    const line = (h, x, y, k) => polylineDistance([[h[0], h[1]], [h[2], h[3]]], x, y) < h[4] * (1 + k);
    this.room = new Field(this.width, this.height, 12).signedDistance((x, y) => { const n = wobble(x, y, 5) * 0.4; return d.rooms.some((o) => oval(o, x, y, n)) || d.halls.some((h) => line(h, x, y, n * 0.6)); }).blur(1);
    yield;
    this.pool = new Field(this.width, this.height, 12).signedDistance((x, y) => {
      const n = wobble(x, y, 9) * 0.35; if (!(d.pools || []).some((o) => oval(o, x, y, n))) return false;
      return !(d.isles || []).some((o) => oval(o, x, y, n)) && !(d.causeways || []).some((c) => polylineDistance(c, x, y) < 30 + n * 20);
    }).blur(1);
    yield;
    const rng = makeRng(this.id.length * 71 + 3), S = Sprites.set; this.glowSpots = [];
    for (let i = 0; i < this.width * this.height / 16000; i++) {
      const x = rng() * this.width, y = rng() * this.height, r = this.room.sample(x, y); if (r < 14 || this.pool.sample(x, y) > -18 || Object.values(this.places).some((p) => distance(p.x, p.y, x, y) < 90)) continue;
      if (r < 60 && rng.chance(0.3)) { const s = rng.pick(S.rock); this.addProp(s, x, y, { shadow: s.w * 0.38, flip: rng.chance(0.5) }); this.addCircle(x, y - 4, s.w * 0.32); } else if (rng.chance(0.4)) { this.addProp(S.glowMushroom[0], x, y, { flip: rng.chance(0.5) }); this.glowSpots.push([x, y]); } else this.addProp(rng.pick(S.pebble), x, y, { flip: rng.chance(0.5) });
    }
  }
  clearance(x, y) { return Math.min(this.room.sample(x, y), 34 - this.pool.sample(x, y)); }
  isWater(x, y) { return this.pool.sample(x, y) > 0; }
  surfaceAt(x, y) { return this.isWater(x, y) ? 'water' : 'stone'; }
  *paintBase(px, x0, y0, w, h, step) {
    const fine = Grain.fine, coarse = Grain.coarse, FACE = 104, [tr, tg, tb] = this.plan.tone; let i = 0;
    for (let j = 0; j < h; j++) {
      if (j % 12 === 0) yield; const y = y0 + j * step;
      for (let k = 0; k < w; k++, i += 4) {
        const x = x0 + k * step, tx = Math.round(x / 2), ty = Math.round(y / 2), n = fine.at(tx, ty), big = coarse.at(tx, ty), d = this.room.sample(x, y) + (n - 0.5) * 10; let r = 5, g = 6, b = 8;
        if (d > 0) {
          const s = (0.55 + n * 0.45 + big * 0.5) * (0.4 + 0.6 * smoothstep(0, 60, d)); r = tr * s; g = tg * s; b = tb * s;
          const wet = this.pool.sample(x, y) + (n - 0.5) * 8; if (wet > -22) { const q = smoothstep(-22, 0, wet) * 0.35; r *= 1 - q; g *= 1 - q; b *= 1 - q; } if (wet > 0) { const q = smoothstep(0, 44, wet); r = lerp(r, 9, q * 0.9); g = lerp(g, 34, q * 0.8); b = lerp(b, 46, q * 0.75); }
        } else {
          let up = -1; for (let q = 6; q < FACE; q += 6) if (this.room.sample(x, y + q) > 0) { up = q / FACE; break; }
          if (up >= 0) { const crack = fine.at(tx * 2 + (big * 50 | 0), ty >> 2), strata = fine.at(tx >> 2, ty + (big * 60 | 0)), s = lerp(0.95, 0.12, up) * (0.4 + crack * 0.6 + strata * 0.45); r = tr * s; g = tg * s; b = tb * s; }
        }
        px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
      }
    }
  }
  paintDetail(ctx, cx, cy, layer) {
    if (layer !== 1) return; const S = 48, x = cx * S, y = cy * S, rng = makeRng(hash2(cx, cy, 7) * 4294967296); if (this.room.sample(x + 24, y + 24) < 20) return;
    for (let i = 0; i < 4; i++) if (rng.chance(0.5)) IslandMap.prototype.stampPebble.call(this, ctx, rng, x + rng() * S, y + rng() * S, rng.range(0.7, 3));
    if (rng.chance(0.3)) { let lx = x + rng() * S, ly = y + rng() * S; ctx.strokeStyle = 'rgba(4,6,9,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(lx, ly); for (let i = 0; i < 4; i++) { lx += rng.range(-13, 13); ly += rng.range(-8, 10); ctx.lineTo(lx, ly); } ctx.stroke(); }
  }
}
