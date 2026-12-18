'use strict';
/*
 * wildlife.js — ordinary animals. They have their own lives: wandering, grazing,
 * sleeping at night, and noticing you. Running is loud, walking is quiet.
 *
 *   deer, rabbit   run from you
 *   boar           holds its ground. It warns you first; back away and nothing happens
 *
 * `Wildlife` keeps a handful alive around the player, always placed out of sight.
 */
class Animal extends Enemy {
  constructor(kind, x, y) {
    super(`${kind}-${x | 0}-${y | 0}`, x, y, CONFIG.wildlife[kind]); this.kind = kind; this.spec = CONFIG.wildlife[kind];
    this.radius = { deer: 13, rabbit: 6, boar: 14 }[kind]; this.steady = { deer: 20, rabbit: 5, boar: 46 }[kind]; this.hitParticles = { color: '150,30,24' };
    this.stag = Math.random() < 0.4; this.graze = 0; this.lie = 0; this.low = 0; this.run = 0; this.roll = 0; this.facing = Math.random() * TAU; this.next = 1 + Math.random() * 4; this.state = 'graze'; this.zig = 0;
  }
  get hostile() { return this.kind === 'boar' ? this.engaged || this.state === 'warn' : !this.dead; }
  get engaged() { return this.kind === 'boar' && ['windup', 'charge', 'tired', 'face'].includes(this.state); }
  /** The body is longer than it is wide, so measure to a short line. */
  distanceTo(x, y) { const L = BEASTS[this.kind].len * 0.5, c = Math.cos(this.facing), s = Math.sin(this.facing), t = clamp((x - this.x) * c + (y - this.y) * s, -L, L * 1.3); return Math.max(0, distance(x, y, this.x + c * t, this.y + s * t) - this.radius * 0.8); }
  /** How far away this animal can sense the player right now. */
  noticeRange(p) { const speed = Math.hypot(p.vx, p.vy), noise = speed > 160 ? 1.5 : speed > 30 ? 0.85 : 0.6; return this.spec.notice * noise * (this.state === 'sleep' ? 0.45 : 1); }
  think(dt, g) {
    const p = g.player, d = distance(p.x, p.y, this.x, this.y), S = this.spec, T = this.stateTime, away = Math.atan2(this.y - p.y, this.x - p.x); let graze = 0, lie = 0, low = 0;
    if (this.dead) { this.stop(dt, 8); this.roll = damp(this.roll, 1.35, 7, dt); this.moveAmount = 0; if (T > 70) this.remove = true; return; }
    if (d > 1500) this.remove = true;
    const calm = ['graze', 'wander', 'sleep'].includes(this.state);
    if (calm && !p.dead && d < this.noticeRange(p)) { this.setState(this.kind === 'boar' ? 'warn' : 'alert'); if (this.kind === 'boar') g.audio.play('snort'); }

    switch (this.state) {
      case 'graze': this.stop(dt); graze = this.kind === 'boar' || T % 6 > 1.6 ? 1 : 0; if (T > this.next) { this.next = 3 + Math.random() * 6; if (g.dusk > 0.7 && this.kind !== 'boar' && Math.random() < 0.7) this.setState('sleep'); else { this.goal = this.away(g, Math.random() * TAU, 70 + Math.random() * 130); this.setState('wander'); } } break;
      case 'wander': if (this.moveTowards(this.goal.x, this.goal.y, S.walk, dt, 4) < 16 || T > 7) this.setState('graze'); this.face(dt, 4); break;
      case 'sleep': this.stop(dt); lie = 1; graze = 0.7; if (g.dusk < 0.6) this.setState('graze'); break;
      case 'alert':                                                     // head up, still, deciding
        this.stop(dt); this.facing = dampAngle(this.facing, away + Math.PI, 5, dt); if (d < this.noticeRange(p) * 0.72 || T > 1.3 && d < this.noticeRange(p)) this.flee(g); else if (T > 3.2) this.setState('graze'); break;
      case 'flee': {
        this.zig += dt; const a = this.heading + (this.kind === 'rabbit' ? Math.sin(this.zig * 5) * 0.8 : 0); this.vx = damp(this.vx, Math.cos(a) * S.run, 6, dt); this.vy = damp(this.vy, Math.sin(a) * S.run, 6, dt); this.face(dt, 9);
        this.look = (this.look || 0) - dt; if (this.look <= 0) { this.look = 0.16; this.heading = this.openWay(g, away, T > 0.4 && this.realSpeed < S.run * 0.4); }
        if (d > 560 && T > 1.5) this.setState('graze'); break;
      }
      /* --- boars --- */
      case 'warn':                                                      // pawing the ground: your chance to back off
        this.stop(dt); this.facing = dampAngle(this.facing, away + Math.PI, 6, dt); low = 0.6; if (T % 0.6 < dt) { g.audio.play('step', { surface: 'grass', loud: 1 }); g.particles.burst(this.x + Math.cos(this.facing) * 12, this.y, 4, { speed: 40, vz: 40, gravity: 200, life: 0.5, size: 2, color: '86,70,52' }); }
        if (d > S.notice * 1.35) this.setState('graze'); else if (T > 2.2 || d < 85) { this.setState('windup'); g.audio.play('snort', { deep: true }); } break;
      case 'face': this.moveTowards(p.x, p.y, S.walk * 1.6, dt); this.facing = dampAngle(this.facing, away + Math.PI, 6, dt); if (p.dead || distance(this.x, this.y, this.homeX, this.homeY) > 620 || d > 460) { this.homeX = this.x; this.homeY = this.y; this.setState('graze'); } else if (T > 0.9) { this.setState('windup'); g.audio.play('snort', { deep: true }); } break;
      case 'windup': this.stop(dt, 12); low = 1; if (T < S.windup - 0.15) this.facing = dampAngle(this.facing, away + Math.PI, 9, dt); if (T > S.windup) { this.setState('charge'); this.hasHit = false; } break;
      case 'charge':
        low = 0.8; this.vx = Math.cos(this.facing) * S.run; this.vy = Math.sin(this.facing) * S.run;
        if (!this.hasHit && distance(this.x + Math.cos(this.facing) * 20, this.y + Math.sin(this.facing) * 20, p.x, p.y) < 25) { if (p.takeDamage(S.damage, this.x, this.y, g, this)) g.audio.play('thud'); this.hasHit = true; }
        if (this.state === 'charge' && (T > 0.85 || (T > 0.15 && this.realSpeed < 60))) { if (this.realSpeed < 60) { g.audio.play('thud'); g.camera.addShake(3); } this.setState('tired'); } break;
      case 'tired': this.stop(dt, 6); graze = 0.3; if (T > 1.1) this.health < this.maxHealth * 0.25 ? this.flee(g) : this.setState('face'); break;
    }
    const k = 8; this.graze = damp(this.graze, graze, 5, dt); this.lie = damp(this.lie, lie, 3, dt); this.low = damp(this.low, low, k, dt); this.run = damp(this.run, smoothstep(90, 190, this.realSpeed || 0), k, dt); this.stride += (this.realSpeed || 0) * dt / lerp(8, 20, this.run) * (this.kind === 'rabbit' ? 1.5 : 1);
  }
  face(dt, rate) { if (Math.hypot(this.vx, this.vy) > 10) this.facing = dampAngle(this.facing, Math.atan2(this.vy, this.vx), rate, dt); }
  /**
   * Which way to run: tries sixteen directions, walks a feeler along each, and scores it by how far
   * it gets before something is in the way, how well it leads away from you, and how little it turns.
   */
  openWay(g, away, stuck) {
    let best = this.heading, top = -Infinity; const r = this.radius + 4;
    for (let i = 0; i < 16; i++) {
      const a = away + i * TAU / 16, c = Math.cos(a), s = Math.sin(a); let free = 0;
      for (let d = 22; d <= 176; d += 22) { const x = this.x + c * d, y = this.y + s * d; let hit = g.map.clearance(x, y) < r; if (!hit) g.map.colliders.forEach(x - r, y - r, x + r, y + r, (q) => { if (q.active !== false && (q.r !== undefined ? distance(q.x, q.y, x, y) < q.r + r : x > q.x - r && x < q.x + q.w + r && y > q.y - r && y < q.y + q.h + r)) hit = true; }); if (hit) break; free = d; }
      const score = free / 176 * 2.4 + Math.cos(a - away) + Math.cos(a - this.heading) * (stuck ? -0.6 : 0.7); if (score > top) { top = score; best = a; }
    }
    return best;
  }
  away(g, a, d) { const q = { x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d }; return g.map.clearance(q.x, q.y) < 30 ? { x: this.homeX, y: this.homeY } : q; }
  flee(g) { const p = g.player; this.heading = Math.atan2(this.y - p.y, this.x - p.x) + (Math.random() - 0.5) * 0.7; this.setState('flee'); if (this.kind === 'deer') g.audio.play('rustle'); for (const e of g.enemies) if (e !== this && e.kind === this.kind && !e.dead && ['graze', 'wander', 'sleep', 'alert'].includes(e.state) && distance(e.x, e.y, this.x, this.y) < 240) { e.heading = this.heading; e.setState('flee'); } }
  onHurt(n, info) { if (info.kind !== 'poison') game.audio.play(this.kind === 'boar' ? 'snort' : 'squeal'); if (this.kind !== 'boar') { if (this.state !== 'flee') this.flee(game); } else if (!this.engaged && this.state !== 'flee') this.setState('face'); }
  onStagger() { if (this.kind === 'boar') this.setState('tired'); }
  onDeath() {
    this.setState('dead'); game.audio.play(this.kind === 'boar' ? 'snort' : 'squeal'); const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), knife = game.inventory.count('knife') ? 2 : 1;
    const items = { deer: { hide: r(1, 2) * knife, meat: r(1, 2), bone: r(1, 2) }, rabbit: { hide: r(0, 1) * knife, meat: 1 }, boar: { hide: r(1, 2) * knife, meat: 2, bone: r(1, 3) } }[this.kind]; for (const k in items) if (!items[k]) delete items[k];
    game.loot.drop(this.x, this.y, items, `Skin the ${this.kind}`, this); game.wildlife.timer = 14; if (game.journal.discover(this.kind)) game.hud.journalNote();
  }
  draw(ctx, r) {
    const w = BEASTS[this.kind].len; ctx.globalAlpha = 0.5; ctx.drawImage(r.terrain.shadow, this.x - w * 0.85, this.y - w * 0.36, w * 1.7, w * 0.72); ctx.globalAlpha = 1;
    Beasts.draw(ctx, this.x, this.y, this.kind, Object.assign(this.pose || (this.pose = {}), { facing: this.facing, stride: this.stride, move: this.moveAmount, run: this.run, graze: this.graze, lie: this.lie, low: this.low, roll: this.roll, flash: this.flash, time: this.dead ? 0 : this.time, alert: ['alert', 'flee', 'warn'].includes(this.state), angry: this.engaged || this.state === 'warn', asleep: this.state === 'sleep' || this.dead, stag: this.stag }));
  }
}

