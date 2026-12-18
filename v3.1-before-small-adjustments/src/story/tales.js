'use strict';
/*
 * tales.js — the optional stories added by the story overhaul, and the people in them.
 *
 *   Pike and the Pale Hart        the lodge on the west coast, and the Ribs
 *   Nan Tull and her eel traps    the fen hut, and the Reed Ring
 *   The Eleven Lanterns           the Lantern Tree
 *   The Locked Observatory        Oda, on the heights
 *   The second cup                Maren, behind the falls
 *   The peddler                   Bram, met on the road
 *
 * Everything is remembered in story flags (GameState), so saves need nothing new and
 * every choice can be read later: by other characters, by the epilogue, by the tests.
 * chapter1.js calls `setup` (island) or `cave` (other maps) when a map loads, and
 * `update` every frame.
 */
const ELEVEN = ['Bede', 'Agna', 'Ilse', 'Tam', 'Wenna', 'Corin', 'Lark', 'Hollis', 'Marit', 'Edda', 'Joss'];

const Tales = {
  /* ---------- What the player knows ---------- */
  /** Names of the eleven that the player has a way of knowing. */
  knownNames(st) {
    if (st.has('read-eleven')) return ELEVEN.slice();
    const out = []; if (st.has('saw-doorpost')) out.push('Ilse', 'Tam'); if (st.has('hart-name') && !out.includes('Ilse')) out.push('Ilse'); return out;
  },
  /** How many of the eleven lanterns are lit. One per name spoken, or all eleven at once. */
  lanternsLit(st) { return st.has('lanterns-named') ? 11 : st.has('lanterns-lit') ? Math.min(11, Math.max(1, st.count('lantern-name-'))) : 0; },
  /** Bram's pack, if he dropped it, is wherever he was attacked. */
  packAt(st) { for (const f of st.flags) { const m = /^bram-at-(\d+)-(\d+)$/.exec(f); if (m) return { x: +m[1], y: +m[2] }; } return null; },

  /* ---------- Setting the stage ---------- */
  setup(g, map, look) {
    const I = g.interactions, P = map.places, has = (f) => g.state.has(f); People.reset(); this.scene = null;
    look('lanterntree', P.lanternFoot, () => ['A tree older than the ruins. Its roots go down into the rock like fingers into dough.', 'Somebody has hung lanterns from the lowest limbs. Eleven of them, and one empty hook.', 'Each lantern has a wooden tag tied to it. The names have been scratched off every one.'], { reach: 80, label: 'Look up at the tree', again: () => [`${this.lanternsLit(g.state)} of the eleven lanterns are lit. The twelfth hook is empty.`] });
    look('skull', P.skull, ['Something enormous lay down here and never got up. Moss has grown into the joints of its bones.', 'There is a symbol cut between its eyes. The bone has grown round the cut: it was carved while this thing was alive.', 'The keepers did not only keep one beast.'], { reach: 90, label: 'Look at the skull' });
    look('lodge', { x: P.lodgeDoor.x + 70, y: P.lodgeDoor.y + 4 }, ['Antlers over the door. Tally marks cut into the logs: seventeen of them, then a gap, as if the counting stopped being fun.', 'Somebody has written PIKE above the tallies, in case anyone wondered.'], { reach: 60, label: 'Look at the lodge' });

    // --- Pike, and the Pale Hart ---
    const pike = People.add(new Person('pike', P.lodgeFire.x + 64, P.lodgeFire.y - 8));
    I.add({ id: 'pike', label: 'Talk to Pike', get x() { return pike.x; }, get y() { return pike.y; }, reach: 64, fresh: () => !has('met-pike') || ((has('hart-killed') || has('hart-spared')) && !has('hart-done')), run: () => this.pike(g) });
    if (has('met-pike') && !has('hart-killed') && !has('hart-spared')) this.hart = People.add(new Hart(P.ribsInside.x + 10, P.ribsInside.y - 30));
    else if (has('hart-spared')) this.hart = People.add(new Hart(P.lanternTree.x + 170, P.lanternTree.y + 70)); else this.hart = null;
    I.add({ id: 'hart', label: 'Walk up to the hart', get x() { return Tales.hart ? Tales.hart.x : 0; }, get y() { return Tales.hart ? Tales.hart.y + 10 : 0; }, reach: 96, when: () => !!this.hart && !this.hart.hidden && !has('hart-killed') && (!has('hart-spared') || !has('saw-hart-tree')), fresh: () => true, run: () => this.meetHart(g) });

    // --- Nan Tull, and the Reed Ring ---
    const nan = People.add(new Person('nan', P.hutDoor.x + 10, P.hutDoor.y + 22, { hidden: true }));
    I.add({ id: 'nan', label: 'Knock again', x: P.hutDoor.x + 34, y: P.hutDoor.y + 12, reach: 60, when: () => has('saw-fenhut'), fresh: () => !has('met-nan') || (has('took-traps') && !has('traps-back')), run: () => this.nan(g, nan) });
    const reed = CAMPS.find((c) => c.id === 'reed'), trapsAt = { x: reed.x + reed.chest[0] + 50, y: reed.y + reed.chest[1] + 14 }, postAt = { x: reed.x - reed.r - 60, y: reed.y + 30 };
    if (!map.reedBuilt) { map.reedBuilt = true; map.addProp(LandmarkArt.set.traps, trapsAt.x, trapsAt.y, { visible: () => !game.state.has('took-traps') }); map.addProp(LandmarkArt.set.tribute, postAt.x, postAt.y); map.addCircle(postAt.x, postAt.y - 4, 8, { low: true }); }
    I.add({ id: 'eeltraps', label: 'Take the eel traps', x: trapsAt.x, y: trapsAt.y, reach: 50, when: () => has('met-nan') && !has('took-traps'), fresh: () => true, run: () => this.takeTraps(g) });
    I.add({ id: 'tribute', label: 'Look at the post', x: postAt.x, y: postAt.y + 8, reach: 56, when: () => !has('reed-pact') && !g.camps.get('reed').cleared, fresh: () => !has('saw-tribute'), run: () => this.tribute(g) });

    // --- The Lantern Tree ---
    I.add({ id: 'lanterns', label: 'Light the lanterns', x: P.lanternFoot.x + 40, y: P.lanternFoot.y - 6, reach: 70, when: () => has('saw-lanterntree') && !has('lanterns-named'), fresh: () => g.player.torchLit, run: () => this.lanterns(g) });

    // --- The Observatory, and Oda ---
    const oda = People.add(new Person('oda', P.obsDoor.x + 30, P.obsDoor.y + 26, { hidden: !(has('oda-open') || has('oda-forced')) }));
    I.add({ id: 'obsdoor', label: 'Knock', x: P.obsDoor.x, y: P.obsDoor.y, reach: 56, when: () => !has('oda-open') && !has('oda-forced'), fresh: () => !has('saw-obsdoor'), run: () => this.obsDoor(g, oda) });
    I.add({ id: 'obsshutter', label: 'Prise open the shutter', x: P.obsShutter.x, y: P.obsShutter.y, reach: 46, when: () => has('saw-obsdoor') && !has('oda-open') && !has('oda-forced'), fresh: () => false, run: () => this.shutter(g, oda) });
    I.add({ id: 'oda', label: 'Talk to Oda', get x() { return oda.x; }, get y() { return oda.y; }, reach: 60, when: () => !oda.hidden, fresh: () => has('drills-done') && !has('oda-gave-shield') && !has('oda-forced'), run: () => this.odaChat(g, oda) });
    I.add({ id: 'telescope', label: 'Climb up to the telescope', x: P.obsDoor.x - 30, y: P.obsDoor.y + 4, reach: 46, when: () => has('oda-open') || has('oda-forced'), fresh: () => !has('saw-starchart'), run: () => this.telescope(g) });

    // --- Bram ---
    if (has('bram-saved')) { const b = People.add(new Person('bram', P.well.x + 70, P.well.y + 40, { pack: 3 })); I.add({ id: 'bram', label: 'Talk to Bram', get x() { return b.x; }, get y() { return b.y; }, reach: 60, fresh: () => !has('bram-at-well'), run: () => this.bramTrade(g) }); }
    this.dropPack(g, map);
  },
  /** Maren, by the fire behind the falls. */
  cave(g, map, look) {
    const has = (f) => g.state.has(f); People.reset(); this.scene = null;
    if (map.id !== 'fallscave') return; const P = map.places;
    if ((has('heard-tape2') || has('read-emptied') || has('found-halfmap')) && !has('maren-gone')) {
      const m = People.add(new Person('maren', P.hermitFire.x + 44, P.hermitFire.y - 4, { map: 'fallscave', crouch: 0.55 }));
      g.interactions.add({ id: 'maren', label: 'Sit by the fire', get x() { return m.x; }, get y() { return m.y + 6; }, reach: 64, fresh: () => !has('met-maren'), run: () => this.maren(g) });
    }
  },
  dropPack(g, map) {
    const at = this.packAt(g.state); if (!at || !g.state.has('bram-fled') || map.id !== 'island') return;
    if (!map.packBuilt) { map.packBuilt = true; map.addProp(LandmarkArt.set.pack, at.x, at.y, { visible: () => !game.state.has('searched-pack') }); }
    if (!g.interactions.list.some((o) => o.id === 'bramspack')) g.interactions.add({ id: 'bramspack', label: 'Search the pack', x: at.x, y: at.y, reach: 50, when: () => !g.state.has('searched-pack'), fresh: () => true, run: () => this.searchPack(g) });
  },

  /* ---------- Every frame ---------- */
  update(dt, g) {
    const has = (f) => g.state.has(f);
    if (g.map.id === 'island' && has('met-maren')) g.state.set('maren-gone');           // once you leave the cave, she leaves too
    if (this.scene) this.peddlerUpdate(dt, g);
    const h = this.hart; if (h && has('hart-spared') && !h.goal && !h.hidden && distance(h.x, h.y, g.map.places.ribs.x, g.map.places.ribs.y) < 700) h.hidden = true;
  },

  /* ---------- Pike ---------- */
  async pike(g) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), S = (t) => ({ speaker: 'Pike', text: t }), P = g.map.places;
    if (!has('met-pike')) {
      await say([S('Ho! Stand still. No, stand still. You are in my light.'), S('Pike. Hunter. You will have heard of me.')]);
      const a = await g.dialogue.ask('Heard of him?', [{ label: '"I haven\u2019t."', value: 0 }, { label: '"Who hasn\u2019t?"', value: 1 }]);
      await say(a ? [S('Exactly! Finally, somebody civilised.')] : [S('Nobody has. That is the trouble with islands.')]);
      await say([S('I have had every beast on this rock. Boar, bird, that crab with the opinions. All but one.'), S('The Pale Hart. White as a plate. Walks through brambles like they owe it money.'), S('It beds down in the old bones on the south shore, past the wreck. You cannot miss them. They are bones.'), S('Bring me its antlers and you can have Longshot. Best bow on the island.'), S('...Second best. I am keeping the best.')]);
      g.state.set('met-pike'); this.heard(g, 'ribs'); if (!this.hart) this.hart = People.add(new Hart(P.ribsInside.x + 10, P.ribsInside.y - 30)); g.autosave(); return;
    }
    if (has('hart-killed') && !has('hart-done')) {
      g.inventory.remove('antlers', 1);
      await say([S('Ha! Look at that. Look at THAT.'), 'He turns the antlers over and over. He does not look as pleased as he sounds.', S('Funny. I always thought it would be harder.'), S('A deal is a deal. Longshot. Do not tell anyone where you got it, they will all want one.')]);
      g.story.give(g, 'bowPike', 1); g.state.set('hart-done'); g.autosave(); return;
    }
    if (has('hart-spared') && !has('hart-done')) {
      const a = await g.dialogue.ask(S('Well? Did you see it?').text, [{ label: '"It got away."', value: 'lie' }, { label: '"It was a person once. I let it go."', value: 'truth' }]);
      if (a === 'lie') { g.state.set('hart-lied'); await say([S('They always do, the good ones.'), S('Here. Arrows, for the walk back. Not Longshot. Longshot is for antlers.')]); g.story.give(g, 'arrow', 12); g.story.give(g, 'roast', 2); }
      else {
        g.state.set('hart-truth');
        await say([S('A what?'), 'I tell him about the tag on its antler. About the name.', 'He goes quiet for long enough that the fire needs another log.', S('My mother used to say the white deer were the ones who got lost. I thought it was a story to keep children out of the woods.'), S('...I will not hunt it. Here. These were for it.'), S('And listen. That dome on the heights, past the rockfall: somebody lives in it. She threw a pan at me. If anyone knows what is going on, it is someone who throws pans.')]);
        g.story.give(g, 'arrowHeavy', 6); this.heard(g, 'observatory');
      }
      g.state.set('hart-done'); g.autosave(); return;
    }
    const lines = has('hart-killed') ? ['The antlers are over the door. Every time you come back, I will tell you about them.', 'Fair warning.'] : has('hart-truth') ? ['Saw the white deer by the big tree yesterday. It looked at me. I looked at it. Nobody shot anybody.', 'Progress.'] : has('hart-done') ? ['Got away again, did it? They always do.'] : ['The bones are on the south shore, past the wreck. You cannot miss them.'];
    await say(lines.map(S));
  },
  /** The Pale Hart, waiting among the ribs. */
  async meetHart(g) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), h = this.hart;
    if (has('hart-spared')) { g.state.set('saw-hart-tree'); return say(['The white hart is standing under the lanterns. It does not run from me now, either.', 'It is looking up at the one lantern that has her name on it.']); }
    if (!has('hart-name')) {
      g.audio.play('discover'); g.journal.discover('hart'); g.hud.journalNote();
      await say(['It does not run. It is white all over, even its eyes.', 'It looks at me the way the stones in the forest look at me. As if it has been waiting to be sure.', 'Something is tied round one antler: a wooden tag, like the ones on the great tree. One word is still on it.', 'ILSE.']);
      g.state.set('hart-name');
    }
    const bow = g.inventory.inSlot('bow');
    const a = await g.dialogue.ask('What do I do?', [{ label: bow ? 'Draw the bow' : 'Draw the bow (I have no bow)', value: 'shoot', disabled: !bow }, { label: 'Let it go', value: 'spare' }, { label: 'Leave it for now', value: 'no' }]);
    if (a === 'no') return;
    if (a === 'shoot') {
      g.beginCutscene({}); g.player.facing = Math.atan2(h.y - g.player.y, h.x - g.player.x); g.audio.play('loose', { power: 1 }); await g.wait(0.3); g.audio.play('hit'); h.fall = 0.01; await g.wait(1.4); g.endCutscene();
      await say(['It lowers its head, as if it had been waiting for this too.', 'It does not make a sound.', 'I cut the antlers free. The tag comes with them.']);
      g.state.set('hart-killed'); g.story.give(g, 'antlers', 1); g.wait(6).then(() => { if (this.hart === h) h.hidden = true; });
    } else {
      await say(['I lower the bow.', 'It watches me a moment longer. Then it turns and walks north into the trees, without hurrying.']);
      g.state.set('hart-spared'); h.walkTo(h.x - 60, h.y - 600);
    }
    g.autosave();
  },

  /* ---------- Nan Tull ---------- */
  async nan(g, nan) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), N = (t) => ({ speaker: 'Nan Tull', text: t });
    nan.hidden = false; nan.facing = Math.PI / 2;
    try {
      if (!has('met-nan')) {
        await say(['I knock again. A long pause. Then a bolt, and another bolt, and a third bolt.', N(g.dusk > 0.55 ? 'I said not after dark. Which part was unclear?' : 'You again.'), N('I left you medicine. Was it the wrong medicine? It was not the wrong medicine.'), 'She squints at me for a long time.', N('Hm. You have got the Harrow chin.')]);
        const a = await g.dialogue.ask('The Harrow chin?', [{ label: '"Who are the Harrows?"', value: 'who' }, { label: '"Do you know me?"', value: 'me' }]);
        if (a === 'who') await say([N('Were. Who WERE. Eleven of them, in the village below the falls. I brought half of them into the world myself.'), N('Then one night they all sat down to supper, and nobody remembers what happened next. Not even me. And I remember everything.')]);
        else await say([N('Should I? I am old, not a library.'), 'She has not stopped looking at my chin.']);
        await say([N('Now. Since you are here, and young, and bothering me.'), N('The mirefolk have had my eel traps again. The Reed Ring, west of here, in the middle of the bog. Thieves. Not monsters. Thieves.'), N('Get them back, and I will tell you something worth knowing.')]);
        g.state.set('met-nan'); g.autosave(); return;
      }
      if (has('took-traps') && !has('traps-back')) {
        g.inventory.remove('eeltraps', 1);
        if (has('traps-fought')) await say([N('These are mine. And this is blood on them.'), N('Did you have to? They are thieves, not monsters. I told you that.'), N('...Well. You got them. Thank you. I suppose.')]);
        else if (has('traps-sneaked')) await say([N('Ha! Not a scratch on them and not a scratch on you.'), N('You would have made a good poacher. Your grandmother was a good poacher.'), 'She stops, as if she has said something she did not mean to.']);
        else await say([N('You PAID them?'), N('...Well. That is either very kind or very stupid. Might be the same thing.'), N('They will leave you be now, you know. Mirefolk remember a gift. Do not make them sorry.')]);
        await say([N('Now. Something worth knowing.'), N('You have been to the village. You have seen the bowls, and the doorpost. Here.')]);
        g.state.set('traps-back'); g.story.give(g, 'antidote', has('traps-fought') ? 2 : 3); await g.story.readDocument(g, 'eleven'); g.state.set('read-eleven'); g.autosave(); return;
      }
      const lines = has('traps-back') ? (has('lanterns-named') ? ['Somebody lit the lanterns on the big tree. All of them.', 'I could see it from my step. I sat and watched it until I was cold.'] : ['There was a tree they used to hang lanterns in, north of the clearing. One for every name in the village.', 'Nobody has lit them in a long time.']) : ['The Reed Ring. West, in the bog. Thieves, not monsters.', 'If you go in swinging, do not come back here bloody.'];
      await say(lines.map(N));
    } finally { await g.wait(0.4); nan.hidden = true; }
  },
  async takeTraps(g) {
    const camp = g.camps.get('reed'), watched = camp.alive.some((e) => e.level >= 2);
    if (watched && !g.state.has('reed-pact')) return g.dialogue.say(['Not while they are looking for me.']);
    g.state.set('took-traps'); g.state.set(camp.cleared ? 'traps-fought' : 'traps-sneaked'); g.audio.play('pickup'); g.story.give(g, 'eeltraps', 1);
    await g.dialogue.say([camp.cleared ? 'The traps are tangled up with everything else they took. I cut them loose.' : 'I lift the traps off their hook without a sound.']); g.autosave();
  },
  async tribute(g) {
    const has = (f) => g.state.has(f), roast = g.inventory.count('roast');
    if (!has('saw-tribute')) { g.state.set('saw-tribute'); await g.dialogue.say(['A post with a small skull on it, wound with twine. The ground in front of it is covered with fish bones.', 'Gifts. Somebody has been leaving gifts here.']); }
    const a = await g.dialogue.ask(roast >= 2 ? 'Leave something?' : `I could leave something. Two pieces of roast meat, maybe. I have ${roast || 'none'}.`, [{ label: 'Leave two pieces of roast meat', value: 1, disabled: roast < 2 }, { label: 'Leave nothing', value: 0 }]);
    if (!a) return;
    g.inventory.remove('roast', 2); await g.dialogue.say(['I set the meat down at the foot of the post and step back.', 'Something in the reeds watches me. After a while a long grey hand comes out, takes the meat, and taps the post twice.']);
    g.state.set('reed-pact'); g.hud.whisper('The mirefolk of the Reed Ring will let you be.');
    for (const e of g.camps.get('reed').people) { e.suspicion = 0; e.prey = null; if (!e.dead) e.setState('home'); }   // whoever was after you lets it go
    if (has('met-nan') && !has('took-traps')) { await g.dialogue.say(['When I look again, Nan\u2019s eel traps are hanging from the post.']); g.state.set('took-traps'); g.state.set('traps-bargained'); g.story.give(g, 'eeltraps', 1); }
    g.autosave();
  },

  /* ---------- The Eleven Lanterns ---------- */
  async lanterns(g) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), st = g.state;
    if (!g.player.torchLit) return say(['They need a flame. A lit torch would reach the lowest ones.']);
    const names = this.knownNames(st), unsaid = names.filter((n) => !has('lantern-name-' + n.toLowerCase())), lit = this.lanternsLit(st), opts = [];
    if (names.length >= 11) opts.push({ label: 'Say all eleven names', value: 'all' });
    else if (names.length) opts.push({ label: `Say the names I know (${names.length})`, value: 'some', disabled: !unsaid.length });
    opts.push(lit ? { label: 'Leave them', value: 'no' } : { label: 'Light one, without a name', value: 'none' });
    const a = await g.dialogue.ask(lit ? `${lit} of the lanterns are lit.` : 'I hold the torch up to the lowest lantern.', opts);
    if (a === 'no') return;
    if (a === 'none') { st.set('lanterns-lit'); g.audio.play('ignite'); return say(['One lantern takes. Without a name, it burns low and blue, and will not get any brighter.']); }
    if (a === 'some') { st.set('lanterns-lit'); for (const n of unsaid) st.set('lantern-name-' + n.toLowerCase()); for (const n of unsaid) { g.audio.play('ignite'); await g.wait(0.4); } return say([names.join('. ') + '.', `${names.length === 1 ? 'One lantern takes' : names.length + ' lanterns take'}. The others gutter and go out. I do not know their names.`]); }
    // All eleven: the forest comes to listen.
    const t = g.map.places.lanternTree, p = g.player; g.beginCutscene({}); g.camera.focus = { x: t.x, y: t.y - 140, rate: 1.4 }; st.set('lanterns-lit');
    for (let i = 0; i < 14; i++) { const a2 = i / 14 * TAU, d = 300 + (i % 3) * 40; g.story.watchers.eyes.push({ x: t.x + Math.cos(a2) * d, y: t.y + 40 + Math.sin(a2) * d * 0.6, t: 0, life: 16, size: 0.8 + (i % 4) * 0.15 }); }
    for (const n of ELEVEN) { st.set('lantern-name-' + n.toLowerCase()); g.audio.play('ignite'); g.hud.whisper(n + '.'); await g.wait(0.75); }
    st.set('lanterns-named'); g.camera.focus = null; g.endCutscene();
    await say(['When the last name is said, I notice the eyes.', 'All round the tree, back in the dark between the trunks. They do not come closer. They are listening.', 'Then they close, one pair at a time, the way people close their eyes when they hear a song they know.', 'The twelfth hook has a tag too. The name on it has been scraped away, like the highest mark on the doorpost.', 'Underneath, in a different hand: COME HOME.', 'Among the roots there is a lantern that never reached its hook. Its tag is blank.']);
    for (const e of g.story.watchers.eyes) e.life = Math.min(e.life, e.t + 1);
    g.story.give(g, 'lanternHarrow', 1); g.journal.discover('twelfth'); g.hud.journalNote(); g.autosave();
  },

  /* ---------- Oda and the Observatory ---------- */
  async obsDoor(g, oda) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), O = (t) => ({ speaker: 'A voice behind the door', text: t });
    if (has('oda-wrong')) return say([O('Go away.'), 'Somewhere inside, a biscuit is eaten very loudly.']);
    if (g.state.set('saw-obsdoor')) { g.journal.discover('obsdoor'); g.hud.journalNote(); await say(['The door is barred from the inside. There is a light in the high window, and a smell of biscuits.']); }
    await say(['I knock.', O('If you are the tall one, you can stand there another nine days. I have got biscuits.')]);
    const a = await g.dialogue.ask('...', [{ label: '"I\u2019m not the tall one."', value: 'not' }, { label: 'Say nothing', value: 'quiet' }]);
    if (a === 'quiet') return say([O('That is what it does. Stands there, saying nothing.'), 'A chair scrapes, a long way inside.']);
    await say([O('That is exactly what it would say, if it said things.'), O('All right. If you are who I think you are, you have read my board. What did I paint at the bottom of it?')]);
    const b = await g.dialogue.ask('What did she paint at the bottom of her board?', [{ label: '"You care whether I am brave."', value: 'brave' }, { label: '"You care whether I am ready."', value: 'ready' }, { label: '"I don\u2019t remember anything."', value: 'honest' }]);
    if (b === 'brave') { g.state.set('oda-wrong'); return say([O('Wrong. I never once cared whether anyone was brave.'), O('Go away, whatever you are.')]); }
    g.state.set('oda-open'); if (b === 'honest') g.state.set('oda-truth');
    g.audio.play('stone'); oda.hidden = false; await this.odaTalk(g, b);
  },
  async shutter(g, oda) {
    const tool = g.inventory.tool('pickaxe') || g.inventory.tool('axe') || (g.inventory.count('knife') ? true : null);
    if (!tool) return g.dialogue.say(['A wooden shutter, low on the wall. The wood is soft. With a blade or a pick I could get it open.']);
    const a = await g.dialogue.ask('Break in?', [{ label: 'Prise it open', value: 1 }, { label: 'Leave it', value: 0 }]); if (!a) return;
    g.audio.play('chop'); g.camera.addShake(3); g.state.set('oda-forced'); oda.hidden = false; await this.odaTalk(g, 'forced');
  },
  async odaTalk(g, how) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), O = (t) => ({ speaker: 'Oda', text: t });
    if (how === 'forced') await say(['The shutter gives with a crack, and I climb in over a desk covered in charts.', 'A woman with grey hair tied up in a knot is standing with a hammer raised. She does not lower it.', O('You broke my shutter. Tobias would have knocked.')]);
    else await say(['The bars scrape back. The door opens a hand\u2019s width, then all the way.', 'A woman with grey hair tied up in a knot looks me up and down.', O('Look at you. Same coat. Same bad foot.')]);
    let truth = has('oda-truth') || how === 'forced';
    if (how === 'ready') {
      const c = await g.dialogue.ask('"Do you remember me?"', [{ label: '"Yes."', value: 'yes' }, { label: '"No. I\u2019m sorry."', value: 'no' }]);
      if (c === 'yes') { g.state.set('oda-lied'); await say([O('Good.'), 'She does not sound as if she thinks it is good.', O('Then you remember what you did, and I do not have to say it.'), O('And you know who stands outside my door at night with its hat in its hands. Do not make me say his name.')]); }
      else { g.state.set('oda-truth'); truth = true; }
    }
    if (truth) {
      await say([O(how === 'forced' ? 'Sit. No. Do not sit. You do not get to sit.' : 'No. You never do. All right. Then somebody should say it.'), O('You opened the door in the ruins. The night the village went quiet. You, with both hands on it, and Tobias pulling at your coat.'), O('Tobias Fenn. Our leader. A big, careful man, who held his hat in both hands when he had bad news.'), O('The tall one stood outside this door for nine days. Holding its hat like that.'), 'She looks at the floor.', O('I am not opening the door to it. Even if it is him. Especially if it is him.')]);
      g.state.set('knows-fenn'); g.journal.discover('fenn'); g.hud.journalNote();
    }
    if (how !== 'forced') await this.odaGift(g);
    await say([O('The telescope still works. We left it pointing at the sea. Go on up, if you want to see something that will spoil your sleep.')]);
    g.state.set('met-oda'); g.autosave();
  },
  async odaGift(g) {
    const say = (l) => g.dialogue.say(l), O = (t) => ({ speaker: 'Oda', text: t });
    if (g.state.has('drills-done')) { await say([O('You finished my drills. Properly, this time. I could tell from the way you came up the hill.'), O('Here. The buckler from the yard. I broke it on purpose. I have mended it properly now.')]); g.story.give(g, 'shieldOda', 1); g.state.set('oda-gave-shield'); }
    else { await say([O('Iron. Take it. You will want something better than what you are carrying.'), O('And finish my drills. Then come back, and I will have something for you.')]); g.story.give(g, 'ironstone', 3); g.state.set('oda-gave-iron'); }
  },
  async odaChat(g, oda) {
    const has = (f) => g.state.has(f), O = (t) => ({ speaker: 'Oda', text: t });
    if (has('oda-forced')) return g.dialogue.say([O('Mind the shutter on your way out. Oh, wait.')]);
    if (has('drills-done') && !has('oda-gave-shield')) return this.odaGift(g);
    return g.dialogue.say([has('knows-fenn') ? O('If you see him, do not talk to him. He cannot answer, and it will only make you sad.') : O('Go carefully. You always went carefully. It never helped.')]);
  },
  async telescope(g) {
    const has = (f) => g.state.has(f); g.state.set('saw-starchart');
    await g.dialogue.say(['A ladder, a trapdoor, and the dome. The telescope is pointing out to sea, at nothing.', 'From up here I can see the whole island: the falls, the fen, a giant tree with lanterns in it, the old bones on the south shore. Smoke from a lodge on the west coast.', 'Pinned beside the eyepiece there is a chart of the stars. Four of them, drawn on four nights running.']);
    for (const id of ['lanterntree', 'ribs', 'lodge']) this.heard(g, id);
    const P = g.map.places; for (const id of ['settlement', 'falls', 'fenhut', 'cove', 'station', 'nest', 'shrine', 'clearing', 'ruins']) if (P[id]) g.mapSystem.reveal(P[id].x, P[id].y, 420);
    await g.story.readDocument(g, 'starchart'); g.autosave();
  },

  /* ---------- Maren ---------- */
  async maren(g) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), M = (t) => ({ speaker: has('met-maren') || this.named ? 'Maren' : 'The woman by the fire', text: t }); this.named = false;
    if (has('met-maren')) return say([M('Go on. Before I change my mind about you.')]);
    await say(['She is sitting with her back to the falls, a cup in both hands. Red cloth is wound round her wrist.', M('Do not.'), M('...No. Fine. Sit down. The other cup is yours. It is always yours.')]);
    if (has('gate-open')) {
      await say([M('You have already been inside. I can smell the stone on you.'), M('Then it has started, and there is nothing I can do about this one.'), M('Seventh time. Last time.')]);
      g.state.set('maren-refused'); g.state.set('met-maren'); g.autosave(); return;
    }
    await say([M(has('heard-tape2') ? 'You found Iver\u2019s tape. Of course you did. You always find the tape.' : 'You found the camp in the west. Of course you did. You always do.')]);
    const asked = new Set();
    for (;;) {
      const a = await g.dialogue.ask('...', [{ label: '"Who are you?"', value: 'who', disabled: asked.has('who') }, { label: '"Who am I?"', value: 'me', disabled: asked.has('me') }, { label: '"Why should I trust you?"', value: 'trust', disabled: asked.has('trust') }, { label: '"What do you want from me?"', value: 'want' }]);
      asked.add(a); if (a === 'want') break;
      if (a === 'who') { await say([M('Maren. Maren Ostrow. I drew the maps.'), M('You will not remember. That is not an insult. That is the point.')]); this.named = true; }
      if (a === 'me') await say([M('I cannot tell you your name. If I say it out loud, it hears.'), M('That is how this works. That is how all of this works.')]);
      if (a === 'trust') await say([M('You should not. I left you a spear, a bow and ten arrows. Count them, if you want to know what my word is worth.')]);
    }
    await say([M('There is a door in the ruins, north of the forest. Something underneath it talks.'), M('Promise me you will not open it. Just this once, leave it shut, and I can get you off this island before the tide turns.')]);
    const p = await g.dialogue.ask('Promise her?', [{ label: '"I promise."', value: 'yes' }, { label: '"I need to know who I am."', value: 'no' }]);
    if (p === 'yes') { g.state.set('maren-promised'); await say([M('...Thank you.'), 'She does not look as if she believes me. She looks as if she has heard it before.', M('Take these. For the walk. Whichever way you walk.')]); g.story.give(g, 'poultice', 2); }
    else { g.state.set('maren-refused'); await say([M('You said that last time, too. Word for word.'), M('Then at least do not go past the beast. There is another way, along the causeway in the heights. The roots will ask you something.'), M('The answer is carved in this cave, behind the stone faces.'), M('And go and see Oda first, on the heights. She will tell you what I cannot.')]); this.heard(g, 'observatory'); }
    g.state.set('met-maren'); g.autosave();
  },

  /* ---------- Bram, the peddler ---------- */
  /** Run by the encounter director: someone on the road, with thornlings behind him. */
  peddler(g, p) {
    const q = Encounters.ahead(g, p, 430); if (!q) return false;
    const b = People.add(new Person('bram', q.x, q.y, { pack: 3, mortal: true, health: 80, speed: 92, afraid: 99 }));
    const back = q.a, foes = [[-0.5, 170], [0.5, 190]].map(([s, d]) => { const e = Encounters.wild(g, 'cutter', q.x + Math.cos(back + s) * d, q.y + Math.sin(back + s) * d * 0.8); e.hunt(b, g); e.preyT = 999; return e; });
    b.onDown = () => this.bramFlees(g);
    this.scene = { b, foes, t: 0 }; g.state.set('bram-met'); g.state.set(`bram-at-${Math.round(q.x)}-${Math.round(q.y)}`);
    g.audio.play('grunt', { kind: 'cutter' }); g.wait(0.4).then(() => g.hud.whisper('Somebody is shouting for help.'));
    return true;
  },
  peddlerUpdate(dt, g) {
    const s = this.scene, b = s.b, p = g.player; s.t += dt;
    if (g.map.id !== 'island') { this.scene = null; return; }
    const alive = s.foes.filter((e) => !e.dead && !e.remove);
    if (!b.dead && alive.length) {                         // run to the player, and keep the player between him and them
      const near = alive.reduce((a, e) => (distance(e.x, e.y, b.x, b.y) < distance(a.x, a.y, b.x, b.y) ? e : a)), a = Math.atan2(p.y - near.y, p.x - near.x);
      if (s.t % 0.5 < dt) b.walkTo(p.x + Math.cos(a) * 46, p.y + Math.sin(a) * 40);
      if (distance(p.x, p.y, b.x, b.y) > 1400) { this.bramFlees(g); return; }
    }
    if (!b.dead && !alive.length && g.mode === 'play' && !g.dialogue.active) { this.scene = null; this.bramSaved(g, b); }
  },
  bramFlees(g) {
    const s = this.scene; if (!s) return; const b = s.b; this.scene = null; b.dead = true; b.mortal = false; b.afraid = 99;
    g.state.set('bram-fled'); g.hud.whisper('He drops his pack and runs.'); const a = Math.atan2(b.y - g.player.y, b.x - g.player.x); b.walkTo(b.x + Math.cos(a) * 900, b.y + Math.sin(a) * 700, () => { b.remove = true; });
    g.wait(9).then(() => { b.remove = true; }); for (const e of s.foes) if (e.prey === b && !e.dead) { e.prey = null; e.suspicion = 0; e.setState('home'); }
    this.dropPack(g, g.map); g.autosave();
  },
  async bramSaved(g, b) {
    const say = (l) => g.dialogue.say(l), B = (t) => ({ speaker: 'Bram Weller', text: t }); b.afraid = 0; b.mortal = false; b.goal = null;
    await say([B('Oh, thank, oh. Oh, you have a spear. Good. That is very good. I do not have a spear. I have buttons.'), B('Bram Weller. Peddler. I sell things. To whom, you ask? Excellent question. Mostly to Pike, and Pike does not pay.'), B('Here. For my life. It is the good rope. Do not tell anyone it is the good rope.')]);
    g.story.give(g, 'fibre', 6); g.story.give(g, 'arrow', 8);
    await say([B('If you are wandering, and you look like a wanderer, some free advice. Free! Do not get used to it.'), B('There is a tree north of the big clearing with lanterns in it. Lovely at night. Nobody lights them.'), B('Old bones on the south shore, past the wreck. Big ones. Pike lives on the west coast: follow the smoke and the bragging.'), B('And somebody lives in the dome on the heights. They throw things.'), B('I will be at the well in Harrow\u2019s Rest. Nobody bothers you there. Nobody is there.')]);
    for (const id of ['lanterntree', 'ribs', 'lodge', 'observatory']) this.heard(g, id);
    g.state.set('bram-saved'); const w = g.map.places.well; b.speed = 110; b.walkTo(b.x + (w.x - b.x) * 0.15, b.y + (w.y - b.y) * 0.15, () => { b.hidden = true; }); g.wait(10).then(() => { b.hidden = true; }); g.autosave();
  },
  async bramTrade(g) {
    const has = (f) => g.state.has(f), say = (l) => g.dialogue.say(l), B = (t) => ({ speaker: 'Bram Weller', text: t }), inv = g.inventory;
    if (g.state.set('bram-at-well')) await say([B('You came! Nobody comes. Welcome to the shop. The shop is a well.')]);
    const offers = [{ label: '10 arrows, for 2 hide', give: ['arrow', 10], cost: ['hide', 2] }, { label: '2 fen tonics, for 4 berries', give: ['antidote', 2], cost: ['berries', 4] }, { label: '4 heavy arrows, for 3 bone', give: ['arrowHeavy', 4], cost: ['bone', 3] }, { label: 'A torch, for 2 resin', give: ['torch', 1], cost: ['resin', 2] }];
    for (;;) {
      const a = await g.dialogue.ask(B('What will it be?').text, [...offers.map((o, i) => ({ label: `${o.label} (have ${inv.count(o.cost[0])})`, value: i, disabled: inv.count(o.cost[0]) < o.cost[1] })), { label: 'Any news?', value: 'news' }, { label: 'Nothing, thanks', value: 'no' }]);
      if (a === 'no') return say([B('Come again! Or do not. I will be here either way. Nowhere else to be.')]);
      if (a === 'news') { await say(this.news(g).map(B)); continue; }
      const o = offers[a]; inv.remove(o.cost[0], o.cost[1]); g.story.give(g, o.give[0], o.give[1]); g.audio.play('pickup');
    }
  },
  /** Bram knows where things are, and what everybody has been up to. */
  news(g) {
    const has = (f) => g.state.has(f), out = [];
    if (has('hart-killed')) out.push('Pike has antlers over his door and will not shut up about them. Thank you for that.'); else if (has('hart-truth')) out.push('Pike has gone very quiet. He asked me if I believe in ghosts. I said I believe in selling things.');
    if (has('reed-pact')) out.push('The mirefolk waved at me. Waved! I nearly died of surprise, which would have been a first.');
    if (!has('visited-observatory')) out.push('The dome on the heights: past the rockfall, up the old path. Knock first. Duck second.');
    if (!has('visited-lanterntree')) out.push('That lantern tree is north of the big clearing, east a bit. You cannot miss it. Well, you can, I did for years.');
    if (!has('saw-fenhut')) out.push('There is an old woman in the fen who does not like visitors. I am a visitor. You see the problem.');
    if (has('lanterns-named')) out.push('Somebody lit every lantern on the big tree. I stood and looked at it for an hour. Did not sell a thing.');
    if (!out.length) out.push('No news. It is an island. The news is that it is still an island.');
    return out.slice(0, 2);
  },
  async searchPack(g) {
    g.state.set('searched-pack'); g.audio.play('rustle');
    await g.dialogue.say(['Buttons. A lot of buttons. Some rope, some arrows, and a ledger in a careful round hand.']);
    g.story.give(g, 'arrow', 8); g.story.give(g, 'fibre', 4); g.story.give(g, 'roast', 1); await g.story.readDocument(g, 'ledger'); g.autosave();
  },

  /** Somebody told you where a place is: it goes on your map, roughly. */
  heard(g, id) {
    const at = { lanterntree: 'lanternTree', ribs: 'ribs', lodge: 'lodge', observatory: 'observatory' }[id], P = g.maps.island.places[at];
    if (g.state.set('heard-' + id) && P) { g.mapSystem.reveal(P.x, P.y, 260); g.hud.toast('Added to your map: ' + ({ lanterntree: 'the Lantern Tree', ribs: 'the Ribs', lodge: 'Pike\u2019s lodge', observatory: 'the Observatory' })[id], 'insight'); }
  }
};
