'use strict';
/*
 * figures.js — draws the characters.
 *
 * Each character is a small 3D skeleton. Every joint has a position measured
 * Forward, to the Side, and Up from the feet. `Rig.pt` turns the joint to face the
 * right way and flattens it to the screen. Because it is really 3D underneath, the
 * character can face any direction and be animated with simple sine waves.
 */
class Rig {
  set(x, y, facing, scale = 1, pitch = 0, pivot = 0, roll = 0) {
    this.x = x; this.y = y; this.scale = scale; this.pivot = pivot;
    this.ca = Math.cos(facing); this.sa = Math.sin(facing);
    this.cp = Math.cos(pitch); this.sp = Math.sin(pitch);
    this.cr = Math.cos(roll); this.sr = Math.sin(roll);
    this.parts = [];
    return this;
  }
  /** (forward, side, up) -> { x, y: on the canvas; k: nearness to the viewer } */
  pt(f, s, u) {
    u -= this.pivot;
    let f2 = f * this.cp + u * this.sp, u2 = -f * this.sp + u * this.cp;        // pitch: falling, rolling
    const s2 = s * this.cr + u2 * this.sr; u2 = -s * this.sr + u2 * this.cr;    // roll: toppling sideways
    u2 += this.pivot;
    const dx = (this.ca * f2 - this.sa * s2) * this.scale, dy = (this.sa * f2 + this.ca * s2) * this.scale;
    u2 *= this.scale;
    return { x: this.x + dx, y: this.y + dy * 0.62 - u2 * 0.84, k: dy * 0.8 + u2 * 0.6 };
  }
  add(k, draw) { this.parts.push({ k, draw }); }
  /** Draw far parts first so near ones cover them. */
  flush(ctx) {
    this.parts.sort((a, b) => a.k - b.k);
    for (const p of this.parts) p.draw(ctx);
  }
}

/** A rounded limb through several points: dark outline, colour, then a lit edge. */
function drawLimb(ctx, pts, width, color, light, outline = '#120f12') {
  const path = () => {
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 3) ctx.quadraticCurveTo(pts[1].x, pts[1].y, pts[2].x, pts[2].y); else for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = outline; ctx.lineWidth = width + 1.7; path(); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = width; path(); ctx.stroke();
  if (light) { ctx.save(); ctx.translate(-width * 0.2, -width * 0.16); ctx.strokeStyle = light; ctx.lineWidth = width * 0.34; path(); ctx.stroke(); ctx.restore(); }
}

/** Smallest outline around a set of points ("convex hull"). Used for the coat. */
function hull(points) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), out = [];
  for (const dir of [1, -1]) {
    const start = out.length;
    for (let i = dir > 0 ? 0 : points.length - 1; i >= 0 && i < points.length; i += dir) {
      while (out.length >= start + 2 && cross(out[out.length - 2], out[out.length - 1], points[i]) <= 0) out.pop();
      out.push(points[i]);
    }
    out.pop();
  }
  return out;
}

/** The player's own colours. Other people pass `look` to change them (see people.js). */
const NO_LOOK = {};

