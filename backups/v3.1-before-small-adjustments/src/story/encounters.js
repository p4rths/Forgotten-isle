'use strict';
/*
 * encounters.js — the island going about its business without you: a hunt, a fight
 * between two creatures, a light in the trees, visitors at the old campsite, a voice
 * in a cave, the tall one on a cliff. Plus three things that happen in one place only:
 * the bootprints that grow, the shelter somebody has just left, and the silent forest.
 *
 * Each roaming encounter happens once. The director waits a while between them, and
 * only picks one that suits where you are, so they never pile up.
 */
const MARKS = [
  { id: 'mark-sea', x: 3020, y: 4930, glyph: 'wave', shape: 'Three waves, one above the other.', word: 'THE SEA BRINGS' },
  { id: 'mark-sleeper', x: 3470, y: 4170, glyph: 'eye', shape: 'An eye, closed.', word: 'THE SLEEPER' },
  { id: 'mark-again', x: 4980, y: 3520, glyph: 'spiral', shape: 'A spiral that never quite closes.', word: 'BACK, AGAIN' },
  { id: 'mark-seven', x: 1560, y: 2420, glyph: 'seven', shape: 'Seven short strokes. The last is cut deeper.', word: 'SEVEN TIMES' },
  { id: 'mark-keeper', x: 6040, y: 2860, glyph: 'hand', shape: 'An open hand, with the symbol in the palm.', word: 'UNTIL THE KEEPER' },
  { id: 'mark-door', x: 3700, y: 1400, glyph: 'door', shape: 'A doorway with nothing inside it.', word: 'OPENS THE DOOR' }
];

