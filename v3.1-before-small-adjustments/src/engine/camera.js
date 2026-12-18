'use strict';
/*
 * camera.js — decides which part of the world is on screen.
 */
class Camera {
  constructor() {
    this.x = 0; this.y = 0;         // centre of the view, in world units
    this.zoom = 1;
    this.targetZoom = 1;
    this.zoomRate = 2;
    this.focus = null;              // {x, y, rate}: cutscenes set this to look elsewhere
    this.shake = 0;
    this.offX = 0; this.offY = 0;
    this.viewW = 1000; this.viewH = CONFIG.viewHeight;
    this.scale = 1;                 // screen pixels per world unit
    this.leadX = 0; this.leadY = 0;
  }
  resize(pixelW, pixelH) {
    this.pixelW = pixelW; this.pixelH = pixelH;
    this.applyZoom();
  }
  applyZoom() {
    this.scale = this.pixelH / CONFIG.viewHeight * this.zoom;
    this.viewW = this.pixelW / this.scale;
    this.viewH = this.pixelH / this.scale;
  }
  snapTo(x, y) { this.x = x; this.y = y; this.leadX = this.leadY = 0; }
  addShake(amount) { this.shake = Math.min(14, this.shake + amount); }

  update(dt, player, map) {
    this.zoom = damp(this.zoom, this.targetZoom, this.zoomRate, dt);
    this.applyZoom();
    if (this.focus) {
      this.x = damp(this.x, this.focus.x, this.focus.rate, dt);
      this.y = damp(this.y, this.focus.y, this.focus.rate, dt);
    } else {
      // Look slightly ahead of where the player is walking.
      this.leadX = damp(this.leadX, player.vx * 0.28, 1.8, dt);
      this.leadY = damp(this.leadY, player.vy * 0.28, 1.8, dt);
      this.x = damp(this.x, player.x + this.leadX, 5, dt);
      this.y = damp(this.y, player.y - 18 + this.leadY, 5, dt);
    }
    if (map) {                      // never show anything beyond the edge of the map
      this.x = map.width > this.viewW ? clamp(this.x, this.viewW / 2, map.width - this.viewW / 2) : map.width / 2;
      this.y = map.height > this.viewH ? clamp(this.y, this.viewH / 2, map.height - this.viewH / 2) : map.height / 2;
    }
    this.shake = Math.max(0, this.shake - dt * 22);
    this.offX = (Math.random() - 0.5) * this.shake;
    this.offY = (Math.random() - 0.5) * this.shake;
  }
  get left() { return this.x + this.offX - this.viewW / 2; }
  get top() { return this.y + this.offY - this.viewH / 2; }

  /** Make the canvas draw in world units from now on. */
  apply(ctx) { ctx.setTransform(this.scale, 0, 0, this.scale, -this.left * this.scale, -this.top * this.scale); }

  /** Browser mouse position -> world position. */
  screenToWorld(clientX, clientY, canvas) {
    const r = canvas.getBoundingClientRect();
    return {
      x: this.left + (clientX - r.left) / r.width * this.viewW,
      y: this.top + (clientY - r.top) / r.height * this.viewH
    };
  }
}
