'use strict';
/*
 * items.js — every item in the game, as plain data.
 *
 * To add an item, add an entry here. The backpack screen will show it without
 * any other change. `icon` draws in a box from -32 to 32. `use` is optional: it
 * returns true if the item was used up.
 *
 *   kind    'material', 'food', 'medicine', 'ammo', 'story' or 'gear'
 *   weight  how much room one of them takes in the pack
 *   max     the most of them you can carry at once
 *   rarity  'common' (the default), 'uncommon' or 'rare'
 *   important: true   can never be dropped
 * Weapons, shields, armour and tools are described in equipment.js.
 */
const ITEMS = {
  relic: {
    name: 'Strange Metallic Object',
    description: 'Smaller than a palm and far too heavy. It never warms, however long you hold it. A symbol is cut into one face.',
    inspect: ["It's cold. Much colder than it should be.", 'I keep finding it already in my hand.'],
    important: true, kind: 'story', weight: 0,
    icon(c) {
      const g = c.createLinearGradient(-20, -22, 20, 22); g.addColorStop(0, '#e4eef3'); g.addColorStop(0.45, '#748792'); g.addColorStop(1, '#202b34');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -25); c.lineTo(20, -13); c.lineTo(20, 12); c.lineTo(0, 24); c.lineTo(-20, 12); c.lineTo(-20, -13); c.closePath(); c.fill();
      c.strokeStyle = '#0e161c'; c.lineWidth = 2; c.stroke(); Sigil.draw(c, 0, -0.5, 29, '#0c2233', 9); Sigil.draw(c, 0, -0.5, 29, 'rgba(110,200,255,0.55)', 3);
    }
  },
  spear: {
    name: 'Improvised Wooden Spear',
    description: 'A straight length of driftwood, sharpened and bound with red cloth. Reliable reach, honest weight.',
    inspect: ['It was lying beside the boat when I woke.', 'The cloth matches my scarf.'],
    kind: 'gear', weight: 3,
    icon(c) {
      c.save(); c.rotate(Math.PI / 4); c.lineCap = 'round';
      c.strokeStyle = '#1b1411'; c.lineWidth = 6.5; c.beginPath(); c.moveTo(0, 34); c.lineTo(0, -18); c.stroke(); c.strokeStyle = '#9b7850'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = '#b4554a'; c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -19); c.stroke();
      c.fillStyle = game.state.has('spear-hardened') ? '#54463e' : '#d9cbab'; c.strokeStyle = '#1b1411'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-5, -19); c.lineTo(0, -37); c.lineTo(5, -19); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  },
  wood: {
    name: 'Dry Wood', kind: 'material', weight: 1, max: 30,
    description: 'Dry branches. Good for fires, hafts and arrows.',
    icon(c) {
      c.lineCap = 'round';
      for (const [a, b, d, e] of [[-20, 12, 18, -8], [-18, -6, 20, 10], [-14, 18, 10, -17]]) { c.strokeStyle = '#1b1411'; c.lineWidth = 10; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); c.strokeStyle = '#8b7357'; c.lineWidth = 7; c.stroke(); c.strokeStyle = 'rgba(225,205,170,0.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(a, b - 2); c.lineTo(d, e - 2); c.stroke(); }
    }
  },
  bitterleaf: {
    name: 'Bitterleaf', kind: 'medicine', weight: 0.2, max: 12,
    description: 'Pale leaves that numb the tongue and close a wound. Restores 40 health. Press H to use one quickly.',
    inspect: ['How did I know this was safe to eat?'],
    use(g) {
      if (g.player.health >= g.player.maxHealth) { g.hud.toast('You are not hurt.'); return false; }
      g.player.heal(40); g.audio.play('heal'); g.particles.burst(g.player.x, g.player.y, 14, { speed: 24, vz: 46, life: 1.1, size: 1.6, color: '170,235,185', glow: true, z: 10 });
      return true;
    },
    icon(c) {
      for (let i = 0; i < 5; i++) { c.save(); c.translate(0, 22); c.rotate((i - 2) * 0.46); const g = c.createLinearGradient(0, 0, 0, -44); g.addColorStop(0, '#2f5248'); g.addColorStop(1, '#c6e4cc'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-11, -24, 0, -44); c.quadraticCurveTo(11, -24, 0, 0); c.fill(); c.strokeStyle = 'rgba(240,255,245,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -3); c.lineTo(0, -38); c.stroke(); c.restore(); }
    }
  },

  /* ---------- Materials ---------- */
  stone: { name: 'Shale', kind: 'material', weight: 1.2, max: 30, description: 'Splits into flat blades if you strike it along the grain.', icon(c) { Icon.lump(c, ['#3c444b', '#79848a', '#aab2b1']); } },
  fibre: { name: 'Plant Fibre', kind: 'material', weight: 0.2, max: 40, description: 'Long tough strands. Twisted together they make cord.', icon(c) { Icon.strands(c, '#94a05a', '#5d6a36'); } },
  resin: { name: 'Pine Resin', kind: 'material', weight: 0.3, max: 20, description: 'Sticky, amber-coloured, and it burns for a long time.', icon(c) { Icon.drop(c, '#ffd07a', '#a85c1c'); } },
  feather: { name: 'Feather', kind: 'material', weight: 0.05, max: 40, description: 'A long grey flight feather. Nothing you have seen here is large enough to have dropped it.', icon(c) { Icon.feather(c, '#c9cfd2', '#6e7a82'); } },
  hide: { name: 'Hide', kind: 'material', weight: 1.4, max: 16, description: 'Scraped and dried. Stiff, but it will turn a claw.', icon(c) { Icon.hide(c, '#a17a52', '#5f432b'); } },
  bone: { name: 'Bone', kind: 'material', weight: 0.6, max: 20, description: 'Clean and light. Takes a good point.', icon(c) { Icon.bone(c); } },
  plate: { name: 'Shale Plate', kind: 'material', weight: 1, max: 14, rarity: 'uncommon', description: 'The back of a shalecrab. Lighter than the rock it copies, and harder.', icon(c) { Icon.plate(c, '#7d6d66', '#3f3531'); } },
  ironstone: { name: 'Ironstone', kind: 'material', weight: 1.8, max: 20, rarity: 'uncommon', description: 'Rust-red and very heavy. The heights are full of it. It needs a pickaxe.', icon(c) { Icon.lump(c, ['#3d2a26', '#8a4a35', '#c58a62']); } },
  skyglass: { name: 'Skyglass', kind: 'material', weight: 0.6, max: 10, rarity: 'rare', description: 'It looks like a splinter of evening. It stays faintly warm, and it faces the ruins however you turn it.', icon(c) { Icon.crystal(c); } },
  oldmetal: { name: 'Keeper Metal', kind: 'material', weight: 0.8, max: 12, rarity: 'rare', description: 'The same grey metal as the object from the beach. Somebody used to have a great deal of it.', icon(c) { Icon.shard(c); } },
  hollowbark: { name: 'Hollowbark', kind: 'material', weight: 1, max: 12, rarity: 'rare', description: 'Bark that grew out of the Hollowfang. There is still a little light in the cracks.', icon(c) { Icon.bark(c); } },
  mirecap: { name: 'Mirecap', kind: 'material', weight: 0.2, max: 12, rarity: 'uncommon', description: 'A fen mushroom. The dust in the gills is poison. So is the rest of it.', icon(c) { Icon.mushroom(c, '#a9b94f', '#56602a'); } },

  /* ---------- Food and medicine ---------- */
  berries: { name: 'Redbead Berries', kind: 'food', weight: 0.1, max: 20, description: 'Sour. Restores 8 health.', use: (g) => eat(g, { health: 8 }), icon(c) { Icon.berries(c); } },
  meat: { name: 'Raw Meat', kind: 'food', weight: 0.6, max: 10, description: 'It should be cooked over a fire. Raw, it restores 6 health and may make you regret it.', use(g) { const ok = eat(g, { health: 6 }); if (ok && Math.random() < 0.4) g.player.poison(5); return ok; }, icon(c) { Icon.meat(c, '#a3423a', '#e2b7a0'); } },
  roast: { name: 'Roast Meat', kind: 'food', weight: 0.5, max: 10, description: 'Restores 34 health, and your breath comes back faster for two minutes.', use: (g) => eat(g, { health: 34, fed: 120 }), icon(c) { Icon.meat(c, '#7a4526', '#d9a569'); } },
  poultice: { name: 'Bitterleaf Poultice', kind: 'medicine', weight: 0.3, max: 6, rarity: 'uncommon', description: 'Bitterleaf pounded with resin and bound in cloth. Restores 75 health.', use: (g) => eat(g, { health: 75 }), icon(c) { Icon.jar(c, '#8fc79a'); } },
  antidote: { name: 'Fen Tonic', kind: 'medicine', weight: 0.3, max: 6, description: 'Stops poison at once, and keeps it off for a minute.', use(g) { g.player.poisonTime = 0; g.player.immune = 60; g.audio.play('heal'); g.hud.toast('Poison cannot touch you for a minute.'); return true; }, icon(c) { Icon.jar(c, '#c9c26a'); } },

  /* ---------- Arrows ---------- */
  arrow: { name: 'Wooden Arrow', kind: 'ammo', weight: 0.08, max: 40, description: 'Fire-hardened point. Most can be picked up again.', icon(c) { Icon.arrow(c, '#d9cbab'); } },
  arrowHeavy: { name: 'Heavy Arrow', kind: 'ammo', weight: 0.2, max: 20, rarity: 'uncommon', description: 'An ironstone head on a thick shaft. Slow and short-ranged. It knocks things off balance, and goes through a guard.', icon(c) { Icon.arrow(c, '#a9745a'); } },
  arrowStone: { name: 'Reinforced Arrow', kind: 'ammo', weight: 0.1, max: 30, description: 'A knapped shale head, bound with cord. Hits half as hard again.', icon(c) { Icon.arrow(c, '#8c979c'); } },
  arrowPoison: { name: 'Mirecap Arrow', kind: 'ammo', weight: 0.1, max: 20, rarity: 'uncommon', description: 'Poisons whatever it hits for eight seconds.', icon(c) { Icon.arrow(c, '#b6c65a'); } },
  arrowHollow: { name: 'Hollow Arrow', kind: 'ammo', weight: 0.1, max: 12, rarity: 'rare', description: 'Tipped with Hollowbark. Hits very hard, and knocks most things off balance.', icon(c) { Icon.arrow(c, '#8fdcff'); } },

  /* ---------- Story objects ---------- */
  photograph: { name: 'A Water-Stained Photograph', kind: 'story', weight: 0, important: true, description: 'Four people outside the survey station. Three are smiling. Someone has cut the face out of the fourth.', inspect: ['The fourth person is wearing a red scarf.', 'On the back: "Station crew, first summer." No year.'], icon(c) { Icon.photo(c); } },
  antlers: { name: 'The Pale Hart\u2019s Antlers', kind: 'story', weight: 0, important: true, description: 'White, and lighter than they look. A wooden tag is still tied to one tine. It says ILSE.', icon(c) { Icon.photo(c); } },
  eeltraps: { name: 'Nan\u2019s Eel Traps', kind: 'story', weight: 0, important: true, description: 'Three woven funnels, tied in a bundle. They smell exactly as you would expect.', icon(c) { Icon.photo(c); } },
  odakey: { name: 'Oda\u2019s Key', kind: 'story', weight: 0, important: true, description: 'Filed by hand from a ship\u2019s nail. It opens the locker in the training yard.', icon(c) { Icon.key(c); } }
};

/** Eating or drinking something. Returns false, and wastes nothing, if it would not help. */
function eat(g, { health = 0, fed = 0 }) {
  const p = g.player; if (p.health >= p.maxHealth && !fed) { g.hud.toast('You are not hurt.'); return false; }
  p.heal(health); if (fed) p.fedTime = fed; g.audio.play('heal');
  g.particles.burst(p.x, p.y, 10, { speed: 24, vz: 46, life: 1, size: 1.5, color: '170,235,185', glow: true, z: 10 }); return true;
}
