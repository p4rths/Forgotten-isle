'use strict';
/*
 * compass.js — the strip at the top of the screen.
 *
 * It shows the half of the horizon in front of the player: the way they face is the
 * middle, and N, E, S and W slide past as they turn. A few quiet marks sit on it:
 *   gold diamond   where the current objective points (only when it points somewhere,
 *                  and only if "Compass needle" is on in Settings)
 *   white tick     places you marked yourself on the map
 *   faint dot      places you have found nearby; face one and its name appears underneath
 *
 * The game's angles are screen angles: 0 is east (right) and a quarter turn clockwise is
 * south (down). A compass bearing is 0 for north, so bearing = angle + 90 degrees.
 * The strip is a small canvas, redrawn only when something on it changes.
 */
class Compass {
  constructor() {
    this.el = document.getElementById('compass'); this.canvas = document.getElementById('compass-strip'); this.label = document.getElementById('compass-label');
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
  draw(heading) {
    const c = this.ctx, cv = this.canvas, r = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, w, h);
    const span = 180, px = w / span, mid = w / 2, at = (b) => mid + (((b - heading + 540) % 360) - 180) * px, fade = (x) => Math.max(0, 1 - Math.abs(x - mid) / (w / 2)) ** 0.7;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let b = 0; b < 360; b += 15) {                                     // ticks, and the letters
      const x = at(b); if (x < -10 || x > w + 10) continue; const a = fade(x), big = b % 90 === 0, mid45 = b % 45 === 0;
      if (big || mid45) { c.font = `${big ? 600 : 500} ${big ? h * 0.42 : h * 0.3}px ${this.font}`; c.fillStyle = b === 0 ? `rgba(231,140,112,${a})` : `rgba(232,225,207,${a * (big ? 1 : 0.6)})`; c.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][b / 45], x, h * 0.42); }
      else { c.fillStyle = `rgba(232,225,207,${a * 0.35})`; c.fillRect(x - 0.5, h * 0.34, 1, h * 0.18); }
    }
    let named = null, best = 7;
    for (const m of this.marks) {
      const x = at(m.b); if (x < 4 || x > w - 4) continue; const a = fade(x), y = h * 0.82;
      if (m.kind === 'goal') { c.fillStyle = `rgba(240,200,120,${0.4 + a * 0.6})`; c.beginPath(); c.moveTo(x, y - 4.5); c.lineTo(x + 3.5, y); c.lineTo(x, y + 4.5); c.lineTo(x - 3.5, y); c.fill(); }
      else if (m.kind === 'mark') { c.fillStyle = `rgba(232,225,207,${0.3 + a * 0.6})`; c.fillRect(x - 1, y - 4, 2, 8); }
      else { c.fillStyle = `rgba(155,216,245,${0.2 + a * 0.45})`; c.beginPath(); c.arc(x, y, 2, 0, TAU); c.fill(); const off = Math.abs(x - mid) / px; if (off < best) { best = off; named = m.name; } }
    }
    c.fillStyle = 'rgba(232,225,207,0.9)'; c.beginPath(); c.moveTo(mid - 4, 0); c.lineTo(mid + 4, 0); c.lineTo(mid, 5); c.fill();      // the way you face
    if ((named || '') !== this.name) { this.name = named || ''; this.label.textContent = this.name; this.label.classList.toggle('show', !!named); }
  }
}
