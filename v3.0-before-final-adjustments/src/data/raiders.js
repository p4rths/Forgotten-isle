'use strict';
/*
 * raiders.js (data) — the peoples who live in camps.
 *
 *   health, walk, run      speeds are in units per second
 *   sight, hearing         how far it sees in daylight; hearing 1 is normal
 *   steady                 how much `poise` damage knocks it off balance
 *   keep                   the distance it likes to fight at (ranged fighters stay back)
 *   attacks                tried in order; the first one whose distance fits is used
 *     kind 'melee'   reach, arc (how far to the side, in radians), lunge (a step forwards)
 *     kind 'charge'  a straight run. It cannot turn, so step aside
 *     kind 'slam'    hits everything within `radius`; a ring shows how far
 *     kind 'shot'    throws or spits `missile`
 *     Every attack has `wind` (the warning), then the blow, then `rest` (your chance).
 *   drops                  item id -> [chance, most]
 *   look                   how it is drawn, see src/art/raiders.js
 */
const THORN = { skin: ['#4b3d2c', '#7d6748', '#3a2d20'], coat: ['#7c8a4c', '#4d5a32', '#222a1a'], mask: ['#c2a277', '#6a4c31'], crest: ['#8c7a4a', '#b8a468'], eye: '#ffcf6a', paint: '#a23b2c' };
const MIRE = { skin: ['#4e5b3c', '#7f8c55', '#3d4630'], coat: ['#9a9558', '#66683a', '#2b2e1b'], reed: ['#8e8448', '#c2b672'], eye: '#f4f0a0', paint: '#5f7f86' };
const CRAG = { skin: ['#59585a', '#86827c', '#413f40'], coat: ['#7d7e7e', '#50555a', '#24282c'], plate: ['#a9b4b8', '#6b777e'], eye: '#ffb35c' };
const KEEP = { skin: ['#5c6966', '#93a19b', '#434d4c'], coat: ['#97a39d', '#5e6a68', '#262f31'], eye: '#aee6ff', dark: '#080b0d' };

/** Extra clothing, drawn over the body. */
const Dress = {
  leaves(ctx, rig, o) { ctx.lineCap = 'round'; for (let i = 0; i < 12; i++) { const t = i / 12 * TAU, p = rig.pt(Math.cos(t) * 5.4 * o.look.bulk, Math.sin(t) * 6.4 * o.look.bulk, o.hip + 1), q = rig.pt(Math.cos(t) * 8 * o.look.bulk, Math.sin(t) * 8 * o.look.bulk, o.hip - o.look.hem - 3); if (p.k < rig.pt(0, 0, o.hip).k - 2) continue; ctx.strokeStyle = i % 2 ? '#3b4a26' : '#73803f'; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } const a = rig.pt(o.lean + 5, -o.look.wide * 0.8, o.sh), b = rig.pt(5, o.look.wide * 0.7, o.hip + 3); ctx.strokeStyle = '#a23b2c'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); },
  hides(ctx, rig, o) { for (const s of [-1, 1]) { const p = rig.pt(o.lean, s * o.look.wide * 0.8, o.sh + 1); ctx.fillStyle = '#17100c'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 8.4, 6.6, 0, 0, TAU); ctx.fill(); ctx.fillStyle = s > 0 ? '#8d6b48' : '#6f5238'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 7, 5.2, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c9ad80'; ctx.lineWidth = 1; for (const k of [-3, 0, 3]) { ctx.beginPath(); ctx.moveTo(p.x + k, p.y - 3); ctx.lineTo(p.x + k * 1.3, p.y + 3.6); ctx.stroke(); } } if (!o.back) { const b = [-1, 0, 1].map((s) => rig.pt(6.6 * o.look.bulk, s * 5 * o.look.bulk, o.hip + 4)); ctx.strokeStyle = '#2a1c12'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(b[0].x, b[0].y); ctx.quadraticCurveTo(b[1].x, b[1].y + 2, b[2].x, b[2].y); ctx.stroke(); ctx.fillStyle = '#e2d7b8'; ctx.beginPath(); ctx.arc(b[1].x, b[1].y + 1, 3.4, 0, TAU); ctx.fill(); } },
  reeds(ctx, rig, o) { ctx.lineCap = 'round'; for (let i = 0; i < 18; i++) { const t = i / 18 * TAU, p = rig.pt(o.lean + Math.cos(t) * 4, Math.sin(t) * o.look.wide * 0.9, o.sh + 1); if (Math.sin(t) * rig.ca + Math.cos(t) * rig.sa < -0.3) continue; const q = rig.pt(Math.cos(t) * 7.4, Math.sin(t) * 9, o.hip + 3 - (i % 3) * 3); ctx.strokeStyle = o.look.reed[i % 2]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } },
  plates(ctx, rig, o) { for (let i = 0; i < 4; i++) { const u = lerp(o.sh + 3, o.hip + 2, i / 3), p = rig.pt(o.lean * (1 - i / 3) - 6.6 * o.look.bulk, 0, u), w = (9 - i * 1.1) * o.look.bulk * 0.8 * Math.max(0.5, Math.abs(rig.sa)); if (!o.back && Math.abs(rig.ca) < 0.4) continue; ctx.beginPath(); ctx.moveTo(p.x - w, p.y + 4); ctx.lineTo(p.x - w * 0.6, p.y - 6); ctx.lineTo(p.x + w * 0.5, p.y - 7); ctx.lineTo(p.x + w, p.y + 3); ctx.closePath(); ctx.strokeStyle = '#0e1012'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.fillStyle = o.look.plate[i % 2]; ctx.fill(); } },
  stone(ctx, rig, o) { const p = rig.pt(6, 0, o.hip + o.look.torso * 0.55); ctx.strokeStyle = 'rgba(8,12,14,0.55)'; ctx.lineWidth = 1.1; for (const s of [-0.5, 0.35]) { const a = rig.pt(6, s * 12, o.sh - 1), b = rig.pt(6.5, s * 9, o.hip - 4); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo((a.x + b.x) / 2 + 2, (a.y + b.y) / 2); ctx.lineTo(b.x, b.y); ctx.stroke(); } if (!o.back) Sigil.draw(ctx, p.x, p.y, 13, o.a.dim ? 'rgba(20,28,32,0.8)' : 'rgba(150,222,255,0.95)', 9, 1); }
};

