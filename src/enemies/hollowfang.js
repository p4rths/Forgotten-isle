'use strict';
/*
 * hollowfang.js — the first mythical creature.
 *
 * Every attack follows the same honest pattern, so players can learn it:
 *   stalk (circle) -> windup (crouch, eyes flare, growl) -> strike -> recover -> retreat
 * Stay too close for too long and it rears up and slams the ground; a ring shows how far that reaches.
 * The windup tells you when to dodge. The recovery is your chance to hit back.
 */
class Hollowfang extends Enemy {
  constructor(x, y) {
    super('hollowfang', x, y, CONFIG.hollowfang);
    this.name = 'THE HOLLOWFANG'; this.radius = 27; this.steady = 62; this.slamWait = 6; this.passesTrees = true; this.state = 'watch';      // the forest makes way for it, so there is no hiding behind a trunk
    this.crouch = 0; this.headPose = 0; this.jaw = 0; this.rear = 0; this.lunge = 0; this.roll = 0; this.run = 0;
    this.glow = 0.9; this.eyes = 1; this.alpha = 1; this.circle = 1; this.hasHit = false; this.enraged = false; this.poise = 0; this.chain = 0; this.sigil = 0;
    this.hitParticles = { color: '130,205,255', glow: true };
    this.marks = null;
  }
  get canBeHit() { return !this.dead && !['watch', 'cutscene', 'return'].includes(this.state); }
  get engaged() { return this.fighting; }
  get hostile() { return this.canBeHit; }
  get fighting() { return !this.dead && !['watch', 'cutscene', 'return'].includes(this.state); }

  /** The body is long, so measure to a line from hips to head rather than to a point. */
  distanceTo(x, y) {
    const c = Math.cos(this.facing), s = Math.sin(this.facing);
    const t = clamp((x - this.x) * c + (y - this.y) * s, -52, 72);
    return Math.max(0, distance(x, y, this.x + c * t, this.y + s * t) - 21);
  }
  /** Is the player in front of the jaws, close enough to be bitten? */
  bite(g, damage, reach, radius) {
    if (this.hasHit) return;
    const p = g.player, mx = this.x + Math.cos(this.facing) * reach, my = this.y + Math.sin(this.facing) * reach;
    if (distance(mx, my, p.x, p.y) > radius) return;
    if (p.takeDamage(damage, this.x, this.y, g, this)) { this.hasHit = true; g.audio.play('bite'); }
  }
  turnTo(p, rate, dt) { this.facing = dampAngle(this.facing, Math.atan2(p.y - this.y, p.x - this.x), rate, dt); }

