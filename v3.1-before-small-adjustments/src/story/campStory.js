'use strict';
/*
 * campStory.js — everything you can press E on in a camp, and the fires that burn there.
 * The camps themselves are in data/camps.js; who lives there is in systems/camps.js.
 */
const CampStory = {
  setup(g, map) {
    const I = g.interactions, has = (f) => g.state.has(f), say = (lines) => g.dialogue.say(lines);
    for (const c of g.camps.list) {
      const S = c.site, d = c.def, at = (q, dy = 0) => ({ x: d.x + q[0], y: d.y + q[1] + dy }), fighting = () => c.alive.some((e) => e.level === 3 && !e.prey);
      // --- Storage ---
      I.add({ id: `camp-${d.id}-chest`, x: S.chest.x, y: S.chest.y + 6, reach: 54, get label() { return c.looted ? 'Empty' : 'Open the chest'; }, fresh: () => !c.looted, run: async () => {
        if (c.looted) return say(['Empty. They will not fill it again.']);
        if (fighting()) { g.audio.play('deny'); return g.hud.toast('Not while they are fighting you.'); }
        if (d.size !== 'small' && d.size !== 'empty' && !c.cleared && !c.hasKey) { g.audio.play('deny'); return say([d.size === 'guardian' ? 'A lid of stone, fitted so well there is no gap for a blade. It is waiting for something to let go of it.' : 'Locked, with a heavy hook through the hasp. One of them will have the key.']); }
        c.looted = true; g.audio.play('click2'); g.noise(S.chest.x, S.chest.y, 150, { thing: true }); for (const id in d.gives) g.story.give(g, id, d.gives[id]); g.state.set('looted-camp'); if (!fighting()) g.camps.saveWhenCalm = true;
      } });
      for (const s of S.sacks) I.add({ id: `camp-${d.id}-${s.key}`, x: s.x, y: s.y, reach: 40, label: 'Take what is in the sack', when: () => !c.used.has(s.key), fresh: () => true, run: () => {
        c.used.add(s.key); g.audio.play('rustle'); g.noise(s.x, s.y, 90, { thing: true }); const pick = [['berries', 3], ['fibre', 3], ['feather', 2], ['arrow', 3], ['meat', 1], ['stone', 3], ['bone', 2], ['resin', 1]], rng = makeRng(hash2(s.x, s.y + c.wave) * 1e6 | 0);
        for (let i = 0; i < 2; i++) { const [id, n] = rng.pick(pick); g.story.give(g, id, n); } g.state.set('stole-sack');
      } });
      // --- Clues ---
      for (const u of d.clues || []) I.add({ id: `camp-${d.id}-${u.id}`, x: d.x + u.at[0], y: d.y + u.at[1] + 6, reach: 54, label: u.label, fresh: () => !has('saw-' + u.id), run: async () => {
        if (u.when === 'calm' && c.alive.length && !c.cleared) { g.audio.play('deny'); return say(['Not with them standing right here.']); }
        const first = g.state.set('saw-' + u.id); if (first) g.audio.play(u.sound || 'discover'); await say(first || !u.doc ? u.lines : [u.lines[0]]);
        if (u.doc) await g.story.readDocument(g, u.doc, !first); if (first && u.give) for (const id in u.give) g.story.give(g, id, u.give[id]); if (u.flag) g.state.set(u.flag); if (first) g.camps.saveWhenCalm = true;
      } });
      if (d.secret) { const q = at(d.secret.at); I.add({ id: `camp-${d.id}-secret`, x: q.x, y: q.y, reach: 46, label: d.secret.label, when: () => !c.secret, run: async () => { if (fighting()) return; c.secret = true; g.audio.play('creak'); await say(d.secret.lines); for (const id in d.secret.gives) g.story.give(g, id, d.secret.gives[id]); g.state.set('found-hoard'); g.camps.saveWhenCalm = true; } }); }

      // --- Ways in ---
      for (const L of S.logs) I.add({ id: `camp-${d.id}-${L.key}`, x: L.x, y: L.y + 8, reach: 60, label: 'Cut the rope holding the logs', when: () => !c.used.has(L.key) && !c.cleared, run: () => {
        c.used.add(L.key); g.audio.play('crack'); g.projectiles.push(new RollingLogs(L.x, L.y, L.angle)); g.noise(L.x, L.y, 420, { thing: true }); if (g.state.set('rolled-logs')) g.hud.hint('Logs roll along the ground. Anything in the way is knocked flat.', 5);
      } });
      for (const ch of S.chimes) I.add({ id: `camp-${d.id}-${ch.key}`, x: ch.x, y: ch.y, reach: 40, label: 'Cut the bones down quietly', when: () => !c.used.has(ch.key) && g.player.sneaking, run: () => { c.used.add(ch.key); g.audio.play('click2'); g.state.set('cut-chimes'); } });
      if (S.horn) I.add({ id: `camp-${d.id}-horn`, x: S.horn.x, y: S.horn.y + 6, reach: 46, label: S.horn.kind === 'drum' ? 'Slit the drumskin' : 'Pack the horn with moss', when: () => !c.silenced && !c.cleared && !c.rung, run: () => {
        if (fighting()) return; c.silenced = true; g.audio.play('rustle'); g.noise(S.horn.x, S.horn.y, 120, { thing: true }); g.hud.toast(S.horn.kind === 'drum' ? 'Nobody will be calling for help on that.' : 'Whoever blows it next will get a mouthful of moss.'); g.state.set('silenced-alarm');
      } });
      for (const o of S.obelisks) I.add({ id: `camp-${d.id}-${o.key}`, x: o.x, y: o.y + 8, reach: 52, label: 'Lay the object against the stone', when: () => !c.used.has(o.key), run: async () => {
        if (!g.inventory.count('relic')) return say(['The stone hums, and something in it answers whoever is closest. Not me. I have nothing it wants.']);
        c.used.add(o.key); g.audio.play('stone'); g.renderer.white = 0.3; g.tween(0.8, (k) => { g.renderer.white = 0.3 * (1 - k); }); g.noise(o.x, o.y, 300, { thing: true }); g.state.set('doused-stone');
        if (g.state.set('learned-stones')) await say(['The symbol on the stone goes dark the moment the metal touches it.', c.beaconsLit ? 'Something in the watch stops being quite so sure of itself. There is another stone.' : 'Something in the watch stops being quite so sure of itself.']);
      } });
      if (S.cage) I.add({ id: `camp-${d.id}-cage`, x: S.cage.x, y: S.cage.y + 8, reach: 56, label: 'Lift the cage door', when: () => !c.used.has(S.cage.key) && !c.cleared, run: () => {
        c.used.add(S.cage.key); g.audio.play('creak'); g.audio.play('snort', { deep: true }); const b = new Animal('boar', S.cage.x, S.cage.y + 24); b.heading = Math.atan2(b.y - c.y, b.x - c.x); b.setState('flee'); g.enemies.push(b);
        const near = c.alive.filter((e) => e.level < 3 && !e.perch && !e.spec.leader).sort((a, q) => distance(a.x, a.y, b.x, b.y) - distance(q.x, q.y, b.x, b.y)).slice(0, 3); for (const e of near) e.hunt(b, g); g.state.set('freed-boar');
      } });
    }
  },

  /* ---------- Fires ---------- */
  drawGlow(ctx, t, g) {
    const c = g.camera; for (const camp of g.camps.list) for (const f of camp.site.fires) {
      if (f.x < c.left - 60 || f.x > c.left + c.viewW + 60 || f.y < c.top - 60 || f.y > c.top + c.viewH + 90) continue; const k = this.heat(camp, f); if (!k) continue;
      g.story.flame(ctx, f.x, f.y + 2, t + f.x, k * (f.big ? 1.25 : 0.9), camp.def.blue || f.blue ? [[20, 80, 255], [70, 180, 255], [220, 246, 255]] : [[255, 90, 20], [255, 180, 60], [255, 240, 190]]);
    }
  },
  /** How big the flames are: they burn low once a camp is empty, and only glow in the Quiet Camp. */
  heat(camp, f) { if (camp.def.cold) return 0; if (camp.def.embers) return camp.cleared ? 0 : 0.35; return camp.cleared && !camp.def.blue ? 0.6 : 1; },
  addLights(L, t, g) {
    const flick = 0.9 + Math.sin(t * 11) * 0.05 + Math.sin(t * 17.3) * 0.05, p = g.player;
    for (const camp of g.camps.list) { if (distance(p.x, p.y, camp.x, camp.y) > 1400) continue; for (const f of camp.site.fires) { const k = this.heat(camp, f); if (k) L.add(f.x, f.y - 12, (f.big ? 360 : 280) * flick * (0.5 + k * 0.5), camp.def.blue || f.blue ? '90,160,240' : '255,160,80', 0.9 * k); } for (const o of camp.site.obelisks) if (!camp.used.has(o.key)) L.add(o.x, o.y - 50, 150, '90,170,230', 0.5); }
  },
  /** Smoke and sparks, only near you. */
  update(dt, g) {
    const p = g.player; for (const camp of g.camps.list) { if (Math.abs(p.x - camp.x) > 900 || Math.abs(p.y - camp.y) > 700) continue; for (const f of camp.site.fires) { const k = this.heat(camp, f); if (k && Math.random() < dt * 7 * k) g.particles.spawn(f.x + (Math.random() - 0.5) * 14, f.y - 4, { vx: (Math.random() - 0.5) * 12, vz: 34 + Math.random() * 36, life: 1.4, size: 1.2, color: camp.def.blue || f.blue ? '140,200,255' : '255,165,70', glow: true }); if (Math.random() < dt * (k ? 1.6 : 0.3)) g.particles.spawn(f.x, f.y - 16, { kind: 'puff', vx: 8, vz: 26, life: 4, size: 6, grow: 26, color: '120,116,110', alpha: 0.18 }); } }
  }
};

