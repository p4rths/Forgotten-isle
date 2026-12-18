'use strict';
/* player.js — the survivor: health, animation state and drawing. */
class Player {
  constructor() {
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.facing = Math.PI / 2;
    this.weapon = 'spear';
    this.scarf = { points: Array.from({ length: 6 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 })), anchorX: 0, anchorY: 0 };
    this.reset();
  }
  reset() {
    this.health = CONFIG.player.maxHealth; this.stamina = CONFIG.player.maxStamina;
    this.vx = this.vy = this.knockX = this.knockY = 0; this.realSpeed = 0;
    this.dodgeTime = 0; this.dodgeWait = 0; this.dodgeX = 0; this.dodgeY = 1;
    this.attackTime = 0; this.attackWait = 0; this.attackQueued = 0; this.aim = null; this.hitList = [];
    this.safeTime = 0; this.stunTime = 0; this.staminaWait = 0; this.hurtFlash = 0; this.hurtPose = 0;
    this.sprinting = false; this.winded = false; this.inWater = false;
    this.dead = false; this.deadTime = 0;
    this.lying = 0;                 // 1 = face down on the ground (used by the opening)
    this.kneel = 0; this.eyesShut = false; this.hasSpear = true;
    this.stride = 0; this.moveAmount = 0; this.runAmount = 0; this.stepSide = 1; this.time = 0;
  }
  placeAt(x, y, facing) {
    this.x = x; this.y = y; if (facing !== undefined) this.facing = facing;
    this.scarf.anchorX = this.scarf.anchorY = 0;
    for (const p of this.scarf.points) { p.x = x; p.y = y - 30; p.vx = p.vy = 0; }
  }
  heal(n) { this.health = Math.min(CONFIG.player.maxHealth, this.health + n); }

  /** Returns false if the hit was dodged or blocked by brief protection. */
  takeDamage(amount, fromX, fromY, g) {
    if (this.dead || this.safeTime > 0 || !g.playerHasControl) return false;
    this.health = Math.max(0, this.health - amount);
    this.safeTime = CONFIG.player.hurtSafeTime; this.hurtFlash = 1; this.hurtPose = 1; this.stunTime = 0.2; this.attackTime = 0;
    const a = Math.atan2(this.y - fromY, this.x - fromX); this.knockX = Math.cos(a) * 270; this.knockY = Math.sin(a) * 270;
    g.camera.addShake(9); g.audio.play('hurt');
    g.particles.burst(this.x, this.y, 8, { speed: 90, vz: 50, gravity: 260, life: 0.5, size: 1.6, color: '150,30,26', z: 24 });
    if (this.health <= 0) { this.dead = true; this.deadTime = 0; g.onPlayerDeath(); }
    return true;
  }

  update(dt, input, g) {
    this.time += dt;
    this.safeTime = Math.max(0, this.safeTime - dt); this.stunTime = Math.max(0, this.stunTime - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 1.7); this.hurtPose = Math.max(0, this.hurtPose - dt * 3.5);
    if (this.dead) { this.deadTime += dt; this.vx = this.vy = 0; this.moveAmount = 0; this.updateScarf(dt); return; }
    PlayerCombat.update(this, dt, input, g);
    PlayerMovement.update(this, dt, input, g);

    // Walk cycle: legs advance with distance covered, so feet do not slide.
    const C = CONFIG.player, s = this.realSpeed;
    this.moveAmount = damp(this.moveAmount, smoothstep(6, 70, s), 12, dt);
    this.runAmount = damp(this.runAmount, smoothstep(C.walkSpeed * 1.1, C.sprintSpeed * 0.95, s), 10, dt);
    this.stride += s * dt / lerp(8.4, 14, this.runAmount);
    const side = Math.sin(this.stride) > 0 ? 1 : -1;
    if (side !== this.stepSide && s > 25 && this.dodgeTime <= 0) { this.stepSide = side; this.footstep(g); }
    this.updateScarf(dt);
  }
  footstep(g) {
    const surface = g.map.surfaceAt(this.x, this.y);
    g.audio.play('step', { surface, loud: this.runAmount });
    if (surface === 'water') g.particles.spawn(this.x, this.y, { kind: 'ring', size: 5, grow: 26, life: 0.9, color: '215,238,238', alpha: 0.7 });
    else {
      g.story.leaveFootprint(this.x + Math.cos(this.facing + Math.PI / 2) * this.stepSide * 4, this.y + Math.sin(this.facing + Math.PI / 2) * this.stepSide * 3, this.facing, surface);
      if (this.runAmount > 0.5) g.particles.burst(this.x, this.y, 2, { speed: 20, vz: 12, life: 0.45, size: 2, grow: 7, color: surface === 'sand' ? '196,172,128' : '110,100,80', alpha: 0.35, kind: 'puff' });
    }
  }
  /** The scarf tail: a short chain where each point follows the one before it. */
  updateScarf(dt) {
    const s = this.scarf; let px = s.anchorX || this.x, py = s.anchorY || this.y - 34;
    const bx = -Math.cos(this.facing), by = -Math.sin(this.facing) * 0.62;
    for (let i = 0; i < s.points.length; i++) {
      const p = s.points[i], blow = Math.sin(this.time * 2.6 - i * 0.8) * 16 + 18;
      p.vx += (bx * 46 + blow - p.vx * 5) * dt; p.vy += (by * 34 + 240 * (1 - this.runAmount * 0.8) - p.vy * 5) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const dx = p.x - px, dy = p.y - py, d = Math.hypot(dx, dy) || 1, len = 4.6;
      if (d > len) { const nx = px + dx / d * len, ny = py + dy / d * len; p.vx += (nx - p.x) * 5; p.vy += (ny - p.y) * 5; p.x = nx; p.y = ny; }
      px = p.x; py = p.y;
    }
  }
  draw(ctx, renderer) {
    const C = CONFIG.player, sh = renderer.terrain.shadow;
    ctx.globalAlpha = this.inWater ? 0.2 : 0.55; ctx.drawImage(sh, this.x - 17, this.y - 8, 36, 18); ctx.globalAlpha = 1;
    let pitch = 0, crouch = this.kneel, lying = 0;
    if (this.lying > 0) { pitch = this.lying * Math.PI / 2; lying = this.lying; crouch = Math.max(crouch, Math.sin(this.lying * Math.PI) * 0.9); }
    if (this.dodgeTime > 0) { const t = 1 - this.dodgeTime / C.dodgeTime; pitch = smoothstep(0, 1, t) * TAU; crouch = Math.sin(t * Math.PI); }
    if (this.dead) { const t = smoothstep(0.1, 0.85, this.deadTime); pitch = t * Math.PI / 2; lying = t; crouch = Math.sin(t * Math.PI) * 0.8; }
    // Flicker while briefly protected after a hit.
    if (this.safeTime > 0 && this.dodgeTime <= 0 && !this.dead && Math.sin(this.time * 42) > 0.3) ctx.globalAlpha = 0.45;
    if (this.inWater) { ctx.save(); ctx.beginPath(); ctx.rect(this.x - 80, this.y - 120, 160, 113); ctx.clip(); }
    Figures.survivor(ctx, this.x, this.y, {
      facing: this.facing, stride: this.stride, move: this.moveAmount, run: this.runAmount, pitch, lying, crouch,
      thrust: this.attackTime > 0 ? 1 - this.attackTime / WEAPONS[this.weapon].time : -1,
      hurt: this.hurtPose, time: this.time, scarf: this.scarf, spear: this.hasSpear, hardened: game.state.has('spear-hardened'), eyesShut: this.eyesShut || this.dead
    });
    if (this.inWater) { ctx.restore(); ctx.strokeStyle = 'rgba(215,238,238,0.5)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.ellipse(this.x, this.y - 7, 12 + Math.sin(this.time * 3), 5, 0, 0, TAU); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
