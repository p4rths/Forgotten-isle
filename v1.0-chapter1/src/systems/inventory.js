'use strict';
/* inventory.js — what the player is carrying. What items *are* lives in data/items.js. */
class Inventory {
  constructor() { this.items = new Map(); }     // item id -> quantity
  count(id) { return this.items.get(id) || 0; }
  add(id, n = 1) {
    if (!ITEMS[id]) throw new Error(`Unknown item: ${id}`);
    this.items.set(id, this.count(id) + n);
  }
  remove(id, n = 1) {
    if (this.count(id) < n) return false;
    const left = this.count(id) - n;
    if (left) this.items.set(id, left); else this.items.delete(id);
    return true;
  }
  use(id, g) {
    const item = ITEMS[id];
    if (!item || !item.use || !this.count(id)) return false;
    if (item.use(g)) { this.remove(id); return true; }
    return false;
  }
  serialize() { return Object.fromEntries(this.items); }
  load(data) {
    this.items.clear();
    for (const id in data) if (ITEMS[id] && Number.isInteger(data[id]) && data[id] > 0) this.items.set(id, data[id]);
  }
}
