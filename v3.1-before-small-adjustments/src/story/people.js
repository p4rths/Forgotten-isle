'use strict';
/*
 * people.js — the island's other people, and the Pale Hart.
 *
 * A Person is drawn with the same figure as the player (Figures.survivor), with its
 * own colours and hat. People are not enemies: the player's blows pass through them.
 * Thornlings can still chase one (Bram), so a Person can be hurt if `mortal` is set.
 *
 * game.js adds the people on the current map to the list of things drawn each frame.
 * Who stands where is decided by tales.js from the story flags, every time a map loads.
 */
const LOOKS = {
  pike: { coat: ['#7b5a3a', '#4e3824', '#21170f'], sleeve: '#4e3824', sleeveLight: '#86643f', hair: '#5a3a22', hairLight: '#7d5634', skin: ['#e9bc93', '#ad7a56'], wrap: '#3e5a3a', hat: 'brim', hatColour: '#5b4a34', band: '#a8553a', feather: '#e9e2cf', legs: '#3a3026' },
  nan: { coat: ['#6b6f8a', '#45475d', '#1e1f2b'], sleeve: '#45475d', sleeveLight: '#787a94', hair: '#d6d3cb', hairLight: '#f2efe8', skin: ['#dcb79c', '#9c7562'], wrap: null, hat: 'shawl', hatColour: '#7b4c5a', legs: '#2e2a30' },
  bram: { coat: ['#9a8a5a', '#6a5c38', '#2b2414'], sleeve: '#6a5c38', sleeveLight: '#a7975f', hair: '#2f2420', hairLight: '#4d3b31', skin: ['#c99a77', '#8a6249'], wrap: '#c9a95c', hat: 'cap', hatColour: '#58634a', legs: '#3a3a40' },
  oda: { coat: ['#5d4b3c', '#3a2e25', '#15100c'], sleeve: '#3a2e25', sleeveLight: '#6b5544', hair: '#9a9590', hairLight: '#c9c4bd', skin: ['#d9a98a', '#94654d'], wrap: '#7a8a8e', hat: 'bun', legs: '#2c2a2a' },
  maren: { coat: ['#4a5560', '#2c343c', '#11151a'], sleeve: '#2c343c', sleeveLight: '#5b6672', hair: '#1c1512', hairLight: '#3a2a22', skin: ['#e2b391', '#a3735a'], wrap: '#b2402f', hat: 'hood', hatColour: '#3b4650', legs: '#26282c' }
};

class Person {
  constructor(id, x, y, o = {}) {
    Object.assign(this, { id, x, y, map: 'island', facing: Math.PI / 2, look: LOOKS[id] || {}, pack: 0, speed: 78, goal: null, onArrive: null, stride: 0, move: 0, time: Math.random() * 9, hurt: 0, crouch: 0, health: 70, mortal: false, dead: false, remove: false, hidden: false, vx: 0, vy: 0, afraid: 0 }, o);
  }
  get sortY() { return this.y; }
  set sortY(v) {}
  walkTo(x, y, then) { this.goal = { x, y }; this.onArrive = then || null; }
  update(dt, g) {
    this.time += dt; this.hurt = Math.max(0, this.hurt - dt * 3);
    let move = 0;
    if (this.goal) {
      const dx = this.goal.x - this.x, dy = this.goal.y - this.y, d = Math.hypot(dx, dy);
      if (d < 10) { this.goal = null; const f = this.onArrive; this.onArrive = null; if (f) f(this); }
      else { const s = this.speed * (this.afraid > 0 ? 1.8 : 1); this.vx = dx / d * s; this.vy = dy / d * s; this.x += this.vx * dt; this.y += this.vy * dt; Collision.resolve(this, 12, g.map); this.facing = Math.atan2(dy, dx); move = 1; }
    } else { this.vx = this.vy = 0; const p = g.player, d = distance(p.x, p.y, this.x, this.y); if (d < 170) this.facing = Math.atan2(p.y - this.y, p.x - this.x); }
    this.afraid = Math.max(0, this.afraid - dt);
    this.move = damp(this.move, move, 8, dt); this.stride += this.move * dt * (this.afraid > 0 ? 13 : 8);
  }
  draw(ctx) {
    if (this.hidden) return;
    Figures.survivor(ctx, this.x, this.y, { facing: this.facing, stride: this.stride, move: this.move, run: this.afraid > 0 ? 1 : 0, time: this.time, thrust: -1, spear: false, hurt: this.hurt, crouch: this.crouch, look: this.look, pack: this.pack });
  }
  /** Only Bram can be hurt, and only by thornlings. He never dies: at the end he drops his pack and runs. */
  takeDamage(n, kx, ky, info) { if (!this.mortal || this.dead) return false; this.health -= n; this.hurt = 1; this.afraid = 1.2; game.audio.play('hit'); if (this.health <= 0 && this.onDown) { this.dead = true; this.onDown(this); } return true; }
}

/** The Pale Hart: white all over, and it does not run. */
class Hart {
  constructor(x, y) { Object.assign(this, { id: 'hart', x, y, map: 'island', facing: -Math.PI / 2, stride: 0, move: 0, time: 0, goal: null, hidden: false, remove: false, lie: 0, fall: 0 }); }
  get sortY() { return this.y; }
  set sortY(v) {}
  walkTo(x, y) { this.goal = { x, y }; }
  update(dt, g) {
    this.time += dt; let move = 0;
    if (this.fall > 0) { this.fall = Math.min(1, this.fall + dt * 0.7); this.lie = this.fall; return; }
    if (this.goal) { const dx = this.goal.x - this.x, dy = this.goal.y - this.y, d = Math.hypot(dx, dy); if (d < 12) this.goal = null; else { this.x += dx / d * 60 * dt; this.y += dy / d * 60 * dt; this.facing = Math.atan2(dy, dx); move = 1; } }
    else { const p = g.player, d = distance(p.x, p.y, this.x, this.y); if (d < 260) this.facing = Math.atan2(p.y - this.y, p.x - this.x); }
    this.move = damp(this.move, move, 6, dt); this.stride += this.move * dt * 7;
  }
  draw(ctx) {
    if (this.hidden) return;
    ctx.save(); ctx.globalAlpha = 0.95; Beasts.draw(ctx, this.x, this.y, 'hart', { facing: this.facing, stride: this.stride, move: this.move, run: 0, time: this.time, lie: this.lie, graze: 0, low: 0, alert: 1 }); ctx.restore();
  }
  addLight(L) { if (!this.hidden && this.fall < 1) L.add(this.x, this.y - 30, 110, '200,235,255', 0.35); }
}

const People = {
  list: [],
  reset() { this.list.length = 0; },
  add(p) { this.list = this.list.filter((q) => q.id !== p.id); this.list.push(p); return p; },
  get(id) { return this.list.find((p) => p.id === id) || null; },
  /** Everyone on the map you are standing on. */
  here(g) { return this.list.filter((p) => p.map === g.map.id && !p.hidden && !p.remove); },
  update(dt, g) { for (const p of this.list) if (p.map === g.map.id && !p.remove) p.update(dt, g); this.list = this.list.filter((p) => !p.remove); }
};
