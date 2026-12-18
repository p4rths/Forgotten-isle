'use strict';
/*
 * hud.js — information shown while playing: health, stamina, objective, prompts,
 * and brief messages. These are ordinary HTML elements placed over the canvas.
 * We only touch them when a value changes, because updating HTML is slow.
 */
class Hud {
  constructor(g) {
    this.g = g;
    const $ = (id) => document.getElementById(id);
    this.el = { root: $('hud'), health: $('health-fill'), healthGhost: $('health-ghost'), stamina: $('stamina-fill'), staminaBar: $('stamina'), objective: $('objective'), objText: $('objective-text'), objHint: $('objective-hint'), needle: $('needle'), prompt: $('prompt'), promptText: $('prompt-text'), toasts: $('toasts'), region: $('region'), hint: $('hint'), whisper: $('whisper'), card: $('card'), cardOver: $('card-over'), cardMain: $('card-main'), boss: $('boss'), bossFill: $('boss-fill'), note: $('journal-note'), skip: $('skip'), debug: $('debug'), hand: $('hand'), caption: $('caption') };
    this.last = {}; this.boss = null; this.timers = {};
  }
  /** Change something only if it is different from last time. */
  put(key, value, apply) { if (this.last[key] !== value) { this.last[key] = value; apply(value); } }
  reset() {
    this.boss = null; this.el.boss.classList.remove('show'); this.el.toasts.innerHTML = '';
    this.clearWords(); for (const k of ['region', 'hint', 'whisper', 'card', 'note', 'objective']) this.el[k].classList.remove('show');
    this.ghost = 100; this.last.hand = null; if (this.g.story) this.g.story.drills.key = null; document.getElementById('drills').classList.remove('show');
  }
  update(dt) {
    const g = this.g, p = g.player, E = this.el;
    this.put('visible', g.mode === 'play' && !g.menus.hidesHud, (v) => E.root.classList.toggle('show', v));
    this.put('most', `${p.maxHealth} ${p.maxStamina}`, () => { E.health.parentElement.style.width = `${p.maxHealth}%`; E.staminaBar.style.width = `${p.maxStamina * 0.8}%`; });        // the bars grow as you do
    this.put('hp', Math.round(p.health) / p.maxHealth, (v) => { E.health.style.transform = `scaleX(${v})`; E.health.parentElement.classList.toggle('low', v <= 0.3); }); this.put('poison', p.poisonTime > 0, (v) => E.health.parentElement.classList.toggle('poisoned', v));
    this.ghost = p.health > (this.ghost || 0) ? p.health : Math.max(p.health, (this.ghost || 100) - dt * 28); this.put('ghost', Math.round(this.ghost) / p.maxHealth, (v) => { E.healthGhost.style.transform = `scaleX(${Math.min(1, v)})`; });
    this.put('st', Math.round(p.stamina) / p.maxStamina, (v) => { E.stamina.style.transform = `scaleX(${v})`; }); this.put('hand', this.handText(g), (v) => { E.hand.textContent = v; }); this.weapons(g); g.story.drills.panel(g);
    this.put('stFull', p.stamina >= p.maxStamina - 0.5, (v) => E.staminaBar.classList.toggle('full', v));
    const near = g.playerHasControl ? g.near : null, work = g.gathering.work;
    this.put('prompt', !!near, (v) => E.prompt.classList.toggle('show', v));
    if (near) this.put('label', near.label || 'Look', (v) => { E.promptText.textContent = v; }); this.put('work', work ? Math.round(work.t / NODES[work.n.type].seconds * 20) / 20 : 0, (v) => { E.prompt.style.setProperty('--work', v); });
    if (near) {                                               // keep the prompt above the object
      const c = g.camera, r = g.canvas.getBoundingClientRect(), x = (near.x - c.left) / c.viewW * r.width, y = (near.y - c.top) / c.viewH * r.height;
      E.prompt.style.transform = `translate(${Math.round(x)}px, ${Math.round(y - 58)}px) translate(-50%, -100%)`;
    }
    if (this.boss) { this.put('boss', Math.round(this.boss.health / this.boss.maxHealth * 1000), (v) => { E.bossFill.style.transform = `scaleX(${v / 1000})`; }); }
    const q = g.quests.current, t = q && q.target && Settings.values.needle ? q.target(g.map.places) : null, far = t && distance(p.x, p.y, t.x, t.y) > 130;
    this.put('needle', !!far, (v) => E.needle.classList.toggle('show', v));
    if (far) this.put('angle', Math.round(Math.atan2(t.y - p.y, t.x - p.x) * 180 / Math.PI + 90), (v) => { E.needle.style.transform = `rotate(${v}deg)`; });
    if (q && E.objective.classList.contains('show')) this.put('hintText', q.hint ? q.hint() : '', (v) => { E.objHint.textContent = v; });
    Purpose.update(g);
    this.put('skip', g.mode === 'cutscene' && g.skippable && !g.skipping, (v) => E.skip.classList.toggle('show', v));
    if (g.debug) E.debug.textContent = `${Math.round(g.loop.fps)} fps  ${g.loop.workMs.toFixed(1)} ms  ${g.renderer.drawn} drawn  x ${p.x | 0} y ${p.y | 0}  ${g.regionName || ''}`;
    this.put('debug', !!g.debug, (v) => E.debug.classList.toggle('show', v));
  }
  flash(key, seconds) { const el = this.el[key]; el.classList.add('show'); clearTimeout(this.timers[key]); this.timers[key] = setTimeout(() => el.classList.remove('show'), seconds * 1000); }
  /** What is in your hand, and anything about it worth knowing. */
  handText(g) {
    const p = g.player, inv = g.inventory, piece = inv.inSlot(p.hand === 'bow' ? 'bow' : 'weapon'); if (!piece) return p.sneaking ? (g.camps.hidden ? 'hidden' : 'moving quietly') : ''; const parts = [p.sneaking ? (g.camps.hidden ? 'hidden' : 'moving quietly') : '', p.hand === 'bow' ? ITEMS[p.arrow].name : ''];
    for (const s of ['weapon', 'bow', 'shield', 'armour']) { const q = inv.inSlot(s); if (q && inv.isBroken(q)) parts.push(`${ITEMS[q.id].name} is broken`); } if (p.poisonTime > 0) parts.push(`poisoned, ${Math.ceil(p.poisonTime)} s`); return parts.filter(Boolean).join('   ');
  }
  /** The two boxes beside the health bar: 1 is the weapon, 2 the bow. The one in your hand is lit. */
  weapons(g) {
    const p = g.player, inv = g.inventory, box = document.getElementById('arms'), slots = ['weapon', 'bow'].map((s) => inv.inSlot(s)), n = inv.count(p.arrow), key = slots.map((q) => (q ? q.id + Math.round(inv.condition(q) * 20) : '-')).join() + p.hand + p.arrow + n;
    this.put('arms', key, () => {
      box.innerHTML = ''; slots.forEach((q, i) => {
        if (!q) return; const d = document.createElement('div'), c = makeCanvas(96, 96), x = c.getContext('2d'); d.className = `arm ${(i === 1) === (p.hand === 'bow') ? 'on' : ''}`; d.title = ITEMS[q.id].name;
        x.translate(48, 48); x.scale(1.3, 1.3); ITEMS[q.id].icon(x); const k = document.createElement('kbd'), w = document.createElement('i'); k.textContent = i + 1; w.style.transform = `scaleX(${inv.condition(q)})`; w.className = inv.condition(q) <= 0.25 ? 'worn' : ''; d.append(c, k, w);
        if (i === 1) { const a = document.createElement('b'); a.textContent = n; a.style.color = n ? ARROWS[p.arrow].colour : ''; d.appendChild(a); } box.appendChild(d);
      });
    });
  }
  popup(x, y, text, cls) { if (cls !== 'good' && cls !== 'bad' && Settings.values.numbers === false) return; this.g.popups.push({ x: x + (Math.random() - 0.5) * 14, y, text, cls, t: 0 }); if (this.g.popups.length > 24) this.g.popups.shift(); }
  packFull() { if (this.fullAt && this.g.time - this.fullAt < 1.5) return; this.fullAt = this.g.time; this.g.audio.play('deny'); this.toast(this.g.inventory.level ? 'Your pack is full.' : 'Your pockets are full. You need something to carry things in.', 'bad'); }
  toast(text, cls = '') { const d = document.createElement('div'); d.className = `toast ${cls}`; d.textContent = text; this.el.toasts.appendChild(d); while (this.el.toasts.children.length > 4) this.el.toasts.firstChild.remove(); setTimeout(() => d.remove(), 3400); }
  hint(text, seconds) { this.el.hint.textContent = text; this.flash('hint', seconds); }
  whisper(text) { this.el.whisper.textContent = text; this.flash('whisper', 3.6); }
  showRegion(name) { this.el.region.textContent = name; this.flash('region', 3.6); }
  journalNote() { this.flash('note', 2.6); }
  staminaWarning() { const b = this.el.staminaBar; b.classList.remove('warn'); void b.offsetWidth; b.classList.add('warn'); this.g.audio.play('deny'); }
  setObjective(q, announce) {
    this.el.objective.classList.toggle('show', !!q); if (!q) return;
    this.el.objText.textContent = q.title; this.last.hintText = null;
    if (announce) { this.g.audio.play('quest'); const o = this.el.objective; o.classList.remove('new'); void o.offsetWidth; o.classList.add('new'); }
  }
  showBoss(b) { this.boss = b; this.last.boss = null; this.el.boss.classList.add('show'); }
  hideBoss() { this.boss = null; this.el.boss.classList.remove('show'); }
  /**
   * Words at the bottom of a scene that come and go by themselves. With `distort` some
   * letters keep dropping out, like a voice on a bad line.
   */
  async caption(text, { hold = 2.4, distort = 0, voice = false } = {}) {
    const el = this.el.caption; el.textContent = ''; el.classList.toggle('voice', voice); let next = 0;
    const letters = [...text].map((c) => { const s = document.createElement('span'); s.textContent = c; el.appendChild(s); return s; }); el.classList.add('show');
    await this.g.tween(hold + 0.5, distort ? () => { if (this.g.time < next) return; next = this.g.time + 0.07; for (const s of letters) s.style.opacity = Math.random() < distort * 0.3 ? 0.08 + Math.random() * 0.4 : 1; } : null);
    el.classList.remove('show'); await this.g.wait(0.6);
  }
  /** Tips and place names would lie on top of a scene's own words. */
  clearHints() { for (const k of ['hint', 'region', 'whisper']) this.el[k].classList.remove('show'); }
  clearWords() { this.el.caption.classList.remove('show'); this.el.card.classList.remove('show'); }
  /** Large centred words, used by cutscenes. Finishes when the words have faded. */
  async card(text, { over = '', small = false, hold = 2.5 } = {}) {
    const c = this.el.card; this.el.cardMain.textContent = text; this.el.cardOver.textContent = over; c.classList.toggle('small', small); c.classList.add('show');
    await this.g.wait(hold + 1.2); c.classList.remove('show'); await this.g.wait(1.3);
  }
}
