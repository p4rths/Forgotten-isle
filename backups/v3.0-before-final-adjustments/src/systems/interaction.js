'use strict';
/*
 * interaction.js — things the player can press E on.
 *
 * An interactable is { id, x, y, run() } plus optional:
 *   reach  how close you must be       when()  is it usable right now?
 *   fresh() should it twinkle to catch the eye?
 */
class Interactions {
  constructor() { this.list = []; this.nearest = null; }
  clear() { this.list.length = 0; this.nearest = null; }
  add(o) { this.list.push(o); return o; }
  update(player) {
    let best = null, bestD = Infinity;
    for (const o of this.list) {
      if (o.when && !o.when()) continue;
      const d = distance(player.x, player.y, o.x, o.y);
      if (d < (o.reach || CONFIG.interactDistance) && d < bestD) { best = o; bestD = d; }
    }
    this.nearest = best;
  }
}