const Encounters = {
  /** Built with the island: the abandoned shelter and the carved marks. */
  build(map) {
    const P = map.places, s = Wildlands.free(map, 3320, 4330, 60); P.lastShelter = s; CampBuilder.clear(map, { x: s.x, y: s.y, r: 95 });
    const C = CampPainter.set; map.addProp(CampPainter.ground(makeRng(77), 80, 60), s.x, s.y + 4, { flat: true }); map.addProp(C.leanto, s.x - 22, s.y - 40); map.addBox(s.x - 66, s.y - 60, 88, 20);
    map.addProp(C.firepit, s.x + 40, s.y + 10); map.addCircle(s.x + 40, s.y + 8, 18, { low: true }); map.addProp(C.spit, s.x + 40, s.y + 12); map.addProp(C.bed[1], s.x - 30, s.y - 8, { flat: true });
    P.lastFire = { x: s.x + 40, y: s.y + 10 }; P.lastNote = { x: s.x - 60, y: s.y + 14 }; map.addProp(Structures.set.papers, P.lastNote.x, P.lastNote.y, { flat: true });
    P.growing = { x: 2810, y: 4120 };
    for (const m of MARKS) { const q = Wildlands.free(map, m.x, m.y, 30); m.at = q; const rock = Sprites.set.rock[5] || Sprites.set.rock[0]; map.addProp(null, q.x, q.y, { draw: (ctx) => { ctx.drawImage(rock.canvas, q.x - rock.ax, q.y - rock.ay, rock.w, rock.h); Encounters.glyph(ctx, m.glyph, q.x, q.y - rock.ay * 0.55, 9, game.state.has('saw-' + m.id) ? 'rgba(150,215,255,0.8)' : 'rgba(24,30,34,0.8)'); } }); map.addCircle(q.x, q.y - 4, 20); }
  },
  /** The carved shapes, drawn with a few strokes. */
  glyph(ctx, kind, x, y, s, color) {
    ctx.save(); ctx.translate(x, y); ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.lineCap = 'round'; ctx.beginPath();
    if (kind === 'wave') for (let k = -1; k <= 1; k++) { ctx.moveTo(-s, k * s * 0.6); ctx.quadraticCurveTo(-s / 2, k * s * 0.6 - s * 0.4, 0, k * s * 0.6); ctx.quadraticCurveTo(s / 2, k * s * 0.6 + s * 0.4, s, k * s * 0.6); }
    else if (kind === 'eye') { ctx.moveTo(-s, 0); ctx.quadraticCurveTo(0, s * 0.9, s, 0); for (const k of [-0.5, 0, 0.5]) { ctx.moveTo(k * s, s * 0.42); ctx.lineTo(k * s * 1.2, s * 0.8); } }
    else if (kind === 'spiral') for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 1.8, r = s * i / 40; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(0, 0); }
    else if (kind === 'seven') for (let i = 0; i < 7; i++) { const x0 = -s + i * s / 3; ctx.moveTo(x0, -s * 0.7); ctx.lineTo(x0, s * 0.7); }
    else if (kind === 'hand') { ctx.moveTo(-s * 0.5, s); ctx.lineTo(-s * 0.5, -s * 0.1); for (let i = 0; i < 4; i++) { const fx = -s * 0.5 + i * s / 3; ctx.moveTo(fx, -s * 0.1); ctx.lineTo(fx, -s); } ctx.moveTo(s * 0.5, s); ctx.lineTo(s * 0.5, -s * 0.1); ctx.moveTo(s * 0.5, s * 0.1); ctx.lineTo(s, -s * 0.4); }
    else if (kind === 'door') { ctx.moveTo(-s * 0.6, s); ctx.lineTo(-s * 0.6, -s * 0.4); ctx.quadraticCurveTo(0, -s * 1.2, s * 0.6, -s * 0.4); ctx.lineTo(s * 0.6, s); }
    ctx.stroke(); ctx.restore();
  },
  marksFound(state) { return MARKS.filter((m) => state.has('saw-' + m.id)).length; },

  /* ---------- Things to look at ---------- */
  setup(g, map, look) {
    const P = map.places, has = (f) => g.state.has(f), I = g.interactions;
    look('growing', P.growing, ['The bootprints are wrong here. Each one is a little longer than the one before.', 'The stride is getting longer too. By the treeline they are twice the size of mine.', 'Nothing grows while it walks. Nothing should.'], { reach: 70 });
    look('lastshelter', { x: P.lastShelter.x - 20, y: P.lastShelter.y - 16 }, ['A lean-to. Not old, like the camp. The cut ends of the branches are still white.', 'Somebody slept here last night. The bedroll is still warm on one side.'], { reach: 70 });
    I.add({ id: 'lastfire', label: 'Look at the fire', x: P.lastFire.x, y: P.lastFire.y, reach: 54, fresh: () => !has('saw-lastfire'), run: async () => { g.state.set('saw-lastfire'); await g.dialogue.say(['The ash is warm. Someone kicked earth over the flames, not long ago.', 'There is a fish on the spit, cooked and not eaten. They left in a hurry.', 'They heard me coming.']); if (!has('took-lastfish')) { g.state.set('took-lastfish'); g.story.give(g, 'roast', 1); } } });
    I.add({ id: 'lastnote', label: 'Read the message', x: P.lastNote.x, y: P.lastNote.y, reach: 50, fresh: () => !has('read-unfinished'), run: async () => { await g.story.readDocument(g, 'unfinished', has('read-unfinished')); g.state.set('read-unfinished'); g.autosave(); } });
    for (const m of MARKS) look(m.id, { x: m.at.x, y: m.at.y + 14 }, () => [m.shape, ...this.markLine(g, m)], { reach: 60, label: 'Look at the carving', again: null, reward: () => { if (g.journal.addDocument('marks')) g.hud.journalNote(); } });
  },
  markLine(g, m) { const n = this.marksFound(g.state) + (g.state.has('saw-' + m.id) ? 0 : 1); return n >= 6 ? ['That is all of them. Read in the right order, they say something.'] : n >= 3 ? ['The same hand cut this as the others. They are not decoration. They are words.'] : ['I have seen this cut somewhere before. I am sure of it.']; },

  /* ---------- The director ---------- */
  reset() { this.timer = 70; this.busy = null; this.silent = 0; },
  update(dt, g) {
    if (g.map.id !== 'island' || g.mode !== 'play' || !g.state.has('opening-done') || g.dialogue.active) return; const p = g.player, has = (f) => g.state.has(f);
    this.silentForest(dt, g);
    if (this.timer === undefined) this.reset(); this.timer -= dt; if (this.timer > 0 || g.inCombat || g.dread > 0.3) return; this.timer = 8;
    for (const e of this.list) if (!has('enc-' + e.id) && e.fits(g, p)) { g.state.set('enc-' + e.id); this.timer = 100 + Math.random() * 80; e.run(g, p); return; }
  },
  /** Somewhere ahead of you, out of reach but in view. */
  ahead(g, p, d, spread = 0.6) { for (let i = 0; i < 12; i++) { const a = p.facing + (Math.random() - 0.5) * spread * 2, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.8; if (g.map.clearance(x, y) > 40 && !g.camps.list.some((c) => distance(x, y, c.x, c.y) < c.def.r + 200)) return { x, y, a }; } return null; },
  wild(g, kind, x, y) { const e = new Raider(kind, { id: 'wild' + Math.round(g.time * 10), x, y, job: 'guard' }, null); e.wild = true; g.enemies.push(e); return e; },
  list: [
    { id: 'hunt', fits: (g, p) => g.map.forest.sample(p.x, p.y) > 0.3 && g.state.has('reached-camp'), run(g, p) {
      const q = Encounters.ahead(g, p, 430); if (!q) return; const deer = new Animal('deer', q.x, q.y); deer.heading = q.a + Math.PI / 2; deer.setState('flee'); g.enemies.push(deer);
      const h = Encounters.wild(g, 'cutter', q.x - Math.cos(q.a + Math.PI / 2) * 160, q.y - Math.sin(q.a + Math.PI / 2) * 130); h.hunt(deer, g); h.preyT = 12; g.audio.play('rustle'); g.wait(0.8).then(() => g.hud.whisper('Something is hunting, just ahead.')); } },
    { id: 'peddler', fits: (g, p) => g.state.has('reached-camp') && !g.state.has('bram-met') && regionAt(g.map, p.x, p.y).id === 'forest' && trailDistance(p.x, p.y) < 160, run: (g, p) => Tales.peddler(g, p) },
    { id: 'duel', fits: (g, p) => g.state.has('cleared-any') || g.state.playTime > 1500, run(g, p) {
      const q = Encounters.ahead(g, p, 520); if (!q) return; const a = Encounters.wild(g, 'crag', q.x - 40, q.y), b = Encounters.wild(g, 'brute', q.x + 40, q.y); a.hunt(b, g); b.hunt(a, g); a.preyT = b.preyT = 40; g.audio.play('slam'); g.wait(0.6).then(() => g.hud.whisper('Two of them, fighting each other. They have not seen me.')); } },
    { id: 'light', fits: (g, p) => g.dusk > 0.5 && g.map.forest.sample(p.x, p.y) > 0.4, run(g, p) { const q = Encounters.ahead(g, p, 380); if (q) g.projectiles.push(new Wisp(q.x, q.y)); } },
    { id: 'raid', fits: (g, p) => g.state.has('reached-camp') && g.state.has('read-note') && distance(p.x, p.y, g.map.places.camp.x, g.map.places.camp.y) < 900 && distance(p.x, p.y, g.map.places.camp.x, g.map.places.camp.y) > 450, run(g, p) {
      const c = g.map.places.camp; for (const [dx, dy, k] of [[-40, -20, 'cutter'], [50, 10, 'cutter'], [0, 60, 'slinger']]) { const e = Encounters.wild(g, k, c.x + dx, c.y + dy); e.job = k === 'slinger' ? 'guard' : 'smith'; e.facing = Math.atan2(-dy, -dx); } g.hud.whisper('There is somebody at the campsite.'); } },
    { id: 'cave', fits: (g, p) => ['lakemouth', 'fallsCave'].some((k) => g.map.places[k] && distance(p.x, p.y, g.map.places[k].x, g.map.places[k].y) < 320), run(g) { g.audio.play('hollow'); g.wait(2.2).then(() => { g.audio.murmur('again, again', { distort: 0.8, volume: 0.6, pitch: 70 }); g.hud.whisper('Something down there said a word. It sounded like my name.'); }); } },
    { id: 'cliff', fits: (g, p) => g.map.heights.sample(p.x, p.y) > 0.5 && !g.story.tall.on, run(g, p) { const q = Encounters.ahead(g, p, 480, 0.9); if (!q) return; const T = g.story.tall; T.appear(q.x, q.y, 0, 9); T.stopAndLook(p); g.audio.play('hollow'); g.wait(5).then(() => { if (T.on) T.vanish(); }); } }
  ],

  /* ---------- The silent forest ---------- */
  silentForest(dt, g) {
    const p = g.player, has = (f) => g.state.has(f);
    if (!this.silent && !has('silent-forest') && has('saw-lastshelter') && g.shade > 0.55 && !g.inCombat && regionAt(g.map, p.x, p.y).id === 'forest' && distance(p.x, p.y, g.map.places.lastShelter.x, g.map.places.lastShelter.y) > 500) { g.state.set('silent-forest'); this.silent = 0.01; this.run(g); }
  },
  async run(g) {
    const p = g.player, P = (a, d) => ({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d });
    g.story.hush = 1; g.hud.whisper('The wind has stopped.'); await g.wait(2.6);
    const q = P(p.facing + 1.2, 130); if (g.map.clearance(q.x, q.y) > 20) { const r = new Animal('rabbit', q.x, q.y); r.heading = p.facing - 0.3; r.setState('flee'); g.enemies.push(r); g.audio.play('rustle'); } await g.wait(2.4);
    const behind = p.facing + Math.PI; for (let i = 0; i < 5; i++) { g.audio.play('step', { surface: 'grass', loud: 0.3 + i * 0.2 }); await g.wait(0.62 - i * 0.04); }
    g.hud.whisper('Footsteps. Right behind me.'); await g.wait(1.2); await g.dialogue.say(['I turn round.', 'Nothing. No prints in the moss but mine.', 'Then the wind comes back, all at once, as if nothing happened.']); g.story.hush = 0; this.silent = 0;
  }
};

