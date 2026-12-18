'use strict';
/*
 * preparation.js — getting ready for the Hollowfang, if you want to.
 *
 * Three caches left in the forest by the old survey crew, between the camp and the
 * clearing. None of them is needed: a careful player can win with the starting spear.
 * They make the fight fairer for everyone else:
 *   the crate          Hide Armour, two poultices, resin and fibre for mending
 *   the hunting blind  arrows, heavy arrows (they knock it off balance), bitterleaf
 *   the split rock     the Survey Spear: a little stronger than a shale spear, and it staggers
 * A list nailed to the camp shelter says roughly where they are. Nothing points at them:
 * a strip of red cloth (the same red as your scarf) hangs at each one.
 * Each cache is one story flag, so saves need nothing new.
 */
const CACHES = [
  { id: 'crate', at: [2700, 2950], label: 'Open the crate', sprite: () => Wilds.set.crate, gives: { armourHide: 1, poultice: 2, resin: 2, fibre: 3 },
    lines: ['A crate under the leaning pine, wrapped in oilcloth that has kept the rain out for a long time.', 'Stencilled on the lid: ISLAND SURVEY. FOUR BERTHS.', 'Inside: a hide coat, folded with care, two jars of medicine, resin and cord. The coat fits me.'] },
  { id: 'blind', at: [3150, 3380], label: 'Search the hunting blind', sprite: () => null, draw: (ctx, x, y) => Preparation.blind(ctx, x, y), gives: { arrow: 14, arrowHeavy: 4, bitterleaf: 3 },
    lines: ['A hunting blind: woven branches, a seat, a slit to watch through. It looks towards the clearing.', 'A quiver hangs inside. Plain arrows, and four heavy ones with ironstone heads.', 'Someone carved a note into the seat: AIM FOR IT WHEN IT CROUCHES.'] },
  { id: 'spear', at: [3560, 2900], label: 'Pull out the spear', sprite: () => null, draw: (ctx, x, y) => Preparation.spear(ctx, x, y), gives: { spearSurvey: 1 },
    lines: ['A spear, driven into the ground beside a split rock, with a strip of red cloth tied below the head.', 'Four names were burned into the shaft. Tobias. Maren. Hesper. The fourth has been scratched away with a knife.', 'It comes out of the ground easily, as if it had been waiting for someone to ask.'] }
];

const Preparation = {
  setup(g, map, look) {
    const I = g.interactions, P = map.places, has = (f) => g.state.has(f);
    if (!map.cachesBuilt) {
      map.cachesBuilt = true;
      for (const c of CACHES) {
        const [x, y] = c.at; CampBuilder.clear(map, { x, y, r: 110 });
        if (c.draw) map.addProp(null, x, y, { draw: (ctx) => c.draw(ctx, x, y), visible: c.id === 'spear' ? () => !game.state.has('cache-spear') : undefined }); else map.addProp(c.sprite(), x, y);
        if (c.id !== 'spear') map.addProp(null, x + 30, y - 2, { draw: (ctx) => Preparation.cloth(ctx, x + 30, y - 2) });
      }
    }
    // The list on the camp shelter: where to look.
    I.add({ id: 'cachelist', label: 'Read the list on the post', x: P.shelter.x + 70, y: P.shelter.y + 30, reach: 46, fresh: () => !has('read-caches'), run: async () => { const first = !has('read-caches'); if (first) g.audio.play('discover'); await g.story.readDocument(g, 'caches', !first); g.state.set('read-caches'); } });
    for (const c of CACHES) {
      const [x, y] = c.at;
      I.add({ id: 'cache-' + c.id, label: c.label, x, y: y + 8, reach: 56, when: () => !has('cache-' + c.id), fresh: () => true, run: async () => {
        g.audio.play('discover'); await g.dialogue.say(c.lines);
        for (const id in c.gives) g.story.give(g, id, c.gives[id]);
        const gear = Object.keys(c.gives).find((id) => EQUIPMENT[id]); if (gear && !g.inventory.isWorn(g.inventory.gear.find((q) => q.id === gear) || { id: gear, uid: -1 })) g.hud.hint(`${ITEMS[gear].name}: open the backpack (I) to equip it.`, 6);
        g.state.set('cache-' + c.id); g.autosave();
        if (CACHES.every((k) => has('cache-' + k.id))) g.hud.whisper('All three. Whoever left these wanted someone to come back ready.');
      } });
    }
  },
  /** Woven branches round a low seat, open on the side that faces the clearing. */
  blind(ctx, x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 34, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#4a3a26'; ctx.fillRect(x - 10, y - 12, 20, 8);
    for (let i = 0; i < 13; i++) { const a = Math.PI * 0.15 + i / 12 * Math.PI * 1.25, px = x + Math.cos(a) * 30, py = y + Math.sin(a) * 10; ctx.strokeStyle = i % 2 ? '#6b5233' : '#57432a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(a) * 3, py - 30 - (i % 3) * 4); ctx.stroke(); }
    ctx.strokeStyle = '#7d6440'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 18, 31, 10, 0, Math.PI * 0.15, Math.PI * 1.4); ctx.stroke();
  },
  /** A spear standing in the ground beside a split rock. */
  spear(ctx, x, y) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(x - 18, y + 2, 30, 10, 0, 0, TAU); ctx.fill();
    for (const [dx, w, h, c] of [[-34, 24, 26, '#6d7275'], [-12, 20, 32, '#5d6265']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x + dx - w / 2, y); ctx.lineTo(x + dx - w / 2 + 3, y - h); ctx.lineTo(x + dx + w / 2 - 2, y - h + 5); ctx.lineTo(x + dx + w / 2, y); ctx.fill(); }
    ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(x + 12, y - 62); ctx.stroke();
    ctx.fillStyle = '#9aa3a8'; ctx.beginPath(); ctx.moveTo(x + 12, y - 76); ctx.lineTo(x + 16, y - 62); ctx.lineTo(x + 8, y - 62); ctx.fill();
    Preparation.cloth(ctx, x + 11, y - 36);
  },
  /** A strip of red cloth tied low on a branch, moving a little in the wind. */
  cloth(ctx, x, y) {
    const t = game.time, s = Math.sin(t * 2.1 + x) * 3;
    ctx.strokeStyle = '#5a3f2a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 14); ctx.lineTo(x, y - 26); ctx.stroke();
    ctx.fillStyle = '#b8392b'; ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.quadraticCurveTo(x + 8, y - 22 + s * 0.3, x + 16 + s, y - 18); ctx.lineTo(x + 14 + s, y - 14); ctx.quadraticCurveTo(x + 6, y - 17, x, y - 18); ctx.fill();
  }
};
