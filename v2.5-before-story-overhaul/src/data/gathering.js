'use strict';
/*
 * gathering.js (data) — things growing or lying on the island that you can collect.
 *
 *   gives    item id -> [fewest, most]
 *   tool     the tool you must be carrying ('axe' or 'pickaxe')
 *   regrow   seconds of play before it comes back. Leave it out for "never".
 *   seconds  how long collecting takes
 */
const NODES = {
  stone:   { label: 'Gather shale',       sprite: () => Wilds.set.stone, gives: { stone: [2, 3] }, regrow: 900, seconds: 0.5, sound: 'click2' },
  fibre:   { label: 'Cut fibre',          sprite: () => Wilds.set.fibre, gives: { fibre: [2, 4] }, regrow: 600, seconds: 0.5, sway: 0.07, sound: 'rustle' },
  reeds:   { label: 'Cut reeds',          sprite: () => Wilds.set.reeds[0], gives: { fibre: [3, 5] }, regrow: 600, seconds: 0.6, sway: 0.05, sound: 'rustle' },
  berries: { label: 'Pick berries',       sprite: () => Sprites.set.bush[3], gives: { berries: [2, 4] }, regrow: 700, seconds: 0.5, sway: 0.03, keep: true, sound: 'rustle' },
  branch:  { label: 'Gather wood',        sprite: () => Sprites.set.driftwood[0], gives: { wood: [1, 2] }, regrow: 800, seconds: 0.4, sound: 'branch' },
  feather: { label: 'Take the feather',   sprite: () => Wilds.set.feather, gives: { feather: [1, 2] }, regrow: 900, seconds: 0.2, sound: 'page' },
  resin:   { label: 'Scrape resin',       sprite: () => Wilds.set.resin, gives: { resin: [1, 2] }, regrow: 1100, seconds: 0.7, keep: true, solid: 12, sound: 'click2' },
  log:     { label: 'Chop the log',       sprite: () => Sprites.set.log[2], gives: { wood: [4, 6] }, tool: 'axe', regrow: 1800, seconds: 1.4, solid: 12, sound: 'chop' },
  ore:     { label: 'Break the ironstone', sprite: () => Wilds.set.ore, gives: { ironstone: [2, 3], stone: [1, 2] }, tool: 'pickaxe', regrow: 2400, seconds: 1.6, solid: 24, sound: 'mine' },
  skyglass: { label: 'Cut the skyglass',  sprite: () => Wilds.set.skyglass, gives: { skyglass: [1, 1] }, tool: 'pickaxe', seconds: 1.8, solid: 13, sound: 'mine', light: '120,130,255' },
  scrap:   { label: 'Take the old metal', sprite: () => Wilds.set.scrap, gives: { oldmetal: [1, 1] }, seconds: 0.6, sound: 'click2' },
  mirecap: { label: 'Pick the mirecap',   sprite: () => Wilds.set.mirecap, gives: { mirecap: [1, 2] }, regrow: 1000, seconds: 0.6, bursts: true, sound: 'rustle' }
};