/** Logs set loose from a stack. They roll a short way and flatten what they meet. */
class RollingLogs {
  constructor(x, y, a) { this.x = x; this.y = y; this.a = a; this.t = 0; this.hit = new Set(); this.remove = false; this.spin = 0; }
  update(dt, g) {
    this.t += dt; const v = 300 * (1 - smoothstep(1.2, 2, this.t)); this.x += Math.cos(this.a) * v * dt; this.y += Math.sin(this.a) * v * dt; this.spin += v * dt / 9; if (this.t > 2) { this.remove = true; return; }
    if (Math.random() < dt * 18) g.particles.spawn(this.x, this.y, { kind: 'puff', vz: 12, life: 0.7, size: 5, grow: 16, color: '120,104,80', alpha: 0.4 }); if (Math.random() < dt * 6) g.audio.play('thud');
    const nx = -Math.sin(this.a), ny = Math.cos(this.a), hits = (e) => { const dx = e.x - this.x, dy = e.y - this.y, along = dx * Math.cos(this.a) + dy * Math.sin(this.a), side = dx * nx + dy * ny; return Math.abs(along) < 18 + (e.radius || 10) && Math.abs(side) < 52; };
    for (const e of g.enemies) if (!e.dead && !this.hit.has(e) && !e.perch && v > 60 && hits(e)) { this.hit.add(e); e.takeDamage(e.spec && e.spec.leader ? 40 : 60, Math.cos(this.a) * 300, Math.sin(this.a) * 300, { kind: 'log', poise: 999 }); }
    const p = g.player; if (!this.hit.has(p) && v > 60 && hits(p)) { this.hit.add(p); p.takeDamage(18, this.x, this.y, g); }
  }
  get sortY() { return this.y; } set sortY(v) {}
  draw(ctx) { const nx = -Math.sin(this.a) * 1, ny = Math.cos(this.a) * 0.7; for (let i = -1; i <= 1; i++) { const ox = nx * i * 30 + Math.sin(this.spin + i) * 2, oy = ny * i * 30 - 8; drawLimb(ctx, [{ x: this.x + ox - nx * 12, y: this.y + oy - ny * 12 }, { x: this.x + ox + nx * 12, y: this.y + oy + ny * 12 }], 13, '#6f5338', '#a8835a'); ctx.fillStyle = '#d3b17c'; ctx.beginPath(); ctx.ellipse(this.x + ox + nx * 12, this.y + oy + ny * 12, 4, 6, 0, 0, TAU); ctx.fill(); } }
}
