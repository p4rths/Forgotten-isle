'use strict';
/*
 * save.js — saving and loading with localStorage, a small store built into the
 * browser. Saves stay on this computer.
 *
 * Rules: damaged data must never crash the game, and nothing is thrown away
 * silently. The previous save is always kept as a backup.
 */
const SaveSystem = {
  version: 1,
  lastError: null,

  read(key) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return undefined; }   // undefined = damaged
  },
  write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); this.lastError = null; return true; } catch (e) { this.lastError = e; return false; }
  },
  isValid(d) {
    return !!d && d.version === this.version && Array.isArray(d.flags) && d.player
      && [d.player.x, d.player.y, d.player.health, d.player.stamina].every(Number.isFinite)
      && (d.map === 'island' || d.map === 'chamber');
  },
  /** { data, status }: status is 'ok', 'none', 'recovered' (backup used) or 'damaged'. */
  load() {
    const main = this.read(CONFIG.saveKey);
    if (this.isValid(main)) return { data: main, status: 'ok' };
    const backup = this.read(CONFIG.backupKey);
    if (main !== null && this.isValid(backup)) return { data: backup, status: 'recovered' };
    return { data: null, status: main === null ? 'none' : 'damaged' };
  },
  save(g) {
    const p = g.player;
    const data = {
      version: this.version, savedAt: Date.now(), playTime: Math.round(g.state.playTime),
      map: g.map.id, player: { x: p.x, y: p.y, health: p.health, stamina: p.stamina, facing: p.facing },
      inventory: g.inventory.serialize(), journal: g.journal.serialize(),
      flags: [...g.state.flags],                         // discoveries, quest progress and defeated enemies
      corpse: g.corpse, dusk: g.dusk, chapterComplete: g.state.has('chapter-1-complete')
    };
    const old = this.read(CONFIG.saveKey);
    if (this.isValid(old)) this.write(CONFIG.backupKey, old);
    return this.write(CONFIG.saveKey, data);
  }
};

/* Settings are kept separately, so starting a new game never resets them. */
const Settings = {
  defaults: { master: 0.8, music: 0.6, sfx: 0.8, resolution: 1080, needle: true },
  values: {},
  load() {
    const saved = SaveSystem.read(CONFIG.settingsKey) || {};
    this.values = Object.assign({}, this.defaults);
    for (const k in this.defaults) if (typeof saved[k] === typeof this.defaults[k] && !Number.isNaN(saved[k])) this.values[k] = saved[k];
    for (const k of ['master', 'music', 'sfx']) this.values[k] = clamp(this.values[k], 0, 1);
  },
  set(k, v) { this.values[k] = v; SaveSystem.write(CONFIG.settingsKey, this.values); }
};
