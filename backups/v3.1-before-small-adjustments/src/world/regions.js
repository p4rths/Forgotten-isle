'use strict';
/*
 * regions.js — the geography of the island: where places are, which trails join
 * them, and what each region is called. Move a place here and the terrain,
 * trees and trails rearrange themselves around it.
 *
 * x grows to the right (east), y grows downwards (south).
 */
const ISLAND = {
  width: 9400, height: 6000,
  centre: { x: 3600, y: 3050 }, radius: { x: 2950, y: 2450 },

  /** More land joined on to the first ellipse: the causeway, the heights and the fen. */
  extraLand: [{ x: 5900, y: 1230, rx: 800, ry: 440 }, { x: 7500, y: 1650, rx: 1500, ry: 1020 }, { x: 7650, y: 3700, rx: 1550, ry: 1250 }, { x: 7000, y: 2560, rx: 820, ry: 640 }],

  /** Walls of rock, as lines. `gaps` are the only ways through. */
  ridges: [
    { points: [[5480, 1700], [6080, 1930], [6480, 2430], [7000, 2620], [7700, 2600], [8400, 2700], [9350, 2600]], gaps: [{ x: 7000, y: 2620, r: 92 }] },
    { points: [[5350, 560], [5350, 1760]], gaps: [{ x: 5350, y: 1190, r: 150 }] },
    { points: [[8020, 5000], [8120, 4560], [8400, 4240], [8800, 4120], [9360, 4100]], gaps: [] }
  ],
  /** The stream, from the foot of the falls to the western sea. */
  stream: [[2480, 1893], [2440, 2040], [2240, 2330], [2080, 2560], [1780, 2660], [1420, 2600], [1060, 2640], [700, 2700]],

  places: {
    camp:      { x: 2350, y: 3560, rx: 230, ry: 190 },
    clearing:  { x: 3700, y: 2380, rx: 400, ry: 320 },
    pass:      { x: 3700, y: 1720, rx: 84,  ry: 250 },
    ruins:     { x: 3500, y: 1150, rx: 780, ry: 340 },
    gate:      { x: 3500, y: 792,  rx: 150, ry: 60 },
    circle:    { x: 4900, y: 3330, rx: 200, ry: 160 },
    cairns:    { x: 1400, y: 3050, rx: 170, ry: 130 },
    grove:     { x: 5600, y: 2560, rx: 190, ry: 150 },
    pond:      { x: 4250, y: 3720, rx: 230, ry: 150 },
    // --- added in version 2 ---
    yard:       { x: 1960, y: 4030, rx: 250, ry: 190 },   // Oda's training yard
    settlement: { x: 1650, y: 2240, rx: 290, ry: 200 },
    falls:      { x: 2480, y: 1930, rx: 170, ry: 80 },
    fenhut:     { x: 8420, y: 3640, rx: 170, ry: 130 },
    lakemouth:  { x: 7150, y: 4420, rx: 150, ry: 110 },
    cove:       { x: 8640, y: 4480, rx: 240, ry: 150 },
    rockfall:   { x: 7000, y: 2660, rx: 90,  ry: 130 },
    station:    { x: 8180, y: 1400, rx: 280, ry: 190 },
    nest:       { x: 8620, y: 2180, rx: 170, ry: 130 },
    shrine:     { x: 6700, y: 1080, rx: 160, ry: 120 },
    causeway:   { x: 5350, y: 1230, rx: 90,  ry: 150 }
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
    { worn: 0.4,  points: [[2900, 4240], [3400, 4080], [3900, 3960], [4200, 3900]] },
    // --- added in version 2 ---
    { worn: 0.6,  points: [[2350, 3640], [2180, 3800], [1990, 3960]] },
    { worn: 0.3,  points: [[1410, 3060], [1290, 2800], [1380, 2480], [1650, 2260]] },
    { worn: 0.28, points: [[1650, 2240], [1980, 2180], [2300, 2080], [2480, 1960]] },
    { worn: 0.34, points: [[5600, 2570], [5950, 2800], [6300, 3050], [6700, 3300], [7150, 3450], [7600, 3600]] },
    { worn: 0.4,  points: [[7600, 3600], [8050, 3480], [8420, 3660]] },
    { worn: 0.3,  points: [[7600, 3600], [7520, 4000], [7180, 4380]] },
    { worn: 0.45, points: [[7150, 3450], [7050, 3000], [7000, 2640], [7020, 2300], [7250, 2000], [7600, 1700], [7950, 1500], [8180, 1420]] },
    { worn: 0.4,  points: [[7250, 2000], [6800, 1650], [6300, 1400], [5900, 1260], [5350, 1225], [4700, 1250], [4200, 1200]] },
    { worn: 0.24, points: [[7600, 1700], [8000, 2020], [8600, 2180]] }
  ]
};