  think(dt, g) {
    const p = g.player, C = CONFIG.hollowfang, d = distance(this.x, this.y, p.x, p.y), rage = this.enraged ? 1.2 : 1, T = this.stateTime;
    let crouch = 0, head = -0.25, jaw = 0, rear = 0, lunge = 0;
    this.slamWait -= dt;

    if (this.fighting && (p.dead || distance(p.x, p.y, this.homeX, this.homeY) > C.leash)) { this.setState('return'); if (!p.dead) g.hud.toast('It will not follow you further than this.'); }

    switch (this.state) {
      case 'watch': this.stop(dt); head = 0.6; this.turnTo(p, 2, dt); break;
      case 'cutscene': crouch = this.poseCrouch || 0; head = this.poseHead || 0; jaw = this.poseJaw || 0; rear = this.poseRear || 0; break;

      case 'stalk': {                                   // circle at a distance, always facing the player
        const a = Math.atan2(this.y - p.y, this.x - p.x) + this.circle * 0.55, keep = 205;
        this.moveTowards(p.x + Math.cos(a) * keep, p.y + Math.sin(a) * keep * 0.85, C.stalkSpeed * rage * (d > 330 ? 1.9 : 1), dt, 4);
        this.turnTo(p, 5, dt); head = -0.8;
        if (T > 0.5 && this.realSpeed < 20) this.circle *= -1;                          // blocked by a cliff: go the other way
        if (T > C.attackCooldown / (this.enraged ? 1.45 : 1)) {
          const pounce = d > 120 && Math.random() < (this.enraged ? 0.55 : 0.38);
          this.chain = this.enraged && pounce ? 1 : 0;
          this.setState(pounce ? 'pounceWindup' : 'approach'); if (pounce) g.audio.play('growl', { deep: true });
        }
        break;
      }
      case 'approach':
        this.moveTowards(p.x, p.y, C.chaseSpeed * rage, dt, 6);
        this.turnTo(p, 8, dt); head = -0.5; jaw = 0.25;
        if (d < 150 && this.slamWait < 0) { this.setState('slamWindup'); g.audio.play('growl', { deep: true }); } else if (d < 104) { this.setState('windup'); g.audio.play('growl'); } else if (T > 3) this.setState('stalk');
        break;
      case 'windup': {
        const time = C.quickWindup / (this.enraged ? 1.12 : 1);
        this.stop(dt, 12); if (T < time - 0.14) this.turnTo(p, 9, dt); crouch = Math.min(1, T / time * 1.5) * 0.8; jaw = 0.5; head = -0.4;
        if (T > time) { this.setState('strike'); this.hasHit = false; g.audio.play('snap'); }
        break;
      }
      case 'strike':
        this.vx = Math.cos(this.facing) * 400; this.vy = Math.sin(this.facing) * 400; lunge = 1; jaw = T < 0.12 ? 1 : 0.2;
        this.bite(g, C.quickDamage, 70, 36);
        if (T > 0.2) this.setState('recover');
        break;
      case 'recover':
        this.stop(dt, 7); jaw = 0.3; head = -0.6;
        if (T > 0.55) { this.setState('retreat'); this.circle = Math.random() < 0.5 ? 1 : -1; }
        break;
      case 'retreat': {                                  // back away, still facing the player
        const a = Math.atan2(this.y - p.y, this.x - p.x) + this.circle * 0.35;
        this.moveTowards(this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, 190 * rage, dt, 8); this.turnTo(p, 7, dt);
        if (T > 0.7 || d > 250) this.setState('stalk');
        break;
      }
      case 'pounceWindup': {
        const time = (this.chain === 2 ? 0.5 : C.pounceWindup) / (this.enraged ? 1.1 : 1);
        this.stop(dt, 10); if (T < time - 0.18) this.turnTo(p, 9, dt); crouch = Math.min(1, T / time * 1.6); jaw = 0.2;
        if (T > time) { this.setState('pounce'); this.hasHit = false; this.leap = clamp(d / 0.4, 380, 640); g.audio.play('snap'); g.particles.burst(this.x, this.y, 10, { speed: 70, vz: 30, life: 0.6, size: 4, grow: 12, color: '110,100,80', alpha: 0.5, kind: 'puff' }); }
        break;
      }
      case 'pounce':
        this.vx = Math.cos(this.facing) * this.leap; this.vy = Math.sin(this.facing) * this.leap; lunge = 1; jaw = 0.9; head = 0.2;
        this.bite(g, C.pounceDamage, 46, 46);
        if (this.hasHit) this.leap = damp(this.leap, 0, 16, dt);      // stop on impact rather than carrying the player away
        if (T > 0.42) { g.camera.addShake(5); g.audio.play('thud'); if (this.chain === 1) { this.chain = 2; this.setState('pounceWindup'); } else { this.chain = 0; this.setState('tired'); } }
        break;
      case 'slamWindup': {                               // rears up, then comes down on everything near it
        this.stop(dt, 12); this.turnTo(p, 3, dt); rear = smoothstep(0, 0.55, T); jaw = 0.4;
        if (T > C.slamWindup) { this.setState('slam'); g.audio.play('slam'); g.camera.addShake(9); g.particles.burst(this.x, this.y, 34, { speed: 210, vz: 40, life: 0.8, size: 6, grow: 16, color: '120,110,92', alpha: 0.55, kind: 'puff' });
          if (Math.hypot(p.x - this.x, (p.y - this.y) / 0.7) < C.slamRadius) {      // the same oval that was drawn on the ground
            const safe = !p.takeDamage(C.slamDamage, this.x, this.y, g, this); if (!safe) { p.knockX *= 1.7; p.knockY *= 1.7; } } this.slamWait = this.enraged ? 7 : 10; }
        break;
      }
      case 'slam': this.stop(dt, 12); crouch = 0.7; head = -1; if (T > 0.95) this.setState('retreat'); break;
      case 'tired':                                      // a missed pounce leaves it open
        this.stop(dt, 6); head = -1; jaw = 0.4; crouch = 0.25; if (T > 1.05) this.setState('retreat'); break;
      case 'stagger': this.stop(dt, 6); head = 0.5; jaw = 0.8; crouch = 0.35; if (T > 0.7) this.setState('retreat'); break;
      case 'howl':
        this.stop(dt, 10); rear = smoothstep(0, 0.4, T) * smoothstep(1.7, 1.3, T); jaw = rear * 0.9;
        if (T > 0.35 && !this.howled) { this.howled = true; g.audio.play('howl'); } if (rear > 0.5) g.camera.addShake(dt * 34);
        if (T > 1.75) this.setState('stalk');
        break;
      case 'return':                                     // lost the player: go home and recover
        if (this.moveTowards(this.homeX, this.homeY, C.chaseSpeed, dt, 5) < 40) this.stop(dt, 10); if (this.realSpeed > 30) this.facing = dampAngle(this.facing, Math.atan2(this.vy, this.vx), 6, dt);
        this.health = Math.min(this.maxHealth, this.health + 40 * dt);
        if (!p.dead && inPlace('clearing', p.x, p.y, 0.9) && T > 1.5) { this.setState('stalk'); g.audio.play('growl', { deep: true }); }
        break;
      case 'dying':
        this.stop(dt, 5); this.roll = smoothstep(0.35, 1.5, T) * 1.32; head = lerp(0.6, -0.5, smoothstep(0, 1, T)); jaw = 0.5 * (1 - smoothstep(1, 2, T)); crouch = smoothstep(0, 0.6, T) * 0.6;
        this.glow = Math.max(0.07, 0.9 * (1 - T / 2.4)) * (T < 2 ? 0.6 + Math.random() * 0.4 : 1); this.eyes = Math.max(0, 1 - T / 1.6);
        if (T < 2.2 && Math.random() < dt * 26) g.particles.spawn(this.x + (Math.random() - 0.5) * 120, this.y + (Math.random() - 0.5) * 40, { z: 20, vz: 34 + Math.random() * 40, life: 2, size: 1.8, color: '120,205,255', glow: true });
        if (T > 2.6 && !this.settled) { this.settled = true; g.story.onHollowfangDown(); }
        break;
    }
    this.crouch = damp(this.crouch, crouch, 12, dt); this.headPose = damp(this.headPose, head, 7, dt); this.jaw = damp(this.jaw, jaw, 20, dt); this.rear = damp(this.rear, rear, 9, dt); this.lunge = damp(this.lunge, lunge, 22, dt);
    this.run = damp(this.run, smoothstep(140, 260, this.realSpeed || 0), 8, dt);
    this.stride += (this.realSpeed || 0) * dt / lerp(15, 30, this.run);
    const side = Math.sin(this.stride) > 0; if (side !== this.lastSide && this.realSpeed > 40) { this.lastSide = side; g.audio.play('heavyStep', { loud: this.run }); }
  }
  onHurt(amount, info) {
    if (info.kind !== 'poison') game.audio.play('yelp');
    if (!this.enraged && this.health < this.maxHealth * 0.5) { this.enraged = true; this.howled = false; this.setState('howl'); return; }
  }
  /** Enough hits knock it off balance, but not again for a while, and never in the middle of an attack. */
  /**
   * Its sides are bark. While it circles, comes in or backs off, quick blows and plain
   * arrows mostly glance off: you have to wait for an opening. After a missed attack it
   * is soft, and an arrow that lands while it gathers itself can throw it off balance.
   */
  takeDamage(amount, kx, ky, info = {}) {
    const g = game, s = this.state, k = info.kind;
    if (['stalk', 'approach', 'retreat', 'return'].includes(s) && k !== 'poison') {
      const firm = k === 'heavy' || k === 'charged' || info.counter, f = k === 'arrow' ? (info.pierce ? 0.8 : 0.45) : firm ? 0.75 : 0.45; amount *= f;
      if (f < 0.6) { g.hud.popup(this.x, this.y - 70, 'Glances off', 'bad'); g.audio.play('clack'); if (g.state.set('glanced-hollowfang')) g.hud.hint('Its bark turns quick blows. Wait until it attacks and misses.', 5); }
    } else if (['recover', 'tired', 'stagger', 'slam'].includes(s)) amount *= 1.15;
    else if ((s === 'windup' || s === 'pounceWindup') && k === 'arrow') info = Object.assign({}, info, { poise: (info.poise || amount) + 30 });
    super.takeDamage(Math.max(1, Math.round(amount)), kx, ky, info);
  }
  onStagger() { if (this.time > (this.steadyUntil || 0) && ['recover', 'tired', 'stalk', 'approach', 'retreat', 'slam', 'windup'].includes(this.state)) { this.steadyUntil = this.time + 7; this.setState('stagger'); } }
  /** A perfect guard always stops it. This is the surest way to make an opening. */
  onParried() { if (!this.fighting || this.state === 'howl') return; this.chain = 0; this.hasHit = true; this.knockX -= Math.cos(this.facing) * 260; this.knockY -= Math.sin(this.facing) * 260; this.setState('stagger'); }
  onDeath() { game.state.set('hollowfang-defeated'); this.setState('dying'); game.audio.play('howl', { dying: true }); game.audio.setMusic('none'); game.hitStop = 0.22; }
  /** Used when loading a game in which it has already been beaten. */
  layDead() { this.dead = true; this.settled = true; this.state = 'corpse'; this.roll = 1.32; this.crouch = 0.6; this.headPose = -0.5; this.glow = 0.07; this.eyes = 0; this.think = () => {}; }