class Wildlife {
  constructor(g) { this.g = g; this.timer = 2; }
  /** Which animals belong here? Returns a kind, or null. */
  habitat(map, x, y) {
    if (map.clearance(x, y) < 34 || map.land.sample(x, y) < map.beachWidth(x, y) + 20 || map.ruin.sample(x, y) > 0.3 || map.trail.sample(x, y) > 0.5) return null;
    for (const id of ['clearing', 'camp', 'yard', 'settlement', 'circle', 'cairns', 'station', 'nest', 'fenhut', 'shrine', 'grove', 'cove']) if (inPlace(id, x, y, 1.35)) return null;
    for (const c of CAMPS) if (distance(x, y, c.x, c.y) < c.r + 260) return null;
    const r = Math.random(); if (map.fen.sample(x, y) > 0.4) return r < 0.6 ? 'boar' : 'rabbit'; if (map.heights.sample(x, y) > 0.5) return r < 0.6 ? 'deer' : r < 0.8 ? 'rabbit' : 'boar';
    return r < 0.45 ? 'rabbit' : r < 0.8 || y > 3950 ? 'deer' : 'boar';                    // no boars close to where you start
  }
  update(dt) {
    const g = this.g, p = g.player; this.timer -= dt; if (this.timer > 0 || g.map.id !== 'island' || g.mode !== 'play') return; this.timer = 1.6;
    if (g.dread > 0.55 || g.enemies.filter((e) => e instanceof Animal && !e.dead).length >= CONFIG.wildlife.most) return;       // nothing stays near the Hollowfang
    const a = Math.random() * TAU, d = 640 + Math.random() * 320, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d, kind = this.habitat(g.map, x, y); if (!kind) return;
    g.enemies.push(new Animal(kind, x, y)); if (kind === 'deer') for (let i = 0; i < 2; i++) { const nx = x + (Math.random() - 0.5) * 120, ny = y + (Math.random() - 0.5) * 120; if (g.map.clearance(nx, ny) > 34) g.enemies.push(new Animal('deer', nx, ny)); }
  }
}
