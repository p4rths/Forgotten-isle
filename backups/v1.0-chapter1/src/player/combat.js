'use strict';
/* combat.js — weapons, and what happens when the player swings one. */
const WEAPONS = {
  spear: { damage: 13, hardenedDamage: 18, reach: 64, width: 13, time: 0.46, hitFrom: 0.27, hitTo: 0.52, cooldown: 0.07, knock: 60 }
};

const PlayerCombat = {
  update(p, dt, input, g) {
    const w = WEAPONS[p.weapon];
    p.attackWait = Math.max(0, p.attackWait - dt);
    const asked = g.playerHasControl && (input.mouse.clicked || input.wasPressed('attackKey'));
    if (asked) p.attackQueued = 0.18;                    // remember a slightly early click
    p.attackQueued = Math.max(0, p.attackQueued - dt);

    if (p.attackQueued > 0 && p.attackTime <= 0 && p.attackWait <= 0 && p.dodgeTime <= 0 && p.stunTime <= 0) {
      if (input.wasPressed('attackKey')) p.aim = p.facing;
      else if (input.mouse.clicked || p.aim === null) { const m = g.camera.screenToWorld(input.mouse.x, input.mouse.y, g.canvas); p.aim = Math.atan2(m.y - (p.y - 18), m.x - p.x); }
      p.attackTime = w.time; p.attackQueued = 0; p.hitList.length = 0;
      g.audio.play('swing');
    }
    if (p.attackTime <= 0) { p.aim = null; return; }

    p.facing = dampAngle(p.facing, p.aim === null ? p.facing : p.aim, 26, dt);
    p.attackTime -= dt;
    const t = 1 - p.attackTime / w.time;
    if (t > w.hitFrom && t < w.hitTo) this.strike(p, w, g);
    if (p.attackTime <= 0) p.attackWait = w.cooldown;
  },
  /** Test points along the spear against every enemy. Each can be hit once per thrust. */
  strike(p, w, g) {
    const cx = Math.cos(p.facing), cy = Math.sin(p.facing);
    for (const e of g.enemies) {
      if (!e.canBeHit || p.hitList.includes(e)) continue;
      for (let d = 14; d <= w.reach; d += 10) {
        const x = p.x + cx * d, y = p.y + cy * d;
        if (e.distanceTo(x, y) > w.width) continue;
        p.hitList.push(e);
        const dmg = (g.state.has('spear-hardened') ? w.hardenedDamage : w.damage) + Math.round(Math.random() * 2);
        e.takeDamage(dmg, cx * w.knock, cy * w.knock);
        g.hitStop = 0.05; g.camera.addShake(3);
        g.audio.play('hit');
        g.particles.burst(x, y, 9, Object.assign({ speed: 120, vz: 60, gravity: 220, life: 0.5, size: 1.8, z: 24 }, e.hitParticles));
        break;
      }
    }
  }
};
