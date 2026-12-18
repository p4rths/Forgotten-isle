'use strict';
/*
 * raiders.js (art) — draws everything that lives in a camp.
 *
 * One skeleton, many creatures: `look` (from data/raiders.js) gives the build, the
 * colours, the kind of head and the weapon. The pose `a` is worked out by
 * src/enemies/raider.js every frame:
 *   facing, stride, move (0..1), crouch, sit, lie (asleep), wind (arm drawn back, 0..1),
 *   hit (the blow itself, 0..1), eat, talk, horn, throwing, hurt, roll (falling), time
 */
Figures.raider = function (ctx, x, y, a, look) {
  const S = look.size, B = look.bulk, rig = new Rig().set(x, y, a.facing, S, (a.lie || 0) * Math.PI / 2 * 0.96, a.lie ? 7 : 12, a.roll || 0), dark = look.dark || '#100d0e';
  const sw = Math.sin(a.stride), cos = Math.cos(a.stride), m = a.move * (1 - (a.sit || 0)), sit = a.sit || 0, low = sit * 12 + (a.crouch || 0) * 7 + look.stoop * 0.35, breath = Math.sin(a.time * 2 + x) * 0.5;
  const hip = look.legs - low - Math.abs(sw) * 1.4 * m, lean = look.stoop * 0.45 + (a.crouch || 0) * 5 + m * 2 + (a.hit || 0) * 7 - (a.wind || 0) * 3 - (a.hurt || 0) * 5 + (a.eat || 0) * 3, sh = hip + look.torso + breath * 0.5, head = sh + look.neck + (a.horn || 0) * 3 - (a.eat || 0) * 3;

  for (const s of [-1, 1]) {
    const st = sw * s, f = st * 7.5 * m + sit * 11, up = Math.max(0, cos * s) * 4 * m, H = rig.pt(0, s * 3.6 * B, hip), K = rig.pt(f * 0.55 + 3 + sit * 5, s * 4.6 * B, hip * 0.55 + up + sit * 5), F = rig.pt(f, s * 4.4 * B, 2.5 + up), T = rig.pt(f + 5, s * 4.8 * B, 2 + up * 0.6);
    rig.add((H.k + F.k) / 2 - 10, () => { drawLimb(ctx, [H, K, F], 5 * B * look.limb, look.skin[0], look.skin[1], dark); drawLimb(ctx, [F, T], 4.6 * B * look.limb, look.skin[2] || look.skin[0], null, dark); });
  }
  // The body: a hull around rings at the shoulder, waist and hem, then whatever it wears.
  const ring = []; for (let i = 0; i < 10; i++) { const t = i / 10 * TAU, c = Math.cos(t), s = Math.sin(t); ring.push(rig.pt(lean + c * 5 * B, s * look.wide, sh + 1), rig.pt(lean * 0.4 + c * 5.6 * B, s * 6 * B, hip + 4), rig.pt(c * 6.4 * B + sw * c * m, s * 7 * B, hip - look.hem + (i % 2) * 2.4)); }
  const mid = rig.pt(lean * 0.5, 0, hip + look.torso * 0.5), back = rig.sa < 0.15;
  rig.add(mid.k, () => {
    const h = hull(ring); ctx.beginPath(); h.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.lineJoin = 'round'; ctx.strokeStyle = dark; ctx.lineWidth = 2.2; ctx.stroke();
    const g = ctx.createLinearGradient(x - 10 * S, y - (sh + 4) * S * 0.84, x + 12 * S, y - hip * S * 0.5); g.addColorStop(0, look.coat[0]); g.addColorStop(0.5, look.coat[1]); g.addColorStop(1, look.coat[2]); ctx.fillStyle = g; ctx.fill();
    if (look.dress) look.dress(ctx, rig, { lean, sh, hip, back, a, look });
    if (a.flash > 0.02) { ctx.fillStyle = `rgba(255,244,225,${a.flash * 0.55})`; ctx.beginPath(); h.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.fill(); }
  });

  // Arms. The right hand does the work: back during the wind-up, through during the blow.
  const W = look.weapon, two = W === 'maul' || W === 'halberd', wind = a.wind || 0, hit = a.hit || 0, armed = Math.max(wind, hit), reach = look.arm, high = W === 'club' || W === 'maul';
  const R = { f: lean + 3 - sw * 5 * m, s: look.wide + 2, u: hip + 4 }, L = { f: lean + 3 + sw * 5 * m, s: -look.wide - 2, u: hip + 4 };
  if (W && W !== 'none') { R.f = lean + 6; R.u = hip + 8; } if (two) Object.assign(L, { f: lean + 8, s: 1, u: hip + 12 });
  if (sit) { R.f = lean + 9; R.u = hip + 7; L.f = lean + 10; L.u = hip + 6; R.s *= 0.6; L.s *= 0.6; }
  if (a.eat) { const b = Math.max(0, Math.sin(a.time * 3.4)); L.f = lean + 10; L.s = -2; L.u = lerp(hip + 8, head - 3, b * a.eat); }
  if (a.talk) { const g = Math.sin(a.time * 4.3) * 0.5 + 0.5; L.f = lean + 8 + g * 3; L.u = lerp(L.u, sh - 2 + g * 4, a.talk); }
  if (a.horn) Object.assign(R, { f: lean + 11, s: 2, u: head - 1 }); if (look.pipe && armed) Object.assign(R, { f: lean + 11, s: 2, u: head - 2 });
  if (armed && !look.pipe) { const back2 = wind * (1 - hit); R.f = lean + (high ? lerp(4, 15, hit) : lerp(-5, reach, hit)) * Math.max(back2, hit) + 4 * (1 - armed); R.s = high ? 3 : lerp(look.wide + 3, 2, hit); R.u = high ? lerp(head + 12, hip + 2, hit) * armed + (hip + 8) * (1 - armed) : lerp(sh + 2, sh - 5, hit); if (two) Object.assign(L, { f: R.f - 2, s: -3, u: R.u - 3 }); }
  for (const [s, q] of [[-1, L], [1, R]]) { const A = rig.pt(lean, s * look.wide * 0.92, sh - 1), E = rig.pt((lean + q.f) / 2 - 3, s * (look.wide + 3), (sh + q.u) / 2 - 2), H = rig.pt(q.f, q.s, q.u); rig.add((A.k + H.k) / 2 + 2.5, () => { drawLimb(ctx, [A, E, H], 4.6 * B * look.limb, look.skin[0], look.skin[1], dark); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(H.x, H.y, 3 * S * Math.sqrt(B), 0, TAU); ctx.fill(); ctx.fillStyle = look.skin[1]; ctx.beginPath(); ctx.arc(H.x, H.y, 2.1 * S * Math.sqrt(B), 0, TAU); ctx.fill(); }); }
  if (!a.lie || a.lie < 0.4) this.raiderWeapon(ctx, rig, a, look, R, lean, sh, wind, hit, dark);

  const hp = rig.pt(lean + 2.5 + look.stoop * 0.35, 0, head), face = { x: rig.ca, y: rig.sa }; a.headAt = { x: hp.x, y: hp.y };
  rig.add(hp.k + 4, () => look.head(ctx, hp, face, S, a, look, rig)); rig.flush(ctx);
};

