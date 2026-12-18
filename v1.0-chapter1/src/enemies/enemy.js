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
    this.dead = false; this.hitParticles = { color: '190,170,150' };
  }
  get canBeHit() { return !this.dead; }
  setState(s) { this.state = s; this.stateTime = 0; }
  /** Distance from a point to this enemy's body. */
  distanceTo(x, y) { return Math.max(0, distance(x, y, this.x, this.y) - this.radius); }

  takeDamage(amount, kx, ky) {
    if (!this.canBeHit) return;
    this.health = Math.max(0, this.health - amount); this.flash = 1; this.knockX += kx; this.knockY += ky;
    if (this.health === 0) { this.dead = true; this.onDeath(); } else this.onHurt(amount);
  }
  onHurt() {}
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
    this.think(dt, g);
    const k = Math.exp(-8 * dt); this.knockX *= k; this.knockY *= k;
    const ox = this.x, oy = this.y;
    const steps = Math.ceil(Math.hypot(this.vx, this.vy) * dt / 10) || 1;
    for (let i = 0; i < steps; i++) { this.x += (this.vx + this.knockX) * dt / steps; this.y += (this.vy + this.knockY) * dt / steps; Collision.resolve(this, this.radius, g.map, this.passesTrees); }
    this.realSpeed = dt > 0 ? distance(ox, oy, this.x, this.y) / dt : 0;
    this.moveAmount = damp(this.moveAmount, smoothstep(8, 70, this.realSpeed), 9, dt);
  }
}
