'use strict';
/*
 * equipment.js — everything you can wield, wear or work with, as plain data.
 *
 * slot        'weapon', 'bow', 'shield', 'armour' or 'tool'. One of each can be worn;
 *             tools only need to be in the pack.
 * durability  how much use it takes before it breaks. A broken thing is not lost: it
 *             is much weaker until it is mended.
 * repair      what a full repair costs. Half-worn gear costs half as much (rounded up).
 *
 * Weapons:  style 'thrust' hits along a line, 'slash' sweeps an arc.
 *           damage, reach, width (how forgiving the hit is), time (seconds per swing),
 *           knock (push), poise (how quickly it unbalances enemies).
 * Shields:  block = share of the damage stopped, cost = stamina per point of damage.
 * Armour:   protect = share of the damage taken off, after anything a shield stops.
 */
const EQUIPMENT = {
  /* ---------- Weapons ---------- */
  spear: { slot: 'weapon', style: 'thrust', damage: 13, reach: 64, width: 13, time: 0.46, knock: 60, poise: 1, durability: 110, repair: { wood: 2 }, look: 'spear', tip: '#d4c6a6' },
  spearStone: { name: 'Shale Spear', description: 'A long blade of shale, bound with cord and set in resin. The reach of the old one, with a real edge.', slot: 'weapon', style: 'thrust', damage: 20, reach: 68, width: 13, time: 0.46, knock: 70, poise: 1.1, weight: 3, durability: 150, repair: { stone: 2, fibre: 1 }, look: 'spear', tip: '#8c979c' },
  spearSurvey: { name: 'Survey Spear', description: 'A surveyor’s pole cut short and given an iron head. Four names were burned into the shaft. One has been scratched out. It hits hard enough to rock something heavy back on its heels.', slot: 'weapon', style: 'thrust', damage: 21, reach: 70, width: 13, time: 0.46, knock: 85, poise: 1.6, weight: 3, durability: 200, rarity: 'uncommon', repair: { wood: 1, fibre: 1 }, look: 'spear', tip: '#9aa3a8' },
  spearIron: { name: 'Reinforced Spear', description: 'Ironstone head, bone collar, hide grip. It was made to stop something running at you.', slot: 'weapon', style: 'thrust', damage: 27, reach: 70, width: 14, time: 0.48, knock: 95, poise: 1.4, weight: 4, durability: 240, rarity: 'uncommon', repair: { ironstone: 1, wood: 1 }, look: 'spear', tip: '#a9745a' },
  knife: { name: 'Hunting Knife', description: 'Quick, close and quiet. Also takes twice the hide from an animal, just by being carried.', slot: 'weapon', style: 'slash', damage: 11, reach: 38, width: 13, time: 0.27, knock: 25, poise: 0.6, weight: 1, durability: 130, repair: { stone: 1 }, look: 'knife', tip: '#a7b0b2' },
  blade: { name: 'Shale Blade', description: 'Flat shale teeth set along a wooden core. Sweeps wide enough to hit two things at once.', slot: 'weapon', style: 'slash', damage: 21, reach: 52, width: 13, time: 0.44, knock: 70, poise: 1.1, weight: 3, durability: 130, repair: { stone: 2 }, look: 'blade', tip: '#7f8a90' },
  axe: { name: 'Shale Axe', description: 'Fells logs, and most arguments. Slow, and heavy enough to knock things off balance.', slot: 'weapon', style: 'slash', damage: 25, reach: 46, width: 14, time: 0.62, knock: 120, poise: 1.8, weight: 3, durability: 170, tool: 'axe', repair: { stone: 2, wood: 1 }, look: 'axe', tip: '#8c979c' },
  keeperBlade: { name: 'Keeper Blade', description: 'Keeper metal, ground to an edge that will not dull. It hums when the symbol is near.', slot: 'weapon', style: 'slash', damage: 36, reach: 58, width: 14, time: 0.42, knock: 90, poise: 1.5, weight: 3, durability: 420, rarity: 'rare', repair: { oldmetal: 1, skyglass: 1 }, look: 'blade', tip: '#a9e4ff', glow: true },
  spearMire: { name: 'Barbed Fen Spear', description: 'Mirefolk work: a long thin shaft and a barbed head kept in mirecap. Anything it touches is poisoned for a few seconds.', slot: 'weapon', style: 'thrust', damage: 19, reach: 76, width: 12, time: 0.5, knock: 55, poise: 1, poison: 4, weight: 3, durability: 140, rarity: 'uncommon', repair: { wood: 2, mirecap: 1 }, look: 'spear', tip: '#b6c65a' },
  maul: { name: 'Grudge\u2019s Maul', description: 'A slab of stone on the stump of a handle. Slow enough to be a promise. Whatever it hits stays hit.', slot: 'weapon', style: 'slash', damage: 42, reach: 54, width: 16, time: 0.82, knock: 190, poise: 2.8, weight: 7, durability: 220, rarity: 'rare', repair: { wood: 2, ironstone: 2 }, look: 'axe', tip: '#6f6a64' },

  /* ---------- Bows ---------- */
  bowRough: { name: 'Handmade Bow', description: 'A green branch and a twist of fibre. Whoever made it was in a hurry, or had made a hundred. Weak beyond a few dozen paces.', slot: 'bow', damage: 16, draw: 0.8, speed: 540, range: 300, weight: 1.5, durability: 80, repair: { wood: 1, fibre: 1 }, look: '#8f7650' },
  bow: { name: 'Ash Bow', description: 'Plain, honest work. Hold to draw; a full draw hits twice as hard as a snapped one.', slot: 'bow', damage: 24, draw: 0.75, speed: 620, range: 380, weight: 2, durability: 120, repair: { wood: 1, fibre: 2 }, look: '#8b6c48' },
  bowHorn: { name: 'Bone-Backed Bow', description: 'Layers of bone and hide glue. Harder to draw, and it throws an arrow flat across a clearing.', slot: 'bow', damage: 36, draw: 0.85, speed: 780, range: 520, weight: 2.5, durability: 220, rarity: 'uncommon', repair: { bone: 2, fibre: 2 }, look: '#cfc2a0' },
  bowThorn: { name: 'Thorn Recurve', description: 'Bent the wrong way and bound with gut. It throws an arrow further than anything you could make yourself.', slot: 'bow', damage: 30, draw: 0.8, speed: 720, range: 460, weight: 2, durability: 160, rarity: 'uncommon', repair: { wood: 1, fibre: 2, bone: 1 }, look: '#5b4a32' },

  /* ---------- Shields ---------- */
  shieldWood: { name: 'Lashed Buckler', description: 'Planks and cord. Catches a bite, but your arm will feel it.', slot: 'shield', block: 0.65, cost: 1.15, weight: 3, durability: 70, repair: { wood: 2, fibre: 1 }, look: ['#7a6248', '#3e3024'] },
  shieldHide: { name: 'Hide Shield', description: 'Stretched hide over a bent frame. Light, so a well-timed block is easier.', slot: 'shield', block: 0.78, cost: 0.9, weight: 2.5, durability: 120, perfect: 0.06, repair: { hide: 1, fibre: 2 }, look: ['#94704a', '#4d3826'] },
  shieldPlate: { name: 'Shale-Plate Shield', description: 'Crab plate riveted to a wooden board. Very little gets past it. Whatever bites it is pushed back.', slot: 'shield', block: 0.92, cost: 0.75, weight: 5, durability: 230, rarity: 'uncommon', pushback: true, repair: { plate: 1, ironstone: 1 }, look: ['#7f716b', '#37302d'] },
  shieldWarden: { name: 'Warden\u2019s Shield', description: 'A door of the grey stone the wardens are made of. Almost nothing gets through, and it never feels as heavy as it should.', slot: 'shield', block: 0.94, cost: 0.7, perfect: 0.04, weight: 4, durability: 300, rarity: 'rare', pushback: true, repair: { stone: 3, oldmetal: 1 }, look: ['#8a9693', '#3e4747'] },

  /* ---------- Armour ---------- */
  armourBranch: { name: 'Branch Armour', description: 'Split branches laced over the coat. It creaks.', slot: 'armour', tier: 1, protect: 0.12, weight: 4, durability: 60, repair: { wood: 2, fibre: 2 } },
  armourHide: { name: 'Hide Armour', description: 'Layers of hide with a bone collar. Quiet, and it lets you move.', slot: 'armour', tier: 2, protect: 0.24, weight: 5, durability: 120, rarity: 'uncommon', repair: { hide: 2, fibre: 2 } },
  armourPlate: { name: 'Shale-Plate Armour', description: 'Hide, crab plate and ironstone rivets.', slot: 'armour', tier: 3, protect: 0.36, weight: 8, durability: 210, rarity: 'uncommon', repair: { plate: 2, ironstone: 1 } },
  armourHollow: { name: 'Hollowbark Mantle', description: 'Bark from the Hollowfang, joined with keeper metal. When something hits you, the light in it hits back.', slot: 'armour', tier: 4, protect: 0.45, weight: 5, durability: 320, rarity: 'rare', thorns: 9, repair: { hollowbark: 1, oldmetal: 1 } },
  armourCloak: { name: 'Thornling Cloak', description: 'Leaves stitched onto hide, the way the thornlings wear them. Camp creatures take longer to notice you.', slot: 'armour', tier: 2, protect: 0.16, quiet: true, weight: 3, durability: 110, rarity: 'uncommon', repair: { hide: 1, fibre: 3 } },

  /* ---------- Tools ---------- */
  pickaxe: { name: 'Shale Pickaxe', description: 'Breaks ore, and the rockfall on the way to the heights. Carry it and press E on a vein.', slot: 'tool', tool: 'pickaxe', weight: 3, durability: 90, repair: { stone: 2, wood: 1 }, look: 'pickaxe', tip: '#8c979c' },
  // Unique rewards from the island's people (added with the story overhaul).
  bowPike: { name: 'Longshot', description: 'Pike\u2019s second-best bow. Yew, horn nocks, and a draw like an argument. It throws an arrow further than anything else on the island.', slot: 'bow', damage: 34, draw: 0.9, speed: 820, range: 600, weight: 2.5, durability: 260, rarity: 'rare', repair: { wood: 1, fibre: 2, bone: 1 }, look: '#4a3626' },
  shieldOda: { name: 'Oda\u2019s Buckler', description: 'The buckler from the yard, broken on purpose and mended properly. Light, and very forgiving of a late block.', slot: 'shield', block: 0.86, cost: 0.8, perfect: 0.12, weight: 2.5, durability: 260, rarity: 'rare', repair: { wood: 2, ironstone: 1 }, look: ['#9a7a52', '#4a3624'] },
  lanternHarrow: { name: 'Harrow Lantern', description: 'The twelfth lantern, which never reached its hook. Press T to light it. It burns for a very long time on a little resin.', slot: 'tool', tool: 'torch', weight: 1, durability: 4800, rarity: 'rare', repair: { resin: 1 }, look: 'torch' },
  torch: { name: 'Torch', description: 'Press T to light it or put it out. Burns for eight minutes, then needs new resin.', slot: 'tool', tool: 'torch', weight: 1, durability: 480, repair: { resin: 1 }, look: 'torch' }
};