Figures.raiderWeapon = function (ctx, rig, a, look, R, lean, sh, wind, hit, dark) {
  const W = look.weapon; if (!W || W === 'none') return; const S = look.size, on = Math.max(wind, hit), S2 = (p) => ctx.lineTo(p.x, p.y);
  if (W === 'sling' || W === 'pipe') {
    const h = rig.pt(R.f, R.s, R.u);
    if (W === 'pipe') { const b = rig.pt(R.f + (on ? -5 : -1), R.s, R.u + (on ? 0 : 12)), t = rig.pt(R.f + (on ? 22 : 2), R.s, R.u - (on ? 1 : 14)); rig.add(h.k + 5, () => drawLimb(ctx, [b, t], 2.4 * S, '#8c8a4c', '#c9c27c', dark)); return; }
    const w = wind ? a.time * 22 : 0, t = on ? rig.pt(R.f + Math.cos(w) * 12, R.s + 2, R.u + 7 + Math.sin(w) * 12) : rig.pt(R.f, R.s, R.u - 11); rig.add(h.k + 5, () => { ctx.strokeStyle = '#cbb68c'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(t.x, t.y); ctx.stroke(); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(t.x, t.y, 3.4, 0, TAU); ctx.fill(); ctx.fillStyle = '#8f9a9e'; ctx.beginPath(); ctx.arc(t.x, t.y, 2.2, 0, TAU); ctx.fill(); }); return;
  }
  // A direction for the shaft: upright when carried, over the shoulder in the wind-up, forwards in the blow.
  const high = W === 'club' || W === 'maul', df = lerp(0.25, high ? lerp(-0.5, 1, hit) : 1, on), du = lerp(0.95, high ? lerp(0.85, -0.35, hit) : lerp(0.35, -0.05, hit), on), n = Math.hypot(df, du), len = { club: 27, maul: 34, knife: 13, spear: 34, halberd: 40, blade: 30 }[W], butt = { spear: -20, halberd: -20, maul: -8 }[W] || -4;
  const at = (d, o = 0) => rig.pt(R.f + df / n * d - du / n * o, R.s, R.u + du / n * d + df / n * o), b = at(butt), t = at(len), mid = at(len * 0.4);
  rig.add(mid.k + 4, () => {
    ctx.lineJoin = 'round'; const poly = (pts, fill) => { ctx.beginPath(); pts.forEach(S2); ctx.closePath(); ctx.strokeStyle = dark; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = fill; ctx.fill(); };
    if (W === 'club') { drawLimb(ctx, [b, at(len * 0.55)], 3 * S, '#5b4330', '#8d6b48', dark); drawLimb(ctx, [at(len * 0.5), t], 7.4 * S, '#6a4e36', '#a07c54', dark); for (const d of [0.62, 0.78, 0.94]) poly([at(len * d, 3), at(len * d + 2, 8), at(len * d + 4, 3)], '#d9cfb4'); } else if (W === 'maul') { drawLimb(ctx, [b, t], 3.4 * S, '#4d3a2b', '#83654a', dark); poly([at(len - 7, -10), at(len + 8, -11), at(len + 8, 11), at(len - 7, 10)], '#6f7c82'); poly([at(len - 4, -5), at(len + 4, -5), at(len + 4, 5), at(len - 4, 5)], '#97a4a8'); } else if (W === 'knife') { drawLimb(ctx, [b, at(3)], 2.6 * S, '#5b4330', null, dark); poly([at(2, -2.4), at(len * 0.7, -2.8), t, at(2, 2.4)], '#ddd3ba'); } else if (W === 'spear') { drawLimb(ctx, [b, at(len - 8)], 2.2 * S, '#6d6038', '#a3955a', dark); poly([at(len - 9, -3), t, at(len - 9, 3)], '#cfd2b0'); ctx.strokeStyle = '#8fa04a'; ctx.lineWidth = 2; ctx.beginPath(); S2(at(len - 12)); S2(at(len - 9)); ctx.stroke(); } else if (W === 'halberd') { drawLimb(ctx, [b, t], 2.8 * S, '#39444a', '#73848b', dark); poly([at(len - 10, 0), at(len - 13, -12), at(len + 1, -13), at(len + 7, 0), at(len + 1, 4)], '#93a9b2'); } else poly([at(0, -2.6), at(len * 0.8, -3.6), t, at(0, 2.6)], look.blade || '#9fb4bc');
  });
};

