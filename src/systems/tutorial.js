'use strict';
/*
 * tutorial.js — teaching the controls by playing, one small thing at a time.
 *
 * Each lesson has:
 *   when(g, t)   is this the moment it becomes useful?
 *   done(g, t)   has the player just done it? Then it is learned, and never shown again.
 * Only one lesson is on screen at a time, in the corner, with its keys. It goes away the
 * moment you do the thing, or after a while if you ignore it; an ignored lesson comes back
 * once, later, and then leaves you alone.
 *
 * Learned lessons are story flags ("tut-move", ...), so they are saved with the game and an
 * old save simply has none yet. Every lesson can be read again in Pause > Help, and the
 * tips can be switched off in Settings.
 */
const LESSONS = [
  { id: 'move', keys: 'W A S D', title: 'Moving', text: 'Walk. The arrow keys work too.',
    when: (g) => g.state.has('opening-woke'), done: (g, t) => t.walked > 140 },
  { id: 'look', keys: 'E', title: 'Looking and picking up', text: 'When a word appears over something, press E to look at it, pick it up or talk.',
    when: (g) => !!g.near && !g.near.node && !g.near.items, done: (g, t) => t.used },
  { id: 'sprint', keys: 'SHIFT', title: 'Sprinting', text: 'Hold to run. Running uses breath: the thin bar under your health.',
    when: (g, t) => g.state.has('opening-done') && t.walked > 600, done: (g, t) => t.sprinted > 0.6 },
  { id: 'weapons', keys: '1   2   Q', title: 'Spear and bow', text: '1 for the spear, 2 for the bow. Q swaps between them.',
    when: (g) => g.state.has('opening-done') && !!g.inventory.inSlot('bow'), done: (g, t) => t.swapped },
  { id: 'pack', keys: 'I', title: 'Your backpack', text: 'Everything you carry. Choose a piece of gear in it to equip it.',
    when: (g) => g.state.has('opening-done') && g.state.has('took-relic'), done: (g) => g.menus.current === 'inventory' },
  { id: 'journal', keys: 'J', title: 'Journal and goals', text: 'What you are trying to do, what you have found, and everything you have read.',
    when: (g, t) => g.state.has('opening-done') && (g.state.has('tut-pack') || t.since > 70), done: (g) => g.menus.current === 'journal' },
  { id: 'gather', keys: 'E', title: 'Gathering', text: 'Wood, stone and plants can be gathered. Stand still until it is done.',
    when: (g) => !!g.near && !!g.near.node && !g.near.locked, done: (g) => g.state.has('gathered') },
  { id: 'attack', keys: 'LEFT CLICK  or  F', title: 'Fighting with the spear', text: 'Strike. Hold, then let go, for a heavy blow that breaks a guard.',
    when: (g, t) => t.threat(g, 420) || t.atYard(g), done: (g) => g.player.hand === 'melee' && g.player.attackTime > 0 },
  { id: 'defend', keys: 'SPACE      RIGHT CLICK  or  G', title: 'Dodging and guarding', text: 'Space dodges through an attack. Right click raises your guard. Watch for the crouch before a strike.',
    when: (g, t) => t.threat(g, 300, true) || (g.state.has('tut-attack') && t.atYard(g)), done: (g) => g.player.dodgeTime > 0 || g.player.guarding },
  { id: 'bow', keys: 'HOLD LEFT CLICK  or  F', title: 'The bow', text: 'Hold to draw, aim with the mouse, let go to shoot. A full draw hits hardest. R changes arrows.',
    when: (g) => g.player.hand === 'bow' && g.inventory.count(g.player.arrow) > 0, done: (g, t) => t.shot },
  { id: 'heal', keys: 'H', title: 'Healing', text: 'Eat or use medicine from your pack. Berries, bitterleaf and roast meat all help.',
    when: (g, t) => g.player.health < g.player.maxHealth * 0.65 && t.healing(g) > 0, done: (g, t) => t.healed },
  { id: 'craft', keys: 'C', title: 'Making things', text: 'You have enough to make something. C opens the Make page of your backpack.',
    when: (g) => g.state.has('gathered') && g.crafting.list().some((r) => r.at === 'hand' && !g.crafting.problem(r)), done: (g) => g.menus.current === 'inventory' && g.menus.inventoryUI.tab === 'make' },
  { id: 'map', keys: 'M', title: 'The map', text: 'Only places you have seen are drawn. Click it to leave your own marks: they show on the compass.',
    when: (g, t) => g.state.has('reached-camp') || t.since > 240, done: (g) => g.menus.current === 'map' },
  { id: 'sneak', keys: 'X', title: 'Moving quietly', text: 'Slower, but much harder to see or hear. Z throws a stone to draw attention away.',
    when: (g, t) => t.nearCamp(g), done: (g) => g.player.sneaking },
  { id: 'torch', keys: 'T', title: 'Light', text: 'Light your torch. It burns down, and resin mends it.',
    when: (g) => (g.dusk > 0.55 || g.map.dark) && !!g.inventory.tool('torch') && !g.player.torchLit, done: (g) => g.player.torchLit },
  { id: 'save', keys: 'P', title: 'Saving', text: 'The game saves itself at fires and important moments. You can also save from the pause menu, except in a fight.',
    when: (g) => g.state.has('reached-camp'), done: (g, t) => t.shownFor > 9 }
];

