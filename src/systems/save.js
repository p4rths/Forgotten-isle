'use strict';
/*
 * save.js — saving and loading with localStorage, a small store built into the
 * browser. Saves stay on this computer.
 *
 * Rules: damaged data must never crash the game, and nothing is thrown away
 * silently. The previous save is always kept as a backup. Version 1 of the game used
 * a different place in storage. We read it if there is nothing newer, and turn the
 * copy in memory into a version 2 save. The original is never written to.
 */
const SaveSystem = {
  version: 2,
  lastError: null,

  read(key) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return undefined; }   // undefined = damaged
  },
  write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); this.lastError = null; return true; } catch (e) { this.lastError = e; return false; }
  },
  isValid(d) {
    return !!d && d.version === this.version && this.looksRight(d);
  },
  looksRight(d) {
    return Array.isArray(d.flags) && !!d.player
      && [d.player.x, d.player.y, d.player.health, d.player.stamina].every(Number.isFinite)
      && (d.map === 'island' || d.map === 'chamber' || !!CAVES[d.map]);
  },
  /** Version 1 kept a plain list of counts, and had no backpack, gear, skills or map. */
  upgrade(d) {
    const items = {}, old = d.inventory || {}; for (const id in old) if (id !== 'spear') items[id] = old[id];
    return Object.assign({}, d, { version: 2, upgraded: true, inventory: { items, gear: [{ uid: 1, id: 'spear', used: 0 }], worn: { weapon: 1 }, level: d.flags.includes('saw-backpack') ? 1 : 0 }, skills: {}, nodes: {}, explored: null, loot: [] });
  },
  older() { for (const key of CONFIG.olderKeys) { const d = this.read(key); if (d && d.version === 1 && Array.isArray(d.flags) && this.looksRight(d)) return this.upgrade(d); } return null; },
  /** { data, status }: status is 'ok', 'none', 'recovered' (backup used) or 'damaged'. */
  load() {
    const main = this.read(CONFIG.saveKey);
    if (this.isValid(main)) return { data: main, status: 'ok' };
    const backup = this.read(CONFIG.backupKey);
    if (main !== null && this.isValid(backup)) return { data: backup, status: 'recovered' };
    if (main === null) { const old = this.older(); if (old) return { data: old, status: 'upgraded' }; }
    return { data: null, status: main === null ? 'none' : 'damaged' };
  },
  save(g) {
    const p = g.player;
    const data = {
      version: this.version, savedAt: Date.now(), playTime: Math.round(g.state.playTime),
      map: g.map.id, player: { x: p.x, y: p.y, health: p.health, stamina: p.stamina, facing: p.facing, hand: p.hand, arrow: p.arrow },
      inventory: g.inventory.serialize(), journal: g.journal.serialize(),
      skills: g.skills.serialize(), nodes: g.gathering.serialize(), explored: g.mapSystem.serialize(), loot: g.loot.serialize(), camps: g.camps.serialize(),
      flags: [...g.state.flags],                         // discoveries, quest progress and defeated enemies
      corpse: g.corpse, dusk: g.dusk, clock: g.clock && Number.isFinite(g.clock.minutes) ? Math.round(g.clock.minutes) : undefined, chapterComplete: g.state.has('chapter-1-complete')
    };
    const old = this.read(CONFIG.saveKey);
    if (this.isValid(old)) this.write(CONFIG.backupKey, old);
    return this.write(CONFIG.saveKey, data);
  }
};

/* Settings are kept separately, so starting a new game never resets them. */
const Settings = {
  defaults: { master: 0.8, music: 0.6, sfx: 0.8, resolution: 1080, needle: true, numbers: true, compass: true, tips: true },
  values: {},
  load() {
    const saved = SaveSystem.read(CONFIG.settingsKey) || {};
    this.values = Object.assign({}, this.defaults);
    for (const k in this.defaults) if (typeof saved[k] === typeof this.defaults[k] && !Number.isNaN(saved[k])) this.values[k] = saved[k];
    for (const k of ['master', 'music', 'sfx']) this.values[k] = clamp(this.values[k], 0, 1);
  },
  set(k, v) { this.values[k] = v; SaveSystem.write(CONFIG.settingsKey, this.values); }
};
