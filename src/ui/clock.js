'use strict';
/*
 * clock.js — the time of day, in the top-right corner.
 *
 * The island has no day-and-night cycle of its own: the light follows the story, from
 * morning on the beach to night at the end of Chapter 1 (see Chapter1.updateMood). The
 * clock follows that light, and between story moments it keeps ticking forward slowly
 * while you play (CLOCK.rate game minutes for each real second), but never so far that
 * it would disagree with the sky. It never runs backwards.
 *
 * The time is saved as `clock` (minutes since midnight). An older save has none, and its
 * clock simply starts at the time its light shows.
 */
const CLOCK = {
  rate: 1 / 3,                     // one game minute every three seconds of play
  // How dark it is (Chapter1.updateMood's `dusk`) and what time that looks like.
  stages: [[0.03, 480], [0.14, 630], [0.34, 810], [0.55, 1020], [0.72, 1140], [0.9, 1260], [0.97, 1350]],
  latest: 1430
};

class GameClock {
  constructor() { this.el = document.getElementById('clock'); this.text = document.getElementById('clock-time'); this.icon = document.getElementById('clock-icon'); this.minutes = null; this.shown = ''; }
  reset(saved) { this.minutes = Number.isFinite(saved) ? clamp(saved, 0, CLOCK.latest) : null; }
  /** The time of day that a given darkness looks like. */
  static timeFor(dusk) {
    const S = CLOCK.stages; if (dusk <= S[0][0]) return S[0][1];
    for (let i = 1; i < S.length; i++) if (dusk <= S[i][0]) return lerp(S[i - 1][1], S[i][1], (dusk - S[i - 1][0]) / (S[i][0] - S[i - 1][0]));
    return S[S.length - 1][1];
  }
  /** The story's next change of light is this far away: the clock waits for it rather than run past. */
  static latestFor(st) {
    const has = (f) => st.has(f), S = CLOCK.stages;
    const i = has('chapter-1-complete') ? 6 : has('inspected-hollowfang') ? 5 : has('met-hollowfang') ? 4 : has('read-note') ? 3 : has('reached-camp') ? 2 : has('saw-footprints') ? 1 : 0;      // the same steps as Chapter1.updateMood
    return i + 1 < S.length ? S[i + 1][1] - 10 : CLOCK.latest;
  }
  static format(m) { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60); return `${(h + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }

  update(g, dt) {
    const show = g.mode === 'play' && !g.menus.hidesHud;
    if (show !== this.visible) { this.visible = show; this.el.classList.toggle('show', show); }
    if (g.mode !== 'play' && g.mode !== 'cutscene') return;
    const floor = GameClock.timeFor(g.dusk); if (this.minutes === null) this.minutes = floor;
    if (g.mode === 'play' && !g.menus.current && !g.dialogue.active) this.minutes += dt * CLOCK.rate;
    this.minutes = Math.max(floor, Math.min(this.minutes, Math.max(floor, GameClock.latestFor(g.state))));
    const text = GameClock.format(this.minutes); if (text === this.shown) return; this.shown = text; this.text.textContent = text;
    const hour = this.minutes / 60; this.icon.className = hour >= 19 || hour < 6 ? 'moon' : hour >= 17 ? 'dusk' : 'sun';
  }
}