  draw(ctx, r) {
    if (this.alpha <= 0.01) return;
    if (this.state === 'slamWindup') { const k = clamp(this.stateTime / CONFIG.hollowfang.slamWindup, 0, 1), R = CONFIG.hollowfang.slamRadius; ctx.strokeStyle = `rgba(255,214,160,${0.25 + k * 0.5})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(this.x, this.y, R, R * 0.7, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = `rgba(190,90,50,${0.08 + k * 0.16})`; ctx.beginPath(); ctx.ellipse(this.x, this.y, R * k, R * 0.7 * k, 0, 0, TAU); ctx.fill(); }
    ctx.save(); ctx.globalAlpha = this.alpha * 0.62; ctx.translate(this.x, this.y); ctx.rotate(Math.atan2(Math.sin(this.facing) * 0.62, Math.cos(this.facing)));
    ctx.drawImage(r.terrain.shadow, -82, -34, 178, 68); ctx.restore();
    ctx.globalAlpha = this.alpha;
    const pose = this.pose || (this.pose = {});
    Object.assign(pose, { facing: this.facing, stride: this.stride, move: this.moveAmount, run: this.run, crouch: this.crouch, head: this.headPose, jaw: this.jaw, rear: this.rear, lunge: this.lunge, roll: this.roll, flash: this.flash, time: this.dead ? 0 : this.time });
    const lie = this.roll ? 8 * this.roll : 0, g = Figures.hollowfang(ctx, this.x, this.y + lie, pose);
    this.marks = g; ctx.globalAlpha = 1;
    const windup = this.state === 'windup' || this.state === 'pounceWindup' || this.state === 'slamWindup', power = this.glow * this.alpha * (windup ? 1.15 : 0.9) * (this.enraged && !this.dead ? 1.15 : 1), eyes = this.eyes * this.alpha * (windup ? 1 : 0.85);
    r.glows.push((c) => {
      Figures.hollowfangGlow(c, g, Math.min(1, power), eyes, this.time);
      if (windup) for (const e of g.eyes) { const k = Math.min(1, this.stateTime * 3); c.strokeStyle = `rgba(170,225,255,${0.8 * k})`; c.lineWidth = 1.6; c.beginPath(); c.moveTo(e.x - 24 * k, e.y); c.lineTo(e.x + 24 * k, e.y); c.stroke(); }
      if (this.sigil > 0.01) Sigil.glow(c, this.x - 4, this.y - 20, 44, this.sigil, 0.75);
    });
  }
  addLight(L) { if (this.alpha > 0.05) L.add(this.x, this.y - 40, 250, '60,130,255', (this.glow * 0.5 + this.sigil * 0.7) * this.alpha); }
}
