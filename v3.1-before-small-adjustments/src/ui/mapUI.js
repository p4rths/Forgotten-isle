'use strict';
/*
 * mapUI.js — the map screen. The island is drawn once, very small, from the same
 * "fields" that shape the terrain (see world/map.js). Squares you have not seen stay dark.
 */
class MapUI {
  constructor(g) {
    this.g = g; this.canvas = document.getElementById('map-canvas'); this.note = document.getElementById('map-note'); this.unit = ISLAND.width / this.canvas.width;
    this.canvas.addEventListener('click', (e) => { const r = this.canvas.getBoundingClientRect(), k = Math.min(r.width / this.canvas.width, r.height / this.canvas.height), ox = (r.width - this.canvas.width * k) / 2, oy = (r.height - this.canvas.height * k) / 2; this.mark((e.clientX - r.left - ox) / k * this.unit, (e.clientY - r.top - oy) / k * this.unit); });
    document.getElementById('map-here').addEventListener('click', () => { const p = this.where(); this.mark(p.x, p.y, 1); });
    const legend = document.getElementById('map-legend'); for (const [icon, name] of [['you', 'You'], ['goal', 'Main objective'], ['mark', 'Your mark'], ['fire', 'Campfire'], ['bench', 'Workbench'], ['house', 'Building'], ['stones', 'Old stones'], ['sigil', 'The symbol'], ['cave', 'Cave'], ['ship', 'Wreck'], ['beast', 'Something large'], ['tent', 'Camp'], ['tentDone', 'Camp, cleared']]) { const dt = document.createElement('dt'), dd = document.createElement('dd'), c = makeCanvas(44, 44), x = c.getContext('2d'); c.style.width = c.style.height = '22px'; x.scale(2, 2); this.icon(x, icon, 11, 11, 0); dt.appendChild(c); dd.textContent = name; legend.append(dt, dd); }
  }
  /** Where you are, or where you went underground. */
  where() { const g = this.g; return g.map.id === 'island' ? g.player : g.mapSystem.surface || g.maps.island.places.gate; }
  mark(x, y, reach) { const r = this.g.mapSystem.toggleMark(x, y, reach); this.g.audio.play(r === 'full' ? 'deny' : 'click2'); this.render(); if (r === 'full') this.note.textContent = 'You can keep 24 marks'; }
  /** The whole island as a small picture. Made once. */
  paint() {
    const m = this.g.maps.island, w = this.canvas.width >> 1, h = this.canvas.height >> 1, c = makeCanvas(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data, u = this.unit * 2;
    for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
      const X = k * u, Y = j * u, land = m.land.sample(X, Y), grain = hash2(k, j) * 8; let col;
      if (land < 0) col = land < -60 ? [20, 34, 42] : [34, 56, 64]; else if (land < m.beachWidth(X, Y)) col = [150, 134, 100]; else { col = mixColor([112, 110, 78], [58, 72, 52], m.forest.sample(X, Y)); col = mixColor(col, [76, 78, 54], m.fen.sample(X, Y) * 0.8); col = mixColor(col, [116, 114, 106], m.heights.sample(X, Y) * 0.7); col = mixColor(col, [128, 126, 116], m.ruin.sample(X, Y) * 0.6); }
      if (land > 0 && m.cliff.sample(X, Y) < 0) col = m.cliffTop.sample(X, Y) > 0 ? [64, 66, 66] : [38, 40, 42]; else if (land > 0) col = mixColor(col, [186, 164, 122], m.trail.sample(X, Y) * 0.75);
      d[i] = col[0] + grain; d[i + 1] = col[1] + grain; d[i + 2] = col[2] + grain; d[i + 3] = 255;
    }
    x.putImageData(img, 0, 0); this.picture = c;
  }
  render() {
    if (!this.picture) this.paint(); const g = this.g, S = g.mapSystem, ctx = this.canvas.getContext('2d'), W = this.canvas.width, H = this.canvas.height, u = this.unit, C = S.cell / u; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.drawImage(this.picture, 0, 0, W, H);
    // Fog: one dot for each square, stretched smooth so the edge of what you know is soft.
    const f = makeCanvas(S.cols, S.rows), fx = f.getContext('2d'); fx.fillStyle = '#0b1319'; for (let r = 0; r < S.rows; r++) for (let c = 0; c < S.cols; c++) if (!S.seen[r * S.cols + c]) fx.fillRect(c, r, 1, 1); ctx.drawImage(f, 0, 0, S.cols * C, S.rows * C);
    const P = g.maps.island.places, q = g.quests.current, goal = q && q.target && Settings.values.needle ? q.target(P) : null; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const l of S.landmarks()) { const x = l.x / u, y = l.y / u; this.icon(ctx, l.icon, x, y, 0); ctx.font = '400 15px "Hoefler Text", "Iowan Old Style", Georgia, serif'; ctx.strokeStyle = 'rgba(8,13,19,0.85)'; ctx.lineWidth = 4; ctx.strokeText(l.name, x, y + 24); ctx.fillStyle = '#e8e1cf'; ctx.fillText(l.name, x, y + 24); }
    for (const m of S.marks) this.icon(ctx, 'mark', m[0] / u, m[1] / u, 0); if (goal) this.icon(ctx, 'goal', goal.x / u, goal.y / u, 0); const at = this.where(); this.icon(ctx, 'you', at.x / u, at.y / u, g.player.facing);
    let n = 0; for (let i = 0; i < S.seen.length; i++) n += S.seen[i]; this.note.textContent = g.map.id === 'island' ? g.regionName : `${g.regionName}, underground`;
  }
  icon(c, name, x, y, a) {
    c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round'; const shape = (pts, fill, close = true) => { c.beginPath(); pts.forEach(([px, py]) => c.lineTo(px, py)); if (close) c.closePath(); c.strokeStyle = '#0a1016'; c.lineWidth = 3; c.stroke(); if (fill) { c.fillStyle = fill; c.fill(); } }, line = (pts, color = '#e8e1cf') => { for (const [w, k] of [[4.5, '#0a1016'], [2, color]]) { c.strokeStyle = k; c.lineWidth = w; c.beginPath(); pts.forEach(([px, py], i) => (px === null ? 0 : i && pts[i - 1][0] !== null ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); } }, bone = '#e8e1cf';
    if (name === 'you') { c.rotate(a + Math.PI / 2); shape([[0, -9], [6, 7], [0, 3.5], [-6, 7]], '#9bd8f5'); } else if (name === 'goal') { shape([[0, -8], [8, 0], [0, 8], [-8, 0]], '#e0b25a'); } else if (name === 'mark') { line([[0, 6], [0, -8]]); shape([[0, -9], [9, -6], [0, -2]], '#bf4a35'); }
    else if (name === 'tent' || name === 'tentDone') { shape([[0, -9], [9, 7], [-9, 7]], name === 'tent' ? '#b5523c' : '#8a8d84'); line([[-2.5, 7], [0, 1], [2.5, 7]], '#0a1016'); if (name === 'tentDone') line([[-7, -7], [7, 7]], '#e8e1cf'); }
    else if (name === 'fire') shape([[0, -9], [5, -1], [4, 6], [-4, 6], [-5, -1]], '#e58a3c'); else if (name === 'bench') { line([[-8, -2], [8, -2], [null], [-5, -2], [-5, 6], [null], [5, -2], [5, 6]]); } else if (name === 'house') shape([[0, -8], [8, -1], [6, -1], [6, 7], [-6, 7], [-6, -1], [-8, -1]], bone); else if (name === 'stones') { for (const s of [-6, 0, 6]) shape([[s - 2, 6], [s - 1.4, -5 - (s ? 0 : 3)], [s + 1.6, -5 - (s ? 0 : 3)], [s + 2, 6]], '#a9b0ad'); } else if (name === 'cave') { shape([[-8, 6], [-6, -4], [0, -8], [6, -4], [8, 6]], '#17202a'); line([[-8, 6], [-6, -4], [0, -8], [6, -4], [8, 6]]); } else if (name === 'ship') { shape([[-9, 1], [9, 1], [5, 7], [-5, 7]], bone); line([[0, 1], [0, -8]]); } else if (name === 'beast') { for (const s of [-5, 0, 5]) line([[s + 2, -7], [s - 2, 6]], '#d4614a'); } else if (name === 'sigil') { c.fillStyle = '#0a1016'; c.beginPath(); c.arc(0, 0, 10, 0, TAU); c.fill(); Sigil.draw(c, 0, 0, 16, '#9bd8f5', 9); } else { c.fillStyle = '#0a1016'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); c.fillStyle = bone; c.beginPath(); c.arc(0, 0, 3.2, 0, TAU); c.fill(); }
    c.restore();
  }
}
