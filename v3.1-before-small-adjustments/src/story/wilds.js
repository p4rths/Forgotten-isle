'use strict';
/*
 * wilds.js (story) — what there is to find in version 2's places.
 * chapter1.js calls `setup` when the island loads, and `cave` for the two caves.
 */
const WildsStory = {
  setup(g, map, look) {
    const I = g.interactions, P = map.places, s = g.story, has = (f) => g.state.has(f);
    const doc = (id, place, name, flag, o = {}) => I.add({ id, label: o.label || 'Read', x: place.x, y: place.y, reach: o.reach || 56, when: o.when, fresh: () => !has(flag), run: async () => { if (o.before && !has(flag)) await g.dialogue.say(o.before); await s.readDocument(g, name, has(flag)); if (g.state.set(flag)) { if (o.reward) o.reward(); g.autosave(); } } });
    const crab = (id, x, y) => { if (!has('defeated-' + id)) { const q = Wildlands.free(map, x, y, 26); g.enemies.push(new Shalecrab(id, q.x, q.y)); } };

    // --- Harrow's Rest ---
    doc('harrowtable', { x: P.harrowTable.x, y: P.harrowTable.y + 8 }, 'harrow', 'read-harrow', { before: ['A ledger, wrapped in oilcloth and left under a stone. Someone wanted it to last.'] });
    look('doorpost', { x: P.harrowHouse.x, y: P.harrowHouse.y + 10 }, ['The door is barred from the inside. Nobody answers.', 'On the doorpost there are cuts, the kind you make to measure a child. Names beside them. Ilse. Tam. Little Harrow.', 'The highest mark has no name. Somebody has scraped it out.', 'I stand against it. The cut is exactly level with the top of my head.'], { reach: 60, label: 'Look at the door' });
    look('well', { x: P.well.x, y: P.well.y + 20 }, ['The rope is new. Everything else here is forty years old.', 'I let a stone fall. I count to nine before I hear it, and then I hear it again.'], { reach: 56, label: 'Look into the well' });
    look('housea', { x: P.houseRuinA.x, y: P.houseRuinA.y + 12 }, ['Five bowls on a table, five spoons beside them. The soup has been dust for a long time.', 'There is twine on the shelf, and a jar of berries in syrup.'], { reach: 64, label: 'Search the house', reward: () => { s.give(g, 'fibre', 5); s.give(g, 'berries', 6); } });

    // --- The falls ---
    I.add({ id: 'fallscave', label: 'Go behind the falls', x: P.fallsCave.x, y: P.fallsCave.y, reach: 56, fresh: () => !has('visited-fallscave'), run: () => g.travel('fallscave', g.maps.fallscave.places.entry, -Math.PI / 2) });

    // --- The fen ---
    look('fenhut', { x: P.hutDoor.x, y: P.hutDoor.y + 8 }, ['There is smoke from the chimney, and a light under the door. I knock.', 'The light goes out.', 'On the step, two clay jars and a scrap of slate: "For the marsh cough. Do not come back after dark. I mean it kindly."'], { reach: 60, label: 'Knock', reward: () => s.give(g, 'antidote', 2), again: ['Nobody answers. I can hear somebody not answering.'] });
    I.add({ id: 'lakemouth', label: 'Go down', x: P.lakeDoor.x, y: P.lakeDoor.y + 12, reach: 56, fresh: () => !has('saw-lakemouth'), run: async () => {
      if (g.state.set('saw-lakemouth')) { g.journal.discover('lakemouth'); g.hud.journalNote(); await g.dialogue.say(['The steps go down into cold air. Somebody has tied a rope along the wall, at the height of a hand.', has('made-torch') ? 'My torch will see me down.' : 'It is very dark. A torch would help.']); }
      const a = await g.dialogue.ask('Go down?', [{ label: 'Go down', value: 1 }, { label: 'Not yet', value: 0 }]); if (a) await g.travel('lake', g.maps.lake.places.entry, -Math.PI / 2);
    } });

    // --- Widow's Cove ---
    I.add({ id: 'covedoor', label: 'Go inside', x: P.coveDoor.x, y: P.coveDoor.y, reach: 54, run: () => g.travel('lake', g.maps.lake.places.seaward, Math.PI) });
    I.add({ id: 'hull', label: 'Look at the hull', x: P.hull.x - 40, y: P.hull.y + 22, reach: 96, fresh: () => !has('saw-hull') || (has('read-captain') && !has('dug-patience')), run: async () => {
      if (g.state.set('saw-hull')) { g.journal.discover('hull'); g.hud.journalNote(); await g.dialogue.say(['A ship, sunk to her rails in the sand. The name is still on the stern board: PATIENCE.', 'Her ribs stand up like the ribs of anything else.']); if (!has('read-captain')) return; }
      if (has('dug-patience')) return g.dialogue.say(['The hole under the third rib has already begun to fill.']);
      if (!has('read-captain')) return g.dialogue.say(['I could dig, but she is sixty feet long. I would need to know where.']);
      const a = await g.dialogue.ask('Where should I dig?', [1, 2, 3, 4].map((n) => ({ label: ['Under the first rib', 'Under the second rib', 'Under the third rib', 'Under the fourth rib'][n - 1], value: n })));
      g.audio.play('rustle'); if (a !== 3) return g.dialogue.say(['Wet sand, and then wetter sand.']);
      await g.dialogue.say(['Half an arm down, my fingers find a strap. It is a seaman\u2019s chest, small and very heavy.', 'Grey metal, cut into bars. And one thing wrapped in cloth, still faintly warm.']); s.give(g, 'oldmetal', 4); s.give(g, 'skyglass', 1); g.state.set('dug-patience'); g.autosave();
    } });
    crab('crab-4', P.cove.x + 120, P.cove.y + 40); crab('crab-5', P.cove.x - 110, P.cove.y + 70); crab('crab-6', P.cove.x + 60, P.cove.y - 60);

    // --- The heights ---
    I.add({ id: 'rockfall', label: 'Clear the rocks', x: P.rockfall.x, y: P.rockfall.y + 36, reach: 100, when: () => !has('rockfall-open'), fresh: () => true, run: async () => {
      const tool = g.inventory.tool('pickaxe'); g.state.set('saw-rockfall');
      if (!tool) return g.dialogue.say(['The slope has come down across the path. The stones are too big to lift, but they are only shale.', 'A pickaxe would go through this in a minute. A workbench is the place to make one.']);
      g.beginCutscene({}); for (let i = 0; i < 5; i++) { g.audio.play('mine'); g.camera.addShake(3 + i); g.particles.burst(P.rockfall.x + (i - 2) * 40, P.rockfall.y + 10, 12, { speed: 110, vz: 90, gravity: 260, life: 0.8, size: 3, color: '140,142,140', z: 14 }); await g.wait(0.45); }
      g.audio.play('stone'); g.particles.burst(P.rockfall.x, P.rockfall.y + 10, 50, { speed: 150, vz: 40, life: 1.5, size: 7, grow: 18, color: '140,140,134', alpha: 0.5, kind: 'puff' }); g.state.set('rockfall-open'); s.applyWorldFlags(g); g.inventory.wearDown(tool, 12, g); await g.wait(0.8); g.endCutscene(); g.autosave();
    } });
    doc('survey', { x: P.stationDoor.x + 36, y: P.stationDoor.y + 12 }, 'survey', 'read-survey', { label: 'Go inside', reach: 62, before: ['Four bunks. Four cups. A wall of drawers, all labelled, all empty.', 'The log is open on the desk, under a layer of dust as thick as felt.'], reward: () => { s.give(g, 'ironstone', 3); s.give(g, 'resin', 2); } });
    look('mast', { x: P.stationDoor.x + 108, y: P.stationDoor.y + 26 }, ['A wind mast. The cups are turning, although there is no wind.', 'They are turning the wrong way.'], { reach: 46, label: 'Look at the mast' });
    look('nest', { x: P.nest.x, y: P.nest.y + 34 }, ['A nest, woven from whole branches. Two eggs, each the size of my head. They are warm.', 'Between them there is a flat tin with a station number painted on the lid. Birds like things that shine.', 'Inside is a photograph.'], { reach: 84, label: 'Look in the nest', again: ['The eggs are still warm. I should not be here when their mother is.'], reward: () => { s.give(g, 'photograph', 1); s.give(g, 'feather', 4); g.state.set('saw-photograph'); g.dialogue.say(['Four people, squinting into the sun. Three of them are smiling.', 'Someone has cut the face out of the fourth, very neatly.', 'The fourth is wearing a red scarf.']).then(() => g.autosave()); } });
    look('shrine', { x: P.shrine.x, y: P.shrine.y + 8 }, ['Three bowls, set into the stone. Two of them hold rainwater.', 'The third is dry. The dust in it has been stirred by a finger, and not long ago.', 'It is a drawing. It is the symbol.'], { reach: 70, label: 'Look at the shrine', reward: () => s.give(g, 'oldmetal', 1) });
    // The second way to the ruins. Whoever has read the keepers' stone can answer the roots' question, and need never fight the Hollowfang.
    I.add({ id: 'causeway', label: 'Touch the roots', x: P.causeway.x, get y() { return clamp(g.player.y, P.causeway.y - 190, P.causeway.y + 190); }, reach: 62, when: () => !has('roots-open') && !has('causeway-open'), fresh: () => has('read-keepers') && has('took-relic'), run: () => this.causeway(g) });
  },

  cave(g, map, look) {
    const I = g.interactions, P = map.places, s = g.story, has = (f) => g.state.has(f);
    if (map.id === 'fallscave') {
      I.add({ id: 'out', label: 'Leave', x: P.exit.x, y: P.exit.y - 20, reach: 48, run: () => { const c = g.maps.island.places.fallsCave; return g.travel('island', { x: c.x, y: c.y + 26 }, Math.PI / 2); } });
      look('hermitfire', { x: P.hermitFire.x, y: P.hermitFire.y + 4 }, ['A fire, burning low. A blanket, folded. One cup, still half full, still hot.', 'Whoever lives here heard me coming, and left by a way I cannot see.', 'There is a second cup beside it. It has been set out for someone.'], { reach: 60, label: 'Look around', again: ['The fire is burning. I could cook here.'] });
      look('carving', { x: P.carving.x, y: P.carving.y + 12 }, ['Three figures, cut into the wall. The same alphabet. I read it aloud before I mean to.', '"The first keeper greeted the sun each morning as it rose."', '"The second never took her eyes from the falling water."', '"The third turned her back on the sunrise, and would not say why."'], { reach: 66, label: 'Read the carving', again: ['The first greeted the rising sun. The second watched the falling water. The third turned her back on the sunrise.', 'The falls are the way I came in. South.'] });
      // Three stones, each turned a quarter at a time. 0 east, 1 south, 2 west, 3 north.
      this.faces = has('dials-solved') ? [0, 1, 2] : this.faces || [3, 3, 3]; const names = ['east', 'south', 'west', 'north'], answer = [0, 1, 2];
      P.dials.forEach((d, i) => I.add({ id: 'dial-' + i, label: 'Turn the face', x: d.x, y: d.y + 8, reach: 46, fresh: () => !has('dials-solved'), run: async () => {
        g.state.set('saw-dials'); if (has('dials-solved')) return g.dialogue.say(['It will not turn any more.']);
        this.faces[i] = (this.faces[i] + 1) % 4; g.audio.play('dial'); g.camera.addShake(1.5); g.hud.toast(`The ${['first', 'second', 'third'][i]} face looks ${names[this.faces[i]]}.`);
        if (!this.faces.every((f, k) => f === answer[k])) return;
        g.beginCutscene({}); g.camera.focus = { x: P.vaultDoor.x, y: P.vaultDoor.y, rate: 2 }; await g.wait(0.9); g.audio.play('roots'); g.camera.addShake(6); await g.wait(1.4); g.particles.burst(P.vaultDoor.x, P.vaultDoor.y + 14, 40, { speed: 120, vz: 80, gravity: 130, life: 1.4, size: 3.5, color: '74,62,50', z: 20 }); g.state.set('dials-solved'); s.applyWorldFlags(g); await g.wait(1); g.camera.focus = null; g.endCutscene(); g.autosave();
      } }));
      I.add({ id: 'vault', label: 'Read the stone', x: P.vault.x, y: P.vault.y + 8, reach: 60, when: () => has('dials-solved'), fresh: () => !has('read-keepers'), run: async () => { await s.readDocument(g, 'keepers', has('read-keepers')); if (g.state.set('read-keepers')) { g.state.set('learned-keepers'); s.give(g, 'oldmetal', 2); g.hud.toast('You can now work keeper metal', 'insight'); g.autosave(); } } });
    } else if (map.id === 'lake') {
      I.add({ id: 'out', label: 'Climb out', x: P.exit.x, y: P.exit.y - 24, reach: 50, run: () => { const c = g.maps.island.places.lakeDoor; return g.travel('island', { x: c.x, y: c.y + 34 }, Math.PI / 2); } });
      I.add({ id: 'seaward', label: 'Follow the sea air', x: P.seaDoor.x, y: P.seaDoor.y, reach: 60, run: () => { const c = g.maps.island.places.coveDoor; return g.travel('island', { x: c.x, y: c.y + 30 }, Math.PI / 2); } });
      I.add({ id: 'bones', label: 'Look at the bones', x: P.bones.x, y: P.bones.y + 8, reach: 52, fresh: () => !has('read-captain'), run: async () => { if (!has('read-captain')) await g.dialogue.say(['Someone sat down here and did not get up. The coat has brass buttons. There is a letter in the pocket.']); await s.readDocument(g, 'captain', has('read-captain')); if (g.state.set('read-captain')) g.autosave(); } });
      I.add({ id: 'recorder', label: 'Play the recording', x: P.isle.x + 30, y: P.isle.y + 8, reach: 54, fresh: () => !has('heard-tape'), run: async () => {
        g.audio.play('click2'); g.audio.play('tape'); await g.dialogue.say(has('heard-tape') ? ['The tape has reached its end. It turns, and turns.'] : [{ speaker: 'A recording', text: 'Is it going? All right.', speed: 30 }, { speaker: 'A recording', text: 'Day one hundred and six. The others want to go home. I have told them the boat is not safe.', speed: 32 }, { speaker: 'A recording', text: 'That is not true. I looked at it this morning. The boat is perfectly safe.', speed: 32 }, { speaker: 'A recording', text: 'I am recording this so that there is one honest copy. If I come back, and I do not know you... if I ask you to let me out...', speed: 30 }, { speaker: 'A recording', text: 'Don\u2019t.', speed: 10, pause: 0.8 }, { text: 'It is my voice.', pause: 1, speed: 20 }]);
        if (g.state.set('heard-tape')) { g.journal.addDocument('tape'); g.hud.journalNote(); g.autosave(); }
      } });
      for (const [i, x, y] of [[7, 1330, 1060], [8, 1700, 1330], [9, 620, 900]]) if (!has('defeated-crab-' + i)) { const q = Wildlands.free(map, x, y, 26); g.enemies.push(new Shalecrab('crab-' + i, q.x, q.y)); }
    }
  },

  async causeway(g) {
    const has = (f) => g.state.has(f), c = g.map.places.causeway;
    if (!has('took-relic')) return g.dialogue.say(['The same roots as in the northern pass. They go down into the rock on both sides.', 'Something does not want the ruins reached from here either.']);
    await g.dialogue.say(['The same roots as in the northern pass. When I come close, the metal in my pocket goes cold.', 'The roots creak. It sounds almost like a word.', { speaker: 'The roots', text: '...who comes back?', speed: 10 }]);
    if (!has('read-keepers')) { g.state.set('heard-causeway'); return g.dialogue.say(['I do not know what it wants me to say. Somebody on this island must have written it down.']); }
    const a = await g.dialogue.ask('Who comes back?', [{ label: '"Nobody. I am only passing."', value: 'no' }, { label: '"The one who remembers."', value: 'yes' }, { label: '"A keeper."', value: 'keeper' }, { label: 'Say nothing', value: 'quiet' }]);
    if (a === 'quiet') return;
    if (a !== 'yes') { g.audio.play('roots'); g.camera.addShake(3); return g.dialogue.say(a === 'keeper' ? ['The roots tighten.', '"We were three, and one to remember us." The one who remembers may not keep.'] : ['The roots tighten, and the cold goes out of the metal.']); }
    g.beginCutscene({}); g.camera.focus = { x: c.x, y: c.y, rate: 2 }; g.audio.play('relic'); await g.wait(0.8); g.audio.play('roots'); g.camera.addShake(6);
    g.particles.burst(c.x, c.y, 50, { speed: 160, vz: 90, gravity: 120, life: 1.6, size: 4, color: '74,62,50', z: 30 }); g.particles.burst(c.x, c.y, 20, { speed: 80, vz: 90, life: 2, size: 2, color: '120,205,255', glow: true, z: 30 });
    g.state.set('causeway-open'); this.reapply(g); await g.wait(1.4); g.camera.focus = null; g.endCutscene();
    await g.dialogue.say(['They pull back into the rock, slowly, like something that has been holding its breath.', 'The beast in the forest guards one road. Nobody told it about this one.']); g.journal.discover('causeway'); g.hud.journalNote(); g.autosave();
  },
  reapply(g) { g.story.applyWorldFlags(g); },

  /** The way each stone face is looking, and other things drawn over a cave. */
  drawCave(ctx, t) {
    const map = game.map, P = map.places;
    if (map.id === 'fallscave') P.dials.forEach((d, i) => { const a = this.faces[i] * Math.PI / 2, fx = Math.cos(a), fy = Math.sin(a), solved = game.state.has('dials-solved'); if (fy > -0.5) { const cx = d.x + fx * 10, cy = d.y - 34, w = fy > 0.5 ? 9 : 5; ctx.fillStyle = '#5b6768'; ctx.beginPath(); ctx.ellipse(cx, cy, w, 13, 0, 0, TAU); ctx.fill(); ctx.fillStyle = solved ? '#9be0ff' : '#12181b'; if (fy > 0.5) { for (const s of [-3.4, 3.4]) { ctx.beginPath(); ctx.arc(cx + s, cy - 3, 1.7, 0, TAU); ctx.fill(); } ctx.fillRect(cx - 3, cy + 5, 6, 1.3); } else { ctx.beginPath(); ctx.arc(cx + fx * 1.5, cy - 3, 1.7, 0, TAU); ctx.fill(); ctx.fillRect(cx + fx - 1, cy + 5, 3, 1.3); } } const n = 'ESWN'[this.faces[i]]; ctx.font = '600 8px "Avenir Next", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(190,220,228,0.75)'; ctx.fillText(n, d.x, d.y - 62); });
  }
};
