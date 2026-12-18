'use strict';
/* movement.js — walking, sprinting, dodging and stamina. Works on a Player object. */
const PlayerMovement = {
  want: { x: 0, y: 0 },

  update(p, dt, input, g) {
    const C = CONFIG.player, controls = g.playerHasControl;
    const want = this.want; want.x = want.y = 0;
    if (controls) input.moveVector(want);
    const moving = want.x !== 0 || want.y !== 0;

    if (controls && input.wasPressed('dodge')) this.tryDodge(p, want, moving, g);
    p.dodgeWait = Math.max(0, p.dodgeWait - dt);

    // Once exhausted you must recover a little before sprinting again.
    if (p.stamina <= 0.5) p.winded = true; else if (p.stamina > 18) p.winded = false;
    const water = g.map.isWater(p.x, p.y);
    p.inWater = water;

    if (p.dodgeTime > 0) {
      p.dodgeTime -= dt; p.dodgeAge += dt;
      const k = p.dodgeTime / C.dodgeTime, speed = C.dodgeSpeed * (0.35 + 0.65 * k);
      p.vx = p.dodgeX * speed; p.vy = p.dodgeY * speed;
      if (p.dodgeTime <= 0) { p.dodgeWait = C.dodgeCooldown; g.particles.burst(p.x, p.y, 5, { speed: 34, vz: 14, life: 0.5, size: 3, grow: 8, color: '150,138,112', alpha: 0.4, kind: 'puff' }); }
    } else {
      p.sprinting = moving && input.isHeld('sprint') && !p.winded && p.attackTime <= 0 && !p.guarding && !p.aiming && p.stunTime <= 0 && p.unsteady < 0.2; if (p.sprinting) p.sneaking = false;       // running and creeping do not mix
      let speed = p.sprinting ? C.sprintSpeed : C.walkSpeed;
      if (water) speed *= C.wadeFactor; if (p.sneaking) speed *= C.sneakFactor;
      if (p.unsteady > 0) { speed *= 1 - 0.45 * p.unsteady; if (controls && moving) { p.unsteady = Math.max(0, p.unsteady - dt * 0.045); want.x += Math.sin(p.time * 1.7) * 0.28 * p.unsteady; want.y += Math.cos(p.time * 1.3) * 0.2 * p.unsteady; } }
      const mud = g.map.id === 'island' && g.map.surfaceAt(p.x, p.y) === 'mud'; p.inMud = mud; if (mud) speed *= 0.72;
      if (p.attackTime > 0) speed *= p.charge > 0 ? 0.42 : 0.3; else if (p.guarding || p.aiming) speed *= 0.5; if (p.stunTime > 0) speed *= 0.25;
      const rate = C.acceleration;
      p.vx = damp(p.vx, want.x * speed + p.knockX, rate, dt); p.vy = damp(p.vy, want.y * speed + p.knockY, rate, dt);
      if (moving && p.attackTime <= 0 && !p.guarding && !p.aiming) p.facing = dampAngle(p.facing, Math.atan2(want.y, want.x), 14, dt);
    }
    const kd = Math.exp(-9 * dt); p.knockX *= kd; p.knockY *= kd;

    if (p.sprinting && p.dodgeTime <= 0) this.spend(p, C.sprintCost * dt);
    p.staminaWait = Math.max(0, p.staminaWait - dt);
    if (p.staminaWait === 0) p.stamina = Math.min(p.maxStamina, p.stamina + C.staminaRegen * (p.fedTime > 0 ? 1.4 : 1) * (p.guarding ? 0.35 : 1) * dt);

    const ox = p.x, oy = p.y;
    // A fast move is split into short steps so it can never jump through something thin.
    const steps = Math.ceil(Math.hypot(p.vx, p.vy) * dt / 8) || 1;
    for (let i = 0; i < steps; i++) {
      p.x += p.vx * dt / steps; p.y += p.vy * dt / steps;
      Collision.resolve(p, C.radius, g.map);
    }
    // The speed we really achieved, so feet do not run on the spot against a wall.
    p.realSpeed = dt > 0 ? damp(p.realSpeed, distance(ox, oy, p.x, p.y) / dt, 14, dt) : 0;
  },
  spend(p, amount) { p.stamina = Math.max(0, p.stamina - amount); p.staminaWait = CONFIG.player.staminaRegenDelay; },

  tryDodge(p, want, moving, g) {
    const C = CONFIG.player;
    if (p.dodgeTime > 0 || p.dodgeWait > 0 || p.stunTime > 0) return false;
    if (p.stamina < C.dodgeCost) { g.hud.staminaWarning(); return false; }
    this.spend(p, C.dodgeCost);
    p.dodgeTime = C.dodgeTime; p.dodgeAge = 0; p.dodgedWell = false; p.guarding = false; p.safeTime = Math.max(p.safeTime, C.dodgeSafeTime); p.attackTime = 0;
    p.dodgeX = moving ? want.x : Math.cos(p.facing); p.dodgeY = moving ? want.y : Math.sin(p.facing);
    p.facing = Math.atan2(p.dodgeY, p.dodgeX);
    g.audio.play('dodge');
    g.particles.burst(p.x, p.y, 7, { speed: 46, vz: 18, life: 0.55, size: 3, grow: 9, color: '150,138,112', alpha: 0.45, kind: 'puff' });
    return true;
  }
};
