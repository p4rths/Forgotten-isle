'use strict';
/*
 * game.js — owns every part of the game and decides what runs each frame.
 *
 * mode:  'loading'  painting the artwork
 *        'title'    main menu
 *        'play'     you are in control
 *        'cutscene' a scene is playing
 * If a menu panel is open on top of 'play' or 'cutscene', the world is frozen.
 */
class Game {
  constructor(canvas) {
    this.canvas = canvas; this.mode = 'loading'; this.time = 0; this.frameDt = 0; this.debug = false;
    this.input = new Input(canvas); this.camera = new Camera(); this.renderer = new Renderer(canvas); this.particles = new Particles(CONFIG.maxParticles);
    this.audio = new AudioSystem(); this.dialogue = new Dialogue(this.audio); this.interactions = new Interactions(); this.ocean = new Ocean(); this.player = new Player(); this.story = new Chapter1();
    this.crafting = new Crafting(this); this.gathering = new Gathering(this); this.loot = new Loot(this); this.mapSystem = new MapSystem(this); this.camps = new CampSystem(this); this.wildlife = new Wildlife(this); this.skills = new Progression(this);
    this.enemies = []; this.entities = []; this.timers = []; this.maps = {}; this.map = null; this.hollowfang = null; this.corpse = null;
    this.dusk = 0; this.shade = 0; this.dread = 0; this.hitStop = 0; this.slowTime = 0; this.projectiles = []; this.popups = []; this.near = null; this.skippable = false; this.skipping = false; this.silence = false;
    this.cinema = new Cinema(this); this.hud = new Hud(this); this.menus = new Menus(this); this.tutorial = new Tutorial(this); this.compass = new Compass(); this.clock = new GameClock();
    this.freshSession();
    this.loop = new GameLoop((dt) => this.update(dt), () => this.renderer.render(this));
    this.input.clock = () => this.time;
    this.input.onAnyInput = () => this.audio.start();
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }
  resize() { this.renderer.resize(Settings.values.resolution); this.camera.resize(this.canvas.width, this.canvas.height); Vistas.cache = {}; }

  /** Build the artwork and the world a little at a time so the page stays responsive. */
  async load(onProgress) {
    const island = this.maps.island = new IslandMap(), chamber = this.maps.chamber = new ChamberMap(), caves = Object.keys(CAVES).map((id) => (this.maps[id] = new CaveMap(id)));
    const jobs = [['Mixing colours', function* () { Grain.build(); Figures.buildFur(); yield; }()], ['Growing trees', Sprites.build()], ['Raising stones', Structures.build()], ['Mending fences', Wilds.build()], ['Pitching tents', CampPainter.build()], ['Hanging lanterns', LandmarkArt.build()], ['Filling the sea', this.ocean.build()], ['Shaping the island', island.build()], ['Scattering leaves', Environment.populate(island)], ['Digging', chamber.build()], ['Digging deeper', function* () { for (const c of caves) { yield* c.build(); Wildlands.cave(c); yield; } }()]];
    for (let i = 0; i < jobs.length; i++) {
      let s; do { s = jobs[i][1].next(); onProgress((i + 0.5) / jobs.length, jobs[i][0]); await new Promise((r) => setTimeout(r, 0)); } while (!s.done);
    }
    onProgress(1, ''); this.toTitle('splash'); this.loop.start();
  }