/** First match wins, so small places are listed before the big regions around them. */
const REGIONS = [
  { id: 'chamber',   name: 'Beneath the Ruins',       map: 'chamber', test: () => true },
  { id: 'fallscave', name: 'Behind the Falls',        map: 'fallscave', test: () => true },
  { id: 'lake',      name: 'The Sunless Lake',        map: 'lake', test: () => true },
  // Added with the story overhaul. Their places are made in world/landmarks.js, so they are looked up on the map.
  { id: 'lanterntree', name: 'The Lantern Tree',     test: (x, y, map) => nearPlace(map, 'lanternTree', x, y, 1.15) },
  { id: 'ribs',      name: 'The Ribs',                test: (x, y, map) => nearPlace(map, 'ribs', x, y, 1.2) },
  { id: 'lodge',     name: 'Pike\u2019s Lodge',      test: (x, y, map) => nearPlace(map, 'lodge', x, y, 1.2) },
  { id: 'observatory', name: 'The Observatory',      test: (x, y, map) => nearPlace(map, 'observatory', x, y, 1.6) },
  { id: 'station',   name: 'The Survey Station',      test: (x, y) => inPlace('station', x, y, 1.1) },
  { id: 'nest',      name: 'The High Nest',           test: (x, y) => inPlace('nest', x, y, 1.1) },
  { id: 'shrine',    name: 'The Keepers\u2019 Shrine', test: (x, y) => inPlace('shrine', x, y, 1.1) },
  { id: 'cove',      name: 'Widow\u2019s Cove',       test: (x, y, map) => x > 8100 && y > 4180 && map.fen.sample(x, y) < 0.9 && inPlace('cove', x, y, 2) },
  { id: 'heights',   name: 'The Shale Heights',       test: (x, y, map) => x > 5350 && map.heights.sample(x, y) > 0.5 },
  { id: 'fen',       name: 'The Drowned Fen',         test: (x, y, map) => map.fen.sample(x, y) > 0.4 },
  { id: 'yard',      name: 'The Training Yard',       test: (x, y) => inPlace('yard', x, y, 1.05) },
  { id: 'settlement', name: 'Harrow\u2019s Rest',     test: (x, y) => inPlace('settlement', x, y, 1.1) },
  { id: 'falls',     name: 'The White Falls',         test: (x, y) => inPlace('falls', x, y, 1.5) },
  { id: 'ruins',     name: 'The Ancient Ruins',       test: (x, y) => y < 1610 && x < 5350 },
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

/** Distance from a point to a line drawn through several points. */
function polylineDistance(points, x, y) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const k = clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1);
    best = Math.min(best, distance(x, y, lerp(ax, bx, k), lerp(ay, by, k)));
  }
  return best;
}
/** Distance to the nearest trail of any kind. */
function trailDistance(x, y) { let best = Infinity; for (const t of ISLAND.trails) best = Math.min(best, polylineDistance(t.points, x, y)); return best; }
/** Like inPlace, for places that only exist on the built map (see world/landmarks.js). */
function nearPlace(map, id, x, y, scale = 1) { const p = map.places && map.places[id]; if (!p) return false; const dx = (x - p.x) / (p.rx * scale), dy = (y - p.y) / (p.ry * scale); return dx * dx + dy * dy < 1; }
function inAnyPlace(x, y, scale) { for (const id in ISLAND.places) if (id !== 'ruins' && inPlace(id, x, y, scale)) return true; return false; }

function regionAt(map, x, y) {
  for (const r of REGIONS) {
    if ((r.map || 'island') === map.id && r.test(x, y, map)) return r;
  }
  return REGIONS[REGIONS.length - 1];
}
