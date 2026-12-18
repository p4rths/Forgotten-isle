'use strict';
/*
 * collision.js — keeps characters out of solid things.
 *
 * Solid objects are circles (trees, rocks) or boxes (walls). Testing all of them
 * every frame would be wasteful, so the map is divided into squares and each
 * object is filed under the squares it touches: we only test those nearby.
 * This is called a "spatial hash".
 */
class SpatialHash {
  constructor(cellSize) { this.cell = cellSize; this.cells = new Map(); }
  key(cx, cy) { return cx * 4096 + cy; }
  insert(item, x0, y0, x1, y1) {
    for (let cx = Math.floor(x0 / this.cell); cx <= Math.floor(x1 / this.cell); cx++) {
      for (let cy = Math.floor(y0 / this.cell); cy <= Math.floor(y1 / this.cell); cy++) {
        const k = this.key(cx, cy);
        if (!this.cells.has(k)) this.cells.set(k, []);
        this.cells.get(k).push(item);
      }
    }
  }
  /** Take out every item in a rectangle that passes the test. */
  removeWhere(x0, y0, x1, y1, test) {
    const gone = new Set(); this.forEach(x0, y0, x1, y1, (o) => { if (test(o)) gone.add(o); });
    if (gone.size) for (const [k, list] of this.cells) if (list.some((o) => gone.has(o))) this.cells.set(k, list.filter((o) => !gone.has(o)));
    return gone.size;
  }
  /** Call `visit` for every item filed in the squares overlapping a rectangle. */
  forEach(x0, y0, x1, y1, visit) {
    for (let cx = Math.floor(x0 / this.cell); cx <= Math.floor(x1 / this.cell); cx++) {
      for (let cy = Math.floor(y0 / this.cell); cy <= Math.floor(y1 / this.cell); cy++) {
        const list = this.cells.get(this.key(cx, cy));
        if (list) for (let i = 0; i < list.length; i++) visit(list[i]);
      }
    }
  }
}

const Collision = {
  /**
   * Push a circular body ({x, y} with the given radius) out of everything solid.
   * Because we push it out along the surface rather than cancelling the move,
   * characters slide around obstacles instead of sticking to them.
   */
  resolve(body, radius, map, ignoreTrees = false) {
    for (let pass = 0; pass < 3; pass++) {
      let touched = false;
      map.colliders.forEach(body.x - radius, body.y - radius, body.x + radius, body.y + radius, (c) => {
        if (c.active === false) return;
        if (c.r !== undefined) {
          if (ignoreTrees) return;
          const dx = body.x - c.x, dy = body.y - c.y, min = radius + c.r;
          const d2 = dx * dx + dy * dy;
          if (d2 >= min * min) return;
          const d = Math.sqrt(d2) || 0.001;
          body.x = c.x + (d2 ? dx / d : 1) * min;
          body.y = c.y + (d2 ? dy / d : 0) * min;
          touched = true;
        } else {
          const nx = clamp(body.x, c.x, c.x + c.w), ny = clamp(body.y, c.y, c.y + c.h);
          const dx = body.x - nx, dy = body.y - ny;
          const d2 = dx * dx + dy * dy;
          if (d2 >= radius * radius) return;
          touched = true;
          if (d2 > 0.0001) {
            const d = Math.sqrt(d2);
            body.x = nx + dx / d * radius;
            body.y = ny + dy / d * radius;
          } else {                       // centre is inside the box: leave by the nearest side
            const l = body.x - c.x, r = c.x + c.w - body.x, t = body.y - c.y, b = c.y + c.h - body.y;
            const m = Math.min(l, r, t, b);
            if (m === l) body.x = c.x - radius;
            else if (m === r) body.x = c.x + c.w + radius;
            else if (m === t) body.y = c.y - radius;
            else body.y = c.y + c.h + radius;
          }
        }
      });
      if (this.resolveTerrain(body, radius, map)) touched = true;
      if (!touched) break;
    }
    body.x = clamp(body.x, radius, map.width - radius);
    body.y = clamp(body.y, radius, map.height - radius);
  },

  /**
   * Deep water and cliffs. map.clearance(x, y) tells us how far a point is from
   * impassable ground (negative = inside it). We step "uphill" until clear.
   */
  resolveTerrain(body, radius, map) {
    const c = map.clearance(body.x, body.y);
    if (c >= radius) return false;
    const e = 6;
    let gx = map.clearance(body.x + e, body.y) - map.clearance(body.x - e, body.y);
    let gy = map.clearance(body.x, body.y + e) - map.clearance(body.x, body.y - e);
    const len = Math.hypot(gx, gy);
    if (len < 0.001) return false;
    const push = Math.min(radius - c, 14);
    body.x += gx / len * push;
    body.y += gy / len * push;
    return true;
  },

  /** True if a straight line between two points is not blocked by walls or cliffs. */
  lineClear(ax, ay, bx, by, map) {
    const steps = Math.ceil(distance(ax, ay, bx, by) / 14);
    for (let i = 1; i < steps; i++) {
      const x = lerp(ax, bx, i / steps), y = lerp(ay, by, i / steps);
      if (map.clearance(x, y) < 0) return false;
    }
    return true;
  }
};