  /* ---------- Sessions: starting, loading, dying ---------- */
  /** Forget everything about the current playthrough. Waiting cutscenes are dropped. */
  freshSession() {
    document.body.classList.remove('cinema'); this.timers = []; this.dialogue.reset(); this.state = new GameState(); this.inventory = new Inventory(); this.journal = new Journal(); this.quests = new QuestLog(this.state);
    this.gathering.reset(); this.camps.reset(); this.loot.list = []; this.mapSystem.reset(); this.skills.levels = {}; this.projectiles = []; this.popups = []; this.slowTime = 0; SideQuests.seen = null;
    if (this.tutorial) this.tutorial.reset(); if (this.clock) this.clock.reset(null); this.state.onChange = (flag) => { this.quests.check(); this.skills.onFlag(flag); SideQuests.announce(this); Purpose.check(this); }; Purpose.last = null; Purpose.hide(); this.quests.onAdvance = (done, next) => this.onQuestAdvance(done, next);
    this.cinema.reset(); this.player.reset(); this.skills.apply(); this.particles.clear(); this.story.resetMood(); this.hud.reset(); this.corpse = null; this.hitStop = 0; this.silence = false; this.skipping = false;
    this.dusk = 0.03; this.dread = 0; this.renderer.fade = 0; this.renderer.white = 0; this.renderer.vista = null; this.camera.focus = null; this.camera.zoom = this.camera.targetZoom = 1; this.camera.shake = 0; this.regionName = '';
    this.audio.setMusic('none');
  }
  newGame() {
    this.freshSession(); this.menus.close(); SideQuests.announce(this);
    this.changeMap('island', this.maps.island.places.wake, -0.5); this.mode = 'play'; this.audio.setMusic('explore'); this.hud.setObjective(null); Opening.begin(this);
  }
  continueGame() { const { data } = SaveSystem.load(); if (data) this.restore(data); else this.menus.open('title'); }
  restore(d, healed) {
    this.freshSession(); this.menus.close();
    this.state.flags = new Set(d.flags.filter((f) => typeof f === 'string')); this.state.playTime = Number(d.playTime) || 0;
    this.inventory.load(d.inventory || {}); if (this.state.has('took-relic') && !this.inventory.count('relic')) this.inventory.add('relic');
    this.skills.load(d.skills); this.gathering.load(d.nodes); this.mapSystem.load(d.explored); this.loot.load(d.loot); this.camps.load(d.camps); if (d.upgraded) for (const l of this.mapSystem.landmarks()) this.mapSystem.reveal(l.x, l.y);
    this.journal.load(d.journal); this.quests.check(true); SideQuests.announce(this); this.dusk = Number.isFinite(d.dusk) ? clamp(d.dusk, 0, 1) : 0.1; this.clock.reset(Number(d.clock)); this.corpse = d.corpse && Number.isFinite(d.corpse.x) && Number.isFinite(d.corpse.y) ? d.corpse : null;
    this.changeMap(d.map, d.player, d.player.facing || 0);
    const p = this.player; p.health = healed ? p.maxHealth : clamp(d.player.health, 1, p.maxHealth); p.stamina = healed ? p.maxStamina : clamp(d.player.stamina, 0, p.maxStamina); if (ARROWS[d.player.arrow]) p.arrow = d.player.arrow; if (d.player.hand === 'bow' && this.inventory.inSlot('bow')) p.hand = 'bow';
    if (this.state.has('opening-woke') && !this.state.has('opening-done')) p.unsteady = 0.6;                    // saved in the middle of the opening
    if (d.upgraded) this.hud.toast('Your version 1 save was carried over. The original is untouched.');
    this.tutorial.fromOldSave(); Purpose.check(this); if (this.state.has('opening-done') && !this.state.has('goals-shown')) this.wait(2.5).then(() => { if (this.state.set('goals-shown')) Purpose.show(this); });      // a save from before the goals existed
    this.mode = 'play'; this.renderer.fade = 1; this.tween(1.4, (k) => { this.renderer.fade = 1 - k; }); this.hud.setObjective(this.quests.current); this.audio.setMusic(d.map === 'island' ? 'explore' : 'mystery');
  }
  /** "Restart from the latest checkpoint". Your save file is only read, never changed. */
  retry() { const { data } = SaveSystem.load(); if (data) this.restore(data, true); else this.newGame(); }
  onPlayerDeath() {
    this.audio.setMusic('none'); this.hud.hideBoss(); this.camera.targetZoom = 1.3; this.camera.zoomRate = 0.8;
    this.wait(1.9).then(() => this.tween(1.1, (k) => { this.renderer.fade = k * 0.82; })).then(() => this.menus.open('death'));
  }
  toTitle(panel = 'title') {
    this.freshSession(); this.mode = 'title'; this.renderer.vista = (c, w, h) => Vistas.title(c, w, h, this.time); this.audio.setMusic('mystery');
    // Get the ground you are about to stand on painted while you read the menu.
    const { data } = SaveSystem.load(), at = data || { map: 'island', player: this.maps.island.places.wake }; this.map = this.maps[at.map]; this.renderer.terrain.setMap(this.map); this.camera.snapTo(at.player.x, at.player.y); this.menus.open(panel);
  }
  keepExploring() { this.menus.close(); this.mode = 'play'; this.audio.setMusic('explore'); this.renderer.fade = 1; this.hud.setObjective(null); this.tween(2, (k) => { this.renderer.fade = 1 - k; }); }

  changeMap(id, position, facing) {
    this.map = this.maps[id]; this.renderer.terrain.setMap(this.map); this.particles.clear();
    this.projectiles.length = 0; this.popups.length = 0; this.gathering.work = null;
    this.player.placeAt(position.x, position.y, facing); for (let i = 0; i < 8; i++) Collision.resolve(this.player, CONFIG.player.radius, this.map);
    if (this.map.clearance(this.player.x, this.player.y) < 0) { const safe = this.map.places.camp || this.map.places.entry; this.player.placeAt(safe.x, safe.y + (id === 'island' ? 60 : 0), facing); }      // the ground changed since this was saved
    this.story.lit.fill(0); this.story.regionId = null; this.story.setup(this, this.map); this.camera.snapTo(this.player.x, this.player.y); this.shade = id === 'island' ? this.map.forest.sample(position.x, position.y) : 0;
    this.interactions.update(this.player); this.audio.setMusic(id === 'island' ? 'explore' : 'mystery');
  }
  /** Go through a doorway to another map. */
  travel(id, position, facing) { return Cutscenes.travel(this, id, position, facing); }
  onQuestAdvance(done, next) {
    if (this.mode === 'loading') return;
    if (next) this.hud.setObjective(next, true); else this.hud.setObjective(null);
  }

