'use strict';
/*
 * combat.js — attacking, guarding and shooting. Works on a Player object.
 *
 * One attack moves through three parts: drawing back, the blow, and recovering.
 *   tap the button    a light attack, which starts immediately
 *   keep holding      the weapon stays drawn back and gathers strength; let go to strike
 * The blow only hurts what the weapon really passes through (see `strike`).
 *
 * Guarding in the instant before a hit lands is a *perfect guard*: it costs almost
 * nothing and throws the attacker off balance. Dodging at the last moment opens a
 * short window in which your next blow hits harder.
 */
const COMBAT = {
  drawnBack: 0.2,            // share of an attack spent drawing back; holding pauses here
  heavyAfter: 0.35, chargedAfter: 0.95,      // seconds held
  kinds: {
    light:   { damage: 1, poise: 1, knock: 1, stamina: 0 },
    heavy:   { damage: 1.7, poise: 2.2, knock: 1.7, stamina: 16 },
    charged: { damage: 2.6, poise: 3.6, knock: 2.6, stamina: 28 }
  },
  perfectGuard: 0.2, perfectDodge: 0.2,      // how late you may leave it, in seconds
  counterTime: 1.6, counterDamage: 1.5,
  guardBreak: 0.85,                          // stunned this long if stamina runs out while guarding
  bareGuard: { block: 0.4, cost: 1.7 }       // guarding with only a weapon
};