const RAIDERS = {
  cutter: { name: 'Thornling', health: 36, walk: 46, run: 138, sight: 270, hearing: 1, steady: 22, radius: 12, blood: '120,40,30',
    attacks: [{ kind: 'melee', range: 46, wind: 0.48, rest: 0.6, damage: 9, reach: 48, arc: 0.8, lunge: 190 }, { kind: 'melee', range: 120, from: 80, wind: 0.62, rest: 0.95, damage: 12, reach: 46, arc: 0.7, lunge: 420 }],
    drops: { bone: [0.5, 1], fibre: [0.6, 2], feather: [0.5, 2], berries: [0.3, 3] }, look: Object.assign({ size: 0.86, bulk: 0.9, wide: 6.6, limb: 0.82, legs: 17, torso: 13, neck: 8, stoop: 7, hem: 5, arm: 16, weapon: 'knife', head: RaiderHeads.mask, dress: Dress.leaves }, THORN) },
  slinger: { name: 'Thornling slinger', health: 28, walk: 46, run: 132, sight: 320, hearing: 1, steady: 18, radius: 12, keep: 210, blood: '120,40,30',
    attacks: [{ kind: 'shot', range: 380, from: 90, wind: 0.85, rest: 1.1, damage: 8, missile: 'stone', speed: 330 }, { kind: 'melee', range: 42, wind: 0.5, rest: 0.8, damage: 6, reach: 42, arc: 0.8, lunge: 120 }],
    drops: { stone: [0.7, 3], feather: [0.6, 2], arrow: [0.6, 4] }, look: Object.assign({ size: 0.8, bulk: 0.85, wide: 6.2, limb: 0.8, legs: 17, torso: 13, neck: 8, stoop: 5, hem: 5, arm: 14, weapon: 'sling', head: RaiderHeads.mask, dress: Dress.leaves }, THORN, { mask: ['#9aa27a', '#4b5236'], paint: '#e0cfa4' }) },
  brute: { name: 'Bramble brute', health: 125, walk: 38, run: 104, sight: 250, hearing: 0.8, steady: 62, radius: 18, blood: '120,40,30',
    attacks: [{ kind: 'slam', range: 72, wind: 0.95, rest: 1.15, damage: 19, radius: 84, every: 6 }, { kind: 'melee', range: 66, wind: 0.72, rest: 0.95, damage: 17, reach: 68, arc: 1, lunge: 150 }],
    drops: { hide: [0.9, 2], bone: [0.8, 2], resin: [0.5, 2], meat: [0.5, 1] }, look: Object.assign({ size: 1.22, bulk: 1.35, wide: 11, limb: 1.15, legs: 17, torso: 17, neck: 8, stoop: 9, hem: 8, arm: 18, weapon: 'club', horn: 0.8, head: RaiderHeads.skull, dress: Dress.hides }, THORN, { coat: ['#8b6b4a', '#5c452f', '#291e16'], eye: '#ff9d4a', paint: null }) },
  grudge: { name: 'Grudge, who keeps count', health: 320, walk: 40, run: 122, sight: 280, hearing: 1, steady: 90, radius: 21, leader: true, blood: '120,40,30',
    attacks: [{ kind: 'slam', range: 92, wind: 0.9, rest: 1.1, damage: 24, radius: 108, every: 7 }, { kind: 'charge', range: 340, from: 150, wind: 0.8, rest: 1.3, damage: 22, speed: 440, time: 0.75, every: 6 }, { kind: 'melee', range: 78, wind: 0.64, rest: 0.75, damage: 20, reach: 80, arc: 1.2, lunge: 200, chain: 2 }],
    drops: { hide: [1, 3], bone: [1, 3], oldmetal: [1, 2] }, look: Object.assign({ size: 1.48, bulk: 1.45, wide: 12, limb: 1.15, legs: 17, torso: 18, neck: 8, stoop: 8, hem: 9, arm: 19, weapon: 'maul', horn: 1.35, head: RaiderHeads.skull, dress: Dress.hides }, THORN, { coat: ['#9a4a36', '#64302a', '#2a1714'], eye: '#ff6a3a', paint: '#a23b2c' }) },
  mire: { name: 'Mirefolk', health: 48, walk: 42, run: 124, sight: 240, hearing: 1.35, steady: 26, radius: 13, wades: true, blood: '70,90,40',
    attacks: [{ kind: 'melee', range: 70, wind: 0.55, rest: 0.65, damage: 11, reach: 74, arc: 0.42, lunge: 210 }, { kind: 'melee', range: 170, from: 120, wind: 0.7, rest: 1.1, damage: 14, reach: 58, arc: 0.6, lunge: 560 }],
    drops: { fibre: [0.9, 3], mirecap: [0.5, 1], meat: [0.3, 1], bone: [0.4, 1] }, look: Object.assign({ size: 0.98, bulk: 1.05, wide: 7.6, limb: 0.9, legs: 15, torso: 14, neck: 7, stoop: 8, hem: 6, arm: 17, weapon: 'spear', head: RaiderHeads.hood, dress: Dress.reeds }, MIRE) },
  piper: { name: 'Mirefolk piper', health: 34, walk: 42, run: 118, sight: 310, hearing: 1.35, steady: 20, radius: 12, keep: 190, wades: true, blood: '70,90,40',
    attacks: [{ kind: 'shot', range: 330, from: 70, wind: 0.8, rest: 1.2, damage: 5, missile: 'dart', speed: 400, poison: 5 }, { kind: 'melee', range: 42, wind: 0.5, rest: 0.8, damage: 6, reach: 44, arc: 0.8, lunge: 60 }],
    drops: { mirecap: [0.9, 2], arrowPoison: [0.7, 3], antidote: [0.25, 1] }, look: Object.assign({ size: 0.88, bulk: 0.95, wide: 7, limb: 0.85, legs: 15, torso: 13, neck: 7, stoop: 6, hem: 6, arm: 12, weapon: 'pipe', pipe: true, head: RaiderHeads.hood, dress: Dress.reeds }, MIRE, { paint: '#b8c45a' }) },
  crag: { name: 'Cragback', health: 135, walk: 36, run: 112, sight: 240, hearing: 0.85, steady: 70, radius: 18, shell: true, blood: '140,134,124',
    attacks: [{ kind: 'charge', range: 330, from: 120, wind: 0.85, rest: 1.35, damage: 18, speed: 430, time: 0.8, every: 4 }, { kind: 'melee', range: 58, wind: 0.6, rest: 0.8, damage: 14, reach: 60, arc: 1.1, lunge: 160 }],
    drops: { ironstone: [0.8, 2], hide: [0.6, 1], stone: [0.9, 3] }, look: Object.assign({ size: 1.18, bulk: 1.5, wide: 12, limb: 1.2, legs: 14, torso: 15, neck: 4, stoop: 12, hem: 6, arm: 18, weapon: 'none', head: RaiderHeads.slab, dress: Dress.plates }, CRAG) },
  warden: { name: 'Warden', health: 150, walk: 34, run: 92, sight: 260, hearing: 0.9, steady: 80, radius: 17, stone: true, blood: '150,215,245',
    attacks: [{ kind: 'slam', range: 88, wind: 1, rest: 1.2, damage: 20, radius: 100, every: 8 }, { kind: 'melee', range: 88, wind: 0.75, rest: 0.95, damage: 19, reach: 92, arc: 1.25, lunge: 110 }],
    drops: { oldmetal: [0.7, 1], stone: [1, 3], skyglass: [0.12, 1] }, look: Object.assign({ size: 1.28, bulk: 1.2, wide: 10, limb: 1.05, legs: 22, torso: 18, neck: 11, stoop: 0, hem: 14, arm: 18, weapon: 'halberd', head: RaiderHeads.hollow, dress: Dress.stone }, KEEP) }
};
