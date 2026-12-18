'use strict';
/*
 * raider.js — the minds of the creatures who live in camps.
 *
 * Each one is always in one `state`, and the states fall into four groups. These are
 * its levels of alarm:
 *   0 unaware     post (its everyday job), home (walking back to it)
 *   1 suspicious  notice, investigate, lookaround
 *   2 searching   search, for something it has lost or never quite saw
 *   3 fighting    shout, rouse, chase, windup, blow, rest, stagger, horn, flee
 *
 * `suspicion` goes from 0 to 100. Seeing you fills it, faster the closer you are.
 * Hearing something adds a lump. At 35 it stops to look, and at 100 it attacks.
 * What every creature is capable of is data, in src/data/raiders.js.
 */
/** Chase limits: `wild` is how far from where it stood a creature met in the wild will follow; `calm` is how long, after giving up, it ignores you. */
const RAIDER_LEASH = { wild: 800, calm: 10 };
const ALARM = { post: 0, home: 0, notice: 1, investigate: 1, lookaround: 1, search: 2, shout: 3, rouse: 3, chase: 3, windup: 3, blow: 3, rest: 3, stagger: 3, horn: 3, flee: 3, dead: 0 };

class Raider extends Enemy {
  constructor(kind, member, camp) {
    const S = RAIDERS[kind]; super(`${camp ? camp.def.id : 'wild'}-${member.id}`, member.x, member.y, S);
    this.kind = kind; this.spec = S; this.member = member; this.camp = camp; this.radius = S.radius; this.steady = S.steady; this.name = S.name; this.hitParticles = { color: S.blood, glow: !!S.stone };
    this.state = 'post'; this.job = member.job || 'guard'; this.facing = member.facing === undefined ? Math.PI / 2 : member.facing; this.rest0 = this.facing;
    this.suspicion = 0; this.spot = null; this.seen = null; this.lost = 0; this.sees = false; this.lookTimer = Math.random() * 0.2; this.cool = 0; this.waits = {}; this.side = Math.random() < 0.5 ? 1 : -1;
    this.leg = 0; this.pause = Math.random() * 3; this.perch = member.perch || 0; this.prey = null; this.preyT = -100; this.detour = 0; this.bob = 0; this.pose = { time: 0 }; this.mark = 0; this.unseenHits = 0;
    this.animate(0);                                         // a pose to draw before its first think
  }
  /** Up on a tower it stays put: nothing pushes it off, and arrows find it from below. */
  update(dt, g) { const x = this.x, y = this.y, up = this.perch > 0; super.update(dt, g); if (up && this.perch > 0) { this.x = x; this.y = y; } }
  distanceTo(x, y) { return Math.max(0, distance(x, y, this.x, this.y) - (this.perch ? 40 : this.radius)); }
  /** Chase an animal instead of you, for a while. */
  hunt(prey, g) { this.prey = prey; this.preyT = 16; this.mark = 1; this.setState('chase'); }
  get level() { return ALARM[this.state] || 0; }
  get engaged() { return !this.dead && this.level === 3 && !this.prey; }
  get hostile() { return !this.dead; }
  get asleep() { return this.state === 'post' && this.job === 'sleep'; }
  /** The Reed Ring keeps a pact with whoever left a gift at its post, until that person hurts one of them. */
  get friendly() { const st = game.state; return !!this.camp && this.camp.def.id === 'reed' && st.has('reed-pact') && !st.has('reed-provoked'); }
  get shielded() { return !!this.spec.stone && !!this.camp && this.camp.beaconsLit > 0; }
  /** Whoever it is fighting: you, unless it has been given something else to chase. */
  get target() { return this.prey && !this.prey.dead && !this.prey.remove ? this.prey : game.player; }

  /*
   * ---------- How far it will chase ----------
   * Camp creatures will not go further than a little beyond their camp. Creatures met in the wild
   * will not go further than RAIDER_LEASH from where they were standing. Past that they give up and
   * walk back, and for a while they ignore you unless you come back close or hit them, so they do
   * not turn round at the edge and follow you again.
   */
  get leash() { return this.camp ? { x: this.camp.x, y: this.camp.y, r: this.camp.def.r + 620 } : { x: this.homeX, y: this.homeY, r: RAIDER_LEASH.wild }; }
  giveUp(g, calm = RAIDER_LEASH.calm) { this.suspicion = 0; this.seen = null; this.spot = null; this.lost = 0; this.sees = false; this.calmUntil = this.time + calm; this.setState('home'); }
  /** Lately given up, and the player has not come back near its home. */
  calmed(p) { if (!(this.time < (this.calmUntil || 0))) return false; const L = this.leash; return distance(p.x, p.y, L.x, L.y) > L.r * 0.7; }