const PlayerCombat = {
  update(p, dt, input, g) {
    const inv = g.inventory, controls = g.playerHasControl;
    p.attackWait = Math.max(0, p.attackWait - dt); p.counterTime = Math.max(0, p.counterTime - dt); p.attackQueued = Math.max(0, p.attackQueued - dt);
    if (controls && input.wasPressed('swap')) this.swapHands(p, g);
    if (controls && input.wasPressed('melee') && p.hand === 'bow') this.swapHands(p, g); if (controls && input.wasPressed('bow') && p.hand !== 'bow') this.swapHands(p, g);
    if (controls && input.wasPressed('arrows')) this.nextArrow(p, g);
    if (p.hand === 'bow' && !inv.inSlot('bow')) p.hand = 'melee';

    const held = controls && (input.mouse.left || input.isHeld('attackKey')), pressed = controls && (input.mouse.clicked || input.wasPressed('attackKey')), second = controls && (input.mouse.right || input.isHeld('guard'));
    if (p.hand === 'bow') { p.guarding = false; this.bow(p, dt, held, second, input, g); } else { p.drawTime = 0; p.aiming = false; this.guard(p, dt, second, input, g); this.melee(p, dt, held, pressed, input, g); }
  },

  weapon(g) { const w = g.inventory.inSlot('weapon'); return w ? EQUIPMENT[w.id] : null; },
  swapHands(p, g) {
    if (p.hand === 'bow') p.hand = 'melee'; else if (g.inventory.inSlot('bow')) p.hand = 'bow'; else { g.hud.toast('You have no bow.'); return; }
    p.attackTime = 0; p.drawTime = 0; g.audio.play('page');
  },
  /** Step to the next kind of arrow you actually have. */
  nextArrow(p, g) {
    const have = Object.keys(ARROWS).filter((a) => g.inventory.count(a)); if (!have.length) { g.hud.toast('No arrows.'); return; }
    p.arrow = have[(have.indexOf(p.arrow) + 1) % have.length]; g.hud.toast(ITEMS[p.arrow].name); g.audio.play('page');
  },
  /** Where to aim: the pointer if the mouse is being used, otherwise the nearest enemy ahead. */
  aimAngle(p, g, input, useMouse, range = 130, cone = 1.15) {
    if (useMouse) { const m = g.camera.screenToWorld(input.mouse.x, input.mouse.y, g.canvas); return Math.atan2(m.y - (p.y - 18), m.x - p.x); }
    let best = p.facing, bestScore = Infinity;
    for (const e of g.enemies) { if (!e.canBeHit || !e.hostile) continue; const d = e.distanceTo(p.x, p.y), a = Math.atan2(e.y - p.y, e.x - p.x), off = Math.abs(angleDiff(p.facing, a)); if (d > range || off > cone) continue; const s = d + off * 60; if (s < bestScore) { bestScore = s; best = a; } }
    return best;
  },

  /* ---------- Weapons in hand ---------- */
  melee(p, dt, held, pressed, input, g) {
    const w = this.weapon(g); if (!w) { p.attackTime = 0; return; }
    if (pressed) { p.attackQueued = 0.18; p.queuedMouse = input.mouse.clicked; }          // remember a slightly early press
    if (p.attackQueued > 0 && p.attackTime <= 0 && p.attackWait <= 0 && p.dodgeTime <= 0 && p.stunTime <= 0) {
      p.aim = this.aimAngle(p, g, input, p.queuedMouse); p.mouseAim = p.queuedMouse;
      p.attackTime = p.attackLength = w.time; p.attackQueued = 0; p.hitList.length = 0; p.attackKind = 'light'; p.charge = 0; p.holding = held; p.swung = false; p.guarding = false;
    }
    if (p.attackTime <= 0) { p.aim = null; p.charge = 0; return; }
    if (p.stunTime > 0) { p.attackTime = 0; return; }

    const hold = p.attackLength * (1 - COMBAT.drawnBack);
    if (p.holding && p.attackTime - dt <= hold) {
      if (held) {                                                                        // stay drawn back, gathering strength
        p.attackTime = hold; const before = p.charge; p.charge += dt; if (p.mouseAim) p.aim = this.aimAngle(p, g, input, true); else p.aim = p.facing;
        if (before < COMBAT.heavyAfter && p.charge >= COMBAT.heavyAfter) g.audio.play('ready'); if (before < COMBAT.chargedAfter && p.charge >= COMBAT.chargedAfter) { g.audio.play('ready', { full: true }); g.particles.burst(p.x, p.y, 8, { speed: 50, vz: 30, life: 0.5, size: 1.5, color: '255,232,180', glow: true, z: 22 }); }
        p.facing = dampAngle(p.facing, p.aim, 16, dt); return;
      }
      p.holding = false; const want = p.charge >= COMBAT.chargedAfter ? 'charged' : p.charge >= COMBAT.heavyAfter ? 'heavy' : 'light', cost = COMBAT.kinds[want].stamina;
      if (p.stamina >= cost * 0.6) { p.attackKind = want; if (cost) PlayerMovement.spend(p, cost); } else { p.attackKind = 'light'; g.hud.staminaWarning(); }
      if (p.attackKind !== 'light') { g.state.set('used-heavy'); p.vx += Math.cos(p.aim) * 190; p.vy += Math.sin(p.aim) * 190; }
    }
    p.facing = dampAngle(p.facing, p.aim === null ? p.facing : p.aim, 26, dt); const t0 = 1 - p.attackTime / p.attackLength; p.attackTime -= dt; const t = 1 - p.attackTime / p.attackLength;
    if (!p.swung && t > COMBAT.drawnBack) { p.swung = true; g.audio.play('swing', { heavy: p.attackKind !== 'light' }); }
    if (t > 0.27 && t0 < 0.54) this.strike(p, w, g, Math.max(0.27, t0), Math.min(0.54, t));
    if (p.attackTime <= 0) { p.attackTime = 0; p.attackWait = 0.07; p.charge = 0; }
  },
  /** The angle of a sweeping weapon, measured from where you face. Also used to draw it. */
  sweep(t) { return lerp(1.75, -1.5, smoothstep(0.22, 0.52, t)); },
  /** Test points along the weapon, where it was during this frame, against every enemy. */
  strike(p, w, g, from, to) {
    const piece = g.inventory.inSlot('weapon'), kind = COMBAT.kinds[p.attackKind], broken = g.inventory.isBroken(piece), steps = w.style === 'slash' ? 4 : 1;
    for (const e of g.enemies) {
      if (!e.canBeHit || p.hitList.includes(e)) continue;
      search: for (let s = 1; s <= steps; s++) {
        const a = p.facing + (w.style === 'slash' ? this.sweep(lerp(from, to, s / steps)) : 0), cx = Math.cos(a), cy = Math.sin(a);
        for (let d = 14; d <= w.reach; d += 8) {
          const x = p.x + cx * d, y = p.y + cy * d; if (e.distanceTo(x, y) > w.width) continue;
          let dmg = (piece.id === 'spear' && g.state.has('spear-hardened') ? 18 : w.damage) * kind.damage * g.skills.damageFactor * (0.95 + Math.random() * 0.1); const counter = p.counterTime > 0;
          if (counter) { dmg *= COMBAT.counterDamage; p.counterTime = 0; } if (broken) dmg *= 0.35;
          const heavy = p.attackKind !== 'light', fx = Math.cos(p.facing), fy = Math.sin(p.facing); p.hitList.push(e);
          e.takeDamage(Math.round(dmg), fx * w.knock * kind.knock, fy * w.knock * kind.knock, { poise: dmg / kind.damage * w.poise * kind.poise, kind: p.attackKind, counter, poison: w.poison || 0 });
          if (p.hitList.length === 1) { g.inventory.wearDown(piece, heavy ? 1.6 : 1, g); g.hitStop = counter || p.attackKind === 'charged' ? 0.11 : heavy ? 0.08 : 0.05; g.camera.addShake(heavy || counter ? 6 : 3); }
          g.audio.play('hit', { heavy: heavy || counter }); this.spark(g, x, y, heavy || counter);
          g.particles.burst(x, y, heavy ? 15 : 9, Object.assign({ speed: 120, vz: 60, gravity: 220, life: 0.5, size: 1.8, z: 24 }, e.hitParticles)); break search;
        }
      }
    }
  },
  /** A brief star where a blow lands. */
  spark(g, x, y, big) { g.particles.spawn(x, y, { kind: 'spark', size: big ? 20 : 12, life: big ? 0.2 : 0.14, color: '255,244,214', glow: true, z: 24 }); },

  /** Throw a stone where you are looking. It hurts nothing, but everything nearby hears it land. */
  toss(p, g) {
    if (p.attackTime > 0 || p.dodgeTime > 0 || p.stunTime > 0 || p.kneel > 0.5) return; if (!g.inventory.count('stone')) { g.audio.play('deny'); g.hud.toast('No shale to throw.'); return; }
    const m = g.camera.screenToWorld(g.input.mouse.x, g.input.mouse.y, g.canvas), aimed = g.time - (g.input.mouse.moved || -99) < 4, a = aimed ? Math.atan2(m.y - p.y, m.x - p.x) : p.facing, d = aimed ? clamp(distance(p.x, p.y, m.x, m.y), 60, 340) : 240;
    g.inventory.remove('stone'); p.facing = a; g.audio.play('swing', {}); g.projectiles.push(new TossedStone(p.x, p.y, a, d)); g.state.set('tossed');
  },

  /* ---------- Guarding ---------- */
  guard(p, dt, want, input, g) {
    const was = p.guarding; p.guarding = want && p.attackTime <= 0 && p.dodgeTime <= 0 && p.stunTime <= 0 && p.stamina > 1;
    p.guardTime = p.guarding ? (was ? p.guardTime + dt : 0) : 0; p.guardPose = damp(p.guardPose, p.guarding ? 1 : 0, 24, dt);
    if (p.guarding) { if (!was) g.audio.play('raise'); p.facing = dampAngle(p.facing, this.aimAngle(p, g, input, input.mouse.right, 320, 2.2), 18, dt); }
  },
  /** What is stopping the blow: the shield if it is whole, otherwise the weapon. */
  guardStats(g) { const s = g.inventory.inSlot('shield'); return s && !g.inventory.isBroken(s) ? { piece: s, stats: EQUIPMENT[s.id] } : { piece: g.inventory.inSlot('weapon'), stats: COMBAT.bareGuard }; },
  /** Returns the damage that gets through, or null if the guard was perfect. */
  blockHit(p, amount, from, g) {
    const { piece, stats } = this.guardStats(g), x = p.x + Math.cos(p.facing) * 14, y = p.y + Math.sin(p.facing) * 14;
    if (p.guardTime < COMBAT.perfectGuard + (stats.perfect || 0)) {
      PlayerMovement.spend(p, 4); p.counterTime = COMBAT.counterTime; p.safeTime = 0.3; g.hitStop = 0.12; g.camera.addShake(5); g.audio.play('parry'); this.spark(g, x, y, true); g.particles.burst(x, y, 12, { speed: 150, vz: 60, gravity: 200, life: 0.4, size: 1.5, color: '255,226,150', glow: true, z: 24 });
      g.hud.popup(p.x, p.y - 62, 'Perfect guard', 'good'); g.state.set('perfect-guard'); p.perfectGuards++; if (from && from.onParried) from.onParried(g); return null;
    }
    p.blocks++; const cost = amount * stats.cost; g.audio.play('block'); g.camera.addShake(3); this.spark(g, x, y, false); g.inventory.wearDown(piece, Math.max(1, amount * 0.14), g); g.state.set('blocked');
    if (cost > p.stamina) { p.stamina = 0; p.staminaWait = 1.2; p.stunTime = COMBAT.guardBreak; p.guarding = false; g.audio.play('crack'); g.hud.popup(p.x, p.y - 62, 'Guard broken', 'bad'); return amount * 0.7; }
    PlayerMovement.spend(p, cost); if (stats.pushback && from && from.knockX !== undefined) { const a = Math.atan2(from.y - p.y, from.x - p.x); from.knockX += Math.cos(a) * 220; from.knockY += Math.sin(a) * 220; }
    return amount * (1 - stats.block);
  },

  /* ---------- Bows ---------- */
  bow(p, dt, held, second, input, g) {
    const piece = g.inventory.inSlot('bow'), b = EQUIPMENT[piece.id]; p.attackTime = 0; if (!g.inventory.count(p.arrow)) p.arrow = Object.keys(ARROWS).find((a) => g.inventory.count(a)) || 'arrow';
    const able = p.dodgeTime <= 0 && p.stunTime <= 0, armed = g.inventory.count(p.arrow) > 0; p.aiming = able && (second || held); if (!able) p.drawTime = 0;
    const mouse = input.mouse.right || input.mouse.left; if (p.aiming) p.facing = dampAngle(p.facing, this.aimAngle(p, g, input, mouse, 460, 0.8), 20, dt);
    if (held && able && p.attackWait <= 0) {
      if (!armed) { if (input.mouse.clicked || input.wasPressed('attackKey')) { g.audio.play('deny'); g.hud.toast('No arrows. Make some from wood and feathers.'); } return; }
      if (p.drawTime === 0) g.audio.play('draw'); p.drawTime = Math.min(b.draw, p.drawTime + dt); p.bowMouse = input.mouse.left; return;
    }
    if (p.drawTime > 0) { const k = p.drawTime / b.draw; p.drawTime = 0; if (k > 0.22 && able && armed) { p.attackWait = 0.22; if (p.bowMouse) p.facing = this.aimAngle(p, g, input, true); this.loose(p, b, piece, k, g); } }
  },
  loose(p, b, piece, k, g) {
    const type = p.arrow, a = ARROWS[type], pace = a.slow || 1, broken = g.inventory.isBroken(piece), full = k > 0.97, angle = p.facing + (full ? 0 : (Math.random() - 0.5) * 0.1 * (1 - k)); g.inventory.remove(type); g.inventory.wearDown(piece, 1, g);
    g.projectiles.push(new Arrow(type, p.x + Math.cos(angle) * 16, p.y + Math.sin(angle) * 12, angle, b.speed * pace * lerp(0.55, 1, k) * (broken ? 0.5 : 1), b.damage * a.damage * lerp(0.45, full ? 1.1 : 0.95, k) * g.skills.damageFactor * (broken ? 0.4 : 1) * (p.counterTime > 0 ? COMBAT.counterDamage : 1), (b.range || 380) * pace * lerp(0.6, 1, k)));
    p.counterTime = 0; g.audio.play('loose', { power: k }); g.camera.addShake(1.2); g.state.set('fired-arrow');
  }
};

