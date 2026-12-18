'use strict';
/*
 * gathering.js (system) — collecting things that grow or lie on the island.
 *
 * There are several hundred of them, so they are filed in a spatial hash (see
 * collision.js) and we only ever look at the few beside the player. A taken node
 * is remembered as "id -> time taken", and grows back after its `regrow` time.
 */
class Gathering {
  constructor(g) { this.g = g; this.taken = {}; this.work = null; }
  reset() { this.taken = {}; this.work = null; }
  isTaken(n) {
    const t = this.taken[n.id]; if (t === undefined) return false; const again = NODES[n.type].regrow;
    if (again && this.g.state.playTime - t > again) { delete this.taken[n.id]; return false; }
    return true;
  }
  /** Add one to a map. The picture hides itself while the node is empty. */
  static place(map, type, x, y, sprite) {
    const d = NODES[type], n = { id: `${type}-${x | 0}-${y | 0}`, type, x, y }; map.nodes = map.nodes || new SpatialHash(256); map.nodeCount = (map.nodeCount || 0) + 1;
    map.nodes.insert(n, x, y, x, y);
    n.prop = map.addProp(sprite || d.sprite(), x, y, { sway: d.sway || 0, shadow: 0, visible: d.keep ? undefined : () => !game.gathering.isTaken(n) });
    if (d.solid) { const c = map.addCircle(x, y - 4, d.solid); Object.defineProperty(c, 'active', { get: () => d.keep || !game.gathering.isTaken(n) }); }
    if (d.light) (map.nodeLights = map.nodeLights || []).push({ n, color: d.light });
    return n;
  }
  /** The closest thing that could be collected, shaped like any other interactable. */
  nearest(p) {
    const map = this.g.map; if (!map.nodes) return null; let best = null, bestD = 44;
    map.nodes.forEach(p.x - 50, p.y - 50, p.x + 50, p.y + 50, (n) => { const d = distance(p.x, p.y, n.x, n.y) - (NODES[n.type].solid || 0); if (d < bestD && !this.isTaken(n)) { best = n; bestD = d; } });
    if (!best) return null;
    const d = NODES[best.type]; best.label = d.label; best.node = true; best.locked = !!d.tool && !this.g.inventory.tool(d.tool); if (best.locked) best.label = `${d.label} (needs ${d.tool === 'axe' ? 'an axe' : 'a pickaxe'})`; return best;
  }
  start(n) {
    const g = this.g, d = NODES[n.type];
    if (n.locked) { g.audio.play('deny'); const broken = g.inventory.gear.some((p) => EQUIPMENT[p.id].tool === d.tool); g.hud.toast(broken ? `Your ${d.tool} is broken. Mend it first.` : `You need ${d.tool === 'axe' ? 'an axe' : 'a pickaxe'} for this.`); return; }
    if (Object.keys(d.gives).every((id) => !g.inventory.spaceFor(id, 1))) { g.hud.packFull(); return; }
    this.work = { n, t: 0, beat: 0 }; g.player.facing = Math.atan2(n.y - g.player.y, n.x - g.player.x);
  }
  update(dt) {
    const w = this.work, g = this.g; if (!w) return; const p = g.player, d = NODES[w.n.type];
    if (!g.playerHasControl || p.attackTime > 0 || p.dodgeTime > 0 || Math.hypot(p.vx, p.vy) > 70 || p.stunTime > 0) { this.work = null; return; }       // anything else cancels it
    w.t += dt; const beat = Math.floor(w.t / 0.42); if (d.tool && beat > w.beat) { w.beat = beat; g.audio.play(d.sound); g.camera.addShake(1.4); g.particles.burst(w.n.x, w.n.y, 5, { speed: 70, vz: 70, gravity: 240, life: 0.5, size: 1.8, color: d.tool === 'axe' ? '150,116,76' : '150,150,148', z: 12 }); }
    if (w.t >= d.seconds) { this.work = null; this.finish(w.n); }
  }
  finish(n) {
    const g = this.g, d = NODES[n.type], got = [];
    for (const id in d.gives) { const [a, b] = d.gives[id], want = a + Math.floor(Math.random() * (b - a + 1)), k = g.inventory.add(id, want); if (k) got.push(`${ITEMS[id].name}${k > 1 ? ' ×' + k : ''}`); }
    if (!got.length) { g.hud.packFull(); return; }
    this.taken[n.id] = Math.round(g.state.playTime); if (!d.tool) g.audio.play(d.sound); g.audio.play('pickup'); g.hud.toast(got.join(', ')); g.state.set('gathered');
    if (d.tool) g.inventory.wearDown(g.inventory.tool(d.tool), 3, g);
  }
  serialize() { return this.taken; }
  load(data) { this.taken = {}; for (const k in data || {}) if (Number.isFinite(data[k])) this.taken[k] = data[k]; }
}