  /* ---------- Senses ---------- */
  sense(dt, g) {
    const p = g.player, S = this.spec, d = distance(p.x, p.y, this.x, this.y); this.lookTimer -= dt;
    if (this.friendly) { this.sees = false; this.suspicion = 0; return d; }     // a pact: they see you, and let you be
    if (this.level < 3 && this.calmed(p)) { this.sees = false; this.suspicion = Math.max(0, this.suspicion - dt * 13); return d; }     // gave up on you a moment ago
    if (this.lookTimer <= 0) {
      this.lookTimer = 0.14; const dark = smoothstep(0.45, 0.8, g.dusk), off = Math.abs(angleDiff(this.facing, Math.atan2(p.y - this.y, p.x - this.x))), alert = this.level > 0;
      const range = S.sight * (this.perch ? 1.35 : 1) * (p.sneaking ? 0.55 : 1) * (g.inventory.inSlot('armour') && EQUIPMENT[g.inventory.inSlot('armour').id].quiet ? 0.8 : 1) * (p.torchLit ? 1 + dark * 0.35 : 1 - dark * 0.35) * (alert ? 1.3 : 1), near = p.sneaking ? 16 : 62;
      this.sees = !p.dead && g.mode === 'play' && !this.asleep && (d < near || (d < range && off < (this.level === 3 ? 2.2 : 1.05))) && !(g.camps.hidden && d > 66 && this.level < 3) && Raider.sightClear(g.map, this.x, this.y, p.x, p.y); this.range = range;
    }
    if (this.sees) { this.suspicion = Math.min(100, this.suspicion + (30 + 190 * (1 - Math.min(1, d / this.range))) * (this.level === 2 ? 2.2 : 1) * dt); this.seen = { x: p.x, y: p.y }; this.lost = 0; } else { this.lost += dt; if (this.level < 2) this.suspicion = Math.max(0, this.suspicion - dt * 13); }
    return d;
  }
  /** Walls, houses, boulders and cliffs block the view. Single tree trunks do not. */
  static sightClear(map, ax, ay, bx, by) {
    if (!Collision.lineClear(ax, ay, bx, by, map)) return false; const n = Math.ceil(distance(ax, ay, bx, by) / 22); let clear = true;
    for (let i = 1; i < n && clear; i++) { const x = lerp(ax, bx, i / n), y = lerp(ay, by, i / n); map.colliders.forEach(x, y, x, y, (c) => { if (c.active === false || c.low) return; if (c.w !== undefined ? x > c.x && x < c.x + c.w && y > c.y - 14 && y < c.y + c.h : c.r > 23 && distance(x, y, c.x, c.y) < c.r) clear = false; }); }
    return clear;
  }
  /** A sound: `strength` is 1 right here and 0 at the edge of hearing. */
  hear(x, y, strength, info, g) {
    if (this.dead || this.level === 3 || this.prey || this.friendly || this.calmed(g.player)) return; const s = strength * this.spec.hearing * (this.asleep ? 0.55 : 1); if (s < 0.14) return;
    this.suspicion = clamp(this.suspicion + 36 + 60 * s, 0, info.thing ? 72 : 94); if (this.suspicion >= 35) this.wonder(x, y, g);
  }
  wonder(x, y, g) {
    const again = this.level > 0; this.spot = { x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 20 }; if (this.state === 'search') { this.points = [this.spot]; return; }
    if (again && this.state !== 'lookaround') return; this.setState('notice'); this.mark = 1.6; g.audio.play('grunt', { kind: this.kind, ask: true });
  }
  /** It knows exactly where you are. */
  spotted(g, quiet) {
    if (this.dead || this.level === 3) return; this.suspicion = 100; this.seen = { x: g.player.x, y: g.player.y }; this.lost = 0; this.setState('shout'); this.mark = 1.4; if (!quiet) g.audio.play('grunt', { kind: this.kind });
    if (this.camp) this.camp.called(this, g);
  }
  /** Called by others. Sleepers take a moment to find their feet. */
  join(at, g) { if (this.dead || this.level === 3) return; this.wakeIn = this.asleep ? 1.1 + Math.random() * 0.6 : 0.2 + Math.random() * 0.5; this.seen = { x: at.x, y: at.y }; this.lost = 0; this.suspicion = 100; this.setState('rouse'); }
  /** `lostYou`: it was chasing you and you got away; without it, a creature already fighting ignores this. */
  goSearch(at, g, lostYou) { if (this.dead || (this.level === 3 && !lostYou)) return; this.suspicion = Math.max(this.suspicion, 70); this.points = [{ x: at.x, y: at.y }]; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = 70 + Math.random() * 110; this.points.push({ x: at.x + Math.cos(a) * r, y: at.y + Math.sin(a) * r * 0.7 }); } this.mark = 1.2; this.setState('search'); }

  /* ---------- Moving ---------- */
  /** Walk somewhere, stepping round whatever is in the way. Returns the distance left. */
  go(x, y, speed, dt, rate = 7) {
    const d = distance(x, y, this.x, this.y); if (this.map && this.map.surfaceAt(this.x, this.y) === 'mud' && !this.spec.wades) speed *= 0.75;
    if (this.detour > 0) { this.detour -= dt; const a = Math.atan2(y - this.y, x - this.x) + this.side * 1.25; this.vx = damp(this.vx, Math.cos(a) * speed, rate, dt); this.vy = damp(this.vy, Math.sin(a) * speed, rate, dt); } else this.moveTowards(x, y, speed, dt, rate);
    this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 0.35) { const moved = distance(this.x, this.y, this.sx || 0, this.sy || 0); if (moved < speed * 0.35 * 0.3 && d > 20) { if (this.detour <= 0) this.side *= -1; this.detour = 0.5; } this.stuckT = 0; this.sx = this.x; this.sy = this.y; }
    if (this.realSpeed > 12) this.facing = dampAngle(this.facing, Math.atan2(this.vy, this.vx), 8, dt); return d;
  }
  turn(x, y, rate, dt) { this.facing = dampAngle(this.facing, Math.atan2(y - this.y, x - this.x), rate, dt); }

  think(dt, g) {
    this.map = g.map; const S = this.spec, T = this.stateTime, mem = this.member; this.mark = Math.max(0, this.mark - dt); this.cool -= dt; for (const k in this.waits) this.waits[k] -= dt;
    if (this.wild && distance(this.x, this.y, g.player.x, g.player.y) > 1700 && (this.level < 3 || this.prey)) { this.remove = true; return; }
    if (this.dead) { this.stop(dt, 6); this.perch = Math.max(0, this.perch - dt * 230); if (T > 50) this.remove = true; return; }
    if (this.prey && (this.prey.dead || this.prey.remove || (this.preyT -= dt) <= 0)) { this.prey = null; this.suspicion = 0; this.setState('home'); }
    const t = this.target, own = t === g.player; const d = own ? this.sense(dt, g) : distance(t.x, t.y, this.x, this.y);
    if (own && this.level < 3) { if (this.suspicion >= 100) { this.spotted(g); return; } if (this.sees && this.level === 0 && this.suspicion >= 35) this.wonder(this.seen.x, this.seen.y, g); else if (this.sees && this.spot) { this.spot.x = this.seen.x; this.spot.y = this.seen.y; } }
    if (this.perch && this.level === 3 && this.camp && this.camp.alive.length < 2) this.perch = Math.max(0, this.perch - dt * 90);          // the last one climbs down
    for (const o of g.enemies) if (o !== this && o.spec && !o.dead && !this.perch && !o.perch) { const q = distance(o.x, o.y, this.x, this.y), gap = this.radius + o.radius + 4; if (q < gap && q > 0.01) { this.x += (this.x - o.x) / q * (gap - q) * 0.2; this.y += (this.y - o.y) / q * (gap - q) * 0.2; } }

    switch (this.state) {
      case 'post': this.work(dt, g, mem); break;
      case 'home': if (this.perch || this.go(this.homeX, this.homeY, S.walk * 1.5, dt) < 22) this.setState('post'); this.health = Math.min(this.maxHealth, this.health + dt * 4); break;

      case 'notice': this.stop(dt); this.turn(this.spot.x, this.spot.y, 5, dt); if (T > 0.95) this.setState(this.perch || (this.camp && this.camp.scouts(this) >= 2) ? 'lookaround' : 'investigate'); break;
      case 'investigate': if (this.go(this.spot.x, this.spot.y, S.walk * 1.35, dt) < 30 || T > 10) { this.setState('lookaround'); this.facing0 = this.facing; } break;
      case 'lookaround': this.stop(dt); if (T < dt * 2) this.facing0 = this.facing; this.facing = dampAngle(this.facing, this.facing0 + Math.sin(T * 2) * 1.1, 5, dt); if (T > 3.2) { this.spot = null; this.setState('home'); } break;
      case 'search': { const q = this.points[0]; if (!q || T > 16) { this.giveUp(g, 6); break; } if (this.perch) { this.stop(dt); this.turn(q.x, q.y, 3, dt); if (T > 7) this.points.length = 0; break; } if (this.hold > 0) { this.hold -= dt; this.stop(dt); this.facing += Math.sin(T * 3) * dt * 1.6; if (this.hold <= 0) this.points.shift(); } else if (this.go(q.x, q.y, S.walk * 1.9, dt) < 34) this.hold = 0.9; else if (T > 16) this.points.length = 0; break; }

      case 'shout': this.stop(dt); this.turn(t.x, t.y, 9, dt); if (T > 0.42) this.setState(this.camp && this.camp.wantsHorn(this) ? 'horn' : 'chase'); break;
      case 'rouse': this.stop(dt); if (T > this.wakeIn) { this.job2 = null; this.mark = 1; this.setState('chase'); } break;
      case 'horn': {                                                              // run to the horn or drum and sound it
        const h = this.camp.horn; if (!h || this.camp.silenced || this.camp.rung) { this.setState('chase'); break; }
        if (this.blowing > 0) { this.blowing += dt; this.stop(dt); this.turn(h.x, h.y, 8, dt); if (this.blowing > 1.15) { this.blowing = 0; this.camp.sound(g); this.setState('chase'); } } else if (this.go(h.x, h.y + 16, S.run * 1.05, dt) < 30) { this.blowing = 0.01; } else if (T > 8) this.setState('chase'); break;
      }
      case 'chase': this.chase(dt, g, t, d, own); break;
      case 'windup': {
        const A = this.attack; this.stop(dt, 11); if (T < A.wind - 0.14) this.turn(t.x, t.y, 8, dt);
        if (T > A.wind) { this.setState('blow'); this.hasHit = false; if (A.kind === 'shot') this.shoot(g, t, A); else if (A.kind === 'slam') { g.audio.play('slam'); g.camera.addShake(6); g.particles.burst(this.x, this.y, 20, { speed: 170, vz: 40, life: 0.7, size: 5, grow: 13, color: '120,106,84', alpha: 0.5, kind: 'puff' }); if (Math.hypot(t.x - this.x, (t.y - this.y) / 0.7) < A.radius) this.land(g, t, A); } else g.audio.play('swing', { heavy: S.radius > 15 }); }
        break;
      }
      case 'blow': {
        const A = this.attack, len = A.kind === 'charge' ? A.time : 0.2; if (A.kind === 'melee' || A.kind === 'charge') { const v = (A.kind === 'charge' ? A.speed : A.lunge) * (A.kind === 'charge' ? 1 : 1 - T / len * 0.6); this.vx = Math.cos(this.facing) * v; this.vy = Math.sin(this.facing) * v; } else this.stop(dt, 12);
        if (A.kind === 'melee' && !this.hasHit && T > 0.05 && d < A.reach + 4 && Math.abs(angleDiff(this.facing, Math.atan2(t.y - this.y, t.x - this.x))) < A.arc) this.land(g, t, A);
        if (A.kind === 'charge') { if (!this.hasHit && d < this.radius + 20) this.land(g, t, A); if (Math.random() < dt * 30) g.particles.spawn(this.x, this.y, { kind: 'puff', vz: 14, life: 0.6, size: 4, grow: 14, color: '130,118,96', alpha: 0.4 }); if (T > 0.15 && this.realSpeed < A.speed * 0.3) { g.audio.play('thud'); g.camera.addShake(4); this.poise = 0; this.setState('stagger'); break; } }
        if (T > len) { if (A.chain && (this.links = (this.links || 0) + 1) < A.chain && d < A.range * 1.4) { this.setState('windup'); this.stateTime = A.wind * 0.4; } else { this.links = 0; this.setState('rest'); } } break;
      }
      case 'rest': this.stop(dt, 7); if (T > this.attack.rest) { this.cool = 0.25 + Math.random() * 0.7; this.setState('chase'); } break;
      case 'stagger': this.stop(dt, 6); if (T > (this.spec.leader ? 0.8 : 1.15)) this.setState('chase'); break;
      case 'flee': { const a = Math.atan2(this.y - t.y, this.x - t.x); this.go(this.x + Math.cos(a) * 120, this.y + Math.sin(a) * 120, S.run * 1.08, dt); if (T > 3.2 || d > 420) { this.fled = true; this.seen = { x: t.x, y: t.y }; this.suspicion = 60; this.goSearch(this.seen, g); this.setState('home'); } break; }
    }
    this.animate(dt);
  }

  /** The everyday job. */
  work(dt, g, mem) {
    const S = this.spec, off = distance(this.x, this.y, this.homeX, this.homeY); this.pause -= dt;
    if (this.job === 'patrol' && mem.path) {
      if (this.pause > 0) { this.stop(dt); this.facing += Math.sin(this.time * 1.4) * dt * 0.8; return; } const q = mem.path[this.leg % mem.path.length]; if (this.go(q.x, q.y, S.walk, dt, 5) < 20) { this.leg++; this.pause = 0.8 + Math.random() * 2.2; } return;
    }
    if (off > 26 && !this.perch) { this.go(this.homeX, this.homeY, S.walk * 1.3, dt); return; }
    this.stop(dt); let want = this.rest0; const buddy = this.job === 'talk' && this.camp && this.camp.alive.find((o) => o !== this && !o.asleep && o.state === 'post' && distance(o.x, o.y, this.x, this.y) < 110);
    if (buddy) want = Math.atan2(buddy.y - this.y, buddy.x - this.x); else if (this.job === 'guard' || this.job === 'lookout' || this.job === 'stand') want += this.job === 'stand' ? 0 : Math.sin(this.time * 0.42 + this.homeX) * 0.95;
    this.facing = dampAngle(this.facing, want, 2.4, dt);
    if (this.asleep && Math.random() < dt * 0.35) this.snore = 1; else if (this.job === 'smith' && this.pause <= 0) { this.pause = 0.9 + Math.random() * 0.5; if (distance(g.player.x, g.player.y, this.x, this.y) < 520) g.audio.play('tap', { far: distance(g.player.x, g.player.y, this.x, this.y) / 520 }); }
  }

  chase(dt, g, t, d, own) {
    const S = this.spec; if (own) {
      if (g.player.dead) { this.suspicion = 0; this.setState('home'); return; } const L = this.leash; if (distance(this.x, this.y, L.x, L.y) > L.r) { this.giveUp(g); return; }
      if (d < 130) this.lost = 0; if (this.lost > 4.5 && this.seen) { this.goSearch(this.seen, g, true); return; }      // lost you: look where you were last seen, then give up
    }
    const aim = own && this.lost > 0.6 && this.seen ? this.seen : t, keep = S.keep || 0; const A = this.cool <= 0 && (!own || this.sees || d < 90) ? S.attacks.find((q) => d < q.range + 6 && d > (q.from || 0) && !(this.waits[S.attacks.indexOf(q)] > 0)) : null;
    if (A && (!own || A.kind === 'shot' || !this.camp || this.camp.mayStrike(this)) && (!this.perch || A.kind === 'shot')) { this.attack = A; if (A.every) this.waits[S.attacks.indexOf(A)] = A.every * (0.8 + Math.random() * 0.5); this.setState('windup'); g.audio.play(A.kind === 'shot' ? 'raise' : 'grunt', { kind: this.kind, low: true }); return; }
    if (this.perch) { this.stop(dt); this.turn(t.x, t.y, 6, dt); return; }
    // Waiting for a turn: keep a little distance and move round to the side.
    const crowd = own && this.camp && !keep && !this.camp.mayStrike(this), hold = keep || (crowd ? 128 : this.cool > 0 ? Math.max(52, (S.attacks[S.attacks.length - 1].range || 50) * 0.95) : 0);
    if (hold && d < hold * 1.25 && this.lost < 0.6) { const a = Math.atan2(this.y - t.y, this.x - t.x) + this.side * 0.5; this.go(t.x + Math.cos(a) * hold, t.y + Math.sin(a) * hold * 0.85, d < hold * 0.62 ? S.run * 0.9 : S.run * 0.55, dt, 5); this.turn(t.x, t.y, 12, dt); if (this.stateTime > 1.6 && Math.random() < dt * 0.6) this.side *= -1; } else this.go(aim.x, aim.y, S.run, dt, 6);
    if (own && !this.fled && S.health < 60 && this.health < this.maxHealth * 0.3 && this.camp && this.camp.alive.length > 1 && Math.random() < dt * 0.9) this.setState('flee');
  }
  /** A blow lands, on you or on prey. */
  land(g, t, A) {
    if (t === g.player) { if (this.perch) return; if (g.player.takeDamage(A.damage, this.x, this.y, g, this)) { this.hasHit = true; if (A.kind !== 'melee') { g.player.knockX *= 1.5; g.player.knockY *= 1.5; } } } else { this.hasHit = true; const a = Math.atan2(t.y - this.y, t.x - this.x); g.audio.play('hit'); t.takeDamage(A.damage * 1.4, Math.cos(a) * 90, Math.sin(a) * 90, { kind: 'beast', poise: A.damage, from: this }); }
  }
  shoot(g, t, A) { const lead = distance(t.x, t.y, this.x, this.y) / A.speed * 0.55, a = Math.atan2(t.y + (t.vy || 0) * lead - this.y, t.x + (t.vx || 0) * lead - this.x) + (Math.random() - 0.5) * 0.08; this.facing = a; g.audio.play('loose', { power: 0.2 }); g.projectiles.push(new Missile(A, this.x + Math.cos(a) * 14, this.y + Math.sin(a) * 10, a, this)); }

  /* ---------- Being hit ---------- */
  takeDamage(amount, kx, ky, info = {}) {
    if (this.dead) return; const g = game, k = info.kind, ranged = k === 'arrow' || k === 'log'; this.calmUntil = 0;      // hitting it ends any truce
    if (this.friendly && k !== 'beast') { g.state.set('reed-provoked'); g.hud.whisper('The mirefolk will remember that.'); } if (this.perch && !ranged && k !== 'poison') return;
    if (this.shielded && k !== 'poison') { g.audio.play('clack'); g.hud.popup(this.x, this.y - 70, 'Shielded', 'good'); this.shimmer = 1; amount *= 0.12; info = Object.assign({}, info, { poise: 0 }); if (g.state.set('met-shield')) g.hud.whisper('The stones are feeding it. One of them has to go dark.'); } else if (k === 'arrow' && this.spec.stone && !info.pierce && this.level === 3) { amount *= 0.45; g.audio.play('clack'); } else if (this.spec.shell && k !== 'poison' && this.level === 3 && this.state !== 'rest' && this.state !== 'stagger' && !info.pierce) {
      const from = info.from || g.player, behind = Math.abs(angleDiff(this.facing, Math.atan2(from.y - this.y, from.x - this.x))) > 1.9; if (behind) { amount *= 0.35; g.audio.play('clack'); g.hud.popup(this.x, this.y - 62, 'Slate', 'bad'); }       // its back is stone: hit the front, or wait until it is winded
    }
    if (this.level < 2 && k !== 'poison' && k !== 'beast' && !this.prey && this.suspicion < 70 && !this.shielded) { amount *= ranged ? 1.8 : 2.8; info = Object.assign({}, info, { poise: 999 }); g.hud.popup(this.x, this.y - 66, this.asleep ? 'Asleep' : 'Unseen', 'good'); g.state.set('struck-unseen'); }
    super.takeDamage(amount, (kx || 0) * (this.spec.radius > 15 ? 0.45 : 1), (ky || 0) * (this.spec.radius > 15 ? 0.45 : 1), info);
    if (this.dead || k === 'poison' || k === 'beast') return;
    if (this.prey) { this.prey = null; this.spotted(g); return; }
    if (this.level < 3) { if (k === 'arrow' && info.from && !this.sees) { const e = 40 + distance(info.from.x, info.from.y, this.x, this.y) * 0.12; this.goSearch({ x: info.from.x + (Math.random() - 0.5) * e, y: info.from.y + (Math.random() - 0.5) * e }, g); if (this.camp) this.camp.worry(this, info.from, g); } else this.spotted(g); }
  }
  onHurt(n, info) { if (info.kind !== 'poison') game.audio.play('grunt', { kind: this.kind, hurt: true }); this.hurtPose = 1; if (this.blowing) this.blowing = 0.01; }
  onStagger() { if (this.level < 3 || this.state === 'blow' || (this.spec.leader && this.time < (this.firm || 0))) return; if (this.spec.leader) this.firm = this.time + 5; this.links = 0; this.blowing = 0; this.setState('stagger'); }
  onParried() { this.links = 0; this.hasHit = true; this.knockX -= Math.cos(this.facing) * 160; this.knockY -= Math.sin(this.facing) * 160; this.setState('stagger'); }
  onDeath() {
    const g = game, S = this.spec; this.setState('dead'); this.mark = 0; this.fall = Math.random() < 0.5 ? 1 : -1; g.audio.play(S.stone ? 'stone' : 'grunt', { kind: this.kind, dying: true }); if (S.stone) g.particles.burst(this.x, this.y, 26, { speed: 110, vz: 110, gravity: 300, life: 1, size: 3, color: '130,142,140', z: 20 });
    const items = {}; for (const id in S.drops) { const [c, n] = S.drops[id]; if (Math.random() < c) items[id] = 1 + Math.floor(Math.random() * n); } if (Object.keys(items).length) g.loot.drop(this.x, this.y, items, `Search the ${S.leader ? 'body' : S.name.toLowerCase()}`, this);
    if (g.journal.discover('raider-' + this.kind)) g.hud.journalNote(); if (this.camp) this.camp.fell(this, g);
  }

  /* ---------- Drawing ---------- */
  /** Work out the pose from the state. Everything is eased so that nothing snaps. */
  animate(dt) {
    const P = this.pose, s = this.state, T = this.stateTime, A = this.attack, j = s === 'post' && distance(this.x, this.y, this.homeX, this.homeY) < 30 ? this.job : '', ease = (k, v, r) => { P[k] = damp(P[k] || 0, v, r, dt); };
    this.stride += (this.realSpeed || 0) * dt / (6.4 * this.spec.look.size); this.hurtPose = Math.max(0, (this.hurtPose || 0) - dt * 3.4);
    ease('sit', j === 'sit' || j === 'eat' || j === 'sitTalk' || (j === 'talk' && this.member.seat) ? 1 : 0, 6); ease('lie', j === 'sleep' ? 1 : 0, 5); ease('eat', j === 'eat' ? 1 : 0, 5); ease('talk', j === 'talk' && Math.sin(this.time * 0.5 + this.homeX) > 0.1 ? 1 : 0, 5); ease('horn', this.blowing > 0 ? 1 : 0, 9);
    const smith = j === 'smith' ? clamp(1 - this.pause * 2.4, 0, 1) : 0; ease('wind', s === 'windup' ? 1 : smith, s === 'windup' ? 7 / A.wind * 0.7 : 12); ease('hit', s === 'blow' ? 1 : j === 'smith' && this.pause > 0.75 ? 1 : 0, s === 'blow' ? 34 : 9); ease('alert', this.level > 0 ? 1 : 0, 8); ease('crouch', s === 'windup' && A.kind !== 'shot' ? 0.8 : s === 'stagger' ? 1 : s === 'investigate' ? 0.35 : 0, 10);
    P.facing = this.facing; P.stride = this.stride; P.move = this.moveAmount; P.hurt = this.hurtPose + (s === 'stagger' ? 0.6 + Math.sin(T * 18) * 0.2 : 0); P.flash = this.flash; P.time = this.time; P.dim = this.spec.stone && this.level === 0;
  }
  get sortY() { return this.y + (this.perch ? 3 : 0); } set sortY(v) {}
  draw(ctx, r) {
    const P = this.pose, y = this.y - this.perch, W = this.radius * 1.9; if (this.dead) { this.fallen = Math.min(1, (this.fallen || 0) + game.frameDt * 2.6); P.roll = this.fall * smoothstep(0, 1, this.fallen) * 1.45; P.wind = P.hit = P.sit = P.lie = 0; P.flash = this.flash; P.dim = true; ctx.globalAlpha = clamp((50 - this.stateTime) / 4, 0, 1); }
    const A = this.attack; if (this.state === 'windup' && A.kind === 'slam') { const k = clamp(this.stateTime / A.wind, 0, 1); ctx.strokeStyle = `rgba(255,214,160,${0.25 + k * 0.5})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(this.x, this.y, A.radius, A.radius * 0.7, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = `rgba(190,90,50,${0.06 + k * 0.15})`; ctx.beginPath(); ctx.ellipse(this.x, this.y, A.radius * k, A.radius * 0.7 * k, 0, 0, TAU); ctx.fill(); }
    if (this.state === 'windup' && A.kind === 'charge') { const k = clamp(this.stateTime / A.wind, 0, 1), l = A.speed * A.time * 0.8 * k; ctx.save(); ctx.translate(this.x, this.y); ctx.scale(1, 0.75); ctx.rotate(Math.atan2(Math.sin(this.facing) / 0.75, Math.cos(this.facing))); const q = ctx.createLinearGradient(0, 0, l + 1, 0); q.addColorStop(0, 'rgba(230,140,80,0.34)'); q.addColorStop(1, 'rgba(230,140,80,0)'); ctx.fillStyle = q; ctx.fillRect(0, -this.radius, l, this.radius * 2); ctx.restore(); }
    if (!this.perch) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.55; ctx.drawImage(r.terrain.shadow, this.x - W, this.y - W * 0.46, W * 2.06, W * 0.96); ctx.globalAlpha = a; }
    Figures.raider(ctx, this.x, y, P, this.spec.look); ctx.globalAlpha = 1; if (this.dead) return; const top = y - (this.asleep ? 22 : (this.spec.look.legs + this.spec.look.torso + this.spec.look.neck + 12) * this.spec.look.size * 0.84 + 12);
    if (this.shielded || this.shimmer > 0) { this.shimmer = Math.max(0, (this.shimmer || 0) - game.frameDt * 2); const s = this.shimmer, look = this.spec.look; r.glows.push((c) => { c.strokeStyle = `rgba(120,200,255,${0.16 + 0.07 * Math.sin(this.time * 3) + s * 0.6})`; c.lineWidth = 2 + s * 3; c.beginPath(); c.ellipse(this.x, y - 30 * look.size, 24 * look.size, 38 * look.size, 0, 0, TAU); c.stroke(); }); }
    if (this.asleep) { const k = (this.time * 0.4 + this.homeX) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.7; ctx.fillStyle = '#dfe6e2'; ctx.font = `italic 400 ${9 + k * 6}px "Hoefler Text", Georgia, serif`; ctx.textAlign = 'center'; ctx.fillText('z', this.x + 8 + k * 9, top - k * 20); ctx.globalAlpha = 1; }
    if (this.prey) return; if (this.level === 3 ? this.mark > 0 : this.level > 0 || this.suspicion > 8) this.sign(ctx, this.x, top, this.level);
    if (this.health < this.maxHealth && this.level === 3 && !this.spec.leader) { const w = this.radius * 2.2; ctx.fillStyle = 'rgba(8,10,14,0.75)'; ctx.fillRect(this.x - w / 2 - 1, top + 4, w + 2, 4); ctx.fillStyle = '#c8553f'; ctx.fillRect(this.x - w / 2, top + 5, w * this.health / this.maxHealth, 2); }
  }
  /** What you need to know at a glance: an eye that fills, a question, or an alarm. */
  sign(ctx, x, y, level) {
    const full = this.suspicion / 100, c = level === 3 ? '#ff7a56' : level === 2 ? '#ffb45c' : '#f0e2b4'; ctx.lineCap = 'round'; ctx.textAlign = 'center';
    if (level === 0) { for (const [w, k] of [[4.4, 'rgba(8,10,14,0.8)'], [2, c]]) { ctx.strokeStyle = k; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y - 4, 6, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(full / 0.35, 0.05, 1)); ctx.stroke(); } return; }
    ctx.font = `600 ${level === 3 ? 24 : 20}px "Avenir Next", "Segoe UI", sans-serif`; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,10,14,0.85)'; ctx.lineJoin = 'round'; const s = level === 3 ? '!' : '?'; ctx.strokeText(s, x, y); ctx.fillStyle = c; ctx.fillText(s, x, y); if (level < 3) { ctx.fillStyle = 'rgba(8,10,14,0.8)'; ctx.fillRect(x - 11, y + 3, 22, 4); ctx.fillStyle = c; ctx.fillRect(x - 10, y + 4, 20 * full, 2); }
  }
  addLight(L) { if (this.spec.stone && !this.dead) L.add(this.x, this.y - 34, 110, '90,170,220', this.level ? 0.5 : 0.22); }
}

/** A slung stone or a poisoned dart. It can be dodged, or stopped with a shield. */
class Missile {
  constructor(A, x, y, angle, from) { this.A = A; this.x = x; this.y = y; this.angle = angle; this.vx = Math.cos(angle) * A.speed; this.vy = Math.sin(angle) * A.speed; this.from = from; this.z = 24 + from.perch; this.drop = from.perch ? from.perch / Math.max(0.25, distance(x, y, from.target.x, from.target.y) / A.speed) : 0; this.life = 1.5; this.remove = false; }
  update(dt, g) {
    this.life -= dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z = Math.max(this.z > 24 ? 22 : 0, this.z - this.drop * dt - (this.life < 0.5 ? 60 * dt : 0)); const t = this.from.target, p = g.player; if (this.life <= 0 || this.z <= 0) { this.end(g); return; }
    if (this.z < 34) { if (distance(this.x, this.y, p.x, p.y) < 14 && p.dodgeTime <= 0) { const h = p.health; if (p.takeDamage(this.A.damage, this.x - this.vx * 0.05, this.y - this.vy * 0.05, g, null) && this.A.poison && p.health < h - 1) p.poison(this.A.poison); this.end(g); return; } if (t !== p && distance(this.x, this.y, t.x, t.y) < 18) { t.takeDamage(this.A.damage * 1.4, 0, 0, { kind: 'beast', poise: 8, from: this.from }); this.end(g); return; } }
    g.map.colliders.forEach(this.x, this.y, this.x, this.y, (c) => { if (this.remove || c.active === false || this.z > 40) return; if (c.r !== undefined ? c.r > 8 && distance(c.x, c.y, this.x, this.y) < c.r * 0.8 : this.x > c.x && this.x < c.x + c.w && this.y > c.y && this.y < c.y + c.h) this.end(g); });
  }
  end(g) { if (this.remove) return; this.remove = true; g.particles.burst(this.x, this.y, 5, { speed: 60, vz: 40, gravity: 220, life: 0.4, size: 1.5, color: this.A.missile === 'dart' ? '170,196,70' : '150,146,136', z: this.z }); }
  get sortY() { return this.y; } set sortY(v) {}
  draw(ctx) { const y = this.y - this.z; ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(this.x, this.y, 4, 2, 0, 0, TAU); ctx.fill(); if (this.A.missile === 'dart') { const c = Math.cos(this.angle), s = Math.sin(this.angle) * 0.62; for (const [w, k] of [[3.4, '#14160c'], [1.7, '#c9d06a']]) { ctx.strokeStyle = k; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(this.x - c * 12, y - s * 12); ctx.lineTo(this.x, y); ctx.stroke(); } } else { ctx.fillStyle = '#12161a'; ctx.beginPath(); ctx.arc(this.x, y, 4.6, 0, TAU); ctx.fill(); ctx.fillStyle = '#9aa5a8'; ctx.beginPath(); ctx.arc(this.x - 0.5, y - 0.5, 3, 0, TAU); ctx.fill(); } }
}
