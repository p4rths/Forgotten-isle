'use strict';
/*
 * mapSystem.js — remembers which parts of the island you have seen.
 *
 * The island is divided into squares of 160 units. Walking around marks the squares
 * near you as seen, and the map screen hides the rest. Landmarks appear only once you
 * have really been there.
 */
const LANDMARKS = [
  { id: 'wake', name: 'Where you woke', at: 'wake', flag: 'opening-done', icon: 'dot' }, { id: 'boat', name: 'Broken boat', at: 'boat', flag: 'saw-boat', icon: 'dot' }, { id: 'wreck', name: 'The wreck', at: 'wreck', flag: 'read-log', icon: 'ship' },
  { id: 'camp', name: 'Campsite', at: 'camp', flag: 'reached-camp', icon: 'fire' }, { id: 'yard', name: 'Training yard', at: 'yard', flag: 'visited-yard', icon: 'bench' }, { id: 'clearing', name: 'The clearing', at: 'clearing', flag: 'visited-clearing', icon: 'beast' },
  { id: 'gate', name: 'Sealed door', at: 'gate', flag: 'gate-open', icon: 'sigil' }, { id: 'circle', name: 'Leaning stones', at: 'circle', flag: 'saw-stones', icon: 'stones' }, { id: 'cairns', name: 'Seven graves', at: 'cairns', flag: 'saw-cairns', icon: 'stones' }, { id: 'grove', name: 'Blue grove', at: 'grove', flag: 'saw-grove', icon: 'dot' }, { id: 'pond', name: 'Still water', at: 'pond', flag: 'saw-pond', icon: 'dot' },
  { id: 'settlement', name: 'Harrow\u2019s Rest', at: 'settlement', flag: 'visited-settlement', icon: 'house' }, { id: 'falls', name: 'White Falls', at: 'falls', flag: 'visited-falls', icon: 'dot' }, { id: 'fenhut', name: 'Hut in the fen', at: 'fenhut', flag: 'saw-fenhut', icon: 'house' }, { id: 'lake', name: 'Cave mouth', at: 'lakemouth', flag: 'saw-lakemouth', icon: 'cave' }, { id: 'cove', name: 'Widow\u2019s Cove', at: 'cove', flag: 'visited-cove', icon: 'ship' },
  { id: 'lanterntree', name: 'The Lantern Tree', at: 'lanternTree', flag: ['visited-lanterntree', 'heard-lanterntree'], icon: 'dot' }, { id: 'ribs', name: 'The Ribs', at: 'ribs', flag: ['visited-ribs', 'heard-ribs'], icon: 'dot' },
  { id: 'lodge', name: 'Pike\u2019s lodge', at: 'lodge', flag: ['visited-lodge', 'heard-lodge'], icon: 'house' }, { id: 'observatory', name: 'The Observatory', at: 'observatory', flag: ['visited-observatory', 'heard-observatory'], icon: 'house' },
  { id: 'rockfall', name: 'Rockfall', at: 'rockfall', flag: 'saw-rockfall', icon: 'dot' }, { id: 'station', name: 'Survey station', at: 'station', flag: 'visited-station', icon: 'bench' }, { id: 'nest', name: 'High nest', at: 'nest', flag: 'visited-nest', icon: 'beast' }, { id: 'shrine', name: 'Keepers\u2019 shrine', at: 'shrine', flag: 'visited-shrine', icon: 'sigil' }
];

class MapSystem {
  constructor(g) { this.g = g; this.cell = 160; this.cols = Math.ceil(ISLAND.width / this.cell); this.rows = Math.ceil(ISLAND.height / this.cell); this.reset(); }
  reset() { this.seen = new Uint8Array(this.cols * this.rows); this.marks = []; this.timer = 0; this.surface = null; this.version = 0; }
  isSeen(x, y) { return !!this.seen[clamp(Math.floor(y / this.cell), 0, this.rows - 1) * this.cols + clamp(Math.floor(x / this.cell), 0, this.cols - 1)]; }
  reveal(x, y, radius = 430) {
    const C = this.cell; for (let r = Math.max(0, Math.floor((y - radius) / C)); r <= Math.min(this.rows - 1, (y + radius) / C); r++) for (let c = Math.max(0, Math.floor((x - radius) / C)); c <= Math.min(this.cols - 1, (x + radius) / C); c++)
      if (!this.seen[r * this.cols + c] && distance((c + 0.5) * C, (r + 0.5) * C, x, y) < radius) { this.seen[r * this.cols + c] = 1; this.version++; }
  }
  update(dt) {
    this.timer -= dt; if (this.timer > 0) return; this.timer = 0.3; const g = this.g;
    if (g.map.id === 'island') { this.surface = { x: g.player.x, y: g.player.y }; this.reveal(g.player.x, g.player.y, g.map.heights.sample(g.player.x, g.player.y) > 0.5 ? 620 : 430); }        // you see further from high ground
  }
  landmarks() { const P = this.g.maps.island.places; return LANDMARKS.filter((l) => [].concat(l.flag).some((f) => this.g.state.has(f))).map((l) => Object.assign({ x: P[l.at].x, y: P[l.at].y }, l)).concat(this.g.camps.landmarks()); }
  /** Add a pin, or remove the one already there. */
  toggleMark(x, y, reach = 110) { const i = this.marks.findIndex((m) => distance(m[0], m[1], x, y) < reach); if (i >= 0) { this.marks.splice(i, 1); return 'removed'; } if (this.marks.length >= 24) return 'full'; this.marks.push([Math.round(x), Math.round(y)]); return 'added'; }
  /** The squares are saved as text, one character for every four of them. */
  serialize() { let s = ''; for (let i = 0; i < this.seen.length; i += 4) s += (this.seen[i] | this.seen[i + 1] << 1 | this.seen[i + 2] << 2 | this.seen[i + 3] << 3).toString(16); return { seen: s, marks: this.marks, surface: this.surface }; }
  load(d) {
    this.reset(); if (!d) return; if (typeof d.seen === 'string') for (let i = 0; i < this.seen.length; i++) this.seen[i] = (parseInt(d.seen[i >> 2], 16) >> (i & 3)) & 1;
    if (Array.isArray(d.marks)) this.marks = d.marks.filter((m) => Array.isArray(m) && Number.isFinite(m[0]) && Number.isFinite(m[1])).slice(0, 24); if (d.surface && Number.isFinite(d.surface.x)) this.surface = d.surface;
  }
}
