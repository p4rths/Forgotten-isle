'use strict';
/*
 * crafting.js — turns materials into things, using the RECIPES list in equipment.js.
 *
 * Some recipes need a place: a lit fire or a workbench. Maps list theirs in
 * `map.stations` as { kind, x, y, when() }, and we only check how close you are.
 */
class Crafting {
  constructor(g) { this.g = g; }
  /** Is there a 'fire' or a 'bench' within reach? */
  near(kind) { const p = this.g.player; return kind === 'hand' || (this.g.map.stations || []).some((s) => s.kind === kind && (!s.when || s.when()) && distance(s.x, s.y, p.x, p.y) < 150); }
  /** Recipes the player knows about. */
  list() {
    const g = this.g, lvl = g.inventory.level;
    return RECIPES.filter((r) => (!r.known || g.state.has(r.known)) && !(r.makes === 'pack2' && lvl !== 1) && !(r.makes === 'pack3' && lvl !== 2));
  }
  /** Why something cannot be made right now, or null if it can. */
  problem(r) {
    const inv = this.g.inventory;
    if (!this.near(r.at)) return r.at === 'fire' ? 'Needs a lit fire' : 'Needs a workbench';
    if (!inv.canPay(r.needs)) return 'Missing materials';
    if (!r.makes.startsWith('pack')) {
      const i = ITEMS[r.makes], n = r.n || 1; if (i.max && inv.count(r.makes) + n > i.max) return 'You cannot carry more of these';
      let freed = 0; for (const id in r.needs) freed += inv.weightOf(id) * r.needs[id];
      if (inv.carried - freed + inv.weightOf(r.makes) * n > inv.room + 1e-6) return 'No room in your pack';
    }
    return null;
  }
  make(r) {
    const g = this.g, inv = g.inventory; if (this.problem(r)) { g.audio.play('deny'); return false; }
    inv.pay(r.needs);
    const pack = PACKS.findIndex((p) => p.makes === r.makes);
    if (pack > 0) inv.level = pack; else inv.add(r.makes, r.n || 1, true);
    g.audio.play(r.at === 'fire' ? 'fire' : 'craft'); g.hud.toast(`Made: ${pack > 0 ? PACKS[pack].name : ITEMS[r.makes].name}${r.n ? ' ×' + r.n : ''}`);
    g.state.set('crafted'); g.state.set('made-' + r.makes);
    const slot = EQUIPMENT[r.makes] && EQUIPMENT[r.makes].slot; if (slot && slot !== 'tool') g.state.set('made-any-' + slot);
    return true;
  }
  repair(piece) {
    const g = this.g; if (!g.inventory.repair(piece)) { g.audio.play('deny'); return false; }
    g.audio.play('craft'); g.state.set('repaired'); g.hud.toast(`${ITEMS[piece.id].name} mended`); return true;
  }
}
