'use strict';
/*
 * inventory.js — the backpack, and what you are wearing.
 *
 * Two kinds of thing live here:
 *   items  stackable, so we only keep a number for each ("wood: 7")
 *   gear   equipment. Each piece is its own object, because each wears out
 *          separately: { uid, id, used }. `used` counts up towards its durability.
 * `worn` remembers which piece of gear is in each slot, by uid.
 *
 * What things *are* lives in data/items.js and data/equipment.js.
 */
class Inventory {
  constructor() { this.items = new Map(); this.gear = []; this.worn = {}; this.level = 0; this.nextUid = 1; this.bonusRoom = 0; }

  /* ---------- Counting and carrying ---------- */
  count(id) { return EQUIPMENT[id] ? this.gear.filter((p) => p.id === id).length : this.items.get(id) || 0; }
  get pack() { return PACKS[this.level]; }
  get room() { return this.pack.room + this.bonusRoom; }
  weightOf(id) { const i = ITEMS[id]; return this.pack.freeRare && i.rarity === 'rare' && i.kind === 'material' ? 0 : i.weight || 0; }
  /** How full the pack is. Things you are wearing do not count. */
  get carried() {
    let w = 0; for (const [id, n] of this.items) w += this.weightOf(id) * n;
    for (const p of this.gear) if (!this.isWorn(p)) w += this.weightOf(p.id);
    return w;
  }
  /** How many of something would still fit, up to `n`. */
  spaceFor(id, n = 1) {
    const i = ITEMS[id], w = this.weightOf(id), left = this.room - this.carried + 1e-6;
    let fit = w > 0 ? Math.floor(left / w) : n;
    if (i.max) fit = Math.min(fit, i.max - this.count(id));
    return clamp(fit, 0, n);
  }
  /** Put something in the pack. Returns how many went in. `force` is for story items and rewards. */
  add(id, n = 1, force = false) {
    if (!ITEMS[id]) throw new Error(`Unknown item: ${id}`);
    const take = force || ITEMS[id].important ? n : this.spaceFor(id, n);
    if (take <= 0) return 0;
    if (EQUIPMENT[id]) for (let i = 0; i < take; i++) { const p = { uid: this.nextUid++, id, used: 0 }; this.gear.push(p); const s = EQUIPMENT[id].slot; if (s !== 'tool' && !this.worn[s]) this.worn[s] = p.uid; }
    else this.items.set(id, this.count(id) + take);
    return take;
  }
  remove(id, n = 1) {
    if (this.count(id) < n) return false;
    if (EQUIPMENT[id]) { for (let i = 0; i < n; i++) this.removePiece(this.gear.find((p) => p.id === id && !this.isWorn(p)) || this.gear.find((p) => p.id === id)); return true; }
    const left = this.count(id) - n;
    if (left) this.items.set(id, left); else this.items.delete(id);
    return true;
  }
  removePiece(p) { this.gear = this.gear.filter((q) => q !== p); for (const s in this.worn) if (this.worn[s] === p.uid) delete this.worn[s]; }
  use(id, g) {
    const item = ITEMS[id];
    if (!item || !item.use || !this.count(id)) return false;
    if (item.use(g)) { this.remove(id); return true; }
    return false;
  }

  /* ---------- Equipment ---------- */
  isWorn(p) { return this.worn[EQUIPMENT[p.id].slot] === p.uid; }
  /** The piece of gear in a slot, or null. */
  inSlot(slot) { const uid = this.worn[slot]; return (uid && this.gear.find((p) => p.uid === uid)) || null; }
  toggle(p) { const s = EQUIPMENT[p.id].slot; if (s === 'tool') return; if (this.isWorn(p)) delete this.worn[s]; else this.worn[s] = p.uid; }
  /** 1 = new, 0 = broken. */
  condition(p) { return Math.max(0, 1 - p.used / EQUIPMENT[p.id].durability); }
  isBroken(p) { return this.condition(p) <= 0; }
  /** The best unbroken tool of a kind: tool('axe'), tool('pickaxe'), tool('torch'). */
  tool(kind) { return this.gear.filter((p) => EQUIPMENT[p.id].tool === kind && !this.isBroken(p)).sort((a, b) => this.condition(b) - this.condition(a))[0] || null; }
  /** Use a piece up a little, and speak up when it matters. */
  wearDown(p, amount, g) {
    if (!p) return; const before = this.condition(p); if (before <= 0) return;
    p.used = Math.min(EQUIPMENT[p.id].durability, p.used + amount * g.skills.wearFactor); const now = this.condition(p), name = ITEMS[p.id].name;
    if (now <= 0) { g.hud.toast(`${name} has broken. It needs mending.`, 'bad'); g.audio.play('crack'); } else if (before > 0.25 && now <= 0.25) g.hud.toast(`${name} is nearly worn out.`, 'bad');
  }
  /** What mending costs right now: the full price, scaled by how worn it is. */
  repairCost(p) { const worn = 1 - this.condition(p), out = {}; if (worn < 0.02) return null; for (const [id, n] of Object.entries(EQUIPMENT[p.id].repair)) out[id] = Math.max(1, Math.ceil(n * worn)); return out; }
  canPay(cost) { return Object.entries(cost).every(([id, n]) => this.count(id) >= n); }
  pay(cost) { for (const id in cost) this.remove(id, cost[id]); }
  repair(p) { const cost = this.repairCost(p); if (!cost || !this.canPay(cost)) return false; this.pay(cost); p.used = 0; return true; }

  /* ---------- Saving ---------- */
  serialize() { return { items: Object.fromEntries(this.items), gear: this.gear.map((p) => ({ uid: p.uid, id: p.id, used: Math.round(p.used * 10) / 10 })), worn: Object.assign({}, this.worn), level: this.level }; }
  load(data) {
    this.items.clear(); this.gear = []; this.worn = {}; this.level = 0; this.nextUid = 1;
    for (const id in data.items || {}) { const n = data.items[id]; if (ITEMS[id] && !EQUIPMENT[id] && Number.isInteger(n) && n > 0) this.items.set(id, n); }
    for (const p of Array.isArray(data.gear) ? data.gear : []) if (p && EQUIPMENT[p.id] && Number.isInteger(p.uid)) { this.gear.push({ uid: p.uid, id: p.id, used: clamp(Number(p.used) || 0, 0, EQUIPMENT[p.id].durability) }); this.nextUid = Math.max(this.nextUid, p.uid + 1); }
    for (const p of this.gear) { const s = EQUIPMENT[p.id].slot; if (data.worn && data.worn[s] === p.uid) this.worn[s] = p.uid; }
    this.level = clamp(Math.floor(data.level) || 0, 0, PACKS.length - 1);
  }
}