/* ---------- Heads ---------- */
const RaiderHeads = {
  eyes(ctx, p, f, S, a, color, gap, up = 0) { if (f.y < -0.3 || a.lie > 0.5) return; if (Math.sin(a.time * 0.8 + p.x) > 0.988) return; ctx.fillStyle = color; for (const s of [-1, 1]) { const ex = p.x + f.x * 4.2 * S - f.y * s * gap * S; if (Math.abs(ex - p.x) > 7 * S) continue; ctx.beginPath(); ctx.ellipse(ex, p.y + (f.y * 1.8 + up) * S, 1.15 * S, 1.5 * S, 0, 0, TAU); ctx.fill(); } },
  /** Thornlings: a bark mask with two slits, and a crest of thorns that rises when they are alarmed. */
  mask(ctx, p, f, S, a, L) {
    const up = 0.4 + (a.alert || 0) * 0.6; ctx.lineCap = 'round'; for (let i = 0; i < 8; i++) { const t = lerp(-2.7, -0.45, i / 7), l = (8 + (i % 2) * 4) * S * up; for (const [w, c] of [[3.2, '#140f0c'], [1.7, i % 2 ? L.crest[0] : L.crest[1]]]) { ctx.strokeStyle = c; ctx.lineWidth = w * S; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(t) * 6 * S, p.y + Math.sin(t) * 6 * S); ctx.lineTo(p.x + Math.cos(t) * (6 * S + l) - f.x * 4 * S, p.y + Math.sin(t) * (6 * S + l)); ctx.stroke(); } }
    ctx.fillStyle = '#140f0c'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8 * S, 8.6 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = L.skin[0]; ctx.beginPath(); ctx.ellipse(p.x, p.y, 6.9 * S, 7.5 * S, 0, 0, TAU); ctx.fill(); if (f.y < -0.35) return;
    const mx = p.x + f.x * 2.6 * S, my = p.y + (0.6 + f.y * 0.8) * S, mw = (6.2 - Math.abs(f.x) * 1.4) * S; ctx.fillStyle = '#140f0c'; ctx.beginPath(); ctx.moveTo(mx - mw, my - 5.6 * S); ctx.lineTo(mx + mw, my - 5.6 * S); ctx.lineTo(mx + mw * 0.8, my + 3 * S); ctx.lineTo(mx, my + 9.4 * S); ctx.lineTo(mx - mw * 0.8, my + 3 * S); ctx.fill();
    const g = ctx.createLinearGradient(mx - mw, my - 5 * S, mx + mw, my + 7 * S); g.addColorStop(0, L.mask[0]); g.addColorStop(1, L.mask[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(mx - mw + S, my - 4.6 * S); ctx.lineTo(mx + mw - S, my - 4.6 * S); ctx.lineTo(mx + mw * 0.66, my + 2.6 * S); ctx.lineTo(mx, my + 7.8 * S); ctx.lineTo(mx - mw * 0.66, my + 2.6 * S); ctx.fill();
    ctx.strokeStyle = L.paint; ctx.lineWidth = 1.2 * S; ctx.beginPath(); ctx.moveTo(mx, my - 4 * S); ctx.lineTo(mx, my + 6 * S); ctx.stroke(); const shut = a.lie > 0.5; ctx.fillStyle = shut ? '#241a14' : '#120d0b'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mx + s * mw * 0.45, my - 0.6 * S, 1.7 * S, shut ? 0.6 * S : 1.5 * S, s * 0.3, 0, TAU); ctx.fill(); } if (!shut) { ctx.fillStyle = L.eye; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(mx + s * mw * 0.45, my - 0.5 * S, 0.8 * S, 0, TAU); ctx.fill(); } }
  },
  /** Mirefolk: a reed hood, a wide frog-like mouth, and eyes that shine. */
  hood(ctx, p, f, S, a, L) {
    ctx.fillStyle = '#0f120c'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 9.4 * S, 8.4 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = L.skin[1]; ctx.beginPath(); ctx.ellipse(p.x, p.y + S, 8.2 * S, 7 * S, 0, 0, TAU); ctx.fill();
    if (f.y > -0.35) { const mx = p.x + f.x * 4 * S; ctx.fillStyle = '#cfd0a2'; ctx.beginPath(); ctx.ellipse(mx, p.y + 4.4 * S, 5.4 * S, 2.6 * S, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#1a1d10'; ctx.lineWidth = 1.1 * S; ctx.beginPath(); ctx.moveTo(mx - 5.6 * S, p.y + 2.6 * S); ctx.quadraticCurveTo(mx, p.y + (4 + (a.talk || 0) * 2 + (a.alert || 0)) * S, mx + 5.6 * S, p.y + 2.6 * S); ctx.stroke(); }
    ctx.lineCap = 'round'; for (let i = 0; i < 17; i++) { const t = i / 16, x0 = p.x - f.x * 2 * S, x1 = p.x + (t - 0.5) * 24 * S; ctx.strokeStyle = i % 2 ? L.reed[0] : L.reed[1]; ctx.lineWidth = 2.6 * S; ctx.beginPath(); ctx.moveTo(x0, p.y - 13 * S); ctx.quadraticCurveTo(lerp(x0, x1, 0.6), p.y - 10 * S, x1, p.y - (1.4 - Math.abs(t - 0.5) * 6) * S - f.y * 1.5 * S); ctx.stroke(); } ctx.strokeStyle = L.paint; ctx.lineWidth = 1.6 * S; ctx.beginPath(); ctx.moveTo(p.x - 5 * S, p.y - 9.6 * S); ctx.quadraticCurveTo(p.x, p.y - 8 * S, p.x + 5 * S, p.y - 9.6 * S); ctx.stroke(); RaiderHeads.eyes(ctx, p, f, S * 1.15, a, L.eye, 4.4, 0.6);
  },
  /** Brutes: the skull of something with horns, worn as a helmet. */
  skull(ctx, p, f, S, a, L) {
    ctx.lineCap = 'round'; for (const s of [-1, 1]) for (const [w, c] of [[5.4, '#14100d'], [3.4, '#b7a988'], [1.1, '#e7ddc2']]) { ctx.strokeStyle = c; ctx.lineWidth = w * S; const hx = p.x - f.y * s * 6 * S - f.x * 2 * S, side = Math.abs(f.y) > 0.3 ? s * Math.sign(-f.y || 1) : s * 0.5; ctx.beginPath(); ctx.moveTo(hx, p.y - 5 * S); ctx.quadraticCurveTo(hx + side * 11 * S, p.y - 6 * S, hx + side * 12 * S, p.y - 16 * S * L.horn); ctx.stroke(); }
    ctx.fillStyle = '#14100d'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 9 * S, 9.4 * S, 0, 0, TAU); ctx.fill(); const g = ctx.createRadialGradient(p.x - 3 * S, p.y - 4 * S, 1, p.x, p.y, 10 * S); g.addColorStop(0, '#efe6cd'); g.addColorStop(1, '#8f8163'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y - S, 7.8 * S, 7.8 * S, 0, 0, TAU); ctx.fill(); if (f.y < -0.35) return;
    const mx = p.x + f.x * 4 * S, my = p.y + (3 + f.y) * S; ctx.fillStyle = '#14100d'; ctx.beginPath(); ctx.ellipse(mx, my + 2 * S, 4.8 * S, 6 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#cfc3a2'; ctx.beginPath(); ctx.ellipse(mx, my + 1.4 * S, 3.8 * S, 4.8 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#14100d'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(mx + s * 1.5 * S, my + 4 * S, 0.8 * S, 1.2 * S, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(mx - f.y * s * 4.4 * S, my - 3 * S, 2.1 * S, 2.3 * S, 0, 0, TAU); ctx.fill(); } RaiderHeads.eyes(ctx, { x: mx - f.x * 4.2 * S, y: my - 3.4 * S }, f, S, a, L.eye, 4.4);
    if (L.paint) { ctx.strokeStyle = L.paint; ctx.lineWidth = 1.8 * S; ctx.beginPath(); ctx.moveTo(p.x - 4 * S, p.y - 7 * S); ctx.lineTo(p.x + 4 * S, p.y - 7 * S); ctx.stroke(); }
  },
  /** Cragbacks: almost no neck, a slate brow and two tusks. */
  slab(ctx, p, f, S, a, L) {
    ctx.fillStyle = '#0e1012'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8.6 * S, 7.4 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = L.skin[1]; ctx.beginPath(); ctx.ellipse(p.x, p.y + 0.6 * S, 7.4 * S, 6 * S, 0, 0, TAU); ctx.fill(); if (f.y > -0.35) { const mx = p.x + f.x * 4.6 * S; for (const s of [-1, 1]) { ctx.strokeStyle = '#0e1012'; ctx.lineWidth = 3.4 * S; const tx = mx - f.y * s * 3.6 * S; ctx.beginPath(); ctx.moveTo(tx, p.y + 4.6 * S); ctx.lineTo(tx + s * 1.5 * S, p.y - 0.4 * S); ctx.stroke(); ctx.strokeStyle = '#e6dcc2'; ctx.lineWidth = 1.9 * S; ctx.stroke(); } RaiderHeads.eyes(ctx, p, f, S, a, L.eye, 3.2, -1.4); }
    ctx.beginPath(); for (const [dx, dy] of [[-9, -1], [-7, -8], [-1, -11], [6, -9], [9, -2], [4, -3.6], [-3, -4]]) ctx.lineTo(p.x + (dx + f.x * 1.6) * S, p.y + (dy + f.y * 0.6) * S); ctx.closePath(); ctx.strokeStyle = '#0e1012'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = L.plate[1]; ctx.fill(); ctx.strokeStyle = L.plate[0]; ctx.lineWidth = 1.4 * S; ctx.beginPath(); ctx.moveTo(p.x - 6 * S, p.y - 6.6 * S); ctx.lineTo(p.x, p.y - 9.4 * S); ctx.stroke();
  },
  /** Wardens: a stone helm with a hollow where the face should be. */
  hollow(ctx, p, f, S, a, L) {
    const w = 7.4 * S, h = 10.4 * S, lit = a.lie > 0.5 || a.dim ? 0.15 : 1; ctx.beginPath(); ctx.moveTo(p.x - w, p.y + h * 0.7); ctx.lineTo(p.x - w * 1.05, p.y - h * 0.3); ctx.quadraticCurveTo(p.x, p.y - h * 1.5, p.x + w * 1.05, p.y - h * 0.3); ctx.lineTo(p.x + w, p.y + h * 0.7); ctx.closePath(); ctx.strokeStyle = '#080b0d'; ctx.lineWidth = 2.4; ctx.stroke(); const g = ctx.createLinearGradient(p.x - w, p.y - h, p.x + w, p.y + h * 0.6); g.addColorStop(0, '#a9b4ae'); g.addColorStop(0.5, '#69756f'); g.addColorStop(1, '#2f383a'); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(10,14,16,0.6)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(p.x - w * 0.6, p.y - h * 0.7); ctx.lineTo(p.x - w * 0.3, p.y - h * 0.1); ctx.lineTo(p.x - w * 0.7, p.y + h * 0.4); ctx.stroke(); if (f.y < -0.4) return;
    const mx = p.x + f.x * 4 * S, ow = (4.4 - Math.abs(f.x) * 1.6) * S; ctx.fillStyle = '#030506'; ctx.beginPath(); ctx.ellipse(mx, p.y, ow, 6.4 * S, 0, 0, TAU); ctx.fill(); ctx.fillStyle = `rgba(150,222,255,${0.85 * lit})`; ctx.beginPath(); ctx.ellipse(mx, p.y - 0.5 * S, ow * 0.22, 2.6 * S, 0, 0, TAU); ctx.fill();
  }
};
