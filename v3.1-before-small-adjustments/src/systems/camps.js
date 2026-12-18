'use strict';
/*
 * camps.js (system) — the camps while you play: who is alive in them, what has been
 * taken, whether they are yours, and when they fill up again.
 *
 * Creatures are only made when you come within `near` of a camp, and put away again
 * when you are well clear, so twelve camps cost nothing while you are elsewhere.
 * What is remembered between visits, and in the save, is small:
 *   dead      ids of the people who have died (this wave)
 *   used      logs rolled, chimes cut, sacks taken, stones put out, cage opened
 *   looted    the chest has been opened (it is never filled again)
 *   cleared   playTime when the last of them fell, or null
 *   wave      how many times it has been lived in again
 */
class Camp {
  constructor(def) { this.def = def; this.x = def.x; this.y = def.y; this.reset(); }
  reset() { this.dead = new Set(); this.used = new Set(); this.looted = false; this.clearedAt = null; this.wave = 0; this.found = false; this.hasKey = false; this.silenced = false; this.people = []; this.rung = false; this.mood = 0; this.secret = false; }
  get site() { return game.maps.island.camps[this.def.id]; }
  get cleared() { return this.clearedAt !== null || this.def.size === 'empty'; }
  get alive() { return this.people.filter((e) => !e.dead && !e.remove); }
  get horn() { return this.site.horn; }
  get beaconsLit() { return this.site.obelisks.filter((o) => !this.used.has(o.key)).length; }
  /** Who still counts: reserves only once they have been called. */
  get standing() { return this.def.people.filter(([id, , , , , o = {}]) => !this.dead.has(id) && (!o.reserve || this.rung)); }

  /* ---------- Waking and sleeping ---------- */
  spawn(g) {
    const night = g.dusk > 0.62; this.rung = false;
    for (const [id, kind, job, dx, dy, o = {}] of this.def.people) {
      if (this.dead.has(id) || o.reserve) continue; const m = Object.assign({ id, x: this.x + dx, y: this.y + dy, job: night && o.night ? o.night : job }, o);
      if (m.path) m.path = o.path.map(([a, b]) => ({ x: this.x + a, y: this.y + b })); if (m.facing === undefined) m.facing = Math.atan2(-dy, -dx);
      const e = new Raider(kind, m, this); if (!o.perch) { for (let i = 0; i < 6; i++) Collision.resolve(e, e.radius, g.map); e.homeX = e.x; e.homeY = e.y; } this.people.push(e); g.enemies.push(e);
    }
  }
  despawn(g) { for (const e of this.people) e.remove = true; this.people = []; }
  /** The alarm brings people from further off. They walk in from the edge, already angry. */
  reserves(g) {
    for (const [id, kind, , dx, dy, o = {}] of this.def.people) { if (!o.reserve || this.dead.has(id)) continue; const q = Wildlands.free(g.map, this.x + dx, this.y + dy, 16), e = new Raider(kind, { id, x: q.x, y: q.y, job: 'guard' }, this); e.homeX = this.x + dx * 0.4; e.homeY = this.y + dy * 0.4; this.people.push(e); g.enemies.push(e); e.join(g.player, g); }
  }

  /* ---------- Talking to each other ---------- */
  /** Someone has seen you. Everyone close enough to hear the shout joins in. */
  called(from, g) {
    this.mood = 3; for (const e of this.alive) if (e !== from && e.level < 3 && distance(e.x, e.y, from.x, from.y) < (e.asleep ? 260 : 440)) e.join(g.player, g);
  }
  /** An arrow came out of nowhere: the others go to look too. */
  worry(from, at, g) { for (const e of this.alive) if (e !== from && e.level < 2 && distance(e.x, e.y, from.x, from.y) < 320 && !e.asleep) e.goSearch(at, g); }
  scouts(e) { return this.alive.filter((o) => o !== e && (o.state === 'investigate' || o.state === 'search')).length; }
  wantsHorn(e) { return this.horn && !this.silenced && !this.rung && !e.perch && this.alive.length > 1 && !this.alive.some((o) => o.state === 'horn') && distance(e.x, e.y, this.horn.x, this.horn.y) < 360; }
  sound(g) {
    if (this.rung) return; this.rung = true; const h = this.horn; g.audio.play(h.kind === 'drum' ? 'drum' : 'horn'); g.hud.whisper(h.kind === 'drum' ? 'A drum. The whole camp has heard it.' : 'A horn. The whole camp has heard it.');
    for (const e of this.alive) e.join(g.player, g); this.reserves(g);
  }
  /** At most two attack at once. The rest circle, and wait for an opening. */
  mayStrike(e) { return this.alive.filter((o) => o !== e && !o.spec.keep && ['windup', 'blow'].includes(o.state)).length < 2; }

  fell(e, g) {
    this.dead.add(e.member.id); if (e.member.key && this.def.size !== 'small') { this.hasKey = true; g.wait(0.6).then(() => g.hud.toast('It was carrying a key.')); }
    if (!this.cleared && this.standing.length === 0 && !this.alive.some((o) => o !== e)) this.clear(g);
  }
  /** The last of them is down. No fanfare: the camp just changes. */
  clear(g) {
    this.clearedAt = Math.round(g.state.playTime); this.mood = 0; this.found = true; g.state.set('cleared-' + this.def.id); g.state.set('cleared-any');
    g.wait(2.2).then(() => { if (this.def.after) g.hud.whisper(this.def.after); }); g.camps.saveWhenCalm = true;
    if (g.journal.discover('camp-' + this.def.id)) g.hud.journalNote();
  }

