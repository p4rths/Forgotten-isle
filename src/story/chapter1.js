'use strict';
/*
 * chapter1.js — the story of Chapter 1: what each object says and does, what
 * happens when you walk somewhere, and how the mood changes.
 *
 * The rest of the engine knows nothing about this story. A second chapter would be
 * another class with the same methods: setup, update, drawGround, drawGlow, addLights.
 */
class Chapter1 {
  constructor() { this.resetMood(); }
  resetMood() {
    this.tall = new TallOne(); this.drills = new Yard(); this.watchers = new Watchers(); this.prints = []; this.gateGlow = 0; this.tabletGlow = 0; this.ringGlow = 0; this.forceWind = 0;
    this.chamberLight = 0; this.lit = [0, 0, 0, 0, 0, 0]; this.wetTime = 0; this.regionId = null; this.busy = false; this.trailPrints = null; this.hush = 0; Encounters.reset();
  }

  /* ---------- Setting the stage ---------- */
  /** Create everything you can interact with on this map. Called when a map loads. */
  setup(g, map) {
    const I = g.interactions, P = map.places, has = (f) => g.state.has(f); I.clear(); g.enemies.length = 0; g.hollowfang = null; g.camps.onMap();
    this.trailPrints = null;
    /** An object that gives a few lines of text and a journal entry. */
    const look = (id, place, lines, extra = {}) => I.add(Object.assign({
      id, x: place.x, y: place.y, fresh: () => !has('saw-' + id),
      run: async () => {
        const first = !has('saw-' + id);
        if (first) { g.audio.play('discover'); if (DISCOVERIES[id]) { g.journal.discover(id); g.hud.journalNote(); } }
        const said = first || !extra.again ? lines : extra.again; await g.dialogue.say(typeof said === 'function' ? said() : said);
        if (first) { if (extra.reward) extra.reward(); g.state.set('saw-' + id); }
      }
    }, extra));

    this.applyWorldFlags(g);
    if (map.id === 'chamber') { People.reset(); this.setupChamber(g, I, P, has); return; }
    if (map.id !== 'island') { WildsStory.cave(g, map, look); Tales.cave(g, map, look); return; }

    // --- The Shore ---
    look('boat', P.boat, ['A small boat. The hull has split along its whole length, and the planks bend outwards.', 'One bench. One oar. It was only ever meant to carry one person.', 'The split is too straight for rocks. The planks were cut from the inside, along the seam, and pushed apart.', 'Somebody made sure this boat would reach the shore once, and never leave it again.'], { reach: 78 });
    I.add({ id: 'relic', x: P.relic.x, y: P.relic.y, when: () => !has('took-relic'), fresh: () => true, run: async () => {
      g.audio.play('relic'); await g.dialogue.say(["It's cold. Much colder than it should be.", 'There is a symbol cut into the metal. The sea has not worn it at all.']);
      this.give(g, 'relic', 1); g.journal.discover('relic'); g.state.set('took-relic'); g.autosave();
    } });
    I.add({ id: 'startgear', label: 'Take the spear and the bow', x: P.startgear.x, y: P.startgear.y, reach: 62, when: () => !has('took-startgear'), fresh: () => true, run: async () => {
      const late = has('opening-done'), got = Opening.takeGear(g); g.audio.play('pickup'); for (const t of got) g.hud.toast(t); if (late) { await g.dialogue.say(['A bow, and a few arrows. They have been lying beside the boat since I woke.']); return; }
      await g.dialogue.say(['They were not washed up. They were laid down side by side, with the points away from the sea.', 'The spear has red cloth on it, the same cloth as my scarf. The bow fits my hand.', { text: 'Whoever left these knew I would wake up.', pause: 0.4 }]); g.hud.hint('1  spear     2  bow     R  change arrows', 7);
    } });
    look('footprints', P.prints, ['Bootprints, heading into the trees. Long strides. Whoever made them was running.', 'I set my own boot down beside one.', 'It is the same size.'], { reach: 60, reward: () => g.autosave() });
    look('bloodrock', P.bloodRock, ['Blood, dried almost black. A few days old, maybe.', 'I check my hands, my head, my ribs.', 'None of it is mine.'], { reach: 62 });
    I.add({ id: 'driftwood', x: P.wood.x, y: P.wood.y, reach: 60, when: () => !has('took-driftwood'), fresh: () => true, run: async () => {
      g.journal.discover('driftwood'); await g.dialogue.say(['Driftwood, sorted by length and stacked above the tide line.', 'Someone meant to come back for this.']); this.give(g, 'wood', 3); g.state.set('took-driftwood');
    } });
    look('symbol', P.symbol, ['A shape, cut deep into the sand below the tide line.', 'The sea must wash over this twice a day.', 'It should be gone.'], { reach: 54 });

    // --- The Driftwood Coast ---
    I.add({ id: 'wreck', x: P.wreck.x, y: P.wreck.y + 16, reach: 130, fresh: () => !has('read-log'), run: async () => {
      if (!has('read-log')) { g.journal.discover('wreck'); await g.dialogue.say(['The bow of a ship. A real one, not like the boat on the beach.', 'There is a page nailed inside a locker. The ink has survived.']); await this.readDocument(g, 'log'); g.state.set('read-log'); } else await g.dialogue.say(['Nothing else in here but wet timber.']);
    } });
    for (const [i, x] of [[0, 4720], [1, 5010], [2, 5600], [3, 5780]]) if (!has('defeated-crab-' + i)) g.enemies.push(new Shalecrab('crab-' + i, x, map.shoreY(x) - 95));

    // --- The campsite ---
    look('shelter', P.shelter, ['Branches lashed with careful knots. Someone lived here for weeks.', 'One bedroll. The roof fell in after they left.'], { reach: 92 });
    I.add({ id: 'campfire', x: P.campfire.x, y: P.campfire.y, reach: 58, fresh: () => !has('fire-lit'), run: () => this.campfire(g) });
    look('backpack', P.backpack, ['Rope, rotted through. A tin cup. A bundle of pale leaves, still fresh.', 'And a coat, folded with care. I hold it up against myself.', 'It would fit me.', 'I leave the coat. I take the pack.'], { when: () => !has('saw-backpack'), label: 'Open the backpack', reward: () => { g.inventory.level = Math.max(1, g.inventory.level); this.give(g, 'bitterleaf', 2); g.hud.hint('I  backpack     C  make things     M  map', 8); } });
    look('lantern', P.lantern, ['The glass is broken, but the oil is all still here.', 'The wick is clean. It was never lit.']);
    I.add({ id: 'papers', x: P.papers.x, y: P.papers.y, fresh: () => !has('read-papers'), run: async () => { await this.readDocument(g, 'papers'); g.state.set('read-papers'); } });
    I.add({ id: 'box', x: P.box.x, y: P.box.y + 6, reach: 52, fresh: () => !has('opened-box'), run: async () => {
      if (!has('opened-box')) { g.audio.play('click2'); g.state.set('opened-box'); await g.dialogue.say(['The lid is stiff. Inside there is a single sheet of paper, folded twice.']); }
      const first = !has('read-note'); await this.readDocument(g, 'note', !first); if (g.state.set('read-note')) { await g.wait(0.7); g.audio.far('branch', 0.6); g.autosave(); }
    } });

    // --- Things to gather ---
    const c = P.camp;
    [[c.x - 190, c.y + 120], [c.x + 205, c.y - 96], [2560, 3850], [2900, 3260], [3060, 4400]].forEach(([x, y], i) => this.gather(g, map, 'branch-' + i, 'wood', Sprites.set.driftwood[0], x, y, 'A dry branch.'));
    [[3110, 4560], [2820, 4130], [2120, 3700], [2760, 3400], [3290, 3180], [3520, 2800], [1760, 3400], [4480, 3200], [3560, 1520], [3930, 2620], [4020, 3890], [3010, 1330]].forEach(([x, y], i) => this.gather(g, map, 'leaf-' + i, 'bitterleaf', Sprites.set.bitterleaf[0], x, y));

    // --- The forest ---
    P.giantprints = { x: 2990, y: 3190 };
    look('giantprints', P.giantprints, ['Tracks. Each one is longer than my forearm.', 'The edges are still sharp. It came through here today.'], { reach: 60 });
    look('pond', { x: P.pond.x - 30, y: P.pond.y + 118 }, ['The water is perfectly still. No insects. No wind on it.', 'My reflection takes a moment to look up at me.'], { reach: 80 });
    look('stones', P.circle, ['Nine stones in a ring, each with the same symbol.', 'When I came in they were standing straight. I am sure of it.', 'They are leaning towards me now.'], { reach: 56 });
    look('cairns', P.openGrave, () => ['Six cairns in a careful row. No names.', 'The seventh grave is open, and empty. The earth beside it is old.', 'It is about my height.', ...(has('found-tally') ? ['Six figures crossed out on Grudge\u2019s wall. Six cairns here.'] : [])], { reach: 64, again: () => (has('found-tally') ? ['Six cairns. Six crossed-out figures with red at their necks.', 'Under the top stone of the nearest one, a strip of red cloth.', 'Cut, not torn.'] : ['Six cairns, and one open grave.']) });
    look('grove', { x: P.groveTree.x, y: P.groveTree.y + 26 }, ['Every flower in the hollow has turned to face me.', 'A few pale leaves grow between the roots. I take them carefully.'], { reach: 62, reward: () => this.give(g, 'bitterleaf', 3), again: ['The flowers follow me as I move.'] });
    I.add({ id: 'roots', x: P.roots.x, y: P.roots.y + 34, reach: 84, when: () => !has('roots-open'), run: () => g.dialogue.say(has('hollowfang-defeated') ? ['The roots are trembling. They are waiting for something.'] : ['Roots, woven tight across the pass. They are warm.', 'When I lean on them, they tighten.']) });

    // --- The Hollowfang ---
    const cl = P.clearing;
    if (has('hollowfang-defeated')) { const w = g.hollowfang = new Hollowfang(g.corpse ? g.corpse.x : cl.x, g.corpse ? g.corpse.y : cl.y - 40); w.facing = 0.35; w.layDead(); w.sigil = has('inspected-hollowfang') ? 0.15 : 0; g.enemies.push(w); } else { const w = g.hollowfang = new Hollowfang(cl.x + 10, cl.y - 215); w.alpha = 0; w.homeX = cl.x; w.homeY = cl.y; g.enemies.push(w); }
    I.add({ id: 'corpse', get x() { return g.hollowfang.x; }, get y() { return g.hollowfang.y; }, reach: 104, when: () => has('hollowfang-defeated') && g.hollowfang.settled, fresh: () => !has('inspected-hollowfang'), run: async () => {
      await Cutscenes.inspectHollowfang(g);
      if (!has('took-hollowbark')) { await g.dialogue.say(['Some of the bark has come away. There is still light in it.', 'I take what is loose, and nothing that is not.']); this.give(g, 'hollowbark', 8); g.state.set('took-hollowbark'); g.autosave(); }
    } });

    // --- The ruins ---
    look('statue', { x: P.statue.x, y: P.statue.y + 10 }, () => ['A robed figure with a hollow where the face should be.', 'The rest is worn by rain. The hollow is polished, as if by hands.', ...(has('saw-photograph') ? ['I think of the photograph, and the neat hole where the fourth face should be.'] : [])], { reach: 56, again: () => (has('met-oda') ? ['A hollow where the face should be.', 'Oda said the tall one still wears his hat. This one wears nothing at all.'] : ['The hollow is polished, as if by hands.']) });
    I.add({ id: 'inscription', x: P.inscription.x, y: P.inscription.y + 10, reach: 70, fresh: () => !has('read-inscription'), run: async () => { await this.readDocument(g, 'inscription'); g.state.set('read-inscription'); } });
    I.add({ id: 'gate', x: P.gate.x, y: P.gate.y + 12, reach: 74, fresh: () => !has('gate-open'), run: () => {
      if (has('gate-open')) return Cutscenes.enterChamber(g);
      if (!has('took-relic')) return g.dialogue.say(['A door, sealed with a symbol. There is a faint hum in the stone.', 'It is waiting for something I do not have.']);
      return Cutscenes.openGate(g);
    } });
    WildsStory.setup(g, map, look); this.drills.setup(g, map); CampStory.setup(g, map); Encounters.setup(g, map, look); Tales.setup(g, map, look); Preparation.setup(g, map, look);
  }
  setupChamber(g, I, P, has) {
    g.journal.discover('chamber');
    I.add({ id: 'tablet', x: P.tablet.x, y: P.tablet.y + 14, reach: 72, fresh: () => !has('tablet-awake'), run: () => (has('tablet-awake') ? g.dialogue.say(['The stone is warm, and silent.', 'Whatever was here has said all it is going to say.']) : Cutscenes.ending(g)) });
    I.add({ id: 'way-out', x: P.exit.x, y: P.exit.y, reach: 46, run: () => Cutscenes.leaveChamber(g) });
    if (has('tablet-awake')) { this.tabletGlow = 0.3; this.ringGlow = 0.25; }
  }
  /** Solid things that depend on story progress. */
  applyWorldFlags(g) {
    const I = g.maps.island, roots = !g.state.has('roots-open'); if (I.rootBarrier) I.rootBarrier.active = roots; if (I.causewayBarrier) I.causewayBarrier.active = roots && !g.state.has('causeway-open');
    if (I.rockBarrier) I.rockBarrier.active = !g.state.has('rockfall-open'); const v = g.maps.fallscave && g.maps.fallscave.vaultBarrier; if (v) v.active = !g.state.has('dials-solved');
  }

