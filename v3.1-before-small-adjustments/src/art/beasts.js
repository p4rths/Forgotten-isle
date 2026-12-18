'use strict';
/*
 * beasts.js — one skeleton for every four-legged animal. The numbers in BEASTS change
 * its build, so a deer, a boar and a rabbit are quite different shapes from one drawing.
 *
 *   len, high   body length, and height of the back     girth [chest, hips]
 *   neck        [how far forward, how far up]           head [length, thickness]
 */
const BEASTS = {
  deer:   { len: 32, high: 27, girth: [7, 6.4], leg: 2.9, neck: [11, 16], head: [10, 3.9], ear: 6, tail: 5, coat: ['#b98d5f', '#80583a', '#3c271b'], belly: '#d8c3a0', antler: true },
  rabbit: { len: 10, high: 7.5, girth: [3.8, 5], leg: 2, neck: [4, 4], head: [5, 3.1], ear: 9, tail: 2.5, coat: ['#b3a48d', '#7c6e5c', '#3c342c'], belly: '#dcd3c2' },
  hart:   { len: 38, high: 33, girth: [8, 7.2], leg: 3.2, neck: [12, 19], head: [11, 4.2], ear: 6.5, tail: 5, coat: ['#f4f1e8', '#cfcabe', '#77726a'], belly: '#ffffff', antler: true },
  boar:   { len: 30, high: 18, girth: [11, 9], leg: 3.4, neck: [10, -1], head: [15, 6.2], ear: 5, tail: 6, coat: ['#6f5f52', '#41372f', '#1b1613'], belly: '#5b4c41', tusk: true, mane: true }
};
const Beasts = {
  rig: null,
  draw(ctx, x, y, kind, a) {
    const b = BEASTS[kind], rig = (this.rig = this.rig || new Rig()).set(x, y, a.facing, 1, 0, 0, (a.roll || 0)), lie = a.lie || 0, run = a.run || 0, move = a.move || 0, [c0, c1, c2] = b.coat;
    const bob = Math.sin(a.stride * 2) * (0.5 + run * 2.4) * move, H = b.high * (1 - lie * 0.58) + bob + Math.sin(a.time * 1.8) * 0.3, L = b.len / 2, tilt = Math.cos(a.stride) * run * move * 3;
    for (const end of [1, -1]) for (const side of [-1, 1]) {                                   // legs: opposite corners move together, and at a run the pairs gather
      const ph = a.stride + (run > 0.5 ? (end > 0 ? 0 : 2.4) + side * 0.35 : (end * side > 0 ? 0 : Math.PI)), s = Math.sin(ph), up = Math.max(0, Math.cos(ph)) * lerp(0.16, 0.34, run) * b.high * move, w = b.girth[end > 0 ? 0 : 1] * 0.55 * side;
      const hip = rig.pt(end * L * 0.82, w, H - b.girth[0] * 0.2), reach = s * lerp(0.28, 0.62, run) * b.high * move, knee = rig.pt(end * L * 0.82 + reach * 0.5 - end * 1.6 + lie * 5, w * 1.05, H * 0.5 + up * 0.7), foot = rig.pt(end * L * 0.82 + reach + lie * 8, w * 1.05, up + 0.6);
      rig.add(hip.k * 0.4 + foot.k * 0.6 - 8, () => drawLimb(ctx, [hip, knee, foot], b.leg, c2, c1));
    }
    const ring = []; for (const [f, g, u] of [[L, b.girth[0], H + tilt], [0, (b.girth[0] + b.girth[1]) * 0.52, H - 0.5], [-L, b.girth[1], H - tilt]]) for (let i = 0; i < 8; i++) { const q = i / 8 * TAU; ring.push(rig.pt(f + Math.cos(q) * g * 0.5, Math.cos(q) * g * 0.72, u + Math.sin(q) * g)); }
    const mid = rig.pt(0, 0, H), under = rig.pt(0, 0, H - b.girth[0] * 0.72), tail = rig.pt(-L - b.girth[1] * 0.5, 0, H + b.girth[1] * 0.4);
    rig.add(mid.k, () => {
      const h = hull(ring), R = b.girth[0]; ctx.beginPath(); h.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = '#14100e'; ctx.lineWidth = 2.4; ctx.stroke();
      const g = ctx.createLinearGradient(mid.x - R * 0.6, mid.y - R, mid.x + R * 0.5, mid.y + R); g.addColorStop(0, c0); g.addColorStop(0.5, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.clip();
      ctx.fillStyle = b.belly; ctx.globalAlpha *= 0.4; ctx.beginPath(); ctx.ellipse(under.x, under.y + 2, L * 1.1, R * 0.35, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(20,14,10,0.25)'; ctx.lineWidth = 0.8; for (let i = 0; i < 12; i++) { const px = mid.x + (hash2(i, 4) - 0.5) * L * 2.4, py = mid.y + (hash2(i, 6) - 0.5) * R * 1.6; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - this.side(rig) * 3, py + 2.6); ctx.stroke(); }
      if (a.flash > 0.02) { ctx.fillStyle = `rgba(255,240,215,${a.flash * 0.7})`; ctx.fillRect(mid.x - 60, mid.y - 60, 120, 120); } ctx.restore();
    });
    if (b.mane) for (let i = 0; i < 9; i++) { const f = lerp(L + 6, -L * 0.7, i / 8), p = rig.pt(f, 0, H + b.girth[0] * 0.82), q = rig.pt(f - 5, 0, H + b.girth[0] * 0.82 + 5 - i * 0.25); rig.add(p.k - 2, () => { ctx.strokeStyle = '#17110e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }); }
    rig.add(tail.k, () => { const t = rig.pt(-L - b.girth[1] * 0.5 - b.tail * 0.8, Math.sin(a.time * 5) * 1.5, H + b.girth[1] * (a.alert ? 0.9 : 0.1)); drawLimb(ctx, [tail, t], kind === 'boar' ? 1.6 : 3.4, c2, kind === 'boar' ? c1 : b.belly); });
    // Neck and head. `graze` lowers the head to the grass.
    const gz = a.graze || 0, base = rig.pt(L * 0.9, 0, H + b.girth[0] * 0.3), hf = L + b.neck[0] + gz * 4, hu = lerp(H + b.neck[1], b.head[1] + 1, gz) - lie * 3 - (a.low || 0) * 7, skull = rig.pt(hf, 0, hu), nose = rig.pt(hf + b.head[0], 0, hu - b.head[0] * lerp(0.28, 0.6, gz));
    rig.add(skull.k * 0.5 + base.k * 0.5 + 3, () => drawLimb(ctx, [base, skull], b.girth[0] * 0.82, c2, c1));
    for (const s of [-1, 1]) { const e0 = rig.pt(hf - 1.5, s * b.head[1] * 0.7, hu + b.head[1] * 0.5), e1 = rig.pt(hf - 4 - run * 3, s * (b.head[1] * 0.7 + b.ear * (kind === 'rabbit' ? 0.15 : 0.7)), hu + b.head[1] * 0.5 + b.ear * (kind === 'rabbit' ? (a.alert ? 1 : 0.75) : 0.45)); rig.add(skull.k + s * 0.5 + 3, () => drawLimb(ctx, [e0, e1], 2.5, c2, c0)); }
    rig.add(nose.k * 0.5 + skull.k * 0.5 + 5, () => {
      drawLimb(ctx, [skull, nose], b.head[1] * 1.55, c2, c1); ctx.fillStyle = '#17110f'; ctx.beginPath(); ctx.arc(nose.x, nose.y, b.head[1] * 0.34, 0, TAU); ctx.fill();
      for (const s of [-1, 1]) { const e = rig.pt(hf + b.head[0] * 0.22, s * b.head[1] * 0.82, hu + b.head[1] * 0.2); if (e.k < skull.k - 1.2) continue; ctx.fillStyle = '#0c0908'; ctx.beginPath(); ctx.arc(e.x, e.y, a.asleep ? 0.6 : 1.25, 0, TAU); ctx.fill(); if (!a.asleep) { ctx.fillStyle = a.angry ? '#ff9a52' : '#e8ddc8'; ctx.beginPath(); ctx.arc(e.x - 0.3, e.y - 0.4, a.angry ? 0.8 : 0.45, 0, TAU); ctx.fill(); } }
    });
    if (b.tusk) for (const s of [-1, 1]) { const t0 = rig.pt(hf + b.head[0] * 0.72, s * 3.4, hu - b.head[0] * 0.3), t1 = rig.pt(hf + b.head[0] * 0.9, s * 5.2, hu + 2.6); rig.add(t0.k + 8, () => { ctx.strokeStyle = '#17110e'; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.stroke(); ctx.strokeStyle = '#e9dfc3'; ctx.lineWidth = 1.8; ctx.stroke(); }); }
    if (b.antler && a.stag) for (const s of [-1, 1]) { const p = [[0, 1.5, 3], [-4, 6, 12], [-2, 9, 20]].map(([f, w, u]) => rig.pt(hf + f, s * w, hu + u)), t = rig.pt(hf + 4, s * 8, hu + 16), t2 = rig.pt(hf - 8, s * 9, hu + 17); rig.add(skull.k + 4 + s, () => { for (const [w, c] of [[3, '#17110e'], [1.7, '#c9b48e']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y); ctx.lineTo(p[1].x, p[1].y); ctx.lineTo(p[2].x, p[2].y); ctx.moveTo(p[1].x, p[1].y); ctx.lineTo(t.x, t.y); ctx.moveTo(p[1].x, p[1].y); ctx.lineTo(t2.x, t2.y); ctx.stroke(); } }); }
    rig.flush(ctx);
  },
  side(rig) { return rig.ca < 0 ? -1 : 1; }
};
