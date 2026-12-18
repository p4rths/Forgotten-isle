'use strict';
/*
 * enemy.js — what all enemies share. To create a new one, extend this class and
 * write think(dt, g) and draw(ctx, renderer). See shalecrab.js for a small example
 * and hollowfang.js for a big one.
 *
 * An enemy is always in exactly one `state` ('chase', 'windup'...). think() decides
 * when to change. This is called a "state machine".
 */
class Enemy {
  constructor(id, x, y, stats) {
    this.id = id; this.x = this.homeX = x; this.y = this.homeY = y;
    this.health = this.maxHealth = stats.health;
    this.facing = Math.PI / 2; this.vx = 0; this.vy = 0; this.knockX = 0; this.knockY = 0;
    this.state = 'idle'; this.stateTime = 0;
    this.radius = 16; this.flash = 0; this.stride = 0; this.moveAmount = 0; this.time = Math.random() * 9;
    this.poisonTime = 0; this.poisonTick = 0; this.poise = 0; this.steady = 40;        // steady: how much `poise` damage in a short time knocks it off balance
    this.dead = false; this.hitParticles = { color: '190,170,150' };
  }
  get canBeHit() { return !this.dead; }
  /** Is it a danger? Used for aiming with the keyboard. */
  get hostile() { return true; }
  /** Is it fighting you right now? You cannot save while something is. */
  get engaged() { return false; }
  setState(s) { this.state = s; this.stateTime = 0; }
  /** Distance from a point to this enemy's body. */
  distanceTo(x, y) { return Math.max(0, distance(x, y, this.x, this.y) - this.radius); }

  /**
   * `info` says more about the blow: { kind, poise, poison, counter }.
   * Poise is balance. Heavy blows use it up quickly, and at zero the creature staggers.
   */
  takeDamage(amount, kx = 0, ky = 0, info = {}) {
    if (!this.canBeHit) return;
    this.health = Math.max(0, this.health - amount); this.flash = 1; this.knockX += kx; this.knockY += ky; if (info.poison) this.poisonTime = Math.max(this.poisonTime, info.poison);
    game.hud.popup(this.x, this.y - 40, String(Math.round(amount)), info.kind === 'poison' ? 'poison' : info.counter || info.kind === 'charged' || info.kind === 'heavy' ? 'big' : 'hit');
    if (this.health === 0) { this.dead = true; this.onDeath(); return; }
    this.poise += info.poise === undefined ? amount : info.poise; this.onHurt(amount, info); if (this.poise >= this.steady && !this.dead) { this.poise = 0; this.onStagger(); }
  }
  onHurt() {}
  /** Knocked off balance: by heavy blows, or by a perfect guard. */
  onStagger() {}
  onParried() { this.onStagger(); }
  onDeath() {}
  /** Set speed towards a point. Returns the distance left. */
  moveTowards(x, y, speed, dt, rate = 7) {
    const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy) || 1;
    this.vx = damp(this.vx, dx / d * speed, rate, dt); this.vy = damp(this.vy, dy / d * speed, rate, dt);
    return d;
  }
  stop(dt, rate = 9) { this.vx = damp(this.vx, 0, rate, dt); this.vy = damp(this.vy, 0, rate, dt); }

  update(dt, g) {
    this.time += dt; this.stateTime += dt; this.flash = Math.max(0, this.flash - dt * 5);
    this.poise = Math.max(0, this.poise - dt * 9);
    if (this.poisonTime > 0 && !this.dead) { this.poisonTime -= dt; this.poisonTick -= dt; if (this.poisonTick <= 0) { this.poisonTick = 1; this.takeDamage(4, 0, 0, { kind: 'poison', poise: 0 }); } if (Math.random() < dt * 5) g.particles.spawn(this.x + (Math.random() - 0.5) * 24, this.y, { z: 20 + Math.random() * 20, vz: 16, life: 0.9, size: 1.6, color: '170,196,70', glow: true }); }
    this.think(dt, g);
    const k = Math.exp(-8 * dt); this.knockX *= k; this.knockY *= k;
    const ox = this.x, oy = this.y;
    const steps = Math.ceil(Math.hypot(this.vx, this.vy) * dt / 10) || 1;
    for (let i = 0; i < steps; i++) { this.x += (this.vx + this.knockX) * dt / steps; this.y += (this.vy + this.knockY) * dt / steps; Collision.resolve(this, this.radius, g.map, this.passesTrees); }
    this.realSpeed = dt > 0 ? distance(ox, oy, this.x, this.y) / dt : 0;
    this.moveAmount = damp(this.moveAmount, smoothstep(8, 70, this.realSpeed), 9, dt);
  }
}