  /** A plant or branch that can be picked up once. The picture is only added once per map. */
  gather(g, map, id, item, sprite, x, y, line) {
    const spot = { x, y }; for (let i = 0; i < 12; i++) Collision.resolve(spot, 22, map);          // nudge clear of trees
    map.gathered = map.gathered || new Set();
    if (!map.gathered.has(id)) { map.gathered.add(id); map.addProp(sprite, spot.x, spot.y, { sway: item === 'bitterleaf' ? 0.05 : 0, visible: () => !game.state.has('took-' + id) }); }
    g.interactions.add({ id, x: spot.x, y: spot.y, reach: 40, when: () => !g.state.has('took-' + id), fresh: () => item === 'bitterleaf', run: async () => { g.state.set('took-' + id); this.give(g, item, 1); if (item === 'bitterleaf' && g.state.set('knows-bitterleaf')) await g.dialogue.say(['Bitterleaf. Chew it, and the pain goes away.', 'I know this plant. I do not know how.']); } });
  }
  /** Hand something to the player. Whatever does not fit is left in a bundle at their feet. */
  give(g, item, n) { const k = g.inventory.add(item, n); g.audio.play('pickup'); if (k) g.hud.toast(`${ITEMS[item].name}${k > 1 ? ' ×' + k : ''}`); if (k < n) { g.loot.drop(g.player.x + 16, g.player.y + 12, { [item]: n - k }); g.hud.packFull(); } }

