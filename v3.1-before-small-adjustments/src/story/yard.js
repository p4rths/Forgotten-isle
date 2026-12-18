'use strict';
/*
 * yard.js — Oda's training yard. It teaches every part of fighting with real
 * targets, before the Hollowfang. All of it is optional.
 *
 * A drill is done when its `flag` is set. Most flags are set by the combat code
 * itself (for example 'perfect-guard'), so a drill only passes if you really did it.
 */
const Drills = {
  LIST: [
    { flag: 'drill-light', text: 'Hit a straw figure three times', how: 'Left click, or tap F' },
    { flag: 'drill-heavy', text: 'Land a heavy blow', how: 'Hold the attack, wait for the tone, let go. It costs stamina' },
    { flag: 'drill-mend', text: 'Mend the old buckler', how: 'C, then Mend. It takes wood and fibre' },
    { flag: 'drill-dodge', text: 'Dodge through the swinging arm', how: 'Pull the rope on the post. Space to dodge' },
    { flag: 'drill-block', text: 'Block the arm', how: 'Hold right click, or G, and face it. Blocking uses stamina' },
    { flag: 'perfect-guard', text: 'Guard at the last instant', how: 'Raise your guard just before the arm lands' },
    { flag: 'drill-bow', text: 'Put three arrows in a round target', how: 'Q for the bow. Right click aims, hold left to draw' },
    { flag: 'drill-heal', text: 'Look after yourself', how: 'H eats bitterleaf when you are hurt' }
  ],
  done() { return this.LIST.filter((d) => game.state.has(d.flag)).length; },
  next() { return this.LIST.find((d) => !game.state.has(d.flag)) || null; }
};

class Yard {
  constructor() { this.hits = 0; this.arrows = 0; }
  setup(g, map) {
    const I = g.interactions, P = map.places, has = (f) => g.state.has(f), s = g.story;
    P.dummies.forEach((d, i) => g.enemies.push(new PracticeTarget('dummy-' + i, d.x, d.y, false))); P.targets.forEach((d, i) => g.enemies.push(new PracticeTarget('target-' + i, d.x, d.y, true))); this.post = new SparringPost(P.post.x, P.post.y); g.enemies.push(this.post);

    I.add({ id: 'drillboard', label: 'Read the board', x: P.drillboard.x, y: P.drillboard.y + 10, reach: 62, fresh: () => !has('read-drills'), run: async () => {
      if (!has('read-drills')) { await s.readDocument(g, 'drills'); g.state.set('read-drills'); g.hud.hint('The drills are listed at the top right.', 6); g.autosave(); return; }
      if (has('drills-done') && !has('took-odakey')) { await g.dialogue.say(['There is a nail behind the board, where you would only look if you had read all of it.', 'A small key. Filed by hand.']); s.give(g, 'odakey', 1); g.state.set('took-odakey'); g.autosave(); return; }
      await g.dialogue.say(has('drills-done') ? ['Eight drills. At the bottom, very small: "Good. Now go and be careful anyway."'] : [`Next on the board: "${Drills.next().text}."`]);
    } });
    I.add({ id: 'yardcrate', label: 'Open the crate', x: P.yardCrate.x, y: P.yardCrate.y + 6, reach: 54, when: () => !has('took-yardgear'), fresh: () => true, run: async () => {
      await g.dialogue.say(['A proper ash bow, better than mine, a bundle of blunt-looking arrows that are not blunt, and a buckler with a split board.', 'There is cord and dry wood under them. She thought of everything.']);
      const inv = g.inventory; inv.add('bow', 1, true); if (!inv.inSlot('bow') || inv.inSlot('bow').id === 'bowRough') inv.worn.bow = inv.gear[inv.gear.length - 1].uid; inv.add('shieldWood', 1, true); const old = inv.gear[inv.gear.length - 1]; old.used = EQUIPMENT.shieldWood.durability; this.buckler = old.uid; s.give(g, 'arrow', 12); s.give(g, 'wood', 2); s.give(g, 'fibre', 2); s.give(g, 'bitterleaf', 1); g.state.set('took-yardgear'); g.hud.toast(ITEMS.bow.name); g.hud.toast(`${ITEMS.shieldWood.name} (broken)`); g.autosave();
    } });
    I.add({ id: 'post', label: 'Pull the rope', x: P.post.x, y: P.post.y + 2, reach: 40, run: () => { this.post.toggle(g); if (!this.post.on) return; if (g.state.set('used-post')) return g.dialogue.say(['The rope winds tight. The arm draws back, and creaks.', 'It always creaks before it swings.']); } });
    I.add({ id: 'locker', label: 'Locker', x: P.locker.x, y: P.locker.y + 8, reach: 56, fresh: () => has('took-odakey') && !has('locker-open'), run: async () => {
      if (has('locker-open')) return g.dialogue.say(['Empty, apart from the hook where a coat used to hang.']);
      if (!has('took-odakey')) return g.dialogue.say(['Locked. Painted on the door: "FINISH FIRST."']);
      g.audio.play('click2'); await g.dialogue.say(['The key turns easily. It has been oiled.', 'Hides, dried and rolled. Two clay jars. And a letter, with no name on the front.']);
      for (const [id, n] of [['hide', 5], ['bone', 2], ['poultice', 2], ['arrowStone', 8]]) s.give(g, id, n); await s.readDocument(g, 'odaletter'); g.state.set('locker-open'); g.autosave();
    } });
  }
  /** Called when a straw figure or a target is hit. */
  struck(target, info) {
    const s = game.state;
    if (!target.round && info.kind === 'light' && ++this.hits >= 3) s.set('drill-light'); if (!target.round && (info.kind === 'heavy' || info.kind === 'charged')) s.set('drill-heavy');
    if (target.round && info.kind === 'arrow' && target.distanceTo(game.player.x, game.player.y) > 90 && ++this.arrows >= 3) s.set('drill-bow');
  }
  update(dt, g) {
    const s = g.state; if (s.has('drills-done') || !s.has('read-drills')) return;
    if (s.has('blocked') || s.has('perfect-guard')) s.set('drill-block'); if (s.has('perfect-dodge')) s.set('drill-dodge'); if (s.has('repaired')) s.set('drill-mend');
    if (Drills.done() < Drills.LIST.length || g.mode !== 'play' || g.dialogue.active || !inPlace('yard', g.player.x, g.player.y, 1.4)) return;
    s.set('drills-done'); this.post.setState('off'); g.audio.play('quest'); g.player.stamina = g.player.maxStamina;
    g.dialogue.say(['That is all eight.', 'My breathing has settled. I could keep this up for longer now.', 'The board is hanging slightly forward. There is something behind it.']).then(() => g.autosave());
  }
  /** The list on the right of the screen. Only rebuilt when something changes. */
  panel(g) {
    const el = document.getElementById('drills'), show = g.map.id === 'island' && g.state.has('read-drills') && !g.state.has('drills-done') && inPlace('yard', g.player.x, g.player.y, 1.3) && g.mode === 'play', key = show ? Drills.LIST.map((d) => (g.state.has(d.flag) ? 1 : 0)).join('') : '';
    if (key === this.key) return; this.key = key; el.classList.toggle('show', show); if (!show) return; el.innerHTML = ''; const next = Drills.next();
    for (const d of Drills.LIST) { const r = document.createElement('div'); r.className = g.state.has(d.flag) ? 'done' : d === next ? 'next' : ''; r.textContent = d.text; if (d === next) { const h = document.createElement('small'); h.textContent = d.how; r.appendChild(h); } el.appendChild(r); }
  }
}
