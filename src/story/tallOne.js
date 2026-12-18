'use strict';
/*
 * tallOne.js — something that follows you. It is never an enemy: it cannot be fought,
 * reached or hurt, and it never attacks. It is only ever seen from a distance, and it
 * leaves when you come closer. What it is, the game does not say.
 */
class TallOne {
  constructor() { this.hide(); }
  hide() { this.on = false; this.alpha = 0; this.x = this.y = 0; this.vx = 0; this.mode = ''; this.t = 0; this.pose = { stride: 0, move: 0, facing: 0, look: 0, time: 0 }; this.life = 0; this.near = 0; }
  get seen() { return this.on && this.alpha > 0.3; }
  /** Walk in from (x, y) at `vx` units a second. */
  appear(x, y, vx = 0, life = 0) { this.hide(); Object.assign(this, { on: true, x, y, vx, mode: vx ? 'walk' : 'stand', life }); this.pose.facing = vx < 0 ? Math.PI : vx > 0 ? 0 : Math.PI / 2; }
  stopAndLook(at) { this.mode = 'look'; this.at = at; this.t = 0; }
  vanish() { if (this.on) { this.mode = 'gone'; this.t = 0; } }
  update(dt, g) {
    if (!this.on) return; this.t += dt; const P = this.pose; P.time += dt;
    const walking = this.mode === 'walk' || this.mode === 'gone', v = this.mode === 'gone' ? (this.vx || 40) * 0.8 : this.vx; if (walking) this.x += v * dt;
    P.move = damp(P.move, walking ? 1 : 0, 4, dt); P.stride += Math.abs(v) * dt / 17 * P.move; this.alpha = damp(this.alpha, this.mode === 'gone' ? 0 : 1, this.mode === 'gone' ? 2.4 : 1.6, dt);
    P.look = damp(P.look, this.mode === 'look' ? 1 : 0, 2.2, dt); if (this.mode === 'look' && this.at) P.facing = dampAngle(P.facing, Math.atan2(this.at.y - this.y, this.at.x - this.x), 1.6, dt);
    if (g.mode === 'play' && this.mode !== 'gone') { if (this.life) { this.life -= dt; if (this.life <= 0) this.vanish(); } if (distance(g.player.x, g.player.y, this.x, this.y) < 300) this.vanish(); }        // it never lets you get close
    if (this.mode === 'gone' && this.alpha < 0.02) this.hide();
  }
  get sortY() { return this.y; } set sortY(v) {}
  draw(ctx, r) {
    if (this.alpha < 0.01) return; ctx.globalAlpha = this.alpha * 0.5; ctx.drawImage(r.terrain.shadow, this.x - 30, this.y - 11, 62, 24); ctx.globalAlpha = this.alpha; Figures.tallOne(ctx, this.x, this.y, this.pose); ctx.globalAlpha = 1;
    const a = this.alpha * this.pose.look, e = this.pose.face; if (a > 0.05 && e) r.glows.push((c) => { Brush.softEllipse(c, e.x, e.y, 15, 18, '110,175,220', 0.35 * a); Brush.softEllipse(c, e.x, e.y, 3, 5, '220,240,250', 0.9 * a); });
  }
}

/** Twice the height of a person, hung with moss. The head is a ring with nothing in it. */
Figures.tallOne = function (ctx, x, y, a) {
  const S = 1.5, rig = new Rig().set(x, y, a.facing, S), sw = Math.sin(a.stride), m = a.move, sway = Math.sin(a.time * 0.9) * 1.2, hip = 50 - Math.abs(sw) * 2 * m, sh = hip + 36, dark = '#0a0d0e';
  for (const s of [-1, 1]) { const st = sw * s, f = st * 15 * m, up = Math.max(0, Math.cos(a.stride) * s) * 7 * m, H = rig.pt(0, s * 4, hip), K = rig.pt(f * 0.5 + 4, s * 4.6, hip * 0.5 + up), F = rig.pt(f, s * 4.6, 2 + up); rig.add((H.k + F.k) / 2 - 8, () => drawLimb(ctx, [H, K, F], 5.2, '#161b1a', '#262d2a', dark));
    const A = rig.pt(3, s * 7.6, sh - 2), E = rig.pt(1 - st * 6 * m, s * 12.5, sh - 25), W = rig.pt(6 - st * 12 * m, s * 10, sh - 53), T = rig.pt(9 - st * 12 * m, s * 9.4, sh - 62); rig.add((A.k + W.k) / 2 + 2, () => { drawLimb(ctx, [A, E, W], 4.2, '#191f1d', '#2c332f', dark); drawLimb(ctx, [W, T], 2.6, '#232a27', null, dark); }); }
  const ring = []; for (let i = 0; i < 10; i++) { const t = i / 10 * TAU, c = Math.cos(t), s = Math.sin(t); ring.push(rig.pt(5 + c * 4, s * 7.5, sh + 1), rig.pt(c * 4.6, s * 5, hip + 10), rig.pt(c * 6.4 - m * 3, s * 7, hip - 16 + (i % 2) * 3)); }
  const mid = rig.pt(2, 0, hip + 16), neck = rig.pt(8, 0, sh + 4), head = rig.pt(12, 0, sh + 14 + sway * 0.3), look = { x: rig.ca, y: rig.sa };
  rig.add(mid.k, () => { const h = hull(ring); ctx.beginPath(); h.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.strokeStyle = dark; ctx.lineWidth = 2.4; ctx.stroke(); const g = ctx.createLinearGradient(x - 12, y - 110, x + 14, y - 40); g.addColorStop(0, '#2f3733'); g.addColorStop(0.5, '#1c2220'); g.addColorStop(1, '#0c0f10'); ctx.fillStyle = g; ctx.fill();
    ctx.lineCap = 'round'; for (let i = 0; i < 26; i++) { const t = hash2(i, 4), q = rig.pt(Math.cos(i * 2.4) * 7, Math.sin(i * 2.4) * 9, lerp(hip - 6, sh, t)), l = 9 + hash2(i, 6) * 16; ctx.strokeStyle = i % 3 ? 'rgba(30,38,28,0.95)' : 'rgba(58,68,46,0.85)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.quadraticCurveTo(q.x + Math.sin(a.time * 1.3 + i) * 2, q.y + l * 0.6, q.x + Math.sin(a.time * 1.1 + i) * 3 - m * look.x * 4, q.y + l); ctx.stroke(); } });
  rig.add(head.k + 4, () => { drawLimb(ctx, [neck, head], 4, '#1c2220', '#2f3733', dark);
    // A worn stone ring. From the side it is thin, from the front you can see through it.
    const open = Math.max(0.3, Math.abs(look.y)), rx = 9.5 * open + 2.5; ctx.save(); ctx.translate(head.x, head.y); ctx.rotate(look.x * 0.14); for (const [w, c] of [[7.2, dark], [5, '#333b39'], [1.2, '#69736d']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); if (w < 2) ctx.ellipse(-0.6, -1, rx + 1.4, 13.2, 0, 3.3, 5.6); else ctx.ellipse(0, 0, rx, 13, 0, -0.9, TAU - 1.35); ctx.stroke(); } ctx.restore(); });
  a.face = { x: head.x, y: head.y }; rig.flush(ctx);
};