  async readDocument(g, id, quiet) {
    g.audio.play('page'); await g.menus.showDocument(id);
    if (g.journal.addDocument(id)) g.hud.journalNote();
    if (!quiet && DOCUMENTS[id].after) await g.dialogue.say(DOCUMENTS[id].after);
  }
  async campfire(g) {
    const has = (f) => g.state.has(f), wood = g.inventory.count('wood');
    if (!has('fire-lit')) {
      g.journal.discover('campfire');
      const a = await g.dialogue.ask(wood >= 3 ? 'Old ash, dry stones. Three pieces of wood would be enough.' : `Old ash, dry stones. I would need three pieces of dry wood. I have ${wood || 'none'}.`, [{ label: 'Light the fire', value: 'light', disabled: wood < 3 }, { label: 'Leave it', value: 'no' }]);
      if (a !== 'light') return;
      g.inventory.remove('wood', 3); g.state.set('fire-lit'); g.audio.play('fire'); const f = g.map.places.campfire; g.particles.burst(f.x, f.y, 24, { speed: 40, vz: 90, life: 1.3, size: 2, color: '255,170,80', glow: true });
      await g.dialogue.say(['The flame takes at once, as if it had been waiting.']); return;
    }
    const a = await g.dialogue.ask('The fire is steady.', [{ label: 'Rest here', value: 'rest' }, { label: 'Cook', value: 'cook' }, { label: has('spear-hardened') ? 'Spear already hardened' : `Harden the spear (2 wood, have ${wood})`, value: 'harden', disabled: has('spear-hardened') || wood < 2 }, { label: 'Leave', value: 'no' }]);
    if (a === 'cook') { g.menus.openPack('make'); return; }
    if (a === 'rest') {
      g.beginCutscene({}); await g.tween(0.8, (k) => { g.renderer.fade = k; }); g.player.health = g.player.maxHealth; g.player.stamina = g.player.maxStamina; g.player.poisonTime = 0; await g.wait(1); await g.tween(1.2, (k) => { g.renderer.fade = 1 - k; }); g.endCutscene(); g.audio.play('heal'); g.autosave();
      if (g.state.set('rested')) await g.dialogue.say(['No dreams. Just the sound of someone saying a name, too far away to hear.']);
    } else if (a === 'harden') { g.inventory.remove('wood', 2); g.state.set('spear-hardened'); g.audio.play('fire'); await g.dialogue.say(['I turn the point slowly above the coals until it darkens.', 'My hands know how to do this.']); g.hud.toast('Spear hardened: more damage'); }
  }

