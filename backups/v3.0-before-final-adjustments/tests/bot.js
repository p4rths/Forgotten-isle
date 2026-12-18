// bot.js — runs inside the game page. Plays by pressing keys, and steps the game's
// clock by hand (game.update) so minutes of play take seconds.
const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
const tap = (code) => { key('keydown', code); key('keyup', code); };
const bot = {
  held: new Set(),
  hold(codes) { for (const c of this.held) if (!codes.includes(c)) { key('keyup', c); this.held.delete(c); } for (const c of codes) if (!this.held.has(c)) { key('keydown', c); this.held.add(c); } },
  async step(n = 1) { for (let i = 0; i < n; i++) { game.update(1 / 60); await null; await null; await null; await null; } },
  seconds(s) { return this.step(Math.round(s * 60)); },
  stopClock() { game.loop.running = false; },
  dirKeys(dx, dy) { const k = [], n = Math.hypot(dx, dy) || 1; if (dx / n > 0.38) k.push('KeyD'); if (dx / n < -0.38) k.push('KeyA'); if (dy / n > 0.38) k.push('KeyS'); if (dy / n < -0.38) k.push('KeyW'); return k; },
  async read() { // get through any text on screen
    for (let i = 0; i < 4000 && (game.dialogue.active || game.menus.current === 'document' || game.mode === 'cutscene'); i++) {
      if (game.menus.current === 'document') game.menus.closeDocument();
      else if (game.dialogue.active && i % 12 === 0) { const c = game.dialogue.choicesEl.querySelector('button:not([disabled])'); if (c) c.click(); else tap('KeyE'); }
      await this.step();
    }
    if (game.dialogue.active || game.mode === 'cutscene') throw new Error('Text or cutscene never ended: ' + (game.dialogue.line && game.dialogue.line.text));
  },
  async walk(x, y, { near = 26, sprint = true, limit = 40, stopAt } = {}) {
    const p = game.player; let stuck = 0, side = 1, lx = p.x, ly = p.y;
    for (let i = 0; i < limit * 60; i++) {
      if (stopAt && stopAt()) { this.hold([]); return true; }
      if (game.dialogue.active || game.mode === 'cutscene' || game.menus.current) { this.hold([]); await this.read(); }
      let dx = x - p.x, dy = y - p.y; if (Math.hypot(dx, dy) < near) { this.hold([]); await this.step(6); return true; }
      if (i % 20 === 19) { if (Math.hypot(p.x - lx, p.y - ly) < 12) { stuck = 34; side = -side; } lx = p.x; ly = p.y; }
      if (stuck > 0) { stuck--; [dx, dy] = [-dy * side + dx * 0.2, dx * side + dy * 0.2]; }
      this.hold([...this.dirKeys(dx, dy), ...(sprint ? ['ShiftLeft'] : [])]); await this.step();
    }
    this.hold([]); throw new Error(`Could not reach ${x | 0},${y | 0}; stopped at ${p.x | 0},${p.y | 0}`);
  },
  async trail(points) { for (const [x, y] of points) await this.walk(x, y, { near: 60 }); },
  async use(id) {
    const o = game.interactions.list.find((i) => i.id === id && (!i.when || i.when())) || game.interactions.list.find((i) => i.id === id); if (!o) throw new Error('No interactable: ' + id);
    await this.walk(o.x, o.y, { near: 1, stopAt: () => game.interactions.nearest === o }); await this.step(3);
    if (game.interactions.nearest !== o) throw new Error(`${id} out of reach, nearest is ${game.interactions.nearest && game.interactions.nearest.id}`);
    tap('KeyE'); await this.step(2); await this.read();
  },
  teleport(x, y) { game.player.placeAt(x, y); Collision.resolve(game.player, CONFIG.player.radius, game.map); game.camera.snapTo(x, y); },
  async skipOpening() { await this.step(3); tap('Enter'); await this.step(60); await this.read(); },
  /** A competent but not perfect fighter: dodges late in the windup, attacks in recovery. */
  /** Press and release the mouse buttons without real mouse events. */
  mouse(left, right) { const m = game.input.mouse; if (left && !m.left) m.clicked = true; m.left = !!left; m.right = !!right; },
  aimAt(x, y) { const c = game.camera, r = game.canvas.getBoundingClientRect(); game.input.mouse.x = r.left + (x - c.left) / c.viewW * r.width; game.input.mouse.y = r.top + (y - c.top) / c.viewH * r.height; },
  /** Click a dialogue choice by its words, then read on. */
  async choose(id, words) { const o = game.interactions.list.find((i) => i.id === id); await this.walk(o.x, o.y, { near: 1, stopAt: () => game.interactions.nearest === o }); tap('KeyE'); for (let i = 0; i < 900; i++) { const b = [...document.querySelectorAll('#dialogue-choices button')].find((e) => e.textContent.includes(words)); if (b) { b.click(); break; } if (i % 12 === 0 && game.dialogue.active && !document.querySelector('#dialogue-choices button')) tap('KeyE'); await this.step(); } await this.step(3); await this.read(); },
  /** Talk to someone and give several answers in turn, each picked by words in its button. */
  async talk(id, answers) {
    const o = game.interactions.list.find((i) => i.id === id && (!i.when || i.when())); await this.walk(o.x, o.y, { near: 1, stopAt: () => game.interactions.nearest === o }); tap('KeyE'); let k = 0, quiet = 0;
    for (let i = 0; i < 6000 && quiet < 90; i++) {
      const bs = [...document.querySelectorAll('#dialogue-choices button:not([disabled])')];
      if (bs.length) { const b = bs.find((e) => k < answers.length && e.textContent.includes(answers[k])); if (b) { k++; b.click(); } else bs[0].click(); }
      else if (game.menus.current === 'document') game.menus.closeDocument(); else if (game.dialogue.active && i % 12 === 0) tap('KeyE');
      quiet = game.dialogue.active || game.mode === 'cutscene' || game.menus.current ? 0 : quiet + 1; await this.step();
    }
    return k;
  },
  async fight(w, { dodge = true, limit = 180 } = {}) {
    const p = game.player; let t = 0;
    while (!w.dead && !p.dead && t < limit * 60) {
      const d = distance(p.x, p.y, w.x, w.y), a = Math.atan2(w.y - p.y, w.x - p.x), s = w.state; let keys = [];
      const danger = (s === 'windup' && w.stateTime > 0.34) || s === 'strike' || s === 'blow' || (s === 'pounceWindup' && w.stateTime > 0.66) || s === 'pounce';
      if (s === 'slamWindup' && dodge) { this.hold(d < 170 ? [...this.dirKeys(p.x - w.x, p.y - w.y), 'ShiftLeft'] : []); if (w.stateTime > 0.8 && d < 140 && p.dodgeTime <= 0) tap('Space'); await this.step(); t++; continue; }
      if (danger && dodge) { keys = this.dirKeys(-Math.sin(a), Math.cos(a)); this.hold(keys); if (p.dodgeTime <= 0) tap('Space'); } else if (['recover', 'tired', 'stagger', 'rest'].includes(s) || w.distanceTo(p.x, p.y) < 48) {
        if (w.distanceTo(p.x, p.y) > 46) keys = this.dirKeys(w.x - p.x, w.y - p.y); else { p.facing = a; tap('KeyF'); } this.hold(keys);
      } else { if (d > 190) keys = this.dirKeys(w.x - p.x, w.y - p.y); this.hold(keys); }
      if (p.health < 45 && game.inventory.count('bitterleaf')) tap('KeyH');
      await this.step(); t++;
    }
    this.hold([]); return t / 60;
  }
};