  /* ---------- Saving ---------- */
  get inCombat() { return this.enemies.some((e) => !e.dead && e.engaged); }
  get canSave() { return this.mode === 'play' && !this.player.dead && !this.inCombat && !this.dialogue.active; }
  save() { return SaveSystem.save(this); }
  autosave() {
    if (this.player.dead || this.mode === 'title' || (this.hollowfang && this.hollowfang.fighting)) return;
    if (this.save()) { const e = document.getElementById('saving'); e.classList.add('show'); clearTimeout(this.saveTimer); this.saveTimer = setTimeout(() => e.classList.remove('show'), 1500); } else if (!this.warnedSave) { this.warnedSave = true; this.hud.toast('Progress cannot be saved in this browser window.'); }
  }

  /* ---------- Cutscene tools ---------- */
  get playerHasControl() { return this.mode === 'play' && !this.dialogue.active && !this.menus.current && !this.player.dead; }
  beginCutscene({ skippable = false } = {}) { this.mode = 'cutscene'; this.skippable = skippable; this.skipping = false; document.body.classList.add('cinema'); this.hud.clearHints(); }
  endCutscene() { this.mode = 'play'; this.camera.focus = null; this.skippable = this.skipping = false; document.body.classList.remove('cinema'); this.input.pressed.clear(); }
  /** Pause an async function for some seconds of game time. */
  wait(seconds) { return this.tween(seconds, null); }
  /** Call fn(k) each frame with k from 0 to 1, then continue. */
  tween(seconds, fn) { return new Promise((resolve) => this.timers.push({ t: 0, seconds, fn, resolve })); }
  updateTimers(dt) {
    const list = this.timers; if (!list.length) return; this.timers = [];
    for (const t of list) { t.t += dt * (this.skipping ? 30 : 1); const k = t.seconds > 0 ? Math.min(1, t.t / t.seconds) : 1; if (t.fn) t.fn(k); if (k >= 1) t.resolve(); else this.timers.push(t); }
  }