// Every piece of equipment is also an item, so it can sit in the backpack.
for (const id in EQUIPMENT) {
  const e = EQUIPMENT[id];
  if (ITEMS[id]) continue;
  ITEMS[id] = { name: e.name, description: e.description, kind: 'gear', weight: e.weight, rarity: e.rarity, icon: (c) => Icon.gear(c, e) };
}

/** What each kind of arrow does to the bow's damage. */
const ARROWS = {
  arrow:       { damage: 1, colour: '#d9cbab' },
  arrowStone:  { damage: 1.5, colour: '#8c979c' },
  arrowHeavy:  { damage: 1.9, colour: '#a9745a', poise: 34, slow: 0.78, pierce: true },
  arrowPoison: { damage: 0.9, colour: '#b6c65a', poison: 8 },
  arrowHollow: { damage: 2.1, colour: '#8fdcff', poise: 70, glow: true }
};

/*
 * RECIPES — what can be made, and from what.
 * `at`: where. 'hand' anywhere, 'fire' beside a lit campfire, 'bench' at a workbench.
 * `n`: how many you get. `known`: a story flag you need first (you must have learned it).
 */
const RECIPES = [
  { makes: 'spearStone', needs: { wood: 2, stone: 3, fibre: 2 }, at: 'hand' },
  { makes: 'knife', needs: { stone: 2, wood: 1, fibre: 1 }, at: 'hand' },
  { makes: 'axe', needs: { wood: 2, stone: 3, fibre: 2 }, at: 'hand' },
  { makes: 'pickaxe', needs: { wood: 3, stone: 4, fibre: 2 }, at: 'bench' },
  { makes: 'blade', needs: { wood: 2, stone: 5, resin: 1 }, at: 'bench' },
  { makes: 'spearIron', needs: { wood: 2, ironstone: 3, hide: 1, bone: 1 }, at: 'bench' },
  { makes: 'keeperBlade', needs: { oldmetal: 5, skyglass: 2, hide: 1 }, at: 'bench', known: 'learned-keepers' },
  { makes: 'bow', needs: { wood: 3, fibre: 4 }, at: 'bench' },
  { makes: 'bowHorn', needs: { wood: 2, bone: 4, hide: 1, fibre: 3 }, at: 'bench' },
  { makes: 'arrow', n: 6, needs: { wood: 1, feather: 1 }, at: 'hand' },
  { makes: 'arrowStone', n: 6, needs: { wood: 1, feather: 1, stone: 1 }, at: 'hand' },
  { makes: 'arrowHeavy', n: 4, needs: { wood: 2, feather: 1, ironstone: 1 }, at: 'bench' },
  { makes: 'arrowPoison', n: 5, needs: { wood: 1, feather: 1, mirecap: 1 }, at: 'hand' },
  { makes: 'arrowHollow', n: 4, needs: { wood: 1, feather: 1, hollowbark: 1 }, at: 'bench' },
  { makes: 'shieldWood', needs: { wood: 4, fibre: 2 }, at: 'hand' },
  { makes: 'shieldHide', needs: { wood: 2, hide: 2, fibre: 3 }, at: 'bench' },
  { makes: 'shieldPlate', needs: { wood: 2, plate: 3, ironstone: 2 }, at: 'bench' },
  { makes: 'armourBranch', needs: { wood: 5, fibre: 5 }, at: 'hand' },
  { makes: 'armourHide', needs: { hide: 5, fibre: 4, bone: 2 }, at: 'bench' },
  { makes: 'armourPlate', needs: { hide: 3, plate: 5, ironstone: 3 }, at: 'bench' },
  { makes: 'armourHollow', needs: { hollowbark: 5, oldmetal: 3, hide: 3 }, at: 'bench', known: 'learned-keepers' },
  { makes: 'torch', needs: { wood: 1, resin: 1, fibre: 1 }, at: 'hand' },
  { makes: 'roast', needs: { meat: 1 }, at: 'fire' },
  { makes: 'poultice', needs: { bitterleaf: 2, resin: 1 }, at: 'fire' },
  { makes: 'antidote', needs: { bitterleaf: 1, berries: 3 }, at: 'fire' },
  { makes: 'pack2', needs: { hide: 3, fibre: 4 }, at: 'bench' },
  { makes: 'pack3', needs: { hide: 3, ironstone: 2, resin: 2 }, at: 'bench', after: 'pack2' }
];

/** The backpack itself. Level 0 is only your coat pockets. */
const PACKS = [
  { name: 'Coat pockets', room: 12 },
  { name: 'Canvas backpack', room: 32 },
  { name: 'Wide hide backpack', room: 48, makes: 'pack2', description: 'New sides and a deeper base. Room for 48.' },
  { name: 'Strapped backpack', room: 64, makes: 'pack3', description: 'Riveted straps, and a lined pouch: rare materials weigh nothing. Room for 64.', freeRare: true }
];