  /* ---------- Every frame ---------- */
  update(dt, g) {
    const p = g.player, map = g.map, has = (f) => g.state.has(f), P = map.places; this.tall.update(dt, g); People.update(dt, g); if (map.id === 'island') Opening.update(dt, g);
    for (const f of this.prints) f.t -= dt; while (this.prints.length && this.prints[0].t <= 0) this.prints.shift();
    this.watchers.update(dt, g);
    this.updateMood(dt, g);
    const region = regionAt(map, p.x, p.y);
    if (region.id !== this.regionId && g.mode === 'play' && has('opening-done')) {
      this.regionId = region.id; g.regionName = region.name;
      if (g.state.set('visited-' + region.id)) g.hud.showRegion(region.name);
    }
    if (map.id === 'chamber') {                                   // braziers wake as you walk past them
      map.braziers.forEach(([x, y], i) => { const near = p.y < y + 110; if (near && !this.lit[i]) { this.lit[i] = 0.01; g.audio.play('ignite'); } if (this.lit[i]) this.lit[i] = Math.min(1, this.lit[i] + dt * 1.1); });
      this.chamberLight = this.lit.reduce((a, b) => a + b, 0) / 6; return;
    }
    if (map.id !== 'island') { const pool = map.pool; if (pool && Math.random() < dt * 2) { const x = p.x + (Math.random() - 0.5) * 700, y = p.y + (Math.random() - 0.5) * 460; if (pool.sample(x, y) > 26) g.particles.spawn(x, y, { kind: 'ring', size: 3, grow: 24, life: 1.7, color: '130,170,185', alpha: 0.5 }); } return; }
    this.drills.update(dt, g); CampStory.update(dt, g); Encounters.update(dt, g); Tales.update(dt, g);
    if (has('fire-lit')) {
      const f = P.campfire, d = distance(p.x, p.y, f.x, f.y);
      if (d < 700 && Math.random() < dt * 9) g.particles.spawn(f.x + (Math.random() - 0.5) * 14, f.y - 4, { vx: (Math.random() - 0.5) * 12, vz: 34 + Math.random() * 36, life: 1.5, size: 1.2, color: '255,165,70', glow: true }); if (d < 260 && Math.random() < dt * 5) g.audio.play('crackle');
    }
    if (g.mode !== 'play' || g.dialogue.active) return;

    if (!has('reached-camp') && inPlace('camp', p.x, p.y, 1.05)) { g.state.set('reached-camp'); g.autosave(); }
    if (has('read-note') && !has('shadow-crossed') && distance(p.x, p.y, 3190, 3090) < 110) { g.state.set('shadow-crossed'); this.watchers.crossing(g, 3360, 2915); g.wait(2.2).then(() => { if (g.mode === 'play') g.dialogue.say(['...That was not a deer.']); }); }
    if (has('read-note') && !has('birds-stopped') && distance(p.x, p.y, P.giantprints.x, P.giantprints.y) < 150) { g.state.set('birds-stopped'); g.hud.whisper('The birds have stopped.'); }
    if (inPlace('clearing', p.x, p.y, 0.74) && !has('met-hollowfang')) {
      // It comes for you once you carry the metal and have any reason to fear it.
      if (has('took-relic') && (has('read-note') || has('saw-giantprints') || has('read-unfinished'))) { Cutscenes.hollowfangIntro(g); return; }
      if (g.state.set('early-clearing')) g.dialogue.say(['The grass is pressed flat in a wide circle. Something sleeps here.', 'It is not here now. I should not be either.']);
    }
    // A fight reloaded from a save: it already knows you.
    const w = g.hollowfang; if (has('met-hollowfang') && w && !w.dead && w.state === 'watch' && inPlace('clearing', p.x, p.y, 0.82)) { w.alpha = 1; w.setState('stalk'); g.audio.play('howl'); g.audio.setMusic('combat'); g.hud.showBoss(w); }
    this.waterAfterSunset(dt, g);
  }
  onHollowfangDown() { const g = game; g.hud.hideBoss(); g.camera.targetZoom = 1; g.corpse = { x: g.hollowfang.x, y: g.hollowfang.y }; g.hud.setObjective(g.quests.current, true); g.audio.setMusic('explore'); g.wait(0.8).then(() => g.autosave()); }

