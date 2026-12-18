'use strict';
/*
 * regions.js — the geography of the island: where places are, which trails join
 * them, and what each region is called. Move a place here and the terrain,
 * trees and trails rearrange themselves around it.
 *
 * x grows to the right (east), y grows downwards (south).
 */
const ISLAND = {
  width: 7200, height: 6000,
  centre: { x: 3600, y: 3050 }, radius: { x: 2950, y: 2450 },

  places: {
    camp:      { x: 2350, y: 3560, rx: 230, ry: 190 },
    clearing:  { x: 3700, y: 2380, rx: 400, ry: 320 },
    pass:      { x: 3700, y: 1720, rx: 84,  ry: 250 },
    ruins:     { x: 3500, y: 1150, rx: 780, ry: 340 },
    gate:      { x: 3500, y: 792,  rx: 150, ry: 60 },
    circle:    { x: 4900, y: 3330, rx: 200, ry: 160 },
    cairns:    { x: 1400, y: 3050, rx: 170, ry: 130 },
    grove:     { x: 5600, y: 2560, rx: 190, ry: 150 },
    pond:      { x: 4250, y: 3720, rx: 230, ry: 150 }
  },

  /** Each trail: how clearly it is worn (0..1) and the points it passes through. */
  trails: [
    { worn: 1.0,  points: [[3300, 5060], [3270, 4760], [3140, 4480], [2900, 4240], [2720, 4010], [2520, 3830], [2370, 3620]] },
    { worn: 0.9,  points: [[2370, 3560], [2610, 3380], [2900, 3240], [3190, 3090], [3330, 2880], [3480, 2680], [3700, 2420]] },
    { worn: 0.8,  points: [[3700, 2380], [3710, 2050], [3700, 1720], [3660, 1460], [3540, 1250], [3500, 1000], [3500, 800]] },
    { worn: 0.55, points: [[3300, 4960], [3700, 4900], [4250, 4820], [4800, 4700], [5230, 4520]] },
    { worn: 0.42, points: [[5230, 4480], [5200, 4050], [5050, 3680], [4900, 3340], [4500, 3060], [4060, 2740], [3800, 2500]] },
    { worn: 0.34, points: [[2330, 3560], [2000, 3480], [1700, 3260], [1410, 3060]] },
    { worn: 0.26, points: [[4900, 3300], [5200, 3040], [5420, 2780], [5600, 2570]] },
    { worn: 0.4,  points: [[2900, 4240], [3400, 4080], [3900, 3960], [4200, 3900]] }
  ]
};

/** First match wins, so small places are listed before the big regions around them. */
const REGIONS = [
  { id: 'chamber',   name: 'Beneath the Ruins',       map: 'chamber', test: () => true },
  { id: 'ruins',     name: 'The Ancient Ruins',       test: (x, y) => y < 1610 },
  { id: 'clearing',  name: 'The Hollowfang Clearing', test: (x, y) => inPlace('clearing', x, y, 1.0) },
  { id: 'camp',      name: 'The Abandoned Campsite',  test: (x, y) => inPlace('camp', x, y, 1.15) },
  { id: 'driftwood', name: 'The Driftwood Coast',     test: (x, y, map) => x > 4250 && y > 3900 && map.land.sample(x, y) < 430 },
  { id: 'shore',     name: 'The Shore',               test: (x, y, map) => y > 4300 && map.land.sample(x, y) < 400 },
  { id: 'forest',    name: 'The Forgotten Forest',    test: () => true }
];

function inPlace(id, x, y, scale = 1) {
  const p = ISLAND.places[id];
  const dx = (x - p.x) / (p.rx * scale), dy = (y - p.y) / (p.ry * scale);
  return dx * dx + dy * dy < 1;
}

function regionAt(map, x, y) {
  for (const r of REGIONS) {
    if ((r.map || 'island') === map.id && r.test(x, y, map)) return r;
  }
  return REGIONS[REGIONS.length - 1];
}
