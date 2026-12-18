'use strict';
/*
 * watchers.js — the feeling of being watched. Between the campsite and the
 * clearing, birds fall silent, branches snap, bushes move, eyes open in the dark.
 * None of it can hurt you. It is spaced out so that silence does most of the work.
 */
class Watchers {
  constructor() { this.timer = 9; this.eyes = []; this.shadow = null; this.shake = []; }

  update(dt, g) {
    // Once all eleven lanterns are lit with their names, the watchers in the forest are at peace.
    const tense = g.map.id === 'island' && g.state.has('read-note') && !g.state.has('met-hollowfang') && !g.state.has('lanterns-named');
    for (const e of this.eyes) { e.t += dt; if (distance(e.x, e.y, g.player.x, g.player.y) < 165 && e.t < e.life - 0.35) e.t = e.life - 0.35; }
    this.eyes = this.eyes.filter((e) => e.t < e.life);
    if (this.shadow) { const s = this.shadow; s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.pose.stride += dt * 15; if (s.t > s.life) this.shadow = null; }
    if (!tense || !g.playerHasControl || g.shade < 0.12) return;

    this.timer -= dt * lerp(0.7, 1.5, g.dread);
    if (this.timer > 0) return;
    this.timer = 7 + Math.random() * 9;
    const roll = Math.random(), pan = Math.random() * 2 - 1;
    if (roll < 0.32) g.audio.far('branch', pan);
    else if (roll < 0.52) this.rustle(g);
    else if (roll < 0.86) this.openEyes(g);
    else if (g.dread > 0.5) g.audio.play('distantGrowl'); else g.audio.far('branch', pan);
  }
  /** Find a bush nearby and shake leaves out of it. */
  rustle(g) {
    const found = []; const p = g.player;
    g.map.props.forEach(p.x - 300, p.y - 220, p.x + 300, p.y + 220, (o) => { if (Sprites.set.bush.includes(o.sprite) && distance(o.x, o.y, p.x, p.y) > 90) found.push(o); });
    if (!found.length) return;
    const b = found[Math.floor(Math.random() * found.length)];
    g.audio.far('rustle', clamp((b.x - p.x) / 300, -1, 1));
    g.particles.burst(b.x, b.y, 9, { speed: 34, vz: 60, gravity: 60, life: 1.5, size: 2.4, color: '70,92,46', kind: 'leaf', z: 20 });
    b.phase += 2; const old = b.sway; b.sway = 0.16; setTimeout(() => { b.sway = old; }, 900);
  }
  openEyes(g) {
    const p = g.player;
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * TAU, d = 250 + Math.random() * 110, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d * 0.72;
      if (g.map.forest.sample(x, y) < 0.45 || g.map.trail.sample(x, y) > 0.1) continue;
      this.eyes.push({ x, y, t: 0, life: 3 + Math.random() * 2.5, size: 0.8 + Math.random() * 0.5 }); return;
    }
  }
  /** Something very large crosses between the trees ahead. Happens once. */
  crossing(g, x, y) {
    this.shadow = { x: x - 260, y, vx: 440, vy: -46, t: 0, life: 1.25, pose: { facing: -0.1, stride: 0, move: 1, run: 1, time: 0, head: -0.4 } };
    g.audio.play('heavyStep', { loud: 1 }); g.audio.far('branch', -0.5); setTimeout(() => g.audio.far('branch', 0.7), 500);
  }
  draw(ctx) {
    const s = this.shadow; if (!s) return;
    const a = Math.sin(Math.PI * s.t / s.life); s.pose.time = s.t;
    ctx.save(); ctx.globalAlpha = a * 0.9; Figures.hollowfang(ctx, s.x, s.y, s.pose); ctx.restore();
  }
  drawGlow(ctx) {
    for (const e of this.eyes) {
      const k = smoothstep(0, 0.5, e.t) * smoothstep(e.life, e.life - 0.3, e.t), blink = Math.abs((e.t % 1.9) - 1.7) < 0.07 ? 0 : 1;
      for (const s of [-1, 1]) for (const [r, c] of [[10, '60,140,255,0.13'], [4.5, '110,195,255,0.4'], [1.8, '235,250,255,1']]) { ctx.globalAlpha = k * blink; ctx.fillStyle = `rgba(${c})`; ctx.beginPath(); ctx.ellipse(e.x + s * 8 * e.size, e.y - 52, r * e.size, r * 0.75 * e.size, 0, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
}