  /** The note was not a figure of speech. */
  waterAfterSunset(dt, g) {
    const p = g.player; if (!p.inWater || g.dusk < 0.55 || distance(p.x, p.y, g.map.places.pond.x, g.map.places.pond.y) < 300) { this.wetTime = Math.max(0, this.wetTime - dt); return; }
    const before = this.wetTime; this.wetTime += dt;
    if (before < 0.8 && this.wetTime >= 0.8) g.hud.whisper('Something moves under the surface.');
    if (Math.random() < dt * 5) g.particles.spawn(p.x + (Math.random() - 0.5) * 120, p.y + 10 + Math.random() * 60, { kind: 'ring', size: 4, grow: 30, life: 1.1, color: '150,205,225', alpha: 0.6 });
    if (this.wetTime < 3.2) return;
    this.wetTime = 0; g.audio.play('splash');
    // Thrown back towards dry land.
    const l = g.map.land, gx = l.sample(p.x + 20, p.y) - l.sample(p.x - 20, p.y), gy = l.sample(p.x, p.y + 20) - l.sample(p.x, p.y - 20), n = Math.hypot(gx, gy) || 1;
    if (p.takeDamage(22, p.x - gx / n * 40, p.y - gy / n * 40, g)) { p.knockX *= 3; p.knockY *= 3; g.particles.burst(p.x, p.y, 26, { speed: 130, vz: 130, gravity: 380, life: 0.9, size: 2.4, color: '190,220,226' }); if (g.journal.discover('water')) { g.hud.journalNote(); g.dialogue.say(['Fingers. Those were fingers.']); } }
  }

