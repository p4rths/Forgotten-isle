'use strict';
/*
 * chamber.js — the underground chamber, a second small map.
 *
 * It shows how a new area is added: extend GameMap, say where you can walk
 * (clearance), say what the ground looks like (paintBase / paintDetail), add props.
 */
class ChamberMap extends GameMap {
  constructor() {
    super('chamber', 1500, 1500);
    this.places = { tablet: { x: 750, y: 540 }, entry: { x: 750, y: 1215 }, exit: { x: 750, y: 1290 } };
  }
  *build() {
    const inside = (x, y) => {
      const n = (fbm(x / 90, y / 90, 2, 5) - 0.5) * 34;
      const dx = (x - 750) / (430 + n), dy = (y - 570) / (320 + n);
      return dx * dx + dy * dy < 1 || (Math.abs(x - 750) < 78 + n * 0.3 && y > 700 && y < 1310);
    };
    this.room = new Field(this.width, this.height, 12).signedDistance(inside).blur(1);
    yield;
    const S = Structures.set, pillarSpots = [[470, 430], [1030, 430], [420, 640], [1080, 640], [560, 800], [940, 800]];
    pillarSpots.forEach(([x, y], i) => {
      this.addProp(S.pillars[[3, 1, 0, 3, 2, 0][i]], x, y, {}); this.addCircle(x, y - 4, 22);
    });
    this.braziers = [[610, 430], [890, 430], [610, 660], [890, 660], [688, 1010], [812, 1010]];
    for (const [x, y] of this.braziers) { this.addProp(S.brazier, x, y); this.addCircle(x, y - 3, 13); }
    this.addProp(S.statue, 330, 540); this.addCircle(330, 534, 22);
    this.addProp(S.statue, 1170, 540, { flip: true }); this.addCircle(1170, 534, 22);
    this.addProp(S.fallenPillar, 1010, 742, { flip: true }); this.addCircle(960, 738, 15); this.addCircle(1000, 738, 16); this.addCircle(1045, 738, 14);
    this.addProp(S.tablet, 750, 540); this.addBox(703, 506, 94, 40);
    const rng = makeRng(66);
    for (let i = 0; i < 46; i++) {
      const x = rng.range(340, 1160), y = rng.range(290, 860);
      if (this.room.sample(x, y) < 12 || this.room.sample(x, y) > 110) continue;
      this.addProp(rng.chance(0.3) ? Sprites.set.glowMushroom[0] : rng.pick(Sprites.set.pebble), x, y, { flip: rng.chance(0.5), glow: 0 });
    }
  }
  clearance(x, y) { return this.room.sample(x, y); }
  isWater() { return false; }
  *paintBase(px, x0, y0, w, h, step) {
    const fine = Grain.fine, coarse = Grain.coarse, FACE = 120;
    let i = 0;
    for (let j = 0; j < h; j++) {
      if (j % 12 === 0) yield;
      const y = y0 + j * step;
      for (let k = 0; k < w; k++, i += 4) {
        const x = x0 + k * step, tx = Math.round(x / 2), ty = Math.round(y / 2), n = fine.at(tx, ty), big = coarse.at(tx, ty);
        const d = this.room.sample(x, y);
        let r = 5, g = 7, b = 10;
        if (d > 0) {
          const s = (0.62 + n * 0.3 + big * 0.4) * (0.45 + 0.55 * smoothstep(0, 70, d));
          r = 62 * s; g = 70 * s; b = 76 * s;
        } else {
          let up = -1;
          for (let q = 6; q < FACE; q += 6) if (this.room.sample(x, y + q) > 0) { up = q / FACE; break; }
          if (up >= 0) {                                         // the far wall, built of great blocks
            const row = Math.floor((y + 400) / 24), bx = (x + (row % 2) * 31) % 62, by = (y + 400) % 24;
            const joint = bx < 2.5 || by < 2.5 ? 0.35 : by < 5 ? 1.25 : 1;
            const s = lerp(0.95, 0.16, up) * joint * (0.6 + n * 0.5 + hash2(row, Math.floor((x + (row % 2) * 31) / 62)) * 0.3);
            r = 74 * s; g = 84 * s; b = 92 * s;
          }
        }
        px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
      }
    }
  }
  paintDetail(ctx, cx, cy, layer) {
    if (layer !== 0) return;
    const S = 48, x = cx * S + 24, y = cy * S + 24, rng = makeRng(hash2(cx, cy, 5) * 4294967296);
    if (this.room.sample(x, y) > 22 && rng.chance(0.88)) IslandMap.prototype.paintFlagstone.call(this, ctx, rng, x, y, S, 0.34);
  }
  /** Rings carved in the floor around the tablet, drawn over the finished ground. */
  paintOverlay(ctx) {
    ctx.save(); ctx.translate(750, 548); ctx.scale(1, 0.72);
    for (const [r, w] of [[120, 5], [133, 2], [215, 4], [226, 1.5]]) { ctx.strokeStyle = 'rgba(4,7,10,0.8)'; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 133, Math.sin(a) * 133); ctx.lineTo(Math.cos(a) * 215, Math.sin(a) * 215); ctx.stroke(); }
    ctx.restore();
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; Sigil.draw(ctx, 750 + Math.cos(a) * 174, 548 + Math.sin(a) * 174 * 0.72, 30, 'rgba(4,7,10,0.8)', 8, 0.72); }
  }
}
