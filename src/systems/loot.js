'use strict';
/*
 * loot.js — bundles lying on the ground: what an animal leaves, and what you drop.
 * Taking a bundle moves across as much as fits. The rest stays where it is.
 */
class Loot {
  constructor(g) { this.g = g; this.list = []; }
  /** `body` is the creature it came from, if any: it is drawn instead of a sack. */
  drop(x, y, items, label = 'Pick up bundle', body = null, gear = []) {
    const old = !body && label === 'Pick up bundle' && this.list.find((b) => b.map === this.g.map.id && b.label === label && distance(b.x, b.y, x, y) < 50);
    if (old) { for (const id in items) old.items[id] = (old.items[id] || 0) + items[id]; old.gear.push(...gear); return; }
    this.list.push({ map: this.g.map.id, x, y, items: Object.assign({}, items), gear, label, body }); if (this.list.length > 40) this.list.shift();
  }
  nearest(p) { let best = null, d = 50; for (const b of this.list) { if (b.map !== this.g.map.id) continue; const k = distance(b.x, b.y, p.x, p.y); if (k < d) { d = k; best = b; } } return best; }
  take(b) {
    const g = this.g, inv = g.inventory, got = [];
    for (const id of Object.keys(b.items)) { const k = inv.add(id, b.items[id]); if (!k) continue; got.push(`${ITEMS[id].name}${k > 1 ? ' ×' + k : ''}`); b.items[id] -= k; if (!b.items[id]) delete b.items[id]; }
    for (const p of [...b.gear]) if (inv.spaceFor(p.id, 1)) { inv.gear.push(p); b.gear.splice(b.gear.indexOf(p), 1); got.push(ITEMS[p.id].name); }
    if (got.length) { g.audio.play('pickup'); g.hud.toast(got.join(', ')); }
    if (Object.keys(b.items).length || b.gear.length) g.hud.packFull(); else { this.list.splice(this.list.indexOf(b), 1); if (b.body) b.body.stateTime = Math.max(b.body.stateTime, 64); }
  }
  draw(ctx) {
    const c = this.g.camera;
    for (const b of this.list) { if (b.map !== this.g.map.id || (b.body && !b.body.remove) || b.x < c.left - 30 || b.x > c.left + c.viewW + 30 || b.y < c.top - 30 || b.y > c.top + c.viewH + 30) continue; Brush.softEllipse(ctx, b.x, b.y + 1, 13, 6, '0,0,0', 0.5); ctx.fillStyle = '#15100c'; ctx.beginPath(); ctx.ellipse(b.x, b.y - 6, 11, 9, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a7350'; ctx.beginPath(); ctx.ellipse(b.x, b.y - 6, 9.6, 7.6, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a2e20'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(b.x - 5, b.y - 12); ctx.quadraticCurveTo(b.x, b.y - 9, b.x + 5, b.y - 12); ctx.stroke(); }
  }
  serialize() { return this.list.map((b) => ({ map: b.map, x: Math.round(b.x), y: Math.round(b.y), items: b.items, gear: b.gear, label: b.label })); }
  load(data) {
    this.list = []; for (const b of Array.isArray(data) ? data : []) { if (!b || !Number.isFinite(b.x) || !Number.isFinite(b.y) || !b.items) continue; const items = {}; for (const id in b.items) if (ITEMS[id] && !EQUIPMENT[id] && b.items[id] > 0) items[id] = b.items[id];
      const gear = (Array.isArray(b.gear) ? b.gear : []).filter((p) => p && EQUIPMENT[p.id] && Number.isInteger(p.uid)); if (Object.keys(items).length || gear.length) this.list.push({ map: b.map, x: b.x, y: b.y, items, gear, label: String(b.label || 'Pick up bundle'), body: null }); for (const p of gear) this.g.inventory.nextUid = Math.max(this.g.inventory.nextUid, p.uid + 1); }
  }
}