class TossedStone {
  constructor(x, y, a, d) { this.x = x; this.y = y; this.time = 0.35 + d / 620; this.vx = Math.cos(a) * d / this.time; this.vy = Math.sin(a) * d / this.time; this.t = 0; this.bounced = false; this.remove = false; }
  get z() { const k = this.t / this.time; return this.bounced ? 10 * Math.sin(Math.min(1, (this.t - this.time) * 4) * Math.PI) : 24 * (1 - k) + 70 * Math.sin(k * Math.PI); }
  update(dt, g) {
    this.t += dt; this.x += this.vx * dt; this.y += this.vy * dt;
    if (!this.bounced && this.t >= this.time) { this.bounced = true; this.vx *= 0.25; this.vy *= 0.25; const wet = g.map.isWater(this.x, this.y); g.audio.play(wet ? 'splash' : 'clack'); g.noise(this.x, this.y, 290, { thing: true }); g.particles.burst(this.x, this.y, 6, { speed: 60, vz: 40, gravity: 220, life: 0.5, size: 1.6, color: '150,146,136' }); if (wet) this.remove = true; }
    if (this.t > this.time + 0.3) this.remove = true;
  }
  get sortY() { return this.y; } set sortY(v) {}
  draw(ctx) { ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(this.x, this.y, 4, 2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#12161a'; ctx.beginPath(); ctx.ellipse(this.x, this.y - this.z, 4.4, 3.6, this.t * 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#8f9a9e'; ctx.beginPath(); ctx.ellipse(this.x, this.y - this.z, 3.2, 2.5, this.t * 9, 0, TAU); ctx.fill(); }
}

/** An arrow: flies, sticks in what it hits, and can usually be picked up again. */
class Arrow {
  constructor(type, x, y, angle, speed, damage, range = 380) { this.x0 = x; this.y0 = y; this.range = range; this.type = type; this.x = x; this.y = y; this.angle = angle; this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed; this.z = 24; this.vz = 18; this.damage = damage; this.stuck = false; this.life = 60; this.remove = false; this.hits = true; this.host = null; }
  update(dt, g) {
    const p = g.player; this.life -= dt; if (this.life <= 0) { this.remove = true; return; }
    if (this.stuck) {
      if (this.host) { if (this.host.remove) { this.host = null; this.z = 0; } else { this.x = this.host.x + this.ox; this.y = this.host.y + this.oy; } if (this.host && this.host.hostile && !this.host.dead) return; }
      if (distance(this.x, this.y, p.x, p.y) < 30 && !p.dead) { if (g.inventory.add(this.type)) { g.audio.play('pickup'); g.hud.toast(ITEMS[this.type].name); this.remove = true; } } return;
    }
    const n = Math.ceil(Math.hypot(this.vx, this.vy) * dt / 10) || 1;
    for (let i = 0; i < n && !this.stuck && !this.remove; i++) {
      this.x += this.vx * dt / n; this.y += this.vy * dt / n; this.vz -= 60 * dt / n; this.z += this.vz * dt / n;
      for (const e of g.enemies) if (e.canBeHit && e.distanceTo(this.x, this.y) < 7) { this.hit(e, g); return; }
      if (this.z <= 0) { this.z = 0; this.land(g); } else if (g.map.clearance(this.x, this.y) < -6 && !(g.map.isWater(this.x, this.y))) this.land(g);
      else g.map.colliders.forEach(this.x, this.y, this.x, this.y, (c) => { if (this.stuck || c.active === false) return; if (c.r !== undefined ? distance(c.x, c.y, this.x, this.y) < c.r * 0.8 : this.x > c.x && this.x < c.x + c.w && this.y > c.y && this.y < c.y + c.h) this.land(g); });
    }
  }
  /** Full strength up to the bow's range, then weaker and weaker, down to a third. */
  get strength() { const d = distance(this.x0, this.y0, this.x, this.y); return lerp(1, 0.34, smoothstep(this.range, this.range * 1.9, d)); }
  land(g) { if (this.stuck) return; this.stuck = true; g.noise(this.x, this.y, 130, { thing: true }); if (g.map.isWater(this.x, this.y)) { this.remove = true; g.particles.spawn(this.x, this.y, { kind: 'ring', size: 4, grow: 26, life: 0.8, color: '215,238,238' }); return; } g.audio.play('click2'); if (Math.random() < 0.22 && !this.keep) { this.remove = true; g.particles.burst(this.x, this.y, 4, { speed: 50, vz: 50, gravity: 260, life: 0.6, size: 1.3, color: '155,120,80', z: this.z }); } }
  hit(e, g) {
    const a = ARROWS[this.type], n = Math.hypot(this.vx, this.vy) || 1; const dmg = this.damage * this.strength; e.takeDamage(Math.max(1, Math.round(dmg)), this.vx / n * 45, this.vy / n * 45, { poise: dmg * 0.8 + (a.poise || 0), kind: 'arrow', poison: a.poison || 0, pierce: !!a.pierce, from: { x: this.x0, y: this.y0 } });
    g.audio.play('hit'); PlayerCombat.spark(g, this.x, this.y, a.glow); g.particles.burst(this.x, this.y, 7, Object.assign({ speed: 100, vz: 50, gravity: 220, life: 0.5, size: 1.6, z: 24 }, e.hitParticles));
    if (Math.random() < 0.7 || e.practice) { this.stuck = true; this.host = e; this.ox = this.x - e.x; this.oy = this.y - e.y; } else this.remove = true;
  }
  get sortY() { return this.y + 1; } set sortY(v) {}
  draw(ctx) {
    const sx = Math.cos(this.angle), sy = Math.sin(this.angle) * 0.62 - (this.stuck && !this.host ? -0.5 : this.vz / 900), n = Math.hypot(sx, sy) || 1, ux = sx / n, uy = sy / n, x = this.x, y = this.y - this.z; ctx.lineCap = 'round';
    for (const [w, c] of [[3, '#17110e'], [1.6, '#b08b5d']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - ux * 22, y - uy * 22); ctx.lineTo(x, y); ctx.stroke(); }
    ctx.strokeStyle = '#c3cbcf'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x - ux * 22, y - uy * 22); ctx.lineTo(x - ux * 16, y - uy * 16); ctx.stroke(); ctx.strokeStyle = ARROWS[this.type].colour; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ux * 4, y + uy * 4); ctx.stroke();
  }
}
