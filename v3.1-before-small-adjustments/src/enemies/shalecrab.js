'use strict';
/* shalecrab.js — a small, optional enemy on the Driftwood Coast. Looks like a rock until you get close. */
class Shalecrab extends Enemy {
  constructor(id, x, y) {
    super(id, x, y, CONFIG.shalecrab);
    this.radius = 15; this.steady = 26; this.state = 'sleep'; this.rise = 0; this.claw = 0; this.hitParticles = { color: '170,140,120' };
  }
  get engaged() { return !['sleep', 'home'].includes(this.state); }
  onStagger() { this.setState('stunned'); }
  onParried() { this.setState('stunned'); this.knockX *= 0.2; }
  think(dt, g) {
    const p = g.player, d = distance(this.x, this.y, p.x, p.y), C = CONFIG.shalecrab;
    this.rise = damp(this.rise, this.state === 'sleep' ? 0 : 1, 6, dt); this.claw = damp(this.claw, this.state === 'snap' ? 1 : this.state === 'windup' ? -0.6 : 0, 18, dt);
    this.stride += this.realSpeed * dt / 5 || 0;
    if (this.state !== 'sleep' && this.state !== 'snap') this.facing = dampAngle(this.facing, Math.atan2(p.y - this.y, p.x - this.x), 6, dt);
    switch (this.state) {
      case 'sleep':
        this.stop(dt);
        if (d < 84 && !p.dead) { this.setState('wake'); g.audio.play('click2'); g.particles.burst(this.x, this.y, 8, { speed: 40, vz: 40, gravity: 160, life: 0.6, color: '196,172,128' }); }
        break;
      case 'wake': if (this.stateTime > 0.45) this.setState('chase'); break;
      case 'chase': {
        const side = Math.sin(this.time * 1.4) * 34;                      // sidles in, like a crab
        this.moveTowards(p.x + side, p.y + 4, C.speed, dt);
        if (d < 44) this.setState('windup');
        if (distance(this.x, this.y, this.homeX, this.homeY) > 420 || p.dead) this.setState('home');
        break;
      }
      case 'windup': this.stop(dt); if (this.stateTime > 0.45) { this.setState('snap'); g.audio.play('click2'); if (d < 52) p.takeDamage(C.damage, this.x, this.y, g, this); } break;
      case 'snap': this.stop(dt); if (this.stateTime > 0.25) this.setState('rest'); break;
      case 'rest': this.moveTowards(this.x * 2 - p.x, this.y * 2 - p.y, C.speed * 0.6, dt); if (this.stateTime > 0.75) this.setState('chase'); break;
      case 'stunned': this.stop(dt); if (this.stateTime > 1.3) this.setState('chase'); break;      // tipped up, claws waving
      case 'home': if (this.moveTowards(this.homeX, this.homeY, C.speed, dt) < 14) { this.health = this.maxHealth; this.setState('sleep'); } else if (d < 70 && !p.dead) this.setState('chase'); break;
    }
  }
  onDeath() {
    this.remove = true; game.state.set('defeated-' + this.id); game.audio.play('crack');
    game.particles.burst(this.x, this.y, 22, { speed: 110, vz: 110, gravity: 330, life: 0.9, size: 3, color: '120,112,104', z: 10 });
    game.loot.drop(this.x, this.y, { plate: 2, bitterleaf: 1 }, 'Shalecrab remains');
    if (game.journal.discover('crab')) game.hud.journalNote();
  }
  draw(ctx, r) {
    ctx.globalAlpha = 0.5; ctx.drawImage(r.terrain.shadow, this.x - 24, this.y - 12, 50, 24); ctx.globalAlpha = 1;
    Figures.shalecrab(ctx, this.x, this.y, this);
  }
  get move() { return this.moveAmount; }
}
