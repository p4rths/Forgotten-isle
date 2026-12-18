'use strict';
/*
 * compass.js — the round compass in the top-right corner, under the clock.
 *
 * North is at the top and the needle shows the way the player faces. A few quiet marks
 * sit round the rim, each at its own bearing:
 *   gold diamond   where the current objective points (only when it points somewhere,
 *                  and only if "Compass needle" is on in Settings)
 *   white tick     places you marked yourself on the map
 *   faint dot      places you have found nearby; face one and its name appears underneath
 *
 * The game's angles are screen angles: 0 is east (right) and a quarter turn clockwise is
 * south (down). A compass bearing is 0 for north, so bearing = angle + 90 degrees.
 * The dial is a small canvas, redrawn only when something on it changes.
 */
class Compass {
  constructor() {
    this.el = document.getElementById('compass'); this.canvas = document.getElementById('compass-dial'); this.label = document.getElementById('compass-label');
    this.ctx = this.canvas.getContext('2d'); this.font = getComputedStyle(document.documentElement).getPropertyValue('--sans').trim() || 'sans-serif'; this.key = ''; this.timer = 0; this.marks = []; this.name = '';
  }
  static bearing(angle) { return ((angle * 180 / Math.PI + 90) % 360 + 360) % 360; }
  /** Where something at (x, y) is, as a bearing from the player. */
  static towards(p, x, y) { return Compass.bearing(Math.atan2(y - p.y, x - p.x)); }

  update(g, dt) {
    const show = Settings.values.compass !== false && g.mode === 'play' && !g.menus.hidesHud;
    if (show !== this.shown) { this.shown = show; this.el.classList.toggle('show', show); }
    if (!show) return;
    const p = g.player; this.timer -= dt;
    if (this.timer <= 0) { this.timer = 0.25; this.marks = this.collect(g); }                     // where things are changes slowly; four looks a second is plenty
    const heading = Compass.bearing(p.facing), key = Math.round(heading * 2) + '|' + this.marks.map((m) => Math.round(m.b) + m.kind).join();
    if (key === this.key) return; this.key = key; this.draw(heading);
  }
  /** The few things worth showing. Never more than six faint dots. */
  collect(g) {
    const p = g.player, out = [];
    const q = g.quests.current, t = q && q.target && Settings.values.needle ? q.target(g.map.places) : null;
    if (t && distance(p.x, p.y, t.x, t.y) > 130) out.push({ b: Compass.towards(p, t.x, t.y), kind: 'goal' });
    if (g.map.id !== 'island') return out;
    for (const m of g.mapSystem.marks) if (distance(p.x, p.y, m[0], m[1]) > 120) out.push({ b: Compass.towards(p, m[0], m[1]), kind: 'mark' });
    const near = g.mapSystem.landmarks().map((l) => ({ l, d: distance(p.x, p.y, l.x, l.y) })).filter((o) => o.d > 160 && o.d < 2400).sort((a, b) => a.d - b.d).slice(0, 6);
    for (const { l } of near) out.push({ b: Compass.towards(p, l.x, l.y), kind: 'place', name: l.name });
    return out;
  }
  /**
   * The dial. North is always at the top, because north is the top of the island and of the
   * screen. The needle turns to the way you face; the marks sit round the rim at their bearings.
   */
  draw(heading) {
    const c = this.ctx, cv = this.canvas, r = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 - 2, at = (b, k) => [cx + Math.sin(b * Math.PI / 180) * R * k, cy - Math.cos(b * Math.PI / 180) * R * k];
    c.fillStyle = 'rgba(6,10,14,0.62)'; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(232,225,207,0.42)'; c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, R - 0.5, 0, TAU); c.stroke();
    for (let b = 0; b < 360; b += 30) { if (b % 90 === 0) continue; const [x1, y1] = at(b, 0.86), [x2, y2] = at(b, 0.96); c.strokeStyle = 'rgba(232,225,207,0.4)'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 ${Math.round(R * 0.3)}px ${this.font}`;
    for (const [b, t] of [[0, 'N'], [90, 'E'], [180, 'S'], [270, 'W']]) { const [x, y] = at(b, 0.7); c.fillStyle = b === 0 ? '#e78c70' : 'rgba(232,225,207,0.85)'; c.fillText(t, x, y + 0.5); }
    let named = null, best = 12;
    for (const m of this.marks) {
      const [x, y] = at(m.b, 0.92), off = Math.abs(((m.b - heading + 540) % 360) - 180);
      if (m.kind === 'goal') { c.fillStyle = 'rgba(240,200,120,0.95)'; c.beginPath(); c.moveTo(x, y - 4.5); c.lineTo(x + 3.5, y); c.lineTo(x, y + 4.5); c.lineTo(x - 3.5, y); c.fill(); }
      else if (m.kind === 'mark') { c.fillStyle = 'rgba(232,225,207,0.9)'; c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); }
      else { c.fillStyle = 'rgba(155,216,245,0.6)'; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); if (off < best) { best = off; named = m.name; } }
    }
    // The needle: the way you are facing.
    const a = heading * Math.PI / 180, ux = Math.sin(a), uy = -Math.cos(a), L = R * 0.5;
    c.fillStyle = '#9bd8f5'; c.beginPath(); c.moveTo(cx + ux * L, cy + uy * L); c.lineTo(cx - uy * 4, cy + ux * 4); c.lineTo(cx + uy * 4, cy - ux * 4); c.fill();
    c.fillStyle = 'rgba(232,225,207,0.35)'; c.beginPath(); c.moveTo(cx - ux * L * 0.45, cy - uy * L * 0.45); c.lineTo(cx - uy * 3, cy + ux * 3); c.lineTo(cx + uy * 3, cy - ux * 3); c.fill();
    c.fillStyle = '#e8e1cf'; c.beginPath(); c.arc(cx, cy, 2.2, 0, TAU); c.fill();
    if ((named || '') !== this.name) { this.name = named || ''; this.label.textContent = this.name; this.label.classList.toggle('show', !!named); }
  }
}
