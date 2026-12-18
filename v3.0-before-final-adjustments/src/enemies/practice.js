'use strict';
/* practice.js — the straw figures, bow targets and swinging post in the training yard. */

/** Something to hit that never dies, never moves and never hits back. */
class PracticeTarget extends Enemy {
  constructor(id, x, y, round) { super(id, x, y, { health: 9999 }); this.round = round; this.practice = true; this.radius = round ? 16 : 13; this.wobble = 0; this.spring = 0; this.steady = 1e9; this.hitParticles = { color: '204,174,104' }; }
  update(dt) { this.time += dt; this.flash = Math.max(0, this.flash - dt * 5); this.knockX = this.knockY = 0; this.spring += (-this.wobble * 160 - this.spring * 5) * dt; this.wobble += this.spring * dt; }
  onHurt(n, info) { this.health = this.maxHealth; this.spring += (info.kind === 'light' || info.kind === 'arrow' ? 2.2 : 4.2) * (game.player.x < this.x ? 1 : -1); game.story.drills.struck(this, info); }
  draw(ctx, r) { const s = this.round ? Wilds.set.target : Wilds.set.dummy; ctx.save(); ctx.translate(this.x, this.y); ctx.transform(1, 0, -this.wobble, 1, 0, 0); ctx.drawImage(s.canvas, -s.ax, -s.ay, s.w, s.h); ctx.restore(); }
}

/**
 * A post with a padded arm on a wound-up rope. It teaches timing: the arm is pulled
 * back, creaks, then swings a full circle. It stings, but stops before it can kill.
 */
class SparringPost extends Enemy {
  constructor(x, y) { super('post', x, y, { health: 9999 }); this.practice = true; this.radius = 10; this.steady = 1e9; this.state = 'off'; this.arm = 0.6; this.reach = 92; this.hitParticles = { color: '150,120,84' }; }
  get on() { return this.state !== 'off'; }
  onHurt() { this.health = this.maxHealth; }
  onParried() { this.setState('bounced'); this.from = this.arm; }
  toggle(g) { this.setState(this.on ? 'off' : 'rest'); g.audio.play(this.on ? 'draw' : 'click2'); }
  update(dt, g) {
    this.time += dt; this.stateTime += dt; this.flash = Math.max(0, this.flash - dt * 5); const p = g.player, flatY = (p.y - this.y) / 0.62, d = Math.hypot(p.x - this.x, flatY), T = this.stateTime, toward = Math.atan2(flatY, p.x - this.x);      // the arm is drawn as a flattened circle, so measure in one
    switch (this.state) {
      case 'rest': this.arm = dampAngle(this.arm, toward + Math.PI * 0.75, 4, dt); if (d > 260 || p.health < 16) { this.setState('off'); if (d <= 260) g.hud.toast('The rope runs out. Catch your breath, and heal.'); } else if (T > 1.3 && d < this.reach) { this.setState('windup'); this.from = this.arm; g.audio.play('creak'); } break;
      case 'windup': this.arm = this.from + smoothstep(0, 0.6, T) * 0.75; if (T > 0.75) { this.setState('swing'); this.from = this.arm; this.hasHit = false; g.audio.play('swing', { heavy: true }); } break;
      case 'swing': {
        const before = this.arm; this.arm = this.from - smoothstep(-0.1, 0.62, T) * TAU;
        if (!this.hasHit && d < this.reach + 8) { const b = angleDiff(toward, before), a = angleDiff(toward, this.arm); if (b >= 0 && a <= 0 && b - a < 1.6) { this.hasHit = true; const blocks = p.blocks; if (p.dodgeTime > 0) g.state.set('drill-dodge'); else if (p.takeDamage(5, this.x, this.y, g, this) && p.blocks === blocks) g.audio.play('thud'); } }
        if (this.state === 'swing' && T > 0.62) this.setState('rest'); break;
      }
      case 'bounced': this.arm = this.from + Math.sin(Math.min(1, T * 2) * Math.PI) * 0.9; if (T > 1) this.setState('rest'); break;
    }
  }
  draw(ctx) {
    const s = Wilds.set.post, ex = this.x + Math.cos(this.arm) * this.reach, ey = this.y - 24 + Math.sin(this.arm) * this.reach * 0.62, back = { x: this.x - Math.cos(this.arm) * 22, y: this.y - 24 - Math.sin(this.arm) * 14 }, beam = () => {
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(ex, ey + 24, 11, 5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; drawLimb(ctx, [back, { x: ex, y: ey }], 4.4, '#4a3524', '#8d6b48');
      ctx.fillStyle = '#17110e'; ctx.beginPath(); ctx.arc(ex, ey, 10, 0, TAU); ctx.fill(); ctx.fillStyle = this.state === 'windup' ? '#d08a4c' : '#b39a68'; ctx.beginPath(); ctx.arc(ex, ey, 8.4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#5c4527'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ex - 8, ey - 2); ctx.lineTo(ex + 8, ey + 2); ctx.moveTo(ex - 3, ey - 8); ctx.lineTo(ex + 2, ey + 8); ctx.stroke(); };
    if (this.on) { const a = this.state === 'windup' ? 0.25 + 0.35 * Math.min(1, this.stateTime) : 0.16;   // the ring: stand inside it to be swung at
      ctx.strokeStyle = `rgba(255,214,160,${a})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(this.x, this.y, this.reach + 8, (this.reach + 8) * 0.62, 0, 0, TAU); ctx.stroke(); }
    if (Math.sin(this.arm) < 0) beam(); ctx.drawImage(s.canvas, this.x - s.ax, this.y - s.ay, s.w, s.h); if (Math.sin(this.arm) >= 0) beam();
  }
}
