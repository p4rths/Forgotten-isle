'use strict';
/*
 * cutscenes.js — the cinematic moments of Chapter 1.
 *
 * Each one is an `async` function that reads like a script: do this, wait, do
 * that. `await g.wait(2)` pauses the scene for two seconds while the game keeps
 * drawing. `await g.tween(2, k => ...)` runs code every frame with k going 0 -> 1.
 */
const Cutscenes = {
  async opening(g) {
    const p = g.player, cam = g.camera;
    g.beginCutscene({ skippable: true });
    g.renderer.fade = 1; p.lying = 1; p.eyesShut = true; p.facing = -0.5;
    cam.snapTo(p.x + 130, p.y + 120); cam.zoom = cam.targetZoom = 1.5; cam.focus = { x: p.x + 130, y: p.y + 120, rate: 0.5 };
    await g.wait(2.2);
    await g.hud.card('Somewhere. Some time ago.', { small: true, hold: 2.8 });
    await g.wait(0.6);
    cam.focus = { x: p.x, y: p.y - 10, rate: 0.42 };
    await g.tween(4, (k) => { g.renderer.fade = 1 - k; });
    await g.wait(2.2);
    cam.targetZoom = 1; cam.zoomRate = 0.42;
    await g.tween(0.5, (k) => { p.lying = 1 - Math.sin(k * Math.PI) * 0.05; });       // a twitch
    await g.wait(1.3); p.eyesShut = false;
    await g.tween(1.8, (k) => { p.lying = lerp(1, 0.55, smoothstep(0, 1, k)); });       // pushes up, rests
    await g.wait(0.6);
    await g.tween(1.7, (k) => { p.lying = lerp(0.55, 0, smoothstep(0, 1, k)); p.kneel = (1 - k) * 0.5; });
    await g.wait(0.5);
    await g.tween(0.9, (k) => { p.facing = lerp(-0.5, 1.57, smoothstep(0, 1, k)); });   // looks back at the sea
    await g.wait(1.1);
    await g.hud.card('THE AWAKENING', { over: 'CHAPTER 1', hold: 3 });
    cam.targetZoom = 1; cam.zoomRate = 2; p.lying = p.kneel = 0; p.eyesShut = false;
    g.endCutscene();
    g.state.set('opening-done');
    await g.dialogue.say(["There's a spear in my hand. The grip is worn smooth.", "I don't remember making it.", "I don't remember anything."]);
    g.hud.setObjective(g.quests.current, true);
    g.hud.hint('W A S D  move     SHIFT  sprint     E  interact', 8);
    g.autosave();
  },

  async hollowfangIntro(g) {
    const p = g.player, w = g.hollowfang, c = g.map.places.clearing, cam = g.camera;
    g.state.set('met-hollowfang');
    g.beginCutscene({ skippable: false });
    g.audio.setMusic('none');
    w.x = c.x + 10; w.y = c.y - 215; w.facing = Math.PI / 2; w.alpha = 0; w.eyes = 0; w.glow = 0; w.state = 'cutscene'; w.poseHead = -0.7; w.poseRear = 0; w.poseJaw = 0;
    g.hud.setObjective(null);
    await g.wait(0.9);
    cam.focus = { x: w.x, y: w.y + 40, rate: 1.5 }; cam.targetZoom = 1.22; cam.zoomRate = 0.9;
    await g.wait(1.6); g.audio.play('distantGrowl');
    await g.tween(1.1, (k) => { w.eyes = k; w.alpha = k * 0.12; });                    // first, only eyes
    await g.wait(1.5);
    await g.tween(2.2, (k) => { w.alpha = lerp(0.12, 1, k); w.glow = k * 0.9; w.vy = 24; w.vx = 0; w.poseHead = lerp(-0.7, 0.3, k); });
    w.vy = 0; await g.wait(0.9);
    g.audio.play('howl'); g.camera.addShake(6);
    await g.tween(0.5, (k) => { w.poseRear = k; w.poseJaw = k * 0.9; });
    await Promise.all([g.hud.card('THE HOLLOWFANG', { hold: 1.6, small: true }), g.tween(1.7, () => { g.camera.addShake(0.5); })]);
    await g.tween(0.4, (k) => { w.poseRear = 1 - k; w.poseJaw = 0.9 * (1 - k); });
    cam.focus = null; cam.targetZoom = 0.94; cam.zoomRate = 1.4;
    w.homeX = c.x; w.homeY = c.y; w.alpha = 1; w.eyes = 1;
    g.endCutscene();
    g.autosave();                                     // dying restarts from here, without the introduction
    w.setState('stalk');
    g.audio.setMusic('combat');
    g.hud.showBoss(w); g.hud.setObjective(g.quests.current, true);
    g.hud.hint('LEFT CLICK  attack, hold for heavy     RIGHT CLICK  guard     SPACE  dodge     H  heal', 9);
  },

  async inspectHollowfang(g) {
    const w = g.hollowfang, p = g.player, first = !g.state.has('inspected-hollowfang');
    g.beginCutscene({ skippable: false });
    g.camera.focus = { x: w.x, y: w.y - 10, rate: 2.2 }; g.camera.targetZoom = 1.35; g.camera.zoomRate = 1.2; p.kneel = 0.55;
    g.audio.play('relic');
    await g.tween(1.8, (k) => { w.sigil = k; });
    await g.wait(0.6);
    await g.dialogue.say(first ? ['There is a symbol carved into its side. The fur has grown around it for a very long time.', "It's the same as the one on the metal object.", { text: 'Why does this look familiar?', pause: 0.6, speed: 26 }] : ['The symbol is still faintly warm.']);
    if (first) {
      g.journal.discover('hollowfang'); g.hud.journalNote();
      await g.wait(0.4); g.audio.play('roots'); g.camera.addShake(7);
      const r = g.map.places.roots; g.camera.focus = { x: r.x, y: r.y - 20, rate: 2 }; g.camera.targetZoom = 1; p.kneel = 0;
      await g.wait(2);
      g.particles.burst(r.x, r.y, 60, { speed: 170, vz: 90, gravity: 120, life: 1.6, size: 4, color: '74,62,50', z: 30 }); g.particles.burst(r.x, r.y, 24, { speed: 90, vz: 90, life: 2, size: 2, color: '120,205,255', glow: true, z: 30 });
      g.state.set('roots-open'); g.story.applyWorldFlags(g); g.journal.discover('roots');
      await g.wait(1.8);
      g.state.set('inspected-hollowfang');
    }
    p.kneel = 0; g.camera.focus = null; g.camera.targetZoom = 1;
    g.endCutscene();
    g.tween(2.5, (k) => { w.sigil = 1 - k * 0.85; });
    g.autosave();
  },

  async openGate(g) {
    const gate = g.map.places.gate;
    g.beginCutscene({ skippable: false });
    g.camera.focus = { x: gate.x, y: gate.y - 10, rate: 1.8 }; g.camera.targetZoom = 1.16; g.camera.zoomRate = 0.8; g.player.facing = -Math.PI / 2;
    await g.dialogue.say(['No handle. No hinge. The same symbol, taller than I am.', "The metal in my pocket has gone so cold it burns. I hold it up to the stone."]);
    g.audio.play('relic'); await g.tween(2, (k) => { g.story.gateGlow = k; });
    g.audio.play('stone'); await g.tween(2.4, () => { g.camera.addShake(0.55); });
    g.state.set('gate-unsealed'); g.particles.burst(gate.x, gate.y, 46, { speed: 110, vz: 24, life: 1.8, size: 7, grow: 16, color: '140,145,140', alpha: 0.5, kind: 'puff' });
    g.state.flags.add('gate-open');                    // the art changes now; the objective updates below
    await g.tween(1.4, (k) => { g.story.gateGlow = 1 - k; });
    await g.wait(1); g.audio.play('whisper'); await g.wait(1.1);
    await g.dialogue.say([{ speaker: 'A voice, underneath', text: '...back...', speed: 8 }, 'That came from below.']);
    g.journal.discover('gate'); g.hud.journalNote(); g.state.set('heard-voice');
    g.camera.focus = null; g.camera.targetZoom = 1; g.endCutscene();
    g.quests.check(); g.autosave();
  },

  async enterChamber(g) {
    g.beginCutscene({ skippable: false }); g.audio.play('stone');
    await g.tween(1.2, (k) => { g.renderer.fade = k; });
    g.changeMap('chamber', g.maps.chamber.places.entry, -Math.PI / 2);
    await g.wait(0.6); await g.tween(1.6, (k) => { g.renderer.fade = 1 - k; });
    g.endCutscene(); g.autosave();
  },
  async leaveChamber(g) {
    g.beginCutscene({ skippable: false });
    await g.tween(0.9, (k) => { g.renderer.fade = k; });
    const e = g.maps.island.places.gate; g.changeMap('island', { x: e.x, y: e.y + 46 }, Math.PI / 2);
    await g.wait(0.3); await g.tween(1.2, (k) => { g.renderer.fade = 1 - k; });
    g.endCutscene(); g.autosave();
  },

  /** Walk from one map to another through a doorway. */
  async travel(g, id, at, facing) {
    g.beginCutscene({ skippable: false }); g.audio.play('step', { surface: 'stone' });
    await g.tween(0.7, (k) => { g.renderer.fade = k; }); g.changeMap(id, at, facing); await g.wait(0.3);
    await g.tween(1, (k) => { g.renderer.fade = 1 - k; }); g.endCutscene(); g.autosave();
    if (g.map.dark && !g.player.torchLit) g.hud.hint(g.inventory.tool('torch') ? 'T  light your torch' : 'It is too dark to see far. A torch would help.', 6);
  },

  /** The tablet, the voice, the flash, and the figure on the cliff. */
  async ending(g) {
    const t = g.map.places.tablet, r = g.renderer, p = g.player;
    g.autosave(); g.beginCutscene({ skippable: false }); g.audio.setMusic('none');
    p.facing = -Math.PI / 2; g.camera.focus = { x: t.x, y: t.y - 30, rate: 1.1 }; g.camera.targetZoom = 1.55; g.camera.zoomRate = 0.55;
    await g.dialogue.say(['My hand is already on the stone.'], { cinematic: true });
    g.audio.play('relic'); await g.tween(2.4, (k) => { g.story.tabletGlow = k; });
    g.audio.play('rise'); await g.tween(3, (k) => { g.story.ringGlow = k; r.fade = k * 0.58; g.camera.addShake(k * 0.45); });
    g.audio.voice(1);
    await g.dialogue.say([{ speaker: 'A voice from the stone', text: 'You came back.', speed: 7 }], { cinematic: true });
    g.state.set('tablet-awake');
    await g.wait(0.2); g.audio.play('flash'); r.fade = 0; r.white = 1; r.vista = (c, w, h) => Vistas.flash(c, w, h, g.time);
    await g.tween(0.22, (k) => { r.white = 1 - k; }); await g.wait(0.55); r.white = 1; r.vista = null;
    await g.tween(0.1, (k) => { r.white = 1 - k; }); r.white = 0.9; r.vista = (c, w, h) => Vistas.flash(c, w, h, g.time + 4);
    await g.tween(0.5, (k) => { r.white = 0.9 * (1 - k); }); await g.wait(0.5);
    r.fade = 1; r.white = 0; r.vista = null; g.silence = true;
    await g.wait(2.6);
    g.audio.play('chapter'); await g.hud.card('CHAPTER 1 COMPLETE', { hold: 3.4 });
    await g.wait(0.7); await g.hud.card('FIND OUT WHO YOU ARE.', { hold: 3.2 });
    await g.wait(0.8);
    let figure = 1; g.silence = false; g.story.forceWind = 1; r.vista = (c, w, h) => Vistas.cliff(c, w, h, g.time, figure);
    await g.tween(3, (k) => { r.fade = 1 - k; }); await g.wait(3.6);
    g.audio.play('whisper'); await g.tween(1.5, (k) => { figure = 1 - k; });
    await g.wait(2.4); await g.tween(2.4, (k) => { r.fade = k; });
    r.vista = null; g.story.forceWind = 0; g.story.tabletGlow = 0.3; g.story.ringGlow = 0.25; g.journal.discover('voice');
    g.state.set('chapter-1-complete');
    // Save somewhere sensible for anyone who wants to keep exploring.
    const e = g.maps.island.places.gate; g.changeMap('island', { x: e.x, y: e.y + 60 }, Math.PI / 2); g.camera.focus = null; g.camera.zoom = g.camera.targetZoom = 1;
    g.save(); g.endCutscene(); g.menus.open('ending');
  }
};