  /* ---------- The frame ---------- */
  update(dt) {
    this.frameDt = dt; const input = this.input; this.time += dt;
    if (input.wasPressed('debug')) this.debug = !this.debug;
    if (this.mode === 'title') { this.renderer.terrain.update(this.camera); if (this.menus.current) this.menus.handleKeys(input); }
    else if (this.menus.current) this.menus.handleKeys(input);
    else this.updateWorld(dt, input);
    this.audio.update(dt, this.mode === 'title' ? Game.TITLE_SOUND : this.story.audioEnvironment(this));
    this.hud.update(dt); this.compass.update(this, dt); this.clock.update(this, dt); if (this.mode === 'play') this.tutorial.update(dt); else this.tutorial.hideCard(true); input.endFrame();
  }
  updateWorld(dt, input) {
    if (input.wasPressed('pause') && !this.player.dead) { this.menus.open('pause'); return; }
    if (this.mode === 'cutscene' && this.skippable && input.wasPressed('confirm') && input.pressed.has('Enter')) this.skipping = true;
    if (this.playerHasControl) {
      if (input.wasPressed('inventory')) { this.audio.play('page'); this.menus.open('inventory'); return; }
      if (input.wasPressed('craft')) { this.audio.play('page'); this.menus.openPack('make'); return; }
      if (input.wasPressed('map')) { this.audio.play('page'); this.menus.open('map'); return; }
      if (input.wasPressed('torch')) this.toggleTorch();
      if (input.wasPressed('journal')) { this.audio.play('page'); this.menus.open('journal'); return; }
      if (input.wasPressed('heal')) this.quickHeal();
      if (input.wasPressed('sneak')) this.player.setSneaking(!this.player.sneaking, this);
      if (input.wasPressed('toss')) PlayerCombat.toss(this.player, this);
    }
    if (this.mode === 'play') this.state.playTime += dt;
    this.updateTimers(dt);
    if (this.dialogue.active) { if (input.wasPressed('confirm')) { this.dialogue.advance(); input.consume('confirm'); } this.dialogue.update(dt); }

    // "Hit stop": the world holds its breath for a few hundredths of a second when a blow lands.
    this.hitStop = Math.max(0, this.hitStop - dt); this.slowTime = Math.max(0, this.slowTime - dt); const step = this.hitStop > 0 ? dt * 0.08 : this.slowTime > 0 ? dt * 0.35 : dt;
    this.player.update(step, input, this);
    for (let i = this.enemies.length - 1; i >= 0; i--) { this.enemies[i].update(step, this); if (this.enemies[i].remove) this.enemies.splice(i, 1); }
    for (let i = this.projectiles.length - 1; i >= 0; i--) { this.projectiles[i].update(step, this); if (this.projectiles[i].remove) this.projectiles.splice(i, 1); }
    this.keepApart(); this.wildlife.update(dt); this.camps.update(dt); this.gathering.update(dt); this.mapSystem.update(dt); this.burnTorch(dt); for (const q of this.popups) q.t += dt; while (this.popups.length && this.popups[0].t > 1) this.popups.shift();
    this.entities.length = 0; this.entities.push(this.player); for (const e of this.enemies) this.entities.push(e); for (const a of this.projectiles) this.entities.push(a); for (const q of People.here(this)) this.entities.push(q); if (this.story.tall.on) this.entities.push(this.story.tall);

    this.findNearest();
    if (this.playerHasControl && input.wasPressed('interact') && this.near && this.player.dodgeTime <= 0 && !(this.hollowfang && this.hollowfang.fighting)) { this.tutorial.pressedE(); if (this.near.node) { if (!this.gathering.work) this.gathering.start(this.near); } else if (this.near.items) this.loot.take(this.near); else this.interact(this.near); }
    this.story.update(dt, this);
    this.particles.update(dt); this.camera.update(dt, this.player, this.map); this.renderer.terrain.update(this.camera);
  }
  /** What pressing E would do: a story object first, then something dropped, then something growing. */
  findNearest() {
    this.interactions.update(this.player); if (this.interactions.nearest) { this.near = this.interactions.nearest; return; }
    this.near = this.loot.nearest(this.player) || this.gathering.nearest(this.player);
  }
  /**
   * A sound that creatures can hear, up to `radius` away. `thing` means it came from an
   * object rather than from you, so whoever hears it goes to look at that spot.
   */
  noise(x, y, radius, info = {}) { if (this.mode !== 'play') return; if (this.map.id === 'island') radius *= this.camps.echo(x, y); for (const e of this.enemies) if (!e.dead && e.hear) { const d = distance(x, y, e.x, e.y); if (d < radius) e.hear(x, y, 1 - d / radius, info, this); } }
  quickHeal() { const inv = this.inventory, p = this.player; if (p.poisonTime > 0 && inv.use('antidote', this)) return; const id = p.maxHealth - p.health > 55 && inv.count('poultice') ? 'poultice' : ['bitterleaf', 'poultice', 'roast', 'berries'].find((i) => inv.count(i)); if (!id) { this.hud.toast('Nothing left to heal with.'); return; } if (inv.use(id, this) && this.map.id === 'island' && inPlace('yard', p.x, p.y, 1.4)) this.state.set('drill-heal'); }
  toggleTorch() { const p = this.player; if (!p.torchLit && !this.inventory.tool('torch')) { this.audio.play('deny'); this.hud.toast(this.inventory.count('torch') ? 'The torch has burned out. New resin would mend it.' : 'You have no torch. Wood, resin and fibre make one.'); return; } p.torchLit = !p.torchLit; this.audio.play(p.torchLit ? 'ignite' : 'click2'); }
  burnTorch(dt) { const p = this.player; if (!p.torchLit || this.mode !== 'play') return; const t = this.inventory.tool('torch'); if (t) this.inventory.wearDown(t, dt, this); if (!t || this.inventory.isBroken(t)) { p.torchLit = false; this.audio.play('click2'); } }
  interact(o) {
    const p = this.player; p.facing = Math.atan2(o.y - p.y, o.x - p.x); p.vx = p.vy = 0; this.input.pressed.clear(); this.story.busy = true;
    Promise.resolve(o.run()).catch((e) => { console.error(`Interaction "${o.id}" failed:`, e); if (this.mode === 'cutscene') this.endCutscene(); this.camera.focus = null; }).then(() => { this.story.busy = false; });
  }
  /** Bodies do not overlap: the player is pushed clear of living and fallen enemies. */
  keepApart() {
    const p = this.player; if (p.dodgeTime > 0) return;
    for (const e of this.enemies) {
      if (e.alpha === 0 || e.perch) continue; const d = e.distanceTo(p.x, p.y), gap = CONFIG.player.radius - (e.dead ? 6 : 2); if (d >= gap) continue;
      const a = Math.atan2(p.y - e.y, p.x - e.x); p.x += Math.cos(a) * Math.min(4, gap - d); p.y += Math.sin(a) * Math.min(4, gap - d); Collision.resolve(p, CONFIG.player.radius, this.map);
    }
  }
}
Game.TITLE_SOUND = { sea: 0.6, wind: 0.5, forest: 0, dread: 0, night: 1, cave: 0 };
