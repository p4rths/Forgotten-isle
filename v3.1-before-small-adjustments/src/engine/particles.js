'use strict';
/*
 * particles.js — leaves, dust, sparks, fireflies.
 *
 * All particle objects are created once and reused ("pooling"). Creating and
 * discarding thousands of objects would make the browser pause to clean up.
 */
class Particles {
  constructor(max) {
    this.pool = Array.from({ length: max }, () => ({ life: 0 }));
    this.next = 0;
  }
  clear() { for (const p of this.pool) p.life = 0; }
  spawn(x, y, o) {
    const p = this.pool[this.next];
    this.next = (this.next + 1) % this.pool.length;
    p.x = x; p.y = y; p.z = o.z || 0;                    // z = height above the ground
    p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
    p.gravity = o.gravity || 0; p.drag = o.drag || 0;
    p.max = p.life = o.life || 1;
    p.size = o.size || 2; p.grow = o.grow || 0;
    p.color = o.color || '255,255,255'; p.alpha = o.alpha === undefined ? 1 : o.alpha;
    p.kind = o.kind || 'dot'; p.glow = !!o.glow; p.spin = o.spin || 0; p.seed = Math.random() * TAU;
    return p;
  }
  burst(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (o.speed || 60) * (0.3 + Math.random() * 0.7);
      this.spawn(x, y, Object.assign({}, o, { vx: Math.cos(a) * s + (o.vx || 0), vy: Math.sin(a) * s * 0.6 + (o.vy || 0), vz: (o.vz || 0) * (0.4 + Math.random() * 0.8), size: (o.size || 2) * (0.6 + Math.random() * 0.8), life: (o.life || 1) * (0.6 + Math.random() * 0.5) }));
    }
  }
  update(dt) {
    for (const p of this.pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vz -= p.gravity * dt;
      const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k;
      if (p.kind === 'leaf') { p.vx += Math.sin(p.life * 2.2 + p.seed) * 24 * dt; p.spin += dt * 2; }
      if (p.kind === 'firefly') { p.vx += (Math.random() - 0.5) * 80 * dt; p.vy += (Math.random() - 0.5) * 80 * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.size += p.grow * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.25; if (p.kind === 'leaf') { p.vx = p.vy = p.vz = 0; } }
    }
  }
  draw(ctx, glowing) {
    for (const p of this.pool) {
      if (p.life <= 0 || p.glow !== glowing) continue;
      const t = p.life / p.max, fade = Math.min(1, t * 3, (1 - t) * 8 + 0.1) * p.alpha, x = p.x, y = p.y - p.z;
      if (p.kind === 'leaf') {
        ctx.fillStyle = `rgba(${p.color},${fade})`; ctx.beginPath(); ctx.ellipse(x, y, p.size, p.size * (0.25 + 0.4 * Math.abs(Math.sin(p.spin + p.seed))), p.spin, 0, TAU); ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.strokeStyle = `rgba(${p.color},${fade * t})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(x, y, p.size, p.size * 0.55, 0, 0, TAU); ctx.stroke();
      } else if (p.kind === 'spark') {                       // a four-pointed star, for blows landing
        const r = p.size * (0.4 + 0.6 * t); ctx.strokeStyle = `rgba(${p.color},${t})`; ctx.lineWidth = 2.2 * t + 0.4; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = p.seed + i * Math.PI / 4, k = i % 2 ? 0.5 : 1; ctx.moveTo(x - Math.cos(a) * r * k, y - Math.sin(a) * r * k); ctx.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); } ctx.stroke();
      } else if (p.glow) {
        const f = p.kind === 'firefly' ? fade * (0.4 + 0.6 * Math.abs(Math.sin(p.life * 2.6 + p.seed))) : fade;
        ctx.fillStyle = `rgba(${p.color},${f * 0.2})`; ctx.beginPath(); ctx.arc(x, y, p.size * 3.4, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(${p.color},${f})`; ctx.beginPath(); ctx.arc(x, y, p.size, 0, TAU); ctx.fill();
      } else { ctx.fillStyle = `rgba(${p.color},${fade * (p.kind === 'puff' ? t * 0.6 : 1)})`; ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, p.size), 0, TAU); ctx.fill(); }
    }
  }
}
