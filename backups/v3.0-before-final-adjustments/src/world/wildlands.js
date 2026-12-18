'use strict';
/*
 * wildlands.js — puts version 2's places on the island: the training yard, Harrow's
 * Rest, the falls, the fen, the cove and the heights, plus everything you can gather.
 * What these places *say* is in src/story/wilds.js and src/story/yard.js.
 */
const Wildlands = {
  *populate(map) {
    map.stations = [{ kind: 'fire', x: map.places.campfire.x, y: map.places.campfire.y, when: () => game.state.has('fire-lit') }];
    this.yard(map); this.settlement(map); this.falls(map); this.fen(map); this.cove(map); this.heights(map); yield;
    yield* this.nodes(map);
  },

  /* ---------- Small helpers ---------- */
  put(map, sprite, x, y, r = 0, o = {}) { map.addProp(sprite, x, y, o); if (r) map.addCircle(x, y - 4, r); return { x, y }; },
  building(map, sprite, x, y, w, depth, o) { map.addProp(sprite, x, y, o); map.addBox(x - w / 2, y - depth, w, depth); return { x, y }; },
  /** Move a spot out of trees, rock and water, so that nothing important is ever stuck. */
  free(map, x, y, r = 24) { const q = { x, y }; for (let i = 0; i < 30; i++) Collision.resolve(q, r, map); return q; },

  yard(map) {
    const W = Wilds.set, { x, y } = map.places.yard, P = map.places, put = (s, dx, dy, r, o) => this.put(map, s, x + dx, y + dy, r, o);
    P.drillboard = put(W.board, -8, -112, 0); map.addBox(x - 38, y - 120, 60, 12);
    P.yardBench = put(W.bench, -150, -62, 0); map.addBox(x - 204, y - 84, 108, 24); map.stations.push({ kind: 'bench', x: x - 150, y: y - 62 });
    P.yardCrate = put(W.crate, 74, -104, 19); put(W.crate, 112, -112, 19, { flip: true });
    P.locker = put(W.locker, 166, -104, 0); map.addBox(x + 140, y - 122, 52, 18);
    P.dummies = [{ x: x - 110, y: y + 34 }, { x: x - 46, y: y + 78 }]; P.targets = [{ x: x + 208, y: y - 16 }, { x: x + 214, y: y + 62 }]; P.post = { x: x + 60, y: y + 62 };
    for (const [dx, dy] of [[-206, 60], [-190, 112], [-110, 152], [-12, 164], [88, 158]]) { put(W.fence, dx, dy, 0); map.addBox(x + dx - 44, y + dy - 10, 88, 10); }
    put(Sprites.set.log[1], 18, -24, 0); for (const k of [-24, 0, 24]) map.addCircle(x + 18 + k, y - 28, 10);
  },

  settlement(map) {
    const W = Wilds.set, { x, y } = map.places.settlement, P = map.places;
    P.harrowHouse = this.building(map, W.house[2], x + 120, y - 66, 122, 46); P.houseRuinA = this.building(map, W.house[0], x - 130, y - 48, 132, 44); P.houseRuinB = this.building(map, W.house[1], x - 60, y + 130, 112, 40, { flip: true });
    P.well = this.put(map, W.well, x + 6, y + 34, 30); P.harrowTable = this.put(map, W.crate, x + 190, y - 34, 18);
    for (const [dx, dy] of [[-210, 60], [196, 84], [110, 148]]) { map.addProp(W.fence, x + dx, y + dy); map.addBox(x + dx - 44, y + dy - 10, 88, 10); }
    for (const [dx, dy] of [[-40, -110], [60, 100], [-170, 110]]) map.addProp(Sprites.set.bush[4], x + dx, y + dy, { sway: 0.03, shadow: 24 });
  },

  /** A real waterfall: the cliff foot is measured, so the water always meets the rock. */
  falls(map) {
    const P = map.places, x = P.falls.x; let foot = 1500; for (let y = 2060; y > 1560; y -= 4) if (map.cliff.sample(x, y) < 0) { foot = y + 2; break; }
    const top = foot - CLIFF_HEIGHT - 2; P.fallsFoot = { x, y: foot };
    map.addProp(null, x, foot + 6, { draw: (ctx) => {
      const t = game.time; ctx.lineCap = 'round';
      Brush.softEllipse(ctx, x, top - 16, 46, 22, '58,92,100', 0.75); Brush.softEllipse(ctx, x, top - 4, 40, 10, '150,188,192', 0.5);       // the river arriving at the edge
      // Separate ropes of water, each with its own width, length and sway, so the edges never look cut out.
      for (let i = 0; i < 15; i++) {
        const u = i / 14 * 2 - 1, w = 9 + hash2(i, 3) * 9, x0 = x + u * 34, x1 = x + u * 50 + Math.sin(t * 1.7 + i * 1.9) * 2, y0 = top + u * u * 7 - 3, y1 = foot + 4 - hash2(i, 5) * 8 - Math.abs(u) * 8, g = ctx.createLinearGradient(0, y0, 0, y1), a = 0.85 - Math.abs(u) * 0.4;
        g.addColorStop(0, `rgba(120,164,172,${a * 0.75})`); g.addColorStop(0.2, `rgba(176,208,212,${a})`); g.addColorStop(1, `rgba(228,242,242,${a})`); ctx.strokeStyle = g; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0 + w / 2); ctx.quadraticCurveTo(x0 + u * 4, lerp(y0, y1, 0.3), x1, y1 - w / 2); ctx.stroke();
      }
      for (let i = 0; i < 30; i++) { const k = (hash2(i, 13) + t * (0.8 + hash2(i, 15) * 0.5)) % 1, u = hash2(i, 7) * 2 - 1, px = x + u * lerp(32, 48, k), py = lerp(top + 4, foot - 4, k * k * 0.4 + k * 0.6), l = 8 + k * 24; ctx.strokeStyle = i % 4 ? `rgba(250,254,254,${0.6 * Math.sin(k * Math.PI)})` : `rgba(64,104,114,${0.45 * Math.sin(k * Math.PI)})`; ctx.lineWidth = 1 + hash2(i, 11) * 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + u * 2, Math.min(foot, py + l)); ctx.stroke(); }
      for (let i = 0; i < 14; i++) { const k = (hash2(i, 21) + t * 0.5) % 1; Brush.softEllipse(ctx, x + (hash2(i, 23) - 0.5) * 130, foot + 8 - k * 26, 14 + k * 24, 8 + k * 14, '226,240,240', 0.3 * (1 - k) * Math.min(1, k * 6)); }
    } });
    const c = this.free(map, x - 108, foot + 34, 26); P.fallsCave = c; map.addProp(Wilds.set.caveMouth, c.x, c.y - 16, { scale: 0.8 }); map.addBox(c.x - 60, c.y - 34, 120, 14);
  },

  fen(map) {
    const W = Wilds.set, P = map.places, h = P.fenhut, l = P.lakemouth; P.hutDoor = { x: h.x, y: h.y - 26 };
    this.building(map, W.house[2], h.x, h.y - 30, 122, 46, { flip: true }); this.put(map, W.crate, h.x + 92, h.y - 22, 18); for (const [dx, dy] of [[-104, 10], [116, 46]]) { map.addProp(W.fence, h.x + dx, h.y + dy); map.addBox(h.x + dx - 44, h.y + dy - 10, 88, 10); }
    map.addProp(W.caveMouth, l.x, l.y - 24); map.addBox(l.x - 74, l.y - 46, 148, 20); P.lakeDoor = { x: l.x, y: l.y - 14 }; this.put(map, W.post, l.x + 100, l.y + 10, 9);
  },

  cove(map) {
    const W = Wilds.set, P = map.places, c = this.free(map, P.cove.x - 20, P.cove.y + 10, 70); P.hull = { x: c.x, y: c.y };
    map.addProp(W.sunkenHull, c.x, c.y); for (const k of [-110, -62, -14, 34, 82, 120]) map.addCircle(c.x + k, c.y - 12, 28);
    const d = this.free(map, P.cove.x - 190, P.cove.y - 90, 30); P.coveDoor = d; map.addProp(W.caveMouth, d.x, d.y - 18, { scale: 0.85 }); map.addBox(d.x - 62, d.y - 36, 124, 14);
  },

  heights(map) {
    const W = Wilds.set, P = map.places, r = P.rockfall, s = P.station, n = P.nest, sh = P.shrine, c = P.causeway;
    map.addProp(W.rockfall, r.x, r.y + 20, { visible: () => !game.state.has('rockfall-open') }); map.rockBarrier = map.addBox(r.x - 125, r.y - 8, 250, 30, { active: true }); for (const [dx, k] of [[-112, 4], [118, 5]]) this.put(map, Sprites.set.rock[k], r.x + dx, r.y + 34, 14, { shadow: 20 });
    P.stationDoor = this.building(map, W.station, s.x, s.y - 50, 200, 56); P.stationBench = this.put(map, W.bench, s.x + 168, s.y + 30, 0); map.addBox(s.x + 114, s.y + 8, 108, 24); map.stations.push({ kind: 'bench', x: s.x + 168, y: s.y + 30 });
    for (const [dx, dy] of [[-150, -20], [-176, 8], [-144, 14]]) this.put(map, W.crate, s.x + dx, s.y + dy, 18, { flip: dx < -160 });
    map.addProp(W.nest, n.x, n.y); for (const k of [-62, -22, 22, 62]) map.addCircle(n.x + k, n.y - 8, 26); this.put(map, W.bones, n.x - 120, n.y + 74, 18); this.put(map, W.bones, n.x + 130, n.y + 44, 18, { flip: true });
    this.building(map, W.shrine, sh.x, sh.y - 16, 112, 26); for (const k of [-110, 110]) this.put(map, Structures.set.pillars[k < 0 ? 2 : 3], sh.x + k, sh.y + 22, 20);
    // The second set of living roots. They open for whoever has read the keepers' stone behind the falls: the way round the Hollowfang.
    for (const dy of [-96, 0, 96]) map.addProp(Structures.set.roots, c.x, c.y + dy, { scale: 0.62, flip: dy === 0, visible: () => !game.state.has('roots-open') && !game.state.has('causeway-open') });
    map.causewayBarrier = map.addBox(c.x - 24, c.y - 210, 48, 420, { active: true });
  },

  /* ---------- Things to gather ---------- */
  /** Everywhere you could ever walk, found by spreading out from the beach and from the cove ("flood fill"). */
  reachable(map) {
    const C = 20, cols = Math.ceil(map.width / C), rows = Math.ceil(map.height / C), seen = new Uint8Array(cols * rows), P = map.places, todo = [P.wake, P.coveDoor].map((p) => [Math.round(p.x / C), Math.round(p.y / C)]);
    while (todo.length) { const [a, b] = todo.pop(); if (a < 0 || b < 0 || a >= cols || b >= rows || seen[b * cols + a] || map.clearance(a * C, b * C) < 14) continue; seen[b * cols + a] = 1; todo.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
    return (x, y) => !!seen[Math.round(y / C) * cols + Math.round(x / C)];
  },
  /**
   * Try random spots until each kind has been placed its `n` times. `fits` says where
   * it belongs. The seed is fixed, so everything is in the same place every time.
   */
  *nodes(map) {
    const reach = this.reachable(map); yield;
    const rng = makeRng(7301), P = map.places, forest = (x, y) => map.forest.sample(x, y), high = (x, y) => map.heights.sample(x, y) > 0.5, fen = (x, y) => map.fen.sample(x, y) > 0.4, shore = (x, y) => map.land.sample(x, y) < map.beachWidth(x, y), near = (id, r) => (x, y) => distance(x, y, P[id].x, P[id].y) < r;
    const wood = (x, y) => forest(x, y) > 0.2 && !high(x, y), all = [0, 0, ISLAND.width, ISLAND.height], east = [5300, 400, 4100, 2300], marsh = [6000, 2600, 3400, 2500];
    const list = [
      ['stone', 34, all, (x, y) => !fen(x, y) && forest(x, y) < 0.7 && !high(x, y)], ['stone', 26, east, high], ['fibre', 62, [0, 1700, 6400, 4300], (x, y) => !shore(x, y) && forest(x, y) < 0.75], ['fibre', 10, east, high], ['reeds', 34, marsh, fen], ['berries', 34, [0, 1700, 6600, 4000], wood],
      ['branch', 52, [0, 1700, 6600, 4300], wood], ['branch', 12, marsh, fen], ['feather', 16, all, shore], ['feather', 16, east, high], ['feather', 12, [0, 1700, 6600, 4000], wood], ['resin', 30, [0, 1700, 6800, 3400], (x, y) => forest(x, y) > 0.3 && !high(x, y)], ['log', 18, [0, 1700, 6800, 3800], wood], ['ore', 26, east, high], ['skyglass', 5, east, (x, y) => high(x, y) && trailDistance(x, y) > 200], ['mirecap', 24, marsh, fen],
      ['scrap', 5, [2700, 820, 1600, 700], (x, y) => map.ruin.sample(x, y) > 0.3], ['scrap', 2, [6400, 900, 600, 420], near('shrine', 260)],
      // Beside the first trails, so that nobody has to go looking for the basics.
      ['fibre', 7, [2000, 3300, 900, 900], near('camp', 420)], ['stone', 6, [2000, 3300, 900, 900], near('camp', 480)], ['branch', 6, [1700, 3700, 700, 600], near('yard', 420)], ['fibre', 6, [1700, 3700, 700, 600], near('yard', 420)], ['feather', 4, [1700, 3700, 700, 600], near('yard', 380)], ['resin', 4, [1700, 3600, 800, 700], near('yard', 460)], ['stone', 5, [1700, 3700, 700, 600], near('yard', 420)]
    ];
    for (const [type, n, [x0, y0, w, h], fits] of list) {
      for (let placed = 0, tries = 0; placed < n && tries < n * 160; tries++) {
        const x = x0 + rng() * w, y = y0 + rng() * h; if (map.land.sample(x, y) < 12 || map.cliff.sample(x, y) < 34 || map.trail.sample(x, y) > 0.4 || !fits(x, y) || inAnyPlace(x, y, 0.95) || distance(x, y, P.wake.x, P.wake.y) < 320 || !reach(x, y)) continue;
        let clear = true; map.colliders.forEach(x - 34, y - 34, x + 34, y + 34, (c) => { if (c.r !== undefined ? distance(c.x, c.y, x, y) < c.r + 24 : x > c.x - 24 && x < c.x + c.w + 24 && y > c.y - 24 && y < c.y + c.h + 24) clear = false; }); if (!clear) continue;
        Gathering.place(map, type, x, y, type === 'reeds' ? rng.pick(Wilds.set.reeds) : undefined); placed++;
      }
      yield;
    }
  },

  /** Rewards and fixtures inside the caves. Called once each cave has been dug. */
  cave(map) {
    const P = map.places, W = Wilds.set, rng = makeRng(88), place = (t, x, y) => Gathering.place(map, t, x, y); map.stations = [];
    if (map.id === 'fallscave') {
      P.dials = [[630, 372], [740, 396], [850, 372]].map(([x, y]) => ({ x, y })); for (const d of P.dials) { map.addProp(W.dial, d.x, d.y); map.addCircle(d.x, d.y - 4, 20); }
      P.hermitFire = { x: P.hermit.x + 30, y: P.hermit.y + 20 }; map.addProp(Structures.set.campfire, P.hermitFire.x, P.hermitFire.y); map.addCircle(P.hermitFire.x, P.hermitFire.y - 2, 22); map.stations.push({ kind: 'fire', x: P.hermitFire.x, y: P.hermitFire.y }); this.put(map, W.crate, P.hermit.x - 90, P.hermit.y - 20, 18);
      map.addProp(Structures.set.walls[1], P.carving.x - 55, P.carving.y - 8, { corner: true }); map.addBox(P.carving.x - 55, P.carving.y - 24, 110, 16);
      P.vaultDoor = { x: 740, y: 336 }; map.addProp(Structures.set.roots, 740, 352, { scale: 0.5, visible: () => !game.state.has('dials-solved') }); map.vaultBarrier = map.addBox(660, 326, 160, 22, { active: true });
      map.addProp(Structures.set.tablet, P.vault.x, P.vault.y - 10, { scale: 0.7 }); map.addBox(P.vault.x - 34, P.vault.y - 34, 68, 24); place('scrap', P.vault.x - 100, P.vault.y + 4); place('scrap', P.vault.x + 96, P.vault.y); place('skyglass', P.vault.x + 60, P.vault.y - 30);
    } else {
      map.addProp(W.crate, P.isle.x + 34, P.isle.y - 8); map.addCircle(P.isle.x + 34, P.isle.y - 12, 16); map.addProp(W.bones, P.bones.x, P.bones.y); map.addCircle(P.bones.x, P.bones.y - 5, 18);
      place('scrap', P.ledge.x - 60, P.ledge.y - 20); place('skyglass', P.ledge.x + 50, P.ledge.y - 30); for (const [x, y] of [[660, 640], [1430, 620], [1330, 1120]]) place(rng.chance(0.5) ? 'ore' : 'stone', x, y); place('ore', 1660, 1200); place('skyglass', 300, 1380);
      P.seaDoor = { x: P.seaward.x + 70, y: P.seaward.y };
    }
  }
};
