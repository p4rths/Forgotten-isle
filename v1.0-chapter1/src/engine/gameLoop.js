'use strict';
/*
 * gameLoop.js — the heartbeat of the game.
 *
 * The browser calls us once per screen refresh. We measure how long it has been
 * since the last call ("delta time", dt) and pass that to update(), so the game
 * runs at the same speed on a 30 FPS machine as on a 144 FPS one.
 */
class GameLoop {
  constructor(update, render) {
    this.update = update;
    this.render = render;
    this.last = 0;
    this.fps = 60;
    this.workMs = 0;            // how long our own code takes per frame
    this.running = false;
    this.tick = this.tick.bind(this);
  }
  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.tick);
  }
  tick(now) {
    if (!this.running) return;
    requestAnimationFrame(this.tick);
    const raw = (now - this.last) / 1000;
    this.last = now;
    // A huge gap means the tab was hidden. Never simulate more than 1/20 s at once.
    const dt = clamp(raw, 0, 0.05);
    if (raw > 0) this.fps = lerp(this.fps, 1 / raw, 0.05);
    const t0 = performance.now();
    this.update(dt);
    this.render();
    this.workMs = lerp(this.workMs, performance.now() - t0, 0.05);
  }
}
