'use strict';
/*
 * campBuilder.js — puts the camps in data/camps.js on the island.
 *
 * This runs after the forest has been scattered. It clears a space, wears the ground
 * down, and sets out the pieces. It is done in this order so that adding a camp never
 * moves a tree anywhere else.
 */
const CampBuilder = {
  /** name: [sprite, solid shape, options]. Solid is a radius, or [width, depth]. `low` things do not block the view. */
  catalogue() {
    const C = CampPainter.set, S = Structures.set, W = Wilds.set; return {
      tentA: [C.tentA, [72, 24]], tentB: [C.tentB, [60, 22]], tentC: [C.tentC, [78, 24]], tentBig: [C.tentBig, [100, 28]], leanto: [C.leanto, [88, 22]], leantoDry: [C.leantoDry, [88, 22]], reedhut: [C.reedhut, [90, 26]], hall: [C.hall, [268, 60]],
      tower: [C.tower, 30, { low: true }], towerLow: [C.towerLow, 28, { low: true }], palisade: [C.palisade[0], [98, 12]], palisade2: [C.palisade[1], [98, 12]], stakes: [C.stakes, [76, 10], { low: true }], rack: [C.rack, [84, 10], { low: true }], weapons: [C.weapons, [64, 8], { low: true }], crate: [W.crate, 17, { low: true }], workbench: [W.bench, [104, 20], { low: true }],
      horn: [C.horn, 11, { low: true }], drum: [C.drum, 22, { low: true }], drumdecor: [C.drum, 22, { low: true }], cage: [C.cage, [80, 20], { low: true }], logs: [C.logs, [92, 18], { low: true }], totemRed: [C.totemRed, 7, { low: true }], totemGreen: [C.totemGreen, 7, { low: true }], totemBlue: [C.totemBlue, 7, { low: true }],
      obelisk: [C.obelisk, 18, { low: true }], pillar: [S.pillars[2], 20], wall: [S.walls[1], [108, 16]], seat: [C.seat], bed: [C.bed[0], 0, { flat: true }], spit: [C.spit], snare: [C.snare], sack: [C.sack], chimes: [C.chimes], plank: [Sprites.set.driftwood[1]]
    };
  },
  build(map) {
    this.parts = this.catalogue(); map.camps = {}; const rng = makeRng(4404); for (const def of CAMPS) map.camps[def.id] = this.one(map, def, rng);
  },
  /** Take away plants, rocks and gatherables. Tall trees go from a little further south too, so they do not hide the camp. */
  clear(map, def) {
    const { x, y, r } = def, inside = (o, k = 1) => Math.hypot(o.x - x, (o.y - y) / 0.86) < r * k, R = r + 150, test = (o) => inside(o) || (o.canopy && Math.abs(o.x - x) < r && o.y > y && o.y < y + r * 0.86 + 100);
    const trees = []; map.props.forEach(x - R, y - R, x + R, y + R, (p) => { if (test(p) && p.canopy) trees.push(p); }); map.props.removeWhere(x - R, y - R, x + R, y + R, test);
    map.colliders.removeWhere(x - R, y - R, x + R, y + R, (c) => c.r !== undefined && (inside(c) || trees.some((t) => Math.abs(t.x - c.x) < 2 && Math.abs(t.y - c.y) < 6)));
    if (map.nodes) map.nodes.removeWhere(x - R, y - R, x + R, y + R, (n) => { if (!inside(n)) return false; map.nodeCount--; if (map.nodeLights) map.nodeLights = map.nodeLights.filter((q) => q.n !== n); return true; });
  },
  one(map, def, rng) {
    this.clear(map, def); const C = CampPainter.set, site = { fires: [], logs: [], chimes: [], obelisks: [], sacks: [], totems: [] }, { x, y } = def, of = () => game.camps.get(def.id), gone = () => of().cleared;
    map.addProp(CampPainter.ground(rng, def.r * 0.82, def.r * 0.66, def.tone), x, y + 6, { flat: true, sortBias: -400 });
    def.pieces.forEach(([kind, dx, dy, o = {}], i) => {
      let what = kind;
      const px = x + dx, py = y + dy, k = `${what}-${i}`;
      if (what === 'fire') { map.addProp(C.firepit, px, py); map.addCircle(px, py - 2, 20, { low: true }); site.fires.push(Object.assign({ x: px, y: py }, o)); return; }
      if (what === 'totemfallen') { this.fallen(map, C.totemRed, px, py, () => true); return; }
      if (what === 'palisade' && i % 2) what = 'palisade2';
      const part = this.parts[what]; if (!part) return; const [sprite, solid, opt = {}] = part; let visible;
      if (what.startsWith('totem')) { visible = () => !gone(); site.totems.push({ x: px, y: py }); this.fallen(map, sprite, px, py, gone); }
      if (what === 'logs') { const L = { x: px, y: py, angle: o.roll, key: k }; visible = () => !of().used.has(k); site.logs.push(L); }
      if (what === 'chimes') { site.chimes.push({ x: px, y: py, key: k }); visible = () => !of().used.has(k); }
      if (what === 'sack') { site.sacks.push({ x: px, y: py, key: k }); visible = () => !of().used.has(k); }
      if (what === 'horn' || what === 'drum') site.horn = { x: px, y: py, kind: what };
      if (what === 'obelisk') { site.obelisks.push({ x: px, y: py, key: k }); visible = () => of().used.has(k); map.addProp(C.obeliskLit, px, py, { visible: () => !of().used.has(k) }); }
      if (what === 'cage') { site.cage = { x: px, y: py, key: k }; visible = () => !of().used.has(k); map.addProp(C.cageOpen, px, py, { visible: () => of().used.has(k) }); }
      map.addProp(sprite, px, py, { flip: !!o.flip, flat: !!opt.flat, visible });
      const extra = { low: !!opt.low }; let c = null; if (Array.isArray(solid)) c = map.addBox(px - solid[0] / 2, py - solid[1] + 2, solid[0], solid[1], extra); else if (solid) c = map.addCircle(px, py - 3, solid, extra);
      if (c && what === 'logs') Object.defineProperty(c, 'active', { get: () => !of().used.has(k) }); if (c && what.startsWith('totem')) Object.defineProperty(c, 'active', { get: () => !gone() });
    });
    const q = { x: x + def.chest[0], y: y + def.chest[1] }; site.chest = q; map.addBox(q.x - 23, q.y - 16, 46, 18, { low: true }); map.addProp(Structures.set.chest, q.x, q.y, { visible: () => !of().looted }); map.addProp(Structures.set.chestOpen, q.x, q.y, { visible: () => of().looted });
    for (const u of def.clues || []) if (u.art) map.addProp(C[u.art], x + u.at[0], y + u.at[1], { visible: () => !game.state.has(u.flag) });
    // Once a camp is yours you can use what is in it.
    for (const f of def.blue || def.cold ? [] : site.fires) map.stations.push({ kind: 'fire', x: f.x, y: f.y, when: gone }); if (def.bench) map.stations.push({ kind: 'bench', x: x + def.bench[0], y: y + def.bench[1], when: gone });
    return site;
  },
  /** A totem that has been pushed over. */
  fallen(map, sprite, x, y, when) { map.addProp(null, x, y, { visible: when, draw: (ctx) => { ctx.save(); ctx.translate(x + 4, y - 3); ctx.rotate(1.42); ctx.drawImage(sprite.canvas, -sprite.ax, -sprite.ay, sprite.w, sprite.h); ctx.restore(); } }); }
};