  serialize() { return { dead: [...this.dead], used: [...this.used], looted: this.looted, cleared: this.clearedAt, wave: this.wave, found: this.found, key: this.hasKey, silenced: this.silenced, secret: this.secret }; }
  load(d) {
    this.reset(); if (!d || typeof d !== 'object') return; const ids = new Set(this.def.people.map((p) => p[0])), keys = (a, ok) => (Array.isArray(a) ? a.filter((k) => typeof k === 'string' && ok(k)) : []);
    this.dead = new Set(keys(d.dead, (k) => ids.has(k))); this.used = new Set(keys(d.used, () => true)); this.looted = !!d.looted; this.clearedAt = Number.isFinite(d.cleared) ? d.cleared : null; this.wave = Number.isInteger(d.wave) ? d.wave : 0;
    this.found = !!d.found; this.hasKey = !!d.key; this.silenced = !!d.silenced; this.secret = !!d.secret;
  }
}

class CampSystem {
  constructor(g) { this.g = g; this.list = CAMPS.map((d) => new Camp(d)); this.near = 1050; this.far = 1500; this.hidden = false; this.timer = 0; this.calm = 0; }
  get(id) { return this.list.find((c) => c.def.id === id); }
  reset() { for (const c of this.list) c.reset(); this.saveWhenCalm = false; this.hidden = false; }
  /** A new map was loaded: the enemy list is empty, so nobody is standing about. */
  onMap() { for (const c of this.list) c.people = []; }

  update(dt) {
    const g = this.g, p = g.player; if (g.map.id !== 'island') return; this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.25; this.hidden = this.inCover(g);
      for (const c of this.list) {
        const d = distance(p.x, p.y, c.x, c.y);
        if (!c.people.length && d < this.near && c.def.people.length) { this.refill(c, g); c.spawn(g); } else if (c.people.length && d > this.far && !c.alive.some((e) => e.level === 3)) c.despawn(g);
        if (!c.found && d < c.def.r + 140 && g.mode === 'play' && g.state.has('opening-done')) { c.found = true; g.state.set('found-' + c.def.id); g.hud.showRegion(c.def.name); g.mapSystem.reveal(c.x, c.y, c.def.r + 200); }
      }
    }
    // Things set off by walking past them.
    for (const c of this.list) { if (!c.people.length) continue; for (const ch of c.site.chimes) { if (c.used.has(ch.key) || distance(p.x, p.y, ch.x, ch.y) > 34 || p.sneaking || (ch.next || 0) > g.time) continue; ch.next = g.time + 3; g.audio.play('chimes'); g.noise(ch.x, ch.y, 440, { thing: true }); g.state.set('rang-chimes'); } }
    // Fight music, and a save once the fighting is over.
    const fight = g.enemies.some((e) => e instanceof Raider && e.engaged); if (fight) { this.calm = 0; if (g.audio.music !== 'combat' && !(g.hollowfang && g.hollowfang.fighting)) g.audio.setMusic('combat'); } else if (g.audio.music === 'combat' && !(g.hollowfang && g.hollowfang.fighting) && (this.calm += dt) > 3) g.audio.setMusic('explore');
    if (this.saveWhenCalm && !g.inCombat && g.mode === 'play' && !g.dialogue.active) { this.saveWhenCalm = false; g.autosave(); }
  }
  /** Living in again: enough time has passed and you are nowhere near. Unique people and the chest never come back. */
  refill(c, g) {
    if (!c.cleared || !c.def.returns || g.state.playTime - c.clearedAt < c.def.returns) return;
    c.wave++; c.clearedAt = null; c.hasKey = false; c.silenced = false; c.dead = new Set(c.def.people.filter((m) => m[5] && m[5].unique).map((m) => m[0])); for (const k of [...c.used]) if (!k.startsWith('obelisk')) c.used.delete(k);
  }
  /** Crouched in a bush or in reeds, you are hard to see from more than a step away. */
  inCover(g) {
    const p = g.player; if (!p.sneaking) return false; const S = Sprites.set, R = Wilds.set.reeds; let hid = false;
    g.map.props.forEach(p.x - 40, p.y - 40, p.x + 40, p.y + 40, (o) => { if (!hid && (S.bush.includes(o.sprite) || R.includes(o.sprite) || S.fern.includes(o.sprite)) && distance(o.x, o.y, p.x, p.y) < 26 * (o.scale || 1)) hid = true; }); return hid;
  }
  /** Some places carry sound further than others. */
  echo(x, y) { for (const c of this.list) if (c.def.echo && !c.cleared && distance(x, y, c.x, c.y) < c.def.r + 220) return c.def.echo; return 1; }

  landmarks() { return this.list.filter((c) => c.found).map((c) => ({ id: 'camp-' + c.def.id, name: c.def.name, x: c.x, y: c.y, icon: c.cleared ? (c.def.size === 'empty' ? 'tent' : 'tentDone') : 'tent' })); }
  serialize() { const o = {}; for (const c of this.list) o[c.def.id] = c.serialize(); return o; }
  load(d) { for (const c of this.list) c.load(d && d[c.def.id]); }
}
