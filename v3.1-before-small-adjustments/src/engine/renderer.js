'use strict';
/*
 * renderer.js — draws one frame, from the bottom layer to the top:
 *   sea, ground, waves, things standing up (far to near), weather,
 *   then darkness over everything, then anything that glows, then screen effects.
 */
const POPUP_STYLES = { hit: [12, '#f3ecd8'], big: [16, '#ffd98c'], hurt: [13, '#ff9a84'], poison: [11, '#c3d35e'], good: [13, '#bfe9ff'], bad: [13, '#ff9a84'] };

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.lighting = new Lighting();
    this.terrain = new TerrainPainter();
    this.visible = [];
    this.glows = [];          // functions to call after the lighting pass
    this.fade = 0;            // 0 = clear, 1 = black
    this.white = 0;           // flash
    this.vista = null;        // set to (ctx, w, h) => {} to replace the world with a painted view
    this.time = 0;
    this.drawn = 0;
    this.mist = makeCanvas(256, 128);
    const m = this.mist.getContext('2d'), r = makeRng(6);
    for (let i = 0; i < 26; i++) Brush.softEllipse(m, r.range(60, 196), r.range(38, 90), r.range(24, 58), r.range(10, 30), '190,205,212', 0.1);
    this.ray = makeCanvas(64, 256);
    const rc = this.ray.getContext('2d'), g = rc.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(255,236,180,0)'); g.addColorStop(0.5, 'rgba(255,236,180,0.75)'); g.addColorStop(1, 'rgba(255,236,180,0)'); rc.fillStyle = g; rc.fillRect(0, 0, 64, 256);
    rc.globalCompositeOperation = 'destination-in'; const v = rc.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.35, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); rc.fillStyle = v; rc.fillRect(0, 0, 64, 256);
  }
  resize(renderHeight) {
    const w = Math.max(320, window.innerWidth), h = Math.max(240, window.innerHeight);
    const ph = renderHeight ? Math.min(renderHeight, Math.round(h * (window.devicePixelRatio || 1))) : Math.round(h * (window.devicePixelRatio || 1));
    this.canvas.height = ph; this.canvas.width = Math.round(ph * w / h);
    this.lighting.resize(this.canvas.width, this.canvas.height);
    this.vignette = null;
  }
  render(game, dt) {
    const ctx = this.ctx, W = this.canvas.width, H = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (this.vista) this.vista(ctx, W, H);
    else if (game.map && !(this.fade >= 1)) this.drawWorld(ctx, game, W, H);
    else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (this.white > 0) { ctx.fillStyle = `rgba(210,235,255,${clamp(this.white, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
    if (this.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${clamp(this.fade, 0, 1)})`; ctx.fillRect(0, 0, W, H); }
  }

  drawWorld(ctx, game, W, H) {
    const cam = game.camera, map = game.map, t = game.time, island = map.id === 'island';
    cam.apply(ctx);
    if (island) game.ocean.drawDeep(ctx, cam, t); else { ctx.fillStyle = '#05070a'; ctx.fillRect(cam.left, cam.top, cam.viewW, cam.viewH); }
    this.terrain.draw(ctx, cam);
    if (island && game.ocean.drawSurface(ctx, cam, map, t)) { ctx.globalAlpha = 0.5; this.drawGlints(ctx, game, cam, map, t); ctx.globalAlpha = 1; }
    game.story.drawGround(ctx, t);

    // Gather everything that stands up, then draw it from far (small y) to near.
    const list = this.visible; list.length = 0;
    const left = cam.left - 150, right = cam.left + cam.viewW + 150, top = cam.top - 60, bottom = cam.top + cam.viewH + 250;
    map.props.forEach(left, top, right, bottom, (p) => {
      if (p.x < left || p.x > right || p.y < top || p.y > bottom || (p.visible && !p.visible())) return;
      list.push(p);
    });
    if (map.tall) for (const p of map.tall) if (p.x > left - (p.wide || 300) && p.x < right + (p.wide || 300) && p.y > top && p.y < bottom + p.tall && (!p.visible || p.visible())) list.push(p);
    this.glows.length = 0;
    for (const e of game.entities) { e.sortY = e.y; list.push(e); }
    list.sort((a, b) => a.sortY - b.sortY);
    this.drawn = list.length;

    const wind = 0.6 + 0.4 * Math.sin(t * 0.23), player = game.player;
    for (const p of list) {
      if (!p.sprite) { cam.apply(ctx); p.draw(ctx, this); continue; }
      const s = p.sprite, sc = p.scale;
      if (p.canopy) {
        // See-through trees when the player is hidden behind them.
        const hidden = player.y < p.y && player.y > p.y - s.ay * sc * 0.95 && Math.abs(player.x - p.x) < s.w * sc * 0.36;
        p.fade = damp(p.fade, hidden ? 0.38 : 1, 8, game.frameDt);
        ctx.globalAlpha = p.fade;
      }
      const sway = p.sway ? Math.sin(t * 1.3 + p.phase) * p.sway * wind + Math.sin(t * 3.1 + p.phase * 3) * p.sway * 0.3 : 0;
      cam.apply(ctx); ctx.transform(p.flip ? -sc : sc, 0, -sway * sc, sc, p.x, p.y);
      ctx.drawImage(s.canvas, -s.ax, -s.ay, s.w, s.h);
      if (p.canopy) ctx.globalAlpha = 1;
    }
    cam.apply(ctx);
    game.particles.draw(ctx, false);
    if (game.story.drawAbove) game.story.drawAbove(ctx, t);

    const day = 1 - smoothstep(0.35, 0.62, game.dusk);
    if (island && day > 0.02) {
      ctx.globalCompositeOperation = 'lighter';
      for (const r of map.rays) {
        if (r.x < left - 100 || r.x > right + 100 || r.y < top || r.y > bottom) continue;
        ctx.save(); ctx.globalAlpha = day * (0.17 + 0.1 * Math.sin(t * 0.4 + r.phase)); ctx.translate(r.x, r.y); ctx.transform(1, 0, -0.42, 1, 0, 0); ctx.drawImage(this.ray, -r.w / 2, -290, r.w, 320); ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    const mist = island ? smoothstep(0.35, 0.8, game.dusk) * 0.62 + game.dread * 0.3 : 0.32;
    if (mist > 0.02) {
      ctx.globalAlpha = mist;
      for (let i = 0; i < 7; i++) {
        const mw = 760, sp = 1700, px = ((i * 487 + t * (9 + i * 2)) % sp + sp) % sp, py = (i * 211) % 900;
        const x = cam.left - 500 + (((px - cam.left * 0.96) % sp) + sp) % sp, y = cam.top - 220 + (((py - cam.top * 0.96) % 1000) + 1000) % 1000;
        ctx.drawImage(this.mist, x - mw / 2 + 100, y - 90, mw, 290);
      }
      ctx.globalAlpha = 1;
    }

    this.setLights(game, cam, map, t);
    this.lighting.composite(ctx, cam, W, H);

    cam.apply(ctx);
    ctx.globalCompositeOperation = 'lighter';
    for (const g of this.glows) g(ctx);
    game.particles.draw(ctx, true);
    game.story.drawGlow(ctx, t);
    ctx.globalCompositeOperation = 'source-over';

    this.drawPopups(ctx, game);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.vignette) {
      this.vignette = makeCanvas(W / 4, H / 4); const v = this.vignette.getContext('2d'), vw = this.vignette.width, vh = this.vignette.height;
      const g = v.createRadialGradient(vw / 2, vh / 2, vh * 0.42, vw / 2, vh / 2, vw * 0.66); g.addColorStop(0, 'rgba(4,8,14,0)'); g.addColorStop(1, 'rgba(4,8,14,0.6)'); v.fillStyle = g; v.fillRect(0, 0, vw, vh);
    }
    ctx.drawImage(this.vignette, 0, 0, W, H);
    const hurt = Math.max(player.hurtFlash, player.health < player.maxHealth * 0.28 && !player.dead ? 0.22 + 0.12 * Math.sin(t * 4) : 0);
    if (hurt > 0.01) {
      const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6); g.addColorStop(0, 'rgba(120,10,10,0)'); g.addColorStop(1, `rgba(125,12,10,${hurt * 0.75})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  }
  /** Small numbers and words that rise from a blow. */
  drawPopups(ctx, game) {
    if (!game.popups.length) return; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const q of game.popups) {
      const [size, color] = POPUP_STYLES[q.cls] || POPUP_STYLES.hit, k = q.t, a = 1 - smoothstep(0.55, 1, k), y = q.y - 26 * (1 - Math.pow(1 - k, 3)); ctx.globalAlpha = a; ctx.font = `600 ${size * (1 + 0.35 * smoothstep(0.14, 0, k))}px "Avenir Next", "Segoe UI", sans-serif`;
      ctx.strokeStyle = 'rgba(8,10,14,0.85)'; ctx.lineWidth = 3; ctx.strokeText(q.text, q.x, y); ctx.fillStyle = color; ctx.fillText(q.text, q.x, y);
    }
    ctx.globalAlpha = 1;
  }
  drawGlints(ctx, game, cam, map, t) {
    // Sparkles only where there is actually water.
    for (let i = 0; i < 70; i++) {
      const gx = Math.floor(cam.left / 60) + (i % 20), gy = Math.floor(cam.top / 60) + Math.floor(i / 20) * 3 + (i % 3);
      const x = (gx + hash2(gx, gy)) * 60, y = (gy + hash2(gy, gx)) * 60, on = Math.sin(t * 1.4 + hash2(gx, gy, 3) * 20);
      if (on < 0.2 || map.land.sample(x, y) > -16) continue;
      ctx.strokeStyle = `rgba(205,236,236,${on * 0.5})`; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x - 9 * on, y); ctx.quadraticCurveTo(x, y - 2.6, x + 9 * on, y); ctx.stroke();
    }
  }
  setLights(game, cam, map, t) {
    const L = this.lighting, p = game.player; L.begin();
    if (map.id === 'island') {
      const c = Lighting.daylight(game.dusk), f = game.shade;
      L.ambient[0] = c[0] * lerp(1, 0.86, f); L.ambient[1] = c[1] * lerp(1, 0.92, f); L.ambient[2] = c[2] * lerp(1, 0.9, f);
      const night = smoothstep(0.5, 0.9, game.dusk); if (night > 0) L.add(p.x, p.y - 20, 270, '150,150,165', night * 0.62);
    } else {
      const k = game.story.chamberLight, a = map.ambient || [34 + k * 30, 42 + k * 44, 58 + k * 60]; for (let i = 0; i < 3; i++) L.ambient[i] = a[i];
      L.add(p.x, p.y - 20, map.dark ? 170 : 250, '140,150,165', map.dark ? 0.42 : 0.6);
    }
    game.story.addLights(L, t);
    for (const e of game.entities) if (e.addLight) e.addLight(L);
  }
}
