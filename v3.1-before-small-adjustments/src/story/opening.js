'use strict';
/*
 * opening.js — how the game begins.
 *
 *   memories()  darkness, a storm, the beach, waking up         (a scene; can be skipped)
 *   awake()     you can walk, unsteadily. Something lies by the boat.
 *   watched()   the first thing you see on the island           (a scene; can be skipped)
 *
 * Skipping either scene ends the whole opening. `settle` then makes sure that you have
 * the spear, the bow and the journal page, exactly as if you had watched all of it.
 */
const Opening = {
  GEAR: { arrow: 10, stone: 3 },

  async begin(g) {
    const skipped = await this.memories(g); if (skipped) { this.settle(g); return; }
    this.awake(g);
  },

  /* ---------- 1 to 4: black, memory, beach, waking ---------- */
  memories(g) {
    const p = g.player, P = g.map.places, boat = P.boat, map = g.map, shore = (x, up) => [x, map.shoreY(x) - up];
    p.lying = 1; p.eyesShut = true; p.facing = -0.5; g.renderer.fade = 1; g.audio.setMusic('none');
    const storm = { sea: 0.75, wind: 1, rain: 0.9, forest: 0, dread: 0.5, night: 0, cave: 0 }, deep = { sea: 0.3, wind: 0.7, rain: 0.35, forest: 0, dread: 0.4, night: 0, cave: 0 };
    return g.cinema.play([
      // Nothing to see. Only sound.
      { air: deep }, { look: shore(2350, 40), zoom: 1.15 }, { wait: 3.6 },
      { sound: 'thunder', with: { far: true } }, { wait: 2.6 }, { sound: 'metal' }, { wait: 2.4 },
      { voice: 'we should not have opened', silent: true, distort: 1, volume: 0.6, pitch: 84, hold: 2.4 },
      { sound: 'thunder', with: { far: true } }, { wait: 1.2 },
      { voice: 'Did you find it?', distort: 0.55, pitch: 112, hold: 1.7 }, { wait: 0.9 }, { sound: 'metal' }, { wait: 0.4 },
      { voice: 'He\u2019s still alive.', distort: 0.6, pitch: 78, hold: 1.8 }, { wait: 0.8 },
      { voice: 'That wasn\u2019t supposed to happen.', distort: 0.75, pitch: 132, hold: 2.2 }, { wait: 0.3 },
      { hush: true }, { wait: 2.4 },
      { card: 'Somewhere. Some time ago.', small: true, hold: 2.4 }, { wait: 0.5 }, { hush: false },

      // Pieces of a memory, out of order.
      { air: storm }, { vista: 'storm', with: { zoom: (t) => 1 + t * 0.016, bolt: (t) => Math.max(0, 1 - Math.abs(t - 3.1) * 5) + Math.max(0, 1 - Math.abs(t - 3.45) * 8) * 0.7 } }, { sound: 'splash' },
      { fade: 0, over: 1.8 }, { wait: 1.2 }, { sound: 'thunder' }, { wait: 4.4 },
      { fade: 1, over: 0.25 }, { wait: 0.5 },
      { vista: 'storm', with: { zoom: (t) => 2.5 + t * 0.07, glow: (t) => smoothstep(0.4, 2.6, t) } }, { sound: 'relic' }, { fade: 0, over: 0.5 }, { wait: 3.2 }, { fade: 1, over: 0.2 }, { wait: 0.35 },
      { vista: 'hand', with: { glow: (t) => smoothstep(0.6, 3.4, t) } }, { sound: 'rise' }, { fade: 0, over: 0.6 }, { wait: 4 },
      { sound: 'flash' }, { voice: 'let go of it', silent: true, distort: 0.8, volume: 1.5, pitch: 150, hold: 0.05 }, { flash: 1, over: 0.7 }, { fade: 1, over: 0.05 }, { wait: 0.35 },
      { sound: 'thunder' }, { vista: 'stranger', with: { seen: (t) => (t < 0.18 || (t > 0.4 && t < 1.5) ? 1 : 0.12) } }, { fade: 0, over: 0.05 }, { wait: 1.6 }, { flash: 0.9, over: 0.12 },
      { fade: 1, over: 0 }, { vista: null }, { hush: true }, { wait: 2.6 },

      // The beach.
      { hush: false }, { air: null }, { together: [[{ fade: 0, over: 5 }], [{ wait: 2.5 }, { pan: [p.x - 70, p.y + 50], zoom: 1.15, over: 15 }], [{ wait: 6 }, { sound: 'gull' }]] },
      { pan: [boat.x + 60, boat.y - 20], zoom: 1.3, over: 5 }, { wait: 1.6 },
      { fade: 1, over: 0.9 }, { vista: 'coast', with: { k: (t) => smoothstep(0, 13.5, t) } }, { fade: 0, over: 1.4 }, { wait: 10.6 }, { fade: 1, over: 1.2 }, { vista: null },

      // Waking.
      { look: [p.x, p.y - 8], zoom: 1.95 }, { fade: 0, over: 2 }, { wait: 2 }, { sound: 'cough' }, { pose: { lying: 0.93 }, over: 0.35 }, { pose: { lying: 1 }, over: 0.4 }, { wait: 0.9 }, { run: () => { p.eyesShut = false; } }, { wait: 0.9 },
      { sound: 'rustle' }, { pose: { lying: 0.62 }, over: 1.5 }, { wait: 0.5 }, { sound: 'cough' }, { pose: { lying: 0.86 }, over: 0.5 }, { wait: 1.6 },
      { together: [[{ pose: { lying: 0.5 }, over: 1.5 }, { wait: 0.4 }, { pose: { lying: 0, kneel: 1 }, over: 1.5 }], [{ wait: 1 }, { pan: [p.x, p.y - 16], zoom: 1.5, over: 3 }]] },
      { caption: 'My coat is torn. The salt in it has dried. I have been here a while.', hold: 3.2 }, { wait: 0.4 },
      { pose: { kneel: 0.1, facing: 0.5 }, over: 1.4 }, { wait: 0.5 },
      { together: [[{ pan: [P.relic.x - 20, P.relic.y - 20], zoom: 1.55, over: 2.4 }], [{ caption: 'Something is shining at the waterline.', hold: 2 }]] },
      { pose: { facing: Math.PI }, over: 0.6 },
      { together: [[{ pan: [boat.x + 70, boat.y + 6], zoom: 1.6, over: 2.6 }], [{ wait: 0.6 }, { caption: 'A boat, broken in half. And beside it a spear and a bow, laid down straight.', hold: 3 }]] }, { wait: 0.4 },
      { together: [[{ pan: [P.prints.x, P.prints.y + 10], zoom: 1.5, over: 2.6 }], [{ wait: 0.6 }, { caption: 'Tracks. Going away from me.', hold: 2 }]] }, { wait: 0.3 },
      { together: [[{ pan: [p.x, p.y - 18], zoom: 1, over: 2 }], [{ pose: { kneel: 0, facing: Math.PI * 0.9 }, over: 1.4 }]] }, { wait: 0.4 }
    ], { name: 'memories' });
  },

  /* ---------- You can move ---------- */
  awake(g) {
    const p = g.player; p.lying = p.kneel = 0; p.eyesShut = false; p.unsteady = 1; g.state.set('opening-woke'); g.audio.setMusic('explore');
    g.hud.setObjective(g.quests.current, true); g.autosave();
  },
  /** Called every frame on the island until the opening is over. */
  update(dt, g) {
    const s = g.state, p = g.player; if (s.has('opening-done') || !s.has('opening-woke') || g.mode !== 'play' || g.dialogue.active || g.menus.current) return;
    const P = g.map.places; this.since = s.has('took-startgear') ? (this.since || 0) + dt : 0;
    // After the gear, or if you simply walk off without it.
    if (this.since > 1.4 || (!s.has('took-startgear') && (distance(p.x, p.y, P.wake.x, P.wake.y) > 560 || p.y < P.prints.y + 40))) { this.since = 0; this.watched(g); }
  },

  /** Hand over whatever is lying by the boat. An older save that already has a spear only gets what it lacks. */
  takeGear(g) {
    const inv = g.inventory, got = []; if (!g.state.set('took-startgear')) return got;
    if (!inv.gear.some((q) => EQUIPMENT[q.id].slot === 'weapon')) { inv.add('spear', 1, true); got.push(ITEMS.spear.name); }
    if (!inv.gear.some((q) => EQUIPMENT[q.id].slot === 'bow')) { inv.add('bowRough', 1, true); got.push(ITEMS.bowRough.name); }
    for (const id in this.GEAR) { const n = inv.add(id, this.GEAR[id]); if (n) got.push(`${ITEMS[id].name} ×${n}`); }
    return got;
  },

  /* ---------- 5 and 6: you are not alone ---------- */
  async watched(g) {
    const p = g.player, gap = this.gapNear(g), far = { sea: 0.12, wind: 0.06, forest: 0, dread: 0.5, night: 0, cave: 0 }, tall = g.story.tall;
    p.vx = p.vy = 0;
    const skipped = await g.cinema.play([
      { air: far }, { music: 'none' }, { sound: 'branch', with: { pan: 0.3 } }, { wait: 0.7 }, { run: () => { p.facing = Math.atan2(gap.y - p.y, gap.x - p.x); } }, { wait: 0.5 },
      { run: () => tall.appear(gap.x - 200, gap.y, 40) },
      { together: [[{ pan: [gap.x - 30, gap.y + 60], zoom: 1.25, over: 3.4 }], [{ fade: 0.34, over: 3 }]] }, { sound: 'heavyStep', with: { loud: 0.4 } }, { wait: 1.2 },
      { run: () => tall.stopAndLook(p) }, { wait: 1.2 }, { sound: 'hollow' }, { pan: [gap.x, gap.y - 10], zoom: 1.5, over: 3.6, ease: false },
      { run: () => tall.vanish() }, { sound: 'rustle' }, { wait: 1.6 }, { sound: 'birds' }, { wait: 1.2 },
      { vista: 'stranger', with: { seen: 1 } }, { sound: 'metal' }, { flash: 0.5, over: 0.25 }, { vista: null }, { fade: 0, over: 0.4 },
      { pan: [p.x, p.y - 18], zoom: 1.35, over: 1.4 }, { voice: 'Don\u2019t let it find you.', distort: 0.5, pitch: 104, hold: 2.3 }, { wait: 0.6 }, { air: null },
      { together: [[{ pan: [p.x, p.y - 18], zoom: 1, over: 3 }], [{ card: 'THE AWAKENING', over: 'CHAPTER 1', hold: 2.8 }]] }
    ], { name: 'watched' });
    tall.hide(); this.settle(g, skipped);
  },
  /** An open spot in the trees, inland of the player. */
  gapNear(g) {
    const p = g.player, m = g.map; let best = { x: p.x, y: p.y - 430 }, bestS = -1e9;
    for (let dx = -360; dx <= 360; dx += 60) for (let up = 330; up <= 620; up += 40) { const x = p.x + dx, y = p.y - up, f = m.forest.sample(x, y); if (m.clearance(x, y) < 80 || m.clearance(x - 180, y) < 60) continue; const s = 100 - Math.abs(f - 0.72) * 140 - Math.abs(dx) * 0.1 - up * 0.08; if (s > bestS) { bestS = s; best = { x, y }; } }
    return best;
  },

  /** What must be true when the opening is over, however it ended. */
  settle(g) {
    const p = g.player; p.lying = p.kneel = 0; p.eyesShut = false; p.unsteady = 0; g.camera.focus = null; g.camera.targetZoom = g.camera.zoom = 1; g.state.set('opening-woke');
    if (!g.state.has('took-startgear') && !g.state.has('opening-done')) { const got = this.takeGear(g); if (got.length) g.hud.toast(got.join(', ')); }
    if (g.journal.addDocument('memory')) g.hud.journalNote();
    g.audio.setMusic('explore'); g.state.set('opening-done'); g.hud.setObjective(g.quests.current, true); g.autosave();
    this.goals(g);
  },
  /** The two things the player is here to do, said once, in their own words, without stopping play. */
  async goals(g) {
    if (!g.state.set('goals-shown')) return;
    await g.wait(1.6); if (g.mode !== 'play') return;
    await g.hud.caption('The boat is finished, and nobody knows I am here.', { hold: 2.6 });
    await g.hud.caption('I need a way off this island. And I need to remember who I am.', { hold: 3 });
    Purpose.show(g);
  }
};