class Tutorial {
  constructor(g) {
    this.g = g; this.el = document.getElementById('lesson'); this.keysEl = document.getElementById('lesson-keys'); this.textEl = document.getElementById('lesson-text');
    this.reset();
  }
  reset() { this.current = null; this.shownFor = 0; this.rest = 2; this.shows = {}; this.walked = 0; this.sprinted = 0; this.since = 0; this.used = false; this.swapped = false; this.shot = false; this.healed = false; this.last = null; this.hideCard(); }
  get on() { return Settings.values.tips !== false; }
  learned(id) { return this.g.state.has('tut-' + id); }

  /* What the player has been doing, measured cheaply every frame. */
  watch(dt) {
    const g = this.g, p = g.player, inv = g.inventory, l = this.last || {};
    const moved = l.x === undefined ? 0 : Math.hypot(p.x - l.x, p.y - l.y); if (moved < 30) this.walked += moved;
    if (p.sprinting && Math.hypot(p.vx, p.vy) > 150) this.sprinted += dt;
    if (l.hand && l.hand !== p.hand) this.swapped = true;
    const arrows = Object.keys(ARROWS).reduce((n, a) => n + inv.count(a), 0); if (l.hand === 'bow' && p.hand === 'bow' && arrows < l.arrows) this.shot = true;
    const food = this.healing(g); if (l.food !== undefined && food < l.food && p.health > l.health) this.healed = true;
    this.last = { x: p.x, y: p.y, hand: p.hand, arrows, food, health: p.health };
    if (g.state.has('opening-done')) this.since += dt;
  }
  healing(g) { return ['bitterleaf', 'poultice', 'roast', 'berries'].reduce((n, i) => n + g.inventory.count(i), 0); }
  /** Something nearby means you harm (and, with `coming`, is coming for you). */
  threat(g, r, coming) {
    const p = g.player; if (g.hollowfang && g.hollowfang.fighting) return true;
    return g.enemies.some((e) => !e.dead && !e.friendly && !(e instanceof PracticeTarget) && !(e instanceof SparringPost) && (e instanceof Animal ? e.kind === 'boar' : true) && distance(e.x, e.y, p.x, p.y) < r && (!coming || e.engaged || e.hostile && e instanceof Animal));
  }
  atYard(g) { const y = g.map.places && g.map.places.yard; return g.map.id === 'island' && !!y && distance(g.player.x, g.player.y, y.x, y.y) < 260; }
  nearCamp(g) { if (g.map.id !== 'island') return false; const p = g.player; return CAMPS.some((c) => distance(p.x, p.y, c.x, c.y) < c.r + 520 && !(g.camps.get(c.id) || {}).cleared); }
  /** Called by the game whenever E does something. */
  pressedE() { this.used = true; }

  update(dt) {
    const g = this.g; this.watch(dt);
    const free = g.mode === 'play' && !g.dialogue.active && !g.menus.current && !g.player.dead;
    // Learning happens even with tips off, and even while a menu is open (opening the pack is the lesson).
    for (const L of LESSONS) if (!this.learned(L.id) && (L.id === this.current?.id || L.id !== 'save') && L.done(g, this)) this.learn(L);
    if (!this.on || !free) { if (this.current && !free) this.hideCard(true); return; }
    if (this.current) {
      this.el.classList.add('show'); this.shownFor += dt;
      if (this.shownFor > 18) { this.rest = 40; this.hideCard(); }             // ignored: leave it for a while
      return;
    }
    this.rest -= dt; if (this.rest > 0) return;
    const L = LESSONS.find((x) => !this.learned(x.id) && (this.shows[x.id] || 0) < 2 && x.when(g, this)); if (!L) { this.rest = 0.25; return; }      // look again in a moment, not every frame
    this.shows[L.id] = (this.shows[L.id] || 0) + 1; this.current = L; this.shownFor = 0;
    this.keysEl.textContent = L.keys; this.textEl.textContent = L.text; this.el.classList.remove('learned'); this.el.classList.add('show');
  }
  learn(L) {
    this.g.state.set('tut-' + L.id);
    if (this.current && this.current.id === L.id) { this.el.classList.add('learned'); this.current = null; this.rest = 3; setTimeout(() => { if (!this.current) this.el.classList.remove('show', 'learned'); }, 1100); }
  }
  hideCard(keep) { if (!keep) this.current = null; if (this.el) this.el.classList.remove('show'); }

  /** A save from before the tutorial: someone who has got this far knows how to walk. */
  fromOldSave() {
    const s = this.g.state; if (!s.has('reached-camp') || s.has('tut-move')) return;
    for (const id of ['move', 'look', 'sprint', 'weapons', 'pack', 'journal', 'gather']) s.flags.add('tut-' + id);
  }
  /** Pause > Help: every lesson, learned or not, and a way to see them all again. */
  renderHelp(list) {
    list.innerHTML = '';
    for (const L of LESSONS) {
      const row = document.createElement('div'); row.className = 'lesson-row' + (this.learned(L.id) ? ' learned' : '');
      const k = document.createElement('kbd'); k.textContent = L.keys; const t = document.createElement('b'); t.textContent = L.title; const d = document.createElement('span'); d.textContent = L.text;
      row.append(k, t, d); list.appendChild(row);
    }
  }
  again() { for (const L of LESSONS) { this.g.state.flags.delete('tut-' + L.id); } this.shows = {}; this.rest = 1; this.walked = 0; this.sprinted = 0; this.used = this.swapped = this.shot = this.healed = false; }
}