/** A pale light between the trees. It keeps its distance and goes out when you get close. */
class Wisp {
  constructor(x, y) { this.x = x; this.y = y; this.t = 0; this.remove = false; this.k = 0; }
  update(dt, g) { const p = g.player, d = distance(p.x, p.y, this.x, this.y); this.t += dt; const a = Math.atan2(this.y - p.y, this.x - p.x); if (d < 260) { this.x += Math.cos(a) * 60 * dt; this.y += Math.sin(a) * 60 * dt; } this.k = d < 150 || this.t > 40 ? Math.max(0, this.k - dt) : Math.min(1, this.k + dt * 0.5); if (this.t > 2 && this.k <= 0) this.remove = true; }
  get sortY() { return this.y; } set sortY(v) {}
  draw(ctx, r) { const k = this.k * (0.75 + 0.25 * Math.sin(this.t * 3)), y = this.y - 30 + Math.sin(this.t * 1.3) * 6; r.glows.push((c) => { Brush.softEllipse(c, this.x, y, 22, 22, '160,220,255', 0.5 * k); Brush.softEllipse(c, this.x, y, 6, 6, '240,250,255', 0.9 * k); }); }
  addLight(L) { L.add(this.x, this.y - 30, 160, '140,200,255', 0.6 * this.k); }
}
