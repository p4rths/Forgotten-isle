'use strict';
/*
 * environment.js — puts things on the island: thousands of scattered plants and
 * rocks, plus the hand-placed camp, ruins, stone circle and so on.
 */
const Environment = {
  *populate(map) {
    yield* this.scatterTrees(map);
    yield* this.scatterUndergrowth(map);
    this.beach(map); this.camp(map); this.clearing(map); this.ruins(map); this.secrets(map);
    yield;
    yield* Wildlands.populate(map);
    yield; CampBuilder.build(map); Encounters.build(map); Landmarks.build(map);
  },

  /** True if (x, y) is inside a hand-built place, where random things must not go. */
  reserved(map, x, y, scale = 1) {
    for (const id of ['yard', 'settlement', 'falls', 'fenhut', 'lakemouth', 'cove', 'rockfall', 'station', 'nest', 'shrine', 'causeway', 'camp', 'clearing', 'circle', 'cairns', 'grove', 'pass', 'gate']) if (inPlace(id, x, y, scale)) return true;
    if (Math.abs(x - 3500) < 190 * scale && y > 780 && y < 1330) return true;      // the avenue to the gate
    const yard = map.places.yard; if (Math.hypot((x - yard.x - 225) / 135, (y - yard.y - 95) / 175) < scale) return true;      // keeps branches from hanging over the bow targets
    return distance(x, y, map.places.wake.x, map.places.wake.y) < 210;
  },

  /**
   * One random spot per grid square gives an even but irregular spread: no
   * clumps on top of each other, and no visible rows.
   */
  *scatterTrees(map) {
    const S = Sprites.set, rng = makeRng(1001), cell = 74;
    for (let gy = 0; gy < map.height / cell; gy++) {
      if (gy % 12 === 0) yield;
      for (let gx = 0; gx < map.width / cell; gx++) {
        const x = (gx + 0.12 + rng() * 0.76) * cell, y = (gy + 0.12 + rng() * 0.76) * cell, roll = rng(), flip = rng.chance(0.5), scale = rng.range(0.82, 1.14);
        const top = map.cliffTop.sample(x, y);
        if (top > 34 && map.land.sample(x, y) > 0) {           // pines along the heights, out of reach
          if (roll < 0.62) map.addProp(rng.pick(S.pine), x, y, { scale: scale * 0.9, flip, sway: 0.012, shadow: 46 });
          continue;
        }
        const f = map.forest.sample(x, y), marsh = map.fen.sample(x, y), high = map.heights.sample(x, y);
        if (roll > f * 0.86 || map.trail.sample(x, y) > 0.12 || map.cliff.sample(x, y) < 26 || this.reserved(map, x, y, 1.12)) continue;
        // Keep tall canopies from hiding a trail that passes just behind them.
        if (map.trail.sample(x, y - 80) > 0.3 || map.trail.sample(x, y - 135) > 0.45) continue;
        if (map.ruin.sample(x, y) > 0.12 && (Math.abs(x - 3500) < 330 || rng.chance(0.6))) continue;
        // The woods change as you go north: broadleaf, then pine, then dead trees.
        const gloom = smoothstep(3700, 2500, y);
        const kind = rng();
        let sprite, r, shadow;
        if (marsh > 0.4) { sprite = kind < 0.72 ? rng.pick(Wilds.set.fenTree) : rng.pick(S.dead); r = 10; shadow = 40; }
        else if (high > 0.5) { sprite = kind < 0.8 ? rng.pick(S.pine) : rng.pick(S.dead); r = 9; shadow = 40; }
        else if (kind < gloom * 0.17) { sprite = rng.pick(S.dead); r = 9; shadow = 28; }
        else if (kind < 0.16 + gloom * 0.52) { sprite = rng.pick(S.pine); r = 10; shadow = 46; }
        else { sprite = rng.pick(S.oak); r = 12; shadow = 78; }
        map.addProp(sprite, x, y, { scale, flip, sway: sprite.w > 150 ? 0.014 : 0.009, shadow, canopy: true });
        map.addCircle(x, y - 3, r * scale);
      }
    }
  },

  *scatterUndergrowth(map) {
    const S = Sprites.set, rng = makeRng(2002), cell = 50;
    for (let gy = 0; gy < map.height / cell; gy++) {
      if (gy % 14 === 0) yield;
      for (let gx = 0; gx < map.width / cell; gx++) {
        const x = (gx + rng()) * cell, y = (gy + rng()) * cell, roll = rng(), flip = rng.chance(0.5), scale = rng.range(0.8, 1.15);
        const land = map.land.sample(x, y);
        if (land < -60 || map.cliff.sample(x, y) < 22) continue;
        const trail = map.trail.sample(x, y), f = map.forest.sample(x, y), bw = map.beachWidth(x, y);
        const put = (sprite, opt) => map.addProp(sprite, x, y, Object.assign({ flip, scale }, opt));
        const reserved = this.reserved(map, x, y, 0.92);

        const marsh = map.fen.sample(x, y), high = map.heights.sample(x, y);
        if (marsh > 0.35) {                                    // --- the fen: reeds along every edge of the water ---
          if (reserved) continue;
          if (land < 22) { if (land > -34 && roll < 0.42) put(rng.pick(Wilds.set.reeds), { sway: 0.05, canopy: true }); continue; }
          if (trail > 0.28) continue;
          if (roll < 0.07) put(rng.pick(Wilds.set.reeds), { sway: 0.05, canopy: true }); else if (roll < 0.1) put(rng.pick(S.mushroom), {}); else if (roll < 0.14) put(rng.pick(S.fern), { sway: 0.05 }); else if (roll < 0.15) { put(rng.pick(S.stump), { shadow: 18 }); map.addCircle(x, y - 3, 12); } else if (roll < 0.5) put(rng.pick(S.grass), { sway: 0.1 });
          continue;
        }
        if (high > 0.5 && land > bw) {                         // --- the heights: wind, rock and thin grass ---
          if (reserved) { if (roll < 0.1) put(rng.pick(S.pebble), {}); continue; } if (trail > 0.28) { if (roll < 0.06) put(rng.pick(S.pebble), {}); continue; }
          if (roll < 0.1) { const s = rng.pick(S.rock); put(s, { shadow: s.w * 0.38 }); if (s.w > 40) map.addCircle(x, y - 4, s.w * 0.34 * scale); } else if (roll < 0.17) put(rng.pick(S.pebble), {}); else if (roll < 0.42) put(rng.pick(S.duneGrass), { sway: 0.12 }); else if (roll < 0.5) put(rng.pick(S.grass), { sway: 0.1 }); else if (roll < 0.52) put(rng.pick(S.flower), { sway: 0.06 });
          continue;
        }
        if (land < bw) {                                       // --- coast ---
          const rocky = smoothstep(3900, 4600, x) + smoothstep(2500, 1700, x) + smoothstep(4200, 3600, y);
          if (reserved) continue;
          if (roll < 0.014 + rocky * 0.1 && trail < 0.15) {
            const i = rng.int(0, 6), s = S.shoreRock[i];
            put(s, { shadow: s.w * 0.36 }); map.addCircle(x, y - 4, s.w * 0.33 * scale);
          } else if (land > 6 && roll < 0.04 + rocky * 0.14) put(rng.pick(S.driftwood), {});
          else if (land > bw * 0.42 && roll < 0.2 + rocky * 0.05) put(rng.pick(S.duneGrass), { sway: 0.1 });
          continue;
        }
        if (reserved) { if (roll < 0.12 && trail < 0.2) put(rng.pick(S.grass), { sway: 0.1 }); continue; }
        if (trail > 0.28) { if (roll < 0.05) put(rng.pick(S.pebble), {}); continue; }
        const ruin = map.ruin.sample(x, y);
        if (ruin > 0.5) {                                      // --- overgrown paving ---
          if (roll < 0.06) put(rng.pick(S.bush), { sway: 0.03, shadow: 22 });
          else if (roll < 0.16) put(rng.pick(S.grass), { sway: 0.1 });
          else if (roll < 0.2) put(rng.pick(S.fern), { sway: 0.05 });
          else if (roll < 0.26) put(rng.pick(S.pebble), {});
          continue;
        }
        const gloom = smoothstep(3500, 2500, y);
        if (roll < 0.1 + f * 0.05) put(rng.pick(S.bush), { sway: 0.03, shadow: 24 });
        else if (roll < 0.16 + f * 0.2) put(rng.pick(S.fern), { sway: 0.05 });
        else if (roll < 0.19 + f * 0.21) { const s = rng.pick(S.rock); put(s, { shadow: s.w * 0.38 }); if (s.w > 40) map.addCircle(x, y - 4, s.w * 0.34 * scale); }
        else if (roll < 0.205 + f * 0.225 && land > bw + 90) {
          const s = rng.pick(S.log); put(s, { shadow: 34 });
          for (const k of [-0.32, 0, 0.32]) map.addCircle(x + k * s.w * scale, y - 4, 11);
        } else if (roll < 0.215 + f * 0.235) { put(rng.pick(S.stump), { shadow: 18 }); map.addCircle(x, y - 3, 12); }
        else if (roll < 0.24 + f * 0.28) put(gloom > 0.6 && rng.chance(0.4) ? S.glowMushroom[0] : rng.pick(S.mushroom), {});
        else if (roll < 0.3 + (1 - f) * 0.17) put(rng.pick(S.flower), { sway: 0.06 });
        else if (roll < 0.62) put(rng.pick(S.grass), { sway: 0.1 });

        if (f > 0.35 && f < 0.9 && rng.chance(0.05)) map.rays.push({ x, y, w: rng.range(70, 150), phase: rng() * TAU });
      }
    }
  },

  beach(map) {
    const S = Structures.set, w = map.places.wake, at = (dx, up) => ({ x: w.x + dx, y: map.shoreY(w.x + dx) - up });
    // Placed relative to the waterline, so they stay put if the coast changes.
    Object.assign(map.places, {
      boat: at(-330, 74), relic: at(215, 46), wood: at(-120, 262), bloodRock: at(330, 225), symbol: at(-400, 290),
      prints: { x: 3285, y: map.shoreY(3290) - 330 }, startgear: at(-226, 96)
    });
    const p = map.places;
    map.addProp(S.boat, p.boat.x, p.boat.y); map.addCircle(p.boat.x - 46, p.boat.y - 4, 30); map.addCircle(p.boat.x, p.boat.y - 2, 34); map.addCircle(p.boat.x + 44, p.boat.y - 8, 28);
    map.addProp(S.startGear, p.startgear.x, p.startgear.y, { flat: true, visible: () => !game.state.has('took-startgear') });
    map.addProp(S.bloodRock, p.bloodRock.x, p.bloodRock.y); map.addCircle(p.bloodRock.x, p.bloodRock.y - 6, 28);
    map.addProp(S.buriedSymbol, p.symbol.x, p.symbol.y, { flat: true });
    map.addProp(S.relic, p.relic.x, p.relic.y, { visible: () => !game.state.has('took-relic') });
    map.addProp(S.woodPile, p.wood.x, p.wood.y, { visible: () => !game.state.has('took-driftwood') });

    // The wreck, further round the coast.
    const wx = 5330, wy = map.shoreY(5330) - 105;
    p.wreck = { x: wx, y: wy };
    map.addProp(S.wreck, wx, wy); for (const [dx, r] of [[-92, 34], [-40, 38], [14, 38], [64, 32]]) map.addCircle(wx + dx, wy - 8, r);
  },

  camp(map) {
    const S = Structures.set, { x, y } = map.places.camp;
    const spot = (id, dx, dy) => (map.places[id] = { x: x + dx, y: y + dy });
    const sh = spot('shelter', -70, -86), f = spot('campfire', 24, 18), b = spot('backpack', -118, -22), l = spot('lantern', 78, 64), c = spot('box', -8, -52), pa = spot('papers', 108, -22);
    map.addProp(S.shelter, sh.x, sh.y); map.addBox(sh.x - 76, sh.y - 26, 150, 26);
    map.addProp(S.campfire, f.x, f.y); map.addCircle(f.x, f.y - 2, 22);
    map.addProp(S.backpack, b.x, b.y, { visible: () => !game.state.has('saw-backpack') });
    map.addProp(S.lantern, l.x, l.y);
    map.addProp(S.chest, c.x, c.y, { visible: () => !game.state.has('opened-box') }); map.addProp(S.chestOpen, c.x, c.y, { visible: () => game.state.has('opened-box') }); map.addBox(c.x - 23, c.y - 16, 46, 18);
    map.addProp(S.papers, pa.x, pa.y, { flat: true });
    map.addProp(Sprites.set.log[1], f.x + 4, f.y + 62); for (const k of [-28, 0, 28]) map.addCircle(f.x + 4 + k, f.y + 58, 10);
    map.addProp(Sprites.set.stump[1], f.x + 74, f.y + 6, { shadow: 18 }); map.addCircle(f.x + 74, f.y + 3, 12);
  },

  clearing(map) {
    const { x, y, rx, ry } = map.places.clearing, rng = makeRng(313), S = Sprites.set;
    for (let i = 0; i < 46; i++) {                              // a ring of dead trees, with gaps for the trails
      const a = i / 46 * TAU, px = x + Math.cos(a) * rx * rng.range(1.0, 1.14), py = y + Math.sin(a) * ry * rng.range(1.0, 1.16);
      if (map.trail.sample(px, py) > 0.08 || map.cliff.sample(px, py) < 24) continue;
      map.addProp(rng.chance(0.45) ? rng.pick(S.dead) : rng.pick(S.pine), px, py, { flip: rng.chance(0.5), sway: 0.01, shadow: 44, canopy: true }); map.addCircle(px, py - 3, 10);
    }
    const p = map.places.pass;
    map.places.roots = { x: p.x, y: p.y + 60 };
    map.addProp(Structures.set.roots, p.x, p.y + 60, { visible: () => !game.state.has('roots-open') });
    map.rootBarrier = map.addBox(p.x - 125, p.y + 28, 250, 30, { active: true });
  },

  ruins(map) {
    const S = Structures.set, g = map.places.gate;
    map.addProp(S.gate, g.x, g.y, { visible: () => !game.state.has('gate-open'), sortBias: -40 });
    map.addProp(S.gateOpen, g.x, g.y, { visible: () => game.state.has('gate-open'), sortBias: -40 });
    map.addProp(S.stairs, g.x, g.y + 50, { flat: true });
    // An avenue of pillars leading to the gate.
    [[0, 0], [1, 2], [3, 0], [2, 1]].forEach(([l, r], i) => {
      const y = g.y + 120 + i * 105;
      for (const [s, k] of [[-1, l], [1, r]]) { map.addProp(S.pillars[k], g.x + s * 128, y + s * 5); map.addCircle(g.x + s * 128, y + s * 5 - 4, 21); }
    });
    const wall = (i, x, y, w, flip) => { map.addProp(S.walls[i], x, y, { corner: true, flip }); map.addBox(x, y - 16, w, 16); };
    wall(2, 3000, 1010, 190); wall(0, 2820, 1130, 150); wall(1, 2905, 1290, 110); wall(3, 3120, 1385, 84);
    wall(0, 3850, 1000, 150); wall(2, 4010, 1150, 190); wall(1, 3820, 1290, 110); wall(3, 4060, 1380, 84); wall(1, 2760, 960, 110);
    map.places.inscription = { x: 3095, y: 1012 };
    const solid = (sprite, x, y, r, o) => { map.addProp(sprite, x, y, o); map.addCircle(x, y - 5, r); };
    solid(S.statue, 3190, 1190, 22); solid(S.statue, 3800, 1140, 22, { flip: true }); map.places.statue = { x: 3190, y: 1190 };
    map.addProp(S.fallenPillar, 3600, 1400); for (const k of [-48, -12, 24, 56]) map.addCircle(3600 + k, 1394, 14);
    solid(S.pillars[2], 2950, 1200, 21); solid(S.pillars[1], 4140, 1260, 21); solid(S.pillars[2], 3300, 1430, 21);
    map.addProp(S.stairs, 3030, 1086, { flat: true }); map.addProp(S.stairs, 4110, 1225, { flat: true });
  },

  secrets(map) {
    const S = Structures.set, c = map.places.circle, k = map.places.cairns, gr = map.places.grove, rng = makeRng(55);
    for (let i = 0; i < 9; i++) {
      const a = (i + 0.5) / 9 * TAU, x = c.x + Math.cos(a) * 124, y = c.y + Math.sin(a) * 92;
      map.addProp(S.stones[Math.cos(a) < 0 ? (i % 2 ? 0 : 2) : (i % 2 ? 1 : 3)], x, y); map.addCircle(x, y - 3, 16);
    }
    for (let i = 0; i < 6; i++) { const x = k.x - 92 + i * 37, y = k.y - 34 + (i % 2) * 9; map.addProp(S.cairns[i % 3], x, y); map.addCircle(x, y - 5, 17); }
    map.places.openGrave = { x: k.x + 124, y: k.y + 12 }; map.addProp(S.openGrave, k.x + 124, k.y + 12, { flat: true });
    for (let i = 0; i < 70; i++) {                              // the grove of blue flowers
      const a = rng() * TAU, d = Math.sqrt(rng()), x = gr.x + Math.cos(a) * d * 150, y = gr.y + Math.sin(a) * d * 115;
      map.addProp(rng.chance(0.75) ? rng.pick(Sprites.set.glowFlower) : Sprites.set.glowMushroom[0], x, y, { sway: 0.06, flip: rng.chance(0.5) });
    }
    const big = Sprites.set.dead[3]; map.addProp(big, gr.x, gr.y - 20, { scale: 1.5, sway: 0.006, shadow: 50 }); map.addCircle(gr.x, gr.y - 24, 20);
    map.places.groveTree = { x: gr.x, y: gr.y - 20 };
  }
};
