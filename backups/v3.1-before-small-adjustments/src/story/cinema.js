'use strict';
/*
 * cinema.js — plays cinematic scenes that are written as plain lists of steps.
 *
 *   await g.cinema.play([
 *     { fade: 0, over: 3 },                         fade in from black over 3 seconds
 *     { pan: [3300, 5500], zoom: 1.4, over: 6 },    travel there, easing in and out
 *     { caption: 'My coat is torn.', hold: 2 },     words at the bottom that time themselves
 *     { together: [[...steps], [...steps]] },       several lists at the same time
 *   ], { end: () => {...} });
 *
 * Every kind of step is one function in `Cinema.steps`; to invent a new kind, add one
 * there. If the player skips, the remaining steps are dropped and `end` still runs, so
 * everything that must be true after the scene belongs in `end`, not in the list.
 */
class Cinema {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.playing = false; this.sound = null; this.name = ''; }

  async play(steps, { skippable = true, end = null, name = '' } = {}) {
    const g = this.g; g.beginCutscene({ skippable }); this.playing = true; this.name = name; let skipped = false;
    try { await this.run(steps); skipped = g.skipping; } finally {
      if (skipped) { g.audio.hush(); g.hud.clearWords(); }
      g.renderer.vista = null; g.renderer.white = 0; g.renderer.fade = 0; g.silence = false; this.sound = null; this.playing = false; g.camera.zoomRate = 2;
      g.endCutscene();
    }
    if (end) await end(skipped);
    return skipped;
  }
  async run(steps) {
    for (const s of steps) {
      if (this.g.skipping) return;                  // skipped: drop everything that is left
      const kind = Object.keys(s)[0]; if (!Cinema.steps[kind]) throw new Error(`Unknown scene step: ${kind}`);
      await Cinema.steps[kind](this.g, s, this);
    }
  }
}

Cinema.steps = {
  wait: (g, s) => g.wait(s.wait),
  /** 0 = clear, 1 = black. */
  fade(g, s) { const a = g.renderer.fade; return g.tween(s.over || 0, (k) => { g.renderer.fade = lerp(a, s.fade, k); }); },
  flash(g, s) { g.renderer.white = s.flash; return g.tween(s.over || 0.4, (k) => { g.renderer.white = s.flash * (1 - k); }); },
  /** Put the camera somewhere at once. */
  look(g, s) { const c = g.camera; c.snapTo(s.look[0], s.look[1]); c.focus = { x: s.look[0], y: s.look[1], rate: 60 }; if (s.zoom) c.zoom = c.targetZoom = s.zoom; },
  /** Travel: starts and ends slowly. `ease: false` keeps one steady speed. */
  pan(g, s) {
    const c = g.camera, x = c.x, y = c.y, z = c.zoom, to = s.zoom || z, f = c.focus = { x, y, rate: 60 }; c.zoomRate = 60;
    return g.tween(s.over, (k) => { const e = s.ease === false ? k : k * k * (3 - 2 * k); f.x = lerp(x, s.pan[0], e); f.y = lerp(y, s.pan[1], e); c.targetZoom = lerp(z, to, e); });
  },
  shake(g, s) { return g.tween(s.over || 0.5, () => g.camera.addShake(s.shake)); },
  sound(g, s) { g.audio.play(s.sound, s.with || {}); },
  /** The background: { sea, wind, rain, forest, ... } from 0 to 1. null returns to the real place. */
  air(g, s, cinema) { cinema.sound = s.air; },
  music(g, s) { g.audio.setMusic(s.music); },
  hush(g, s) { g.silence = s.hush; },
  /** Someone speaking. `distort` 0..1 breaks up both the sound and the words. */
  voice(g, s) { g.audio.murmur(s.voice, { distort: s.distort || 0, volume: s.volume || 1, pitch: s.pitch || 100 }); return s.silent ? g.wait(s.hold || 2) : g.hud.caption(s.voice, { hold: s.hold || 2, distort: s.distort || 0, voice: true }); },
  caption: (g, s) => g.hud.caption(s.caption, { hold: s.hold || 2.4 }),
  card: (g, s) => g.hud.card(s.card, s),
  /** A painted view instead of the world. Its options may be functions of the time since it appeared. */
  vista(g, s) {
    if (!s.vista) { g.renderer.vista = null; return; }
    const from = g.time, o = {}; g.renderer.vista = (c, w, h) => { const t = g.time - from; for (const k in s.with || {}) o[k] = typeof s.with[k] === 'function' ? s.with[k](t) : s.with[k]; Vistas[s.vista](c, w, h, t, o); };
  },
  /** Move the player's body: { lying, kneel, facing, ... } */
  pose(g, s) { const p = g.player, from = {}; for (const k in s.pose) from[k] = p[k]; return g.tween(s.over || 0, (t) => { const e = t * t * (3 - 2 * t); for (const k in s.pose) p[k] = typeof s.pose[k] === 'number' ? lerp(from[k], s.pose[k], e) : s.pose[k]; }); },
  /** Anything else, written as a function. It may be async. */
  run: (g, s) => s.run(g),
  together(g, s, cinema) { return Promise.all(s.together.map((list) => cinema.run(list))); }
};