const Figures = {
  rig: new Rig(),

  /** Hats and hoods for the island's other people. */
  hat(ctx, head, crown, look, L) {
    const x = head.x, y = head.y, c = L.hatColour || '#3a2c22';
    ctx.fillStyle = '#120e0c'; ctx.strokeStyle = '#120e0c'; ctx.lineWidth = 1.4;
    if (L.hat === 'brim') {                       // a wide hunter's hat
      ctx.beginPath(); ctx.ellipse(x - look.x, y - 6.5, 13, 4.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - look.x, y - 7, 12, 3.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#120e0c'; ctx.beginPath(); ctx.ellipse(x - look.x * 0.6, y - 11, 7.4, 5.8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - look.x * 0.6, y - 11.3, 6.6, 5, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = L.band || '#8a5a32'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(x - look.x * 0.6, y - 8.6, 6.6, 1.8, 0, 0, Math.PI); ctx.stroke();
      if (L.feather) { ctx.strokeStyle = L.feather; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(x + 4, y - 10); ctx.quadraticCurveTo(x + 10, y - 18, x + 8, y - 24); ctx.stroke(); }
    } else if (L.hat === 'hood' || L.hat === 'shawl') {   // cloth over the head, open at the face
      const r = L.hat === 'shawl' ? 9.6 : 9; ctx.save(); ctx.beginPath(); ctx.ellipse(x, y - 1, r + 1, r + 1.5, 0, 0, TAU); ctx.rect(x + look.x * 3 - 5.2, y - 3.5 + look.y * 2, 10.4, 11); ctx.clip('evenodd');
      ctx.fillStyle = '#120e0c'; ctx.beginPath(); ctx.ellipse(x - look.x * 1.2, y - 1, r + 1, r + 1.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - look.x * 1.2, y - 1.4, r, r + 0.5, 0, 0, TAU); ctx.fill(); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.ellipse(x - look.x * 1.2 - 2, y - 4, r * 0.6, r * 0.5, 0, Math.PI, Math.PI * 1.6); ctx.stroke();
    } else if (L.hat === 'cap') {                  // a soft cap, pushed back
      ctx.beginPath(); ctx.ellipse(x - look.x * 1.8, y - 6.8, 8.6, 5.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x - look.x * 1.8, y - 7.2, 7.8, 4.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#120e0c'; ctx.beginPath(); ctx.ellipse(x + look.x * 5.5, y - 5 + look.y * 2, 4.6, 2, Math.atan2(look.y, look.x), 0, TAU); ctx.fill();
    } else if (L.hat === 'bun') {                  // hair tied up
      ctx.fillStyle = L.hair || '#2b1f1d'; ctx.beginPath(); ctx.arc(crown.x - look.x * 4, crown.y - 3, 3.8, 0, TAU); ctx.fill(); ctx.stroke();
    }
  },

  /**
   * The survivor. `a` is the animation state:
   *   facing, stride (walk cycle), move (0..1), run (0..1), pitch (lying/rolling),
   *   crouch (0..1), thrust (0..1 through an attack, or -1), hurt (0..1), time, scarf[]
   */
  survivor(ctx, x, y, a) {
    const rig = this.rig.set(x, y, a.facing, 1, a.pitch || 0, a.pitch ? lerp(17, 7, smoothstep(0.9, 1.5, Math.abs(a.pitch)) * (a.lying || 0)) : 0);
    const swing = Math.sin(a.stride), cos = Math.cos(a.stride), run = a.run, move = a.move;
    const breath = Math.sin(a.time * 2.1) * 0.5 * (1 - move), crouch = a.crouch || 0;
    const hipU = 21 - crouch * 8 - Math.abs(swing) * 1.4 * move + breath * 0.3, lean = run * move * 4.5 + crouch * 4 + (a.lean || 0);
    const shU = hipU + 15.5 - crouch * 2 + breath, headU = shU + 10.5 - crouch * 1.5;
    const flinch = (a.hurt || 0) * 4;

    // Legs
    for (const side of [-1, 1]) {
      const s = swing * side, lift = Math.max(0, cos * side) * lerp(3, 8, run) * move, reach = s * lerp(6.5, 12, run) * move + (crouch ? side * 5 * crouch : 0);
      const hip = rig.pt(0, side * 3.5, hipU), knee = rig.pt(reach * 0.5 + 2.5 + lift * 0.5, side * 4.2, hipU * 0.52 + lift * 0.7), foot = rig.pt(reach, side * 4.2, 3 + lift), toe = rig.pt(reach + 4.5, side * 4.6, 2 + lift * 0.6);
      rig.add(hip.k * 0.5 + foot.k * 0.5 - 12, () => {
        drawLimb(ctx, [hip, knee, foot], 5.6, (a.look && a.look.legs) || '#3b3a40', '#5b5a60');
        drawLimb(ctx, [foot, toe], 5, '#4a3626', '#7a5d41');
      });
    }

    // Coat: an outline wrapped around a ring at the shoulders and one at the hem.
    const ring = [];
    for (let i = 0; i < 10; i++) {
      const t = i / 10 * TAU, c = Math.cos(t), s = Math.sin(t), flare = 1 + move * 0.12 * run;
      ring.push(rig.pt(lean - flinch + c * 4.6, s * 7.6, shU + 1), rig.pt(c * 5.8, s * 6.2, hipU + 4), rig.pt(-move * run * 4 + c * 7.4 * flare + swing * c * move, s * 8.4 * flare, hipU - 7.5 + (i % 2) * 1.8));
    }
    const chest = rig.pt(lean * 0.6, 0, shU - 6), waistL = rig.pt(5.4, -5.6, hipU + 3), waistM = rig.pt(6.4, 0, hipU + 2.4), waistR = rig.pt(5.4, 5.6, hipU + 3), collar = rig.pt(lean + 4.6, 0, shU), hemF = rig.pt(7.6, 0.5, hipU - 8);
    const frontSeen = rig.pt(10, 0, shU).k - rig.pt(0, 0, shU).k;
    rig.add(chest.k, () => {
      const h = hull(ring);
      ctx.beginPath(); h.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.strokeStyle = '#11131a'; ctx.lineWidth = 2; ctx.stroke();
      const g = ctx.createLinearGradient(x - 9, y - 42, x + 10, y - 14);
      const L = a.look || NO_LOOK, tint = L.coat ? L.coat : a.armour >= 4 ? ['#4b4540', '#26232a', '#0e0d12'] : a.armour >= 2 ? ['#a07c54', '#6b4d33', '#2e2018'] : ['#5f858a', '#39585f', '#1a2b33'];
      g.addColorStop(0, tint[0]); g.addColorStop(0.45, tint[1]); g.addColorStop(1, tint[2]);
      ctx.fillStyle = g; ctx.fill();
      if (frontSeen > 0.5) {
        ctx.strokeStyle = 'rgba(12,20,26,0.7)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(collar.x, collar.y); ctx.quadraticCurveTo(waistM.x + 1, waistM.y - 4, hemF.x, hemF.y); ctx.stroke();
        ctx.strokeStyle = '#6b4a2d'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(waistL.x, waistL.y); ctx.quadraticCurveTo(waistM.x, waistM.y + 1, waistR.x, waistR.y); ctx.stroke();
        ctx.fillStyle = '#c0a566'; ctx.fillRect(waistM.x - 1.3, waistM.y - 1.1, 2.6, 2.4);
      } else {
        const bl = rig.pt(-5.4, -5.6, hipU + 3), bm = rig.pt(-6.4, 0, hipU + 3), br = rig.pt(-5.4, 5.6, hipU + 3), bt = rig.pt(lean - 5, 0, shU - 3), bh = rig.pt(-8, 0, hipU - 8);
        ctx.strokeStyle = '#6b4a2d'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.quadraticCurveTo(bm.x, bm.y + 1, br.x, br.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(12,20,26,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bt.x, bt.y); ctx.lineTo(bh.x, bh.y); ctx.stroke();
      }
      // A salt-stained tear, so the coat has a history.
      ctx.strokeStyle = 'rgba(190,205,200,0.28)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hemF.x - 5, hemF.y - 2); ctx.lineTo(hemF.x - 2, hemF.y - 4); ctx.lineTo(hemF.x + 4, hemF.y - 2); ctx.stroke();
    });

    if (a.armour) this.armourPlates(ctx, rig, a, lean - flinch, shU, hipU, chest.k);
    if (a.pack) {                                  // the backpack, strapped behind the shoulders
      const s = 5.6 + a.pack * 0.9, b = rig.pt(lean - 8.5, 0, shU - 6.5), t = rig.pt(lean - 7.5, 0, shU + 0.5), side = Math.abs(rig.sa);
      rig.add(b.k + (rig.sa < 0 ? 2 : -3), () => {
        const w = lerp(5, s * 1.25, side), h = s * 1.35, tone = [null, ['#8a7350', '#3a2e20'], ['#94704a', '#43301f'], ['#7d6853', '#2d2723']][a.pack]; ctx.fillStyle = '#15100c'; ctx.beginPath(); ctx.ellipse(b.x, b.y, w + 1.3, h + 1.3, 0, 0, TAU); ctx.fill();
        const q = ctx.createLinearGradient(b.x - w, b.y - h, b.x + w, b.y + h); q.addColorStop(0, tone[0]); q.addColorStop(1, tone[1]); ctx.fillStyle = q; ctx.beginPath(); ctx.ellipse(b.x, b.y, w, h, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#b9a789'; ctx.beginPath(); ctx.ellipse(t.x, t.y - 1.5, w * 0.95, 2.5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(25,18,12,0.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(b.x - w * 0.9, b.y - 1); ctx.quadraticCurveTo(b.x, b.y + 2, b.x + w * 0.9, b.y - 1); ctx.stroke();
      });
    }

    // Arms, and whatever they hold. `level` is 0 when carried, 1 when aimed at the enemy.
    const T = a.thrust >= 0 ? a.thrust : -1;
    let reach = 0, level = 0;                // level: 0 = spear carried upright, 1 = levelled at the enemy
    if (T >= 0) {
      level = Math.min(1, T / 0.12) * (1 - smoothstep(0.8, 1, T));
      reach = T < 0.24 ? lerp(0, -9, T / 0.24) : T < 0.44 ? lerp(-9, 18, smoothstep(0.24, 0.44, T)) : lerp(18, 0, smoothstep(0.55, 1, T));
    }
    const armSwing = swing * lerp(5, 9, run) * move, H = a.held, slash = H && H.style === 'slash', bowed = H && H.slot === 'bow', guard = a.guard || 0, aim = bowed ? a.aim || 0 : 0, sweep = slash && T >= 0 ? PlayerCombat.sweep(T) : 0;
    if (T >= 0 && a.charge > 0) { level = 1; reach = -9 - Math.min(1, a.charge) * 4 + Math.sin(a.time * 40) * 0.5 * Math.min(1, a.charge); }
    const handR = { f: lerp(4.5 - armSwing * 0.4, 6 + reach, level), s: lerp(9.6, 5.5, level), u: lerp(hipU + 4.5, shU - 5, level) };
    const handL = { f: lerp(armSwing * 0.9 + 1.5, 13 + reach * 0.8, level), s: lerp(-9.2, 2.5, level), u: lerp(hipU + 1 + Math.abs(armSwing) * 0.3, shU - 4, level) };
    if (slash && T >= 0) { Object.assign(handR, { f: Math.cos(sweep) * 10 + 2, s: Math.sin(sweep) * 9 + 2, u: shU - 5 }); Object.assign(handL, { f: 2, s: -9, u: hipU + 5 }); }
    if (a.shield) Object.assign(handL, { f: lerp(3 + armSwing * 0.3, 12, guard), s: lerp(-9.5, -1, guard), u: lerp(hipU + 5, shU - 4, guard) }); else if (guard > 0.02 && !bowed) { handR.f = lerp(handR.f, 11, guard); handR.s = lerp(handR.s, 6, guard); handR.u = lerp(handR.u, shU - 3, guard); handL.f = lerp(handL.f, 11, guard); handL.s = lerp(handL.s, -7, guard); handL.u = lerp(handL.u, shU - 5, guard); }
    if (bowed) { Object.assign(handL, { f: lerp(2, 15, aim), s: lerp(-9.5, 0, aim), u: lerp(hipU + 4, shU - 3, aim) }); Object.assign(handR, { f: lerp(handR.f, 8 - (a.draw || 0) * 11, aim), s: lerp(handR.s, 2, aim), u: lerp(handR.u, shU - 3, aim) }); }
    if (a.torch && !bowed && !a.shield && T < 0 && guard < 0.1) Object.assign(handL, { f: 8, s: -9, u: shU + 1 });
    for (const [side, hand] of [[-1, handL], [1, handR]]) {
      const sh = rig.pt(lean - flinch * 0.7, side * 7.4, shU - 1), el = rig.pt((lean + hand.f) / 2 - 3.4, side * 10 * (1 - level * 0.3), (shU + hand.u) / 2 - 2), ha = rig.pt(hand.f, hand.s, hand.u);
      rig.add((sh.k + ha.k) / 2 + 2.5, () => {
        drawLimb(ctx, [sh, el, ha], 5, (a.look && a.look.sleeve) || '#304b53', (a.look && a.look.sleeveLight) || '#5d8288');
        ctx.fillStyle = '#12100f'; ctx.beginPath(); ctx.arc(ha.x, ha.y, 3.2, 0, TAU); ctx.fill(); ctx.fillStyle = (a.look && a.look.skin) ? a.look.skin[1] : '#c99c78'; ctx.beginPath(); ctx.arc(ha.x - 0.2, ha.y - 0.2, 2.4, 0, TAU); ctx.fill();
      });
    }
    if (a.spear !== false && bowed) this.bowInHand(ctx, rig, a, H, handL, handR, aim, shU);
    else if (a.spear !== false && H && H.look !== 'spear') this.bladeInHand(ctx, rig, a, H, handR, sweep, T, guard);
    else if (a.spear !== false && H) {
      const cross = guard * (a.shield ? 0 : 1), df = lerp(lerp(0.3 - move * 0.12, 1, level), 0.1, cross), ds = lerp(lerp(0.08, -0.06, level), -0.9, cross), du = lerp(lerp(0.94, 0.02, level), 0.42, cross), n = Math.hypot(df, ds, du);
      const along = (d) => rig.pt(handR.f + df / n * d, handR.s + ds / n * d, handR.u + du / n * d);
      const butt = along(-21), neck = along(33), tip = along(44), bind = along(29), mid = along(6);
      rig.add(mid.k + lerp(1, 4, level), () => {
        drawLimb(ctx, [butt, neck], 2.2, '#8b6c48', '#c5a273');
        ctx.strokeStyle = '#b4554a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bind.x, bind.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
        const ang = Math.atan2(tip.y - neck.y, tip.x - neck.x), px = -Math.sin(ang) * 2.7, py = Math.cos(ang) * 2.7;
        ctx.fillStyle = H.tip === '#d4c6a6' && a.hardened ? '#4a3e38' : H.tip; ctx.strokeStyle = '#191514'; ctx.lineWidth = 0.9;
        ctx.beginPath(); ctx.moveTo(neck.x + px, neck.y + py); ctx.lineTo(tip.x, tip.y); ctx.lineTo(neck.x - px, neck.y - py); ctx.closePath(); ctx.fill(); ctx.stroke();
      });
    }

    if (a.shield && a.spear !== false) this.shieldInHand(ctx, rig, EQUIPMENT[a.shield.id], handL, guard);
    if (a.torch) { const hold = bowed || a.shield || T >= 0 || guard > 0.1 ? { f: -6, s: -8, u: shU } : handL, b = rig.pt(hold.f, hold.s, hold.u), t = rig.pt(hold.f + 1, hold.s - 1, hold.u + 13); rig.add(b.k + 4, () => { drawLimb(ctx, [b, t], 2.6, '#7a5a3c', '#a9835a'); const f = Math.sin(a.time * 17) * 1.3; for (const [r, c] of [[7, 'rgba(255,120,30,0.55)'], [4.6, '#ffb04a'], [2.4, '#fff0bd']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(t.x + f * 0.4, t.y - r * 0.8, r * 0.72, r * 1.3 + f, 0, 0, TAU); ctx.fill(); } }); }

    // Head
    const headF = lean * 1.25 - flinch * 1.4, head = rig.pt(headF + 0.6, 0, headU), crown = rig.pt(headF - 1.7, 0, headU + 2.4);
    const look = { x: rig.ca, y: rig.sa };
    rig.add(head.k + 3, () => {
      ctx.fillStyle = '#151012'; ctx.beginPath(); ctx.ellipse(head.x, head.y, 7.8, 8.2, 0, 0, TAU); ctx.fill();
      const g = ctx.createRadialGradient(head.x - 2.5, head.y - 2.5, 1, head.x, head.y, 8); const L = a.look || NO_LOOK; g.addColorStop(0, L.skin ? L.skin[0] : '#e7bf98'); g.addColorStop(1, L.skin ? L.skin[1] : '#a97a5b');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(head.x, head.y, 6.8, 7.3, 0, 0, TAU); ctx.fill();
      // Hair first as a cap, leaving the face open on whichever side we are looking.
      ctx.save(); ctx.beginPath(); ctx.ellipse(head.x, head.y, 7.5, 8, 0, 0, TAU); ctx.clip();
      ctx.fillStyle = L.hair || '#2b1f1d'; ctx.beginPath();
      ctx.ellipse(head.x - look.x * 5.2, head.y - 4.2 - look.y * 3.8, 8.6, 7.5 - look.y * 2.1, 0, 0, TAU); ctx.fill();
      if (look.y < -0.15) { ctx.beginPath(); ctx.ellipse(head.x - look.x * 2.5, head.y - 1, 8.4, 8.4, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
      if (look.y > -0.35) {
        const asleep = a.eyesShut || (Math.sin(a.time * 0.9) > 0.985);
        for (const side of [-1, 1]) {
          const e = rig.pt(headF + 5.6, side * 2.9, headU + 2.6);
          if (Math.abs(e.x - head.x) > 6.4) continue;
          if (asleep) { ctx.strokeStyle = '#3c2a24'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(e.x - 1.2, e.y); ctx.lineTo(e.x + 1.2, e.y); ctx.stroke(); } else { ctx.fillStyle = '#17131a'; ctx.beginPath(); ctx.ellipse(e.x, e.y, 0.95, 1.45, 0, 0, TAU); ctx.fill(); }
        }
      }
      // Tousled locks on top break up the round outline.
      ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const t = i / 8 * Math.PI + Math.PI, w = Math.sin(a.time * 2.3 + i) * 0.5 + move * 0.8, bx = crown.x + Math.cos(t) * 5.8, by = crown.y - 1 + Math.sin(t) * 4.6;
        ctx.strokeStyle = i % 3 === 1 ? L.hairLight || '#5a4038' : L.hair || '#2b1f1d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(t) * 2.2 - look.x * (1.5 + w), by + Math.sin(t) * 2.6 - look.y * 0.8); ctx.stroke();
      }
    });

    if (a.look && a.look.hat) rig.add(head.k + 3.2, () => Figures.hat(ctx, head, crown, look, a.look));
    // Scarf: the one warm colour on the character. The tail is simulated in player.js.
    const neckP = rig.pt(lean * 1.05 - flinch, 0, shU + 3.2), wrap = a.look && 'wrap' in a.look ? a.look.wrap : '#b2402f';
    if (wrap) rig.add(head.k + (look.y < 0 ? 3.5 : 2.4), () => {
      ctx.fillStyle = '#2a0f0f'; ctx.beginPath(); ctx.ellipse(neckP.x, neckP.y, 8, 4.6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = wrap; ctx.beginPath(); ctx.ellipse(neckP.x, neckP.y - 0.4, 7, 3.6, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = wrap === '#b2402f' ? '#df7a55' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(neckP.x - 0.4, neckP.y - 1, 5.6, 2.4, 0, Math.PI * 0.95, Math.PI * 1.7); ctx.stroke();
    });
    if (a.scarf) {
      const tail = a.scarf; tail.anchorX = rig.pt(lean - 5, -2, shU + 2).x; tail.anchorY = rig.pt(lean - 5, -2, shU + 2).y;
      rig.add(look.y < 0.1 ? head.k + 2 : chest.k - 4, () => {
        const p = [{ x: tail.anchorX, y: tail.anchorY }, ...tail.points];
        for (const [w, c] of [[5.6, '#2a0f0f'], [4.2, '#a2392b'], [1.2, '#cf6a4a']]) {
          ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
          for (let i = 1; i < p.length - 1; i++) ctx.quadraticCurveTo(p[i].x, p[i].y, (p[i].x + p[i + 1].x) / 2, (p[i].y + p[i + 1].y) / 2);
          ctx.stroke();
        }
      });
    }
    rig.flush(ctx);
  },

  /** Plates and lacing over the coat, by armour tier. */
  armourPlates(ctx, rig, a, lean, shU, hipU, k) {
    const front = rig.sa > -0.2;
    rig.add(k + 1.2, () => {
      if (a.armour === 1 || a.armour === 4) for (let i = -2; i <= 2; i++) { const t = rig.pt(lean + (front ? 5 : -5), i * 2.9, shU - 1), b = rig.pt(front ? 6.4 : -6.4, i * 3, hipU + 1); drawLimb(ctx, [t, b], a.armour === 4 ? 2.6 : 2, a.armour === 4 ? '#3c332e' : '#8d7350', a.armour === 4 ? '#6d5a4a' : '#c0a274'); }
      if (a.armour === 3) for (let i = 0; i < 6; i++) { const q = rig.pt(front ? 6 : -6, (i % 2 ? 2.9 : -2.9), shU - 2 - Math.floor(i / 2) * 4.6); ctx.fillStyle = '#1c1614'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 4.4, 3.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = i % 3 ? '#85766f' : '#9c8c84'; ctx.beginPath(); ctx.ellipse(q.x - 0.3, q.y - 0.4, 3.6, 2.6, 0, 0, TAU); ctx.fill(); }
      if (a.armour === 2) { const l = rig.pt(lean + (front ? 5 : -5), -5, shU), r = rig.pt(front ? 6 : -6, 5, hipU + 4); ctx.strokeStyle = '#2d1f15'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke(); ctx.strokeStyle = '#cbb38a'; ctx.lineWidth = 0.9; ctx.setLineDash([1.4, 2]); ctx.stroke(); ctx.setLineDash([]); }
      if (a.armour === 4) { const c = rig.pt(front ? 6.5 : -6.5, 0, (shU + hipU) / 2); Sigil.glow(ctx, c.x, c.y, 10, 0.8 + Math.sin(a.time * 2) * 0.2); }
    });
    if (a.armour >= 2) for (const s of [-1, 1]) { const q = rig.pt(lean, s * 8, shU + 0.5), c = [null, null, ['#5c4129', '#b08a5c'], ['#4a403c', '#a39389'], ['#1d1a1c', '#7c6a58']][a.armour]; rig.add(q.k + 5, () => { ctx.fillStyle = '#120e0d'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 5.2, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = c[0]; ctx.beginPath(); ctx.ellipse(q.x, q.y, 4.3, 3.2, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = c[1]; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(q.x, q.y - 0.3, 3.2, 2.2, 0, 3.3, 5.8); ctx.stroke(); }); }
  },
  shieldInHand(ctx, rig, e, hand, guard) {
    const c = rig.pt(hand.f + 2.5, hand.s - lerp(2, 0, guard), hand.u), R = 10.5 + guard * 1.5, turn = lerp(0.45, Math.max(0.42, Math.abs(rig.sa)), guard);
    rig.add(c.k + 6, () => {
      ctx.fillStyle = '#14100e'; ctx.beginPath(); ctx.ellipse(c.x, c.y, R * turn + 1.4, R + 1.4, 0, 0, TAU); ctx.fill(); const g = ctx.createLinearGradient(c.x - R, c.y - R, c.x + R, c.y + R); g.addColorStop(0, e.look[0]); g.addColorStop(1, e.look[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c.x, c.y, R * turn, R, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(15,10,8,0.5)'; ctx.lineWidth = 1; for (const k of [-0.45, 0.1, 0.55]) { ctx.beginPath(); ctx.moveTo(c.x + k * R * turn, c.y - R * 0.85); ctx.lineTo(c.x + k * R * turn, c.y + R * 0.85); ctx.stroke(); } ctx.fillStyle = '#c3b394'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 2.6 * Math.max(0.6, turn), 2.6, 0, 0, TAU); ctx.fill();
    });
  },
  bowInHand(ctx, rig, a, e, hand, pull, aim, shU) {
    // Carried: hanging upright at the side. Aimed: upright in front, string drawn back to the cheek.
    const bend = 4 + (a.draw || 0) * 4, top = rig.pt(hand.f - bend, hand.s, hand.u + 17 - (a.draw || 0) * 2), low = rig.pt(hand.f - bend, hand.s, hand.u - 17 + (a.draw || 0) * 2), mid = rig.pt(hand.f + 1.5, hand.s, hand.u), nock = a.draw > 0 ? rig.pt(pull.f, pull.s, pull.u) : rig.pt(hand.f - bend, hand.s, hand.u);
    rig.add(mid.k + 4, () => {
      ctx.strokeStyle = 'rgba(232,225,207,0.85)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(nock.x, nock.y); ctx.lineTo(low.x, low.y); ctx.stroke(); ctx.lineCap = 'round';
      for (const [w, c] of [[4, '#14100e'], [2.4, e.look]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.quadraticCurveTo(mid.x * 2 - (top.x + low.x) / 2, mid.y * 2 - (top.y + low.y) / 2, low.x, low.y); ctx.stroke(); }
      if (a.draw > 0) { const tip = rig.pt(hand.f + 8, hand.s, hand.u); ctx.strokeStyle = '#b08b5d'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(nock.x, nock.y); ctx.lineTo(tip.x, tip.y); ctx.stroke(); ctx.fillStyle = ARROWS[game.player.arrow].colour; ctx.beginPath(); ctx.arc(tip.x, tip.y, 1.8, 0, TAU); ctx.fill(); }
    });
  },
  /** Knives, blades and axes. While swinging, a pale arc shows exactly where the edge has been. */
  bladeInHand(ctx, rig, a, e, hand, sweep, T, guard) {
    const on = T >= 0 ? 1 : 0, df = on ? Math.cos(sweep) : lerp(0.35, 0.15, guard), ds = on ? Math.sin(sweep) : lerp(0.15, -0.9, guard), du = on ? 0.08 : lerp(0.75, 0.5, guard), n = Math.hypot(df, ds, du), len = { knife: 17, blade: 36, axe: 30, torch: 24 }[e.look] || 28;
    const along = (d, w = 0) => rig.pt(hand.f + df / n * d - ds / n * w, hand.s + ds / n * d + df / n * w, hand.u + du / n * d), butt = along(-6), tip = along(len), mid = along(len * 0.4), neck = along(e.look === 'axe' ? len : 6);
    if (on && T > 0.26 && T < 0.62) rig.add(mid.k + 2, () => { const a0 = PlayerCombat.sweep(Math.max(0.22, T - 0.14)); ctx.beginPath(); for (let i = 0; i <= 8; i++) { const q = lerp(a0, sweep, i / 8), o = rig.pt(Math.cos(q) * e.reach, Math.sin(q) * e.reach, hand.u); ctx.lineTo(o.x, o.y); } for (let i = 8; i >= 0; i--) { const q = lerp(a0, sweep, i / 8), o = rig.pt(Math.cos(q) * e.reach * lerp(0.9, 0.5, i / 8), Math.sin(q) * e.reach * lerp(0.9, 0.5, i / 8), hand.u); ctx.lineTo(o.x, o.y); } ctx.closePath(); ctx.fillStyle = e.glow ? 'rgba(170,226,255,0.42)' : 'rgba(236,240,232,0.26)'; ctx.fill(); });
    rig.add(mid.k + 4, () => {
      drawLimb(ctx, [butt, neck], e.look === 'axe' ? 2.8 : 3, '#7a5a3c', '#b08b5d');
      const edge = e.look === 'axe' ? [along(len - 8, 0), along(len - 11, -11), along(len + 2, -12), along(len + 1, 0)] : [along(6, -2.4), along(len * 0.8, -3), tip, along(len * 0.75, 3), along(6, 2.4)];
      ctx.beginPath(); edge.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.closePath(); ctx.fillStyle = e.tip; ctx.strokeStyle = '#14100e'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'; ctx.fill(); ctx.stroke();
    });
  },

  /* ---------- The Hollowfang ---------- */
  fur: [], bark: [],
  /** Paint tufts of fur and plates of bark once, to be stamped along the body. */
  buildFur() {
    const rng = makeRng(90);
    const coats = [[[10, 12, 17], [24, 26, 32], [48, 47, 50], [86, 80, 76]], [[8, 10, 14], [19, 22, 28], [38, 39, 44], [66, 64, 64]]];
    for (const c of coats) for (let v = 0; v < 2; v++) this.fur.push(new Sprite(64, 64, 32, 32, (ctx) => {
      ctx.fillStyle = rgb(...c[0]); ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill();
      for (let i = 0; i < 330; i++) {
        const a = rng() * TAU, d = Math.sqrt(rng()) * 20, px = Math.cos(a) * d, py = Math.sin(a) * d, l = rng.range(6, 12);
        const light = clamp(0.34 - px / 60 - py / 34 + rng.range(-0.2, 0.2), 0, 1);
        ctx.strokeStyle = rgb(...ramp(c, light)); ctx.lineWidth = rng.range(0.8, 1.9);
        const out = Math.atan2(py * 0.6 + 4, px * 0.4 - 12);          // hair lies back along the body (-x)
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(out) * l * 0.6, py + Math.sin(out) * l * 0.3, px + Math.cos(out) * l, py + Math.sin(out) * l * 0.8); ctx.stroke();
      }
    }));
    for (let v = 0; v < 4; v++) this.bark.push(new Sprite(44, 34, 22, 20, (ctx) => {
      const n = 7, pts = Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * rng.range(13, 18), Math.sin(i / n * TAU) * rng.range(7, 11)]);
      const c = PALETTE.bark.map((b) => mixColor(b, [44, 42, 44], 0.35));
      ctx.beginPath(); pts.forEach((p) => ctx.lineTo(p[0] + 0.8, p[1] + 2.4)); ctx.closePath(); ctx.fillStyle = '#07080b'; ctx.fill();
      const g = ctx.createLinearGradient(-12, -10, 10, 9); g.addColorStop(0, rgb(...ramp(c, 1))); g.addColorStop(1, rgb(...ramp(c, 0.2)));
      ctx.beginPath(); pts.forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.save(); ctx.clip();
      for (let i = 0; i < 20; i++) { const y = rng.range(-11, 11); ctx.strokeStyle = rng.chance(0.6) ? 'rgba(8,8,12,0.65)' : 'rgba(170,150,125,0.35)'; ctx.lineWidth = rng.range(0.5, 1.5); ctx.beginPath(); ctx.moveTo(-20, y); ctx.quadraticCurveTo(0, y + rng.range(-4, 4), 20, y + rng.range(-2, 2)); ctx.stroke(); }
      ctx.restore();
    }));
  },

  /**
   * `a`: facing, stride, move, run, crouch (coiled to spring), head (-1 low .. 1 high),
   * jaw (0..1), rear (0..1 howling), roll (toppling), glow (0..1), flash, time, silhouette
   */
  hollowfang(ctx, x, y, a) {
    const S = 1.22, rig = new Rig().set(x, y, a.facing, S, 0, 12, a.roll || 0);
    const run = a.run, move = a.move, crouch = a.crouch || 0, rear = a.rear || 0, breath = Math.sin(a.time * 1.7) * (1 - move);
    const bob = Math.sin(a.stride * 2) * 1.8 * move * (1 + run), drop = crouch * 13 - bob - breath * 0.6, hl = (a.head || 0) * 12 - crouch * 10 + rear * 26, lunge = (a.lunge || 0) * 16;
    const spine = [[-47, 47 - drop * 0.6, 10], [-38, 50 - drop * 0.7, 18], [-20, 52 - drop, 17.5], [0, 54 - drop, 20], [18, 55 - drop, 24], [33 + lunge * 0.4, 59 - drop, 24], [48 + lunge, 64 - drop + hl * 0.5, 18], [61 + lunge, 68 - drop + hl * 0.9, 15]];
    const at = (t) => { const i = Math.min(spine.length - 2, Math.floor(t)), q = t - i, p = spine[i], n = spine[i + 1]; return [lerp(p[0], n[0], q), lerp(p[1], n[1], q), lerp(p[2], n[2], q)]; };
    const dark = '#0a0b10';

    // Legs: diagonal pairs move together at a trot; in a run front and back gather and stretch.
    const legs = [[33, 13, 0, true], [33, -13, Math.PI, true], [-36, 12, Math.PI, false], [-36, -12, 0, false]];
    for (const [f, s, phase, front] of legs) {
      const ph = a.stride + lerp(phase, front ? (s > 0 ? 0 : 0.6) : Math.PI + (s > 0 ? 0 : 0.6), run);
      const sw = Math.sin(ph) * lerp(13, 27, run) * move + (crouch ? (front ? 10 : -4) * crouch : 0) + (front ? lunge * 1.5 : 0), lift = Math.max(0, Math.cos(ph)) * lerp(8, 17, run) * move + (front ? lunge * 0.8 + rear * 2 : 0);
      const hipU = (front ? 50 : 46) - drop;
      const hip = rig.pt(f, s, hipU), knee = rig.pt(f + sw * 0.35 + (front ? -6 : 10), s * 1.22, hipU * 0.58 + lift * 0.5), ankle = rig.pt(f + sw * 0.85 + (front ? 2 : -9), s * 1.2, 16 - crouch * 4 + lift * 0.9), paw = rig.pt(f + sw + (front ? 3 : -1), s * 1.2, 4 + lift), toe = rig.pt(f + sw + (front ? 11 : 7), s * 1.22, 2.5 + lift * 0.8);
      rig.add((hip.k + paw.k) / 2 - 14, () => {
        drawLimb(ctx, [hip, knee], (front ? 15 : 18) * S, '#17191f', '#2d2e34', dark);
        drawLimb(ctx, [knee, ankle], 9.6 * S, '#15171d', '#33322f', dark);
        drawLimb(ctx, [ankle, paw], 8 * S, '#191a1e', '#3a3834', dark);
        drawLimb(ctx, [paw, toe], 9 * S, '#1d1e22', '#42403c', dark);
        const dir = Math.atan2(toe.y - paw.y, toe.x - paw.x);
        for (const c of [-0.6, 0, 0.6]) { ctx.strokeStyle = '#d7d0bc'; ctx.lineWidth = 2.1; ctx.beginPath(); ctx.moveTo(toe.x + Math.cos(dir + c) * 4, toe.y + Math.sin(dir + c) * 3); ctx.lineTo(toe.x + Math.cos(dir + c * 0.7) * 11, toe.y + Math.sin(dir + c * 0.7) * 8 + 1.6); ctx.stroke(); }
        // Splintered bark wraps the lower legs.
        ctx.strokeStyle = '#5a4b3c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(knee.x - 2, knee.y + 3); ctx.lineTo(ankle.x - 2, ankle.y - 3); ctx.stroke();
      });
    }

    // Tail
    const tail = []; for (let i = 0; i < 6; i++) tail.push(rig.pt(-50 - i * 8.5, Math.sin(a.time * 1.6 - i * 0.6) * i * 2.2 * (1 - rear), 47 - drop * 0.6 - i * 3.6 + run * i * 3));
    tail.forEach((p, i) => rig.add(p.k - 6, () => this.stampFur(ctx, this.fur[i % 2], p, tail[Math.max(0, i - 1)], (26 - i * 2.7) * S)));

    // Body: overlapping tufts along the spine.
    const pts = [];
    for (let t = 0; t <= 7; t += 0.42) { const [f, u, r] = at(t); const p = rig.pt(f, 0, u - 3); p.r = r; p.f = f; p.u = u; pts.push(p); }
    pts.forEach((p, i) => {
      const next = pts[Math.min(pts.length - 1, i + 1)], prev = pts[Math.max(0, i - 1)];
      rig.add(p.k, () => this.stampFur(ctx, this.fur[(i * 7) % 4], p, next === p ? null : next, p.r * 3.1 * S, next === p ? prev : null));
    });

    // Bark plates and thorny branches along the back.
    for (let i = 0; i < 8; i++) {
      const t = 0.7 + i * 0.72, [f, u, r] = at(t), p = rig.pt(f, (i % 2 ? 5 : -5), u + r * 0.78), ahead = rig.pt(f + 8, (i % 2 ? 5 : -5), u + r * 0.78);
      rig.add(p.k + 4, () => this.stamp(ctx, this.bark[i % 4], p, Math.atan2(ahead.y - p.y, ahead.x - p.x), (0.72 + (i % 3) * 0.12) * S));
      if (i < 1 || i > 6) continue;
      const len = 13 + (i > 3 ? (i - 2) * 4.4 : 3), b0 = rig.pt(f, i % 2 ? 4 : -4, u + r * 0.7), b1 = rig.pt(f - len * 0.4, (i % 2 ? 1 : -1) * (6 + i), u + r * 0.8 + len * 0.7), b2 = rig.pt(f - len * 1.05, (i % 2 ? 1 : -1) * (8 + i * 1.4), u + r * 0.8 + len), tw = rig.pt(f - len * 0.15, (i % 2 ? 1 : -1) * (12 + i), u + r * 0.8 + len * 1.05);
      rig.add(b1.k + 1, () => { drawLimb(ctx, [b0, b1, b2], 3.6, '#4a3d33', '#86705a', dark); drawLimb(ctx, [b1, tw], 2.2, '#4a3d33', '#86705a', dark); });
    }

    // Head
    const [nf, nu] = at(7), hf = nf + 11, hu = nu + 1 + hl * 0.12, tilt = rear * 0.95 - crouch * 0.05 + (a.head || 0) * 0.2, ct = Math.cos(tilt), stl = Math.sin(tilt);
    const hp = (f, s, u) => rig.pt(hf + f * ct - u * stl, s, hu + f * stl + u * ct), jaw = (a.jaw || 0) * 0.75;
    const jp = (f, s, u) => hp(f * Math.cos(jaw) + u * Math.sin(jaw), s, -f * Math.sin(jaw) + u * Math.cos(jaw) - 4);
    const skull = hp(0, 0, 2), neckA = hp(-9, 0, 0), snA = hp(9, 0, 1), snB = hp(29, 0, -3), jA = jp(5, 0, -4), jB = jp(25, 0, -3), nose = hp(31.5, 0, -1), viewFront = hp(20, 0, 0).k - skull.k;
    rig.add(jA.k + 5, () => { drawLimb(ctx, [jA, jB], 6.5 * S, '#191a1e', '#33322f', dark); if (jaw > 0.1) { ctx.strokeStyle = '#51242a'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(jA.x, jA.y - 2); ctx.lineTo(jB.x, jB.y - 2); ctx.stroke(); } });
    rig.add(skull.k + 8, () => {
      for (const s of [-1, 1]) {                                          // torn ears
        const e0 = hp(-3, s * 5, 8), e1 = hp(4, s * 10, 8), e2 = hp(-11, s * 12, 23 - crouch * 8);
        ctx.fillStyle = '#16181e'; ctx.strokeStyle = dark; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.lineTo(e2.x, e2.y); ctx.lineTo((e2.x + e1.x) / 2 - 1, (e2.y + e1.y) / 2 + 2); ctx.lineTo(e1.x, e1.y); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      this.stampFur(ctx, this.fur[2], skull, snA, 48 * S, neckA);
      for (const s of [-1, 1]) {                                          // antlers of broken branch
        const h0 = hp(-4, s * 6, 9), h1 = hp(-15, s * 17, 22), h2 = hp(-27, s * 15, 37), h3 = hp(-13, s * 25, 34), h4 = hp(-33, s * 24, 27);
        drawLimb(ctx, [h0, h1, h2], 4.3, '#54463a', '#9a8268', dark); drawLimb(ctx, [h1, h3], 2.7, '#54463a', '#9a8268', dark); drawLimb(ctx, [h1, h4], 2.3, '#54463a', '#9a8268', dark);
      }
    });
    rig.add(snA.k + 11, () => {
      if (jaw > 0.1) for (const s of [-1, 1]) for (const [f, l] of [[26, 8], [21, 5], [16, 5]]) { const t0 = hp(f, s * 3.4, -5), t1 = hp(f, s * 3.4, -5 - l); ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.stroke(); }
      ctx.lineCap = 'round';
      for (const [w, c] of [[15, dark], [12.6, '#202127']]) { ctx.strokeStyle = c; ctx.lineWidth = w * S; ctx.beginPath(); ctx.moveTo(snA.x, snA.y); ctx.lineTo(lerp(snA.x, snB.x, 0.5), lerp(snA.y, snB.y, 0.5)); ctx.stroke(); ctx.lineWidth = w * 0.72 * S; ctx.beginPath(); ctx.moveTo(snA.x, snA.y); ctx.lineTo(snB.x, snB.y); ctx.stroke(); }
      const br = hp(6, 0, 8), br2 = hp(24, 0, 2); ctx.strokeStyle = '#51463c'; ctx.lineWidth = 4.4; ctx.beginPath(); ctx.moveTo(br.x, br.y); ctx.lineTo(br2.x, br2.y); ctx.stroke(); ctx.strokeStyle = '#837060'; ctx.lineWidth = 1.2; ctx.stroke();
      if (viewFront > -8) { ctx.fillStyle = '#050609'; ctx.beginPath(); ctx.ellipse(nose.x, nose.y, 4, 3, 0, 0, TAU); ctx.fill(); }
    });
    rig.flush(ctx);

    if (a.flash > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a.flash * 0.2; for (const p of pts) { ctx.fillStyle = '#b8dcff'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * S, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }

    // Remember where the glowing parts are; they are drawn after the darkness is applied.
    const marks = []; const surf = (t, ang, side) => { const [f, u, r] = at(t); const p = rig.pt(f, Math.sin(ang) * side * r * 1.02, u - 3 + Math.cos(ang) * r * 1.02), c = rig.pt(f, 0, u - 3); p.seen = p.k - c.k > -1.5; return p; };
    for (const side of [-1, 1]) {
      const line = (list) => { const m = list.map(([t, g]) => surf(t, g, side)); if (m.every((p) => p.seen)) marks.push(m); };
      line([[0.9, 0.7], [1.5, 1.05], [2.2, 0.8], [2.9, 1.15], [3.6, 0.85]]); line([[2.2, 0.8], [2.0, 1.5], [1.6, 1.9]]); line([[3.6, 0.85], [4.1, 1.35], [3.8, 1.9]]);
      line([[4.2, 0.7], [4.7, 1.2], [5.1, 0.9], [5.7, 1.2]]); line([[4.7, 1.2], [4.6, 1.75], [4.9, 2.1]]); line([[6, 0.9], [6.5, 1.3], [7, 1.0]]);
    }
    const eyes = []; for (const s of [-1, 1]) { const e = hp(11, s * 6.4, 6.5); if (e.k - skull.k > -3) eyes.push(e); }
    const flank = surf(3.2, 1.2, rig.ca > 0 ? 1 : -1);
    return { marks, eyes, flank, mouth: { x: snB.x, y: snB.y } };
  },
  stamp(ctx, sprite, p, angle, scale) {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(angle); if (Math.cos(angle) < 0) ctx.scale(1, -1);
    ctx.scale(scale, scale); ctx.drawImage(sprite.canvas, -sprite.ax, -sprite.ay, sprite.w, sprite.h); ctx.restore();
  },
  /** Stamp fur so the hair points away from the next joint. */
  stampFur(ctx, sprite, p, toward, size, from) {
    const angle = toward ? Math.atan2(toward.y - p.y, toward.x - p.x) : from ? Math.atan2(p.y - from.y, p.x - from.x) : 0;
    this.stamp(ctx, sprite, p, angle, size / 64 * 1.28);
  },
  /** Blue light in the cracks. Drawn additively on top of the lighting. */
  hollowfangGlow(ctx, g, strength, eyes, time) {
    const pulse = 0.8 + Math.sin(time * 2.4) * 0.2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, c] of [[13, 'rgba(20,90,255,0.13)'], [6, 'rgba(50,150,255,0.35)'], [1.9, 'rgba(195,238,255,0.95)']]) {
      ctx.strokeStyle = c; ctx.lineWidth = w; ctx.globalAlpha = strength * pulse;
      for (const m of g.marks) { ctx.beginPath(); ctx.moveTo(m[0].x, m[0].y); for (let i = 1; i < m.length; i++) ctx.lineTo(m[i].x, m[i].y); ctx.stroke(); }
    }
    for (const e of g.eyes) for (const [r, c] of [[15, 'rgba(40,130,255,0.16)'], [7, 'rgba(90,190,255,0.4)'], [2.9, 'rgba(235,250,255,1)']]) { ctx.globalAlpha = eyes; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  },

  /** A shalecrab: something that has been pretending to be a rock. */
  shalecrab(ctx, x, y, a) {
    const h = 4 + (a.rise || 0) * 11, sc = Math.sin(a.stride) * a.move, hidden = (a.rise || 0) < 0.15;      // asleep, it is only a rock
    if (!hidden) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const s = Math.sin(a.stride + i * 2.1 + side) * 4 * a.move, bx = x + side * 11, by = y - h + i * 3 - 2, fx = x + side * (25 - i * 2) + s, fy = y - 2 + i * 4 - Math.max(0, s);
      drawLimb(ctx, [{ x: bx, y: by }, { x: (bx + fx) / 2 + side * 4, y: by - 8 }, { x: fx, y: fy }], 3.2, '#5e4a44', '#947a6c');
    }
    const cl = a.claw || 0;
    if (!hidden) for (const side of [-1, 1]) {
      const cx = x + side * 16 + Math.cos(a.facing) * (7 + cl * 12), cy = y - h + 3 + Math.sin(a.facing) * (5 + cl * 8);
      drawLimb(ctx, [{ x: x + side * 10, y: y - h }, { x: cx, y: cy }], 4.6, '#6a5049', '#a18171');
      ctx.fillStyle = '#19110f'; ctx.beginPath(); ctx.ellipse(cx, cy, 8, 6.4, a.facing, 0, TAU); ctx.fill(); ctx.fillStyle = '#8b5f50'; ctx.beginPath(); ctx.ellipse(cx - 0.5, cy - 0.7, 6.6, 5, a.facing, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#19110f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a.facing) * 8, cy + Math.sin(a.facing) * 8); ctx.stroke();
    }
    const s = Sprites.set.shoreRock[2]; ctx.drawImage(s.canvas, x - s.ax * 1.05, y - s.ay * 0.95 - h + 7 + sc, s.w * 1.05, s.h * 0.95);
    if (a.flash > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a.flash * 0.6; ctx.fillStyle = '#ffe9cf'; ctx.beginPath(); ctx.ellipse(x, y - h - 4, 20, 14, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (!hidden) for (const side of [-1, 1]) { ctx.fillStyle = '#0d0b0c'; ctx.beginPath(); ctx.arc(x + side * 5 + Math.cos(a.facing) * 7, y - h + 2 + Math.sin(a.facing) * 5, 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#e8c069'; ctx.beginPath(); ctx.arc(x + side * 5 + Math.cos(a.facing) * 7, y - h + 1.6 + Math.sin(a.facing) * 5, 1, 0, TAU); ctx.fill(); }
  }
};