  /** Time of day, dread and shade all drift slowly towards a target. */
  updateMood(dt, g) {
    const has = (f) => g.state.has(f), p = g.player, island = g.map.id === 'island';
    const target = has('chapter-1-complete') ? 0.97 : has('inspected-hollowfang') ? 0.9 : has('met-hollowfang') ? 0.72 : has('read-note') ? 0.55 : has('reached-camp') ? 0.34 : has('saw-footprints') ? 0.14 : 0.03;
    g.dusk = damp(g.dusk, target, 0.045, dt);
    g.shade = damp(g.shade, island ? g.map.forest.sample(p.x, p.y) : 0, 1.4, dt);
    const c = ISLAND.places.clearing, near = island && has('read-note') && !has('hollowfang-defeated') ? smoothstep(1350, 250, distance(p.x, p.y, c.x, c.y)) : 0;
    g.dread = damp(g.dread, near, 0.6, dt);
    if (!g.frameDt) return;
    if (island && Math.random() < dt * (2 + g.shade * 5)) g.particles.spawn(p.x + (Math.random() - 0.5) * 1000, p.y + (Math.random() - 0.5) * 600, { kind: 'leaf', z: 130, vz: -17, vx: 12 + Math.random() * 16, vy: 6, life: 8, size: 2.5, color: ['118,78,40', '96,104,50', '146,112,52'][Math.floor(Math.random() * 3)], alpha: g.shade > 0.1 ? 0.85 : 0 });
    if (island && g.dusk > 0.5 && g.dread < 0.5 && Math.random() < dt * 5 * Math.max(0.15, g.shade)) g.particles.spawn(p.x + (Math.random() - 0.5) * 900, p.y + (Math.random() - 0.5) * 560, { kind: 'firefly', z: 18 + Math.random() * 30, life: 6, size: 1.1, color: '205,232,130', glow: true, drag: 1 });
    if (!island && Math.random() < dt * 6) g.particles.spawn(p.x + (Math.random() - 0.5) * 700, p.y + (Math.random() - 0.5) * 460, { z: 10, vz: 7, life: 6, size: 0.9, color: '130,190,225', glow: true, alpha: 0.5 });
  }
  audioEnvironment(g) {
    const e = this.env || (this.env = {}); e.rain = 0;
    if (g.cinema.sound) return g.silence ? Object.assign(e, { sea: 0, wind: 0, forest: 0, dread: 0, night: 0, cave: 0 }) : g.cinema.sound;
    if (this.forceWind) { e.sea = 0.35; e.wind = 0.8; e.forest = 0; e.dread = 0.3; e.night = 1; e.cave = 0; return e; }
    const p = g.player, island = g.map.id === 'island', land = island ? g.map.land.sample(p.x, p.y) : 999;
    e.sea = smoothstep(900, 40, land); e.wind = island ? 0.22 + g.dusk * 0.12 + g.map.ruin.sample(p.x, p.y) * 0.22 : 0.04; e.forest = g.shade; e.dread = Math.max(g.dread, g.hollowfang && g.hollowfang.fighting ? 0.9 : 0); e.night = smoothstep(0.45, 0.75, g.dusk); e.cave = island ? 0 : 1;
    if (this.hush) { e.wind *= 0.1; e.forest = 0; e.night = 0; }
    if (g.silence) e.sea = e.wind = e.forest = e.dread = e.cave = e.night = 0;
    return e;
  }

  /* ---------- Story-specific drawing ---------- */
  leaveFootprint(x, y, a, surface) { if (surface === 'stone') return; this.prints.push({ x, y, a, t: 22, side: surface === 'sand' ? 0.34 : 0.16 }); if (this.prints.length > 90) this.prints.shift(); }
  print(ctx, x, y, a, size, alpha) { ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.7); ctx.rotate(a); ctx.fillStyle = `rgba(40,28,18,${alpha})`; ctx.beginPath(); ctx.ellipse(size * 0.5, 0, size * 0.68, size * 0.42, 0, 0, TAU); ctx.ellipse(-size * 0.75, 0, size * 0.4, size * 0.33, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  drawGround(ctx, t) {
    const g = game;
    if (g.map.id === 'island') {
      if (!this.trailPrints) this.buildTrails(g.map);
      const c = g.camera; for (const f of this.trailPrints) {
        if (f.x < c.left - 30 || f.x > c.left + c.viewW + 30 || f.y < c.top - 30 || f.y > c.top + c.viewH + 30) continue;
        if (!f.big) { this.print(ctx, f.x, f.y, f.a, 5.4 * (f.s || 1), f.alpha); continue; }
        ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.7); ctx.rotate(f.a); ctx.fillStyle = 'rgba(16,12,9,0.5)'; ctx.beginPath(); ctx.ellipse(-4, 0, 10, 11, 0, 0, TAU); ctx.fill();
        for (const s of [-1.5, -0.5, 0.5, 1.5]) { ctx.beginPath(); ctx.ellipse(11 - Math.abs(s) * 2, s * 7, 5.4, 3.7, s * 0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(16 - Math.abs(s) * 2, s * 7.4 - 1.4); ctx.lineTo(25 - Math.abs(s) * 2, s * 8.4); ctx.lineTo(16 - Math.abs(s) * 2, s * 7.4 + 1.4); ctx.fill(); } ctx.restore();
      }
    }
    if (g.map.plan) WildsStory.drawCave(ctx, t); g.loot.draw(ctx);
    for (const f of this.prints) this.print(ctx, f.x, f.y, f.a, 5.2, Math.min(1, f.t / 6) * f.side);
    this.watchers.draw(ctx);
    for (const o of g.interactions.list) {                         // a small glint on things not yet examined
      if ((o.when && !o.when()) || !o.fresh || !o.fresh() || distance(o.x, o.y, g.player.x, g.player.y) > 420) continue;
      const k = Math.pow(Math.max(0, Math.sin(t * 1.7 + o.x)), 12); if (k < 0.02) continue;
      this.glints = this.glints || []; this.glints.push({ x: o.x, y: o.y - 14, k });
    }
  }
  /** Drawn over the props: smoke rising beyond the edge of the screen. */
  drawAbove(ctx, t) { Landmarks.drawAbove(ctx, t, game); }
  /** Bootprints from the beach to the camp, and enormous ones further in. */
  buildTrails(map) {
    this.trailPrints = []; const lay = (pts, step, big, grow) => {
      let side = 1; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], a = Math.atan2(by - ay, bx - ax), n = Math.floor(distance(ax, ay, bx, by) / step); for (let k = 0; k < n; k++) { side *= -1; const w = big ? 17 : 5, j = Math.sin((i * 31 + k) * 1.3) * (big ? 10 : 4); this.trailPrints.push({ x: lerp(ax, bx, k / n) - Math.sin(a) * (w * side + j), y: lerp(ay, by, k / n) + Math.cos(a) * (w * side + j), a: a + side * 0.08, big, alpha: 0.42 * (hash2(k, i) > 0.12 ? 1 : 0), s: grow ? grow(lerp(ax, bx, k / n), lerp(ay, by, k / n)) : 1 }); } }
    };
    const w = map.places.wake; lay([[w.x + 26, w.y - 14], [3285, map.places.prints.y], [3270, 4760], [3140, 4480], [2900, 4240], [2720, 4010], [2520, 3830], [2420, 3690]], 31, false, (x, y) => 1 + smoothstep(4300, 3700, y) * 1.05);
    lay([[2760, 3120], [2990, 3190], [3240, 3060], [3330, 2880], [3480, 2680], [3640, 2520]], 58, true);
  }
  drawGlow(ctx, t) {
    const g = game, map = g.map;
    this.watchers.drawGlow(ctx);
    if (this.glints) { for (const q of this.glints) { ctx.strokeStyle = `rgba(255,246,215,${q.k * 0.9})`; ctx.lineWidth = 1.2; const r = 8 * q.k; ctx.beginPath(); ctx.moveTo(q.x - r, q.y); ctx.lineTo(q.x + r, q.y); ctx.moveTo(q.x, q.y - r); ctx.lineTo(q.x, q.y + r); ctx.stroke(); } this.glints.length = 0; }
    if (map.id === 'island') {
      const gate = map.places.gate, near = smoothstep(420, 90, distance(g.player.x, g.player.y, gate.x, gate.y));
      if (!g.state.has('gate-open')) Sigil.glow(ctx, gate.x, gate.y - 58, 48, Math.max(this.gateGlow, near * 0.35 * (0.7 + 0.3 * Math.sin(t * 2)))); else Brush.softEllipse(ctx, gate.x, gate.y - 34, 40, 46, '50,120,190', 0.16 + 0.05 * Math.sin(t * 1.5));
      const c = map.places.circle, cd = smoothstep(240, 70, distance(g.player.x, g.player.y, c.x, c.y)); if (cd > 0) for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * TAU; Brush.softEllipse(ctx, c.x + Math.cos(a) * 124, c.y + Math.sin(a) * 92 - 46, 15, 19, '70,160,255', cd * 0.3 * (0.6 + 0.4 * Math.sin(t * 1.4 + i))); }
      CampStory.drawGlow(ctx, t, g); Landmarks.drawGlow(ctx, t, g);
      if (g.state.has('fire-lit')) this.flame(ctx, map.places.campfire.x, map.places.campfire.y + 2, t, 1, [[255, 90, 20], [255, 180, 60], [255, 240, 190]]);
      if (this.wetTime > 0.8) for (let i = 0; i < 3; i++) { const a = t * 0.5 + i * 2.1, r = lerp(110, 26, smoothstep(0.8, 3.2, this.wetTime)), x = g.player.x + Math.cos(a) * r, y = g.player.y + 12 + Math.sin(a) * r * 0.6; for (const s of [-4, 4]) Brush.softEllipse(ctx, x + s, y, 4, 3, '150,235,215', 0.75 * smoothstep(0.8, 1.6, this.wetTime)); }
    } else if (map.plan) {
      if (map.places.hermitFire) this.flame(ctx, map.places.hermitFire.x, map.places.hermitFire.y + 2, t, 0.8, [[255, 90, 20], [255, 180, 60], [255, 240, 190]]);
    } else {
      map.braziers.forEach(([x, y], i) => { if (this.lit[i]) this.flame(ctx, x, y - 32, t + i * 3, this.lit[i] * 0.85, [[20, 80, 255], [70, 180, 255], [220, 246, 255]]); });
      const T = map.places.tablet; Sigil.glow(ctx, T.x, T.y - 56, 36, Math.max(this.tabletGlow, 0.22 + 0.12 * Math.sin(t * 1.6)));
      if (this.ringGlow > 0) for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; Sigil.glow(ctx, T.x + Math.cos(a) * 174, T.y + 8 + Math.sin(a) * 174 * 0.72, 30, clamp(this.ringGlow * 12 - i, 0, 1) * Math.max(0.35, this.ringGlow), 0.72); }
    }
  }
  /** Fire made of a few wavering tongues, drawn additively. */
  flame(ctx, x, y, t, size, colors) {
    colors.forEach((c, layer) => { const s = size * (1 - layer * 0.28); ctx.fillStyle = rgb(c[0], c[1], c[2], 0.5); for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * 4.6 * s, h = (19 + Math.sin(t * 9 + i * 2.3) * 5 + Math.sin(t * 15 + i) * 3) * s * (1 - Math.abs(i - 1.5) * 0.24), sw = Math.sin(t * 7 + i * 1.7) * 3 * s; ctx.beginPath(); ctx.moveTo(x + ox - 4.6 * s, y); ctx.quadraticCurveTo(x + ox - 5 * s, y - h * 0.5, x + ox + sw, y - h); ctx.quadraticCurveTo(x + ox + 5 * s, y - h * 0.45, x + ox + 4.6 * s, y); ctx.fill(); } });
  }
  addLights(L, t) {
    const g = game, P = g.map.places, flick = 0.9 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3) * 0.05;
    if (g.map.id === 'island') {
      CampStory.addLights(L, t, g); Landmarks.addLights(L, t, g);
      if (g.state.has('fire-lit')) L.add(P.campfire.x, P.campfire.y - 12, 310 * flick, '255,160,80', 0.95);
      L.add(P.gate.x, P.gate.y - 40, 190, '60,130,220', 0.3 + this.gateGlow * 0.7); if (g.dusk > 0.4) { L.add(P.grove.x, P.grove.y, 280, '70,150,220', 0.6 * smoothstep(0.4, 0.8, g.dusk)); L.add(P.circle.x, P.circle.y, 200, '50,100,190', 0.3); }
    } else if (g.map.plan) {
      if (P.hermitFire) L.add(P.hermitFire.x, P.hermitFire.y - 12, 330 * flick, '255,160,80', 0.95); for (const [x, y] of g.map.glowSpots) L.add(x, y - 8, 120, '70,150,200', 0.6);
      const e = P.exit; L.add(e.x, e.y - 60, 240, '150,180,200', 0.7); if (P.seaDoor) L.add(P.seaDoor.x, P.seaDoor.y - 10, 240, '150,180,200', 0.7); if (P.isle) L.add(P.isle.x + 30, P.isle.y - 14, 130, '190,120,80', 0.5 + 0.2 * Math.sin(t * 3));
    } else {
      g.map.braziers.forEach(([x, y], i) => { if (this.lit[i]) L.add(x, y - 34, 300 * flick, '90,165,235', this.lit[i] * 0.75); }); L.add(P.tablet.x, P.tablet.y - 40, 260, '80,160,255', 0.35 + this.tabletGlow * 0.65);
    }
    if (g.map.nodeLights) for (const q of g.map.nodeLights) if (!g.gathering.isTaken(q.n)) L.add(q.n.x, q.n.y - 18, 120, q.color, 0.5);
    for (const e of this.watchers.eyes) L.add(e.x, e.y - 50, 46, '60,130,220', 0.35);
  }
}
