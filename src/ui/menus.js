'use strict';
/*
 * menus.js — title screen, pause, settings and every other full-screen panel.
 *
 * Panels are written in index.html as <section class="panel" id="...">. Buttons have
 * data-action="something", which runs the matching function in `actions` below.
 * Only one panel is visible at a time; while one is open the world stands still.
 */
class Menus {
  constructor(g) {
    this.g = g; this.current = null; this.returnTo = null; this.docResolve = null;
    this.panels = {}; for (const p of document.querySelectorAll('.panel')) this.panels[p.id] = p;
    this.inventoryUI = new InventoryUI(g); this.journalUI = new JournalUI(g); this.mapUI = new MapUI(g);

    this.actions = {
      wake: () => this.open('title'),
      continue: () => g.continueGame(),
      new: () => (SaveSystem.load().data ? this.confirm('Start a new game?', 'Your current save will be replaced at the first checkpoint. One backup copy of it is kept.', 'Start again', () => g.newGame(), 'title') : g.newGame()),
      settings: () => { this.returnTo = this.current; this.open('settings'); },
      back: () => this.back(),
      splash: () => this.open('splash'),
      resume: () => this.close(),
      save: () => this.manualSave(),
      quit: () => this.confirm('Return to the main menu?', 'Anything since your last save or checkpoint will be lost.', 'Return to menu', () => g.toTitle(), 'pause'),
      title: () => g.toTitle(),
      retry: () => g.retry(),
      explore: () => g.keepExploring(),
      yes: () => { const f = this.onYes; this.onYes = null; if (f) f(); },
      no: () => this.open(this.confirmFrom),
      closeDoc: () => this.closeDocument(),
      fullscreen: () => this.toggleFullscreen(),
      help: () => { this.returnTo = this.current; this.open('help'); },
      tipsAgain: () => { g.tutorial.again(); Settings.set('tips', true); this.close(); g.hud.toast('The tips will show again as things come up.'); }
    };
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-action]'); if (!b || b.disabled) return; g.audio.start(); g.audio.play('click'); this.actions[b.dataset.action](); });
    document.addEventListener('mouseover', (e) => { if (e.target.closest && e.target.closest('.panel button')) g.audio.play('hover'); });
    window.addEventListener('keydown', (e) => this.onKey(e));
    this.bindSettings();
  }
  get hidesHud() { return this.current !== null; }

  open(name) {
    for (const k in this.panels) this.panels[k].classList.toggle('open', k === name);
    this.current = name; this.openedAt = performance.now(); this.g.input.release();
    if (name === 'title') this.refreshTitle(); if (name === 'inventory') this.inventoryUI.render(); if (name === 'journal') this.journalUI.render(); if (name === 'map') this.mapUI.render(); if (name === 'settings') this.refreshSettings(); if (name === 'help') this.renderHelp(); if (name === 'ending') { Epilogue.fill(document.getElementById('ending-notes'), this.g.state); document.getElementById('ending-closing').textContent = Purpose.closing; };
    if (name === 'pause') { const ok = this.g.canSave; this.panels.pause.querySelector('[data-action="save"]').disabled = !ok; document.getElementById('save-status').textContent = ok ? '' : 'You cannot save at this moment.'; }
    const first = this.focusables()[0]; if (first) first.focus({ preventScroll: true });
  }
  /** Open the backpack on a particular tab: 'pack', 'make', 'mend' or 'self'. */
  openPack(tab) { this.inventoryUI.tab = tab; this.open('inventory'); }
  close() { for (const k in this.panels) this.panels[k].classList.remove('open'); this.current = null; if (document.activeElement) document.activeElement.blur(); this.g.input.pressed.clear(); }
  back() { this.open(this.returnTo || 'title'); }
  confirm(title, text, yes, action, from) { document.getElementById('confirm-title').textContent = title; document.getElementById('confirm-text').textContent = text; this.panels.confirm.querySelector('[data-action="yes"]').textContent = yes; this.onYes = action; this.confirmFrom = from; this.open('confirm'); }
  focusables() { return this.current ? [...this.panels[this.current].querySelectorAll('button:not([disabled]), input, select')].filter((e) => e.offsetParent !== null) : []; }

  onKey(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (this.current === 'splash') { this.g.audio.start(); if (!e.repeat) { e.preventDefault(); this.actions.wake(); } return; }
    if (!this.current && !this.g.dialogue.active) return;
    const inDialogue = !this.current, list = inDialogue ? [...this.g.dialogue.choicesEl.querySelectorAll('button:not([disabled])')] : this.focusables(), a = document.activeElement, i = list.indexOf(a);
    const step = { ArrowDown: 1, ArrowUp: -1, KeyS: 1, KeyW: -1 }[e.code];
    if (step && list.length && !(a.tagName === 'SELECT')) { e.preventDefault(); list[(i + step + list.length) % list.length].focus(); this.g.audio.play('hover'); }
    if (e.repeat) return;
    if (e.code === 'KeyE' && a && a.tagName === 'BUTTON' && list.includes(a) && performance.now() - (this.openedAt || 0) > 150) { a.click(); this.g.input.consume('interact'); this.g.input.pressed.delete('KeyE'); }
  }
  /** Called by the game when Escape, I or J is pressed while a panel is open. */
  handleKeys(input) {
    const c = this.current, esc = input.wasPressed('pause'); if (performance.now() - this.openedAt < 120) return;
    if (c === 'document') { if (esc) this.closeDocument(); return; }
    if (c === 'inventory' && (esc || input.wasPressed('inventory'))) this.close(); else if (c === 'journal' && (esc || input.wasPressed('journal'))) this.close();
    else if (c === 'inventory' && input.wasPressed('craft')) { if (this.inventoryUI.tab === 'make') this.close(); else this.inventoryUI.show('make'); } else if (c === 'map' && (esc || input.wasPressed('map'))) this.close(); else if ((c === 'inventory' || c === 'journal') && input.wasPressed('map')) this.open('map'); else if (c === 'map' && input.wasPressed('inventory')) this.open('inventory'); else if (c === 'map' && input.wasPressed('journal')) this.open('journal');
    else if (c === 'inventory' && input.wasPressed('journal')) this.open('journal'); else if (c === 'journal' && input.wasPressed('inventory')) this.open('inventory');
    else if (esc && c === 'pause') this.close(); else if (esc && c === 'settings') this.back(); else if (esc && c === 'confirm') this.open(this.confirmFrom);
  }

  refreshTitle() {
    const { data, status } = SaveSystem.load(), b = this.panels.title.querySelector('[data-action="continue"]'), s = document.getElementById('title-status'); b.disabled = !data;
    const q = data && data.flags ? (() => { const st = new GameState(); st.flags = new Set(data.flags); const l = new QuestLog(st); l.check(true); return l.current; })() : null, mins = data ? Math.max(1, Math.round(data.playTime / 60)) : 0;
    s.textContent = status === 'damaged' ? 'The save could not be read. It has been left untouched until you start a new game.' : status === 'upgraded' ? 'Continue brings your version 1 save into version 2. The original is kept as it was.' : status === 'recovered' ? 'The latest save was damaged. Continue uses the backup.' : data ? `${data.chapterComplete ? 'Chapter 1 complete' : q ? q.title.replace(/\.$/, '') : ''}, ${mins} min played` : '';
    if (data) setTimeout(() => { if (this.current === 'title') b.focus({ preventScroll: true }); }, 0);
  }
  manualSave() { const ok = this.g.save(); document.getElementById('save-status').textContent = ok ? 'Game saved.' : 'The browser refused to save. Private windows and full storage can cause this.'; }

  showDocument(id) {
    const d = DOCUMENTS[id]; document.getElementById('doc-title').textContent = d.title; document.getElementById('doc-source').textContent = d.source;
    const t = document.getElementById('doc-text'); t.innerHTML = ''; for (const line of d.text) { const p = document.createElement('p'); p.textContent = line; t.appendChild(p); }
    this.open('document'); return new Promise((r) => { this.docResolve = r; });
  }
  closeDocument() { const r = this.docResolve; this.docResolve = null; this.close(); this.g.audio.play('page'); if (r) r(); }

  /** Pause > Help: the two goals, then every lesson, learned or not. */
  renderHelp() {
    const s = this.g.state, goals = document.getElementById('help-goals'); goals.textContent = s.has('opening-done') ? Purpose.now(s).map((n) => `${n.title}: ${n.text}`).join('   ') : '';
    this.g.tutorial.renderHelp(document.getElementById('help-lessons'));
  }
  /* ---------- Settings ---------- */
  bindSettings() {
    for (const k of ['master', 'music', 'sfx']) document.getElementById('set-' + k).addEventListener('input', (e) => { Settings.set(k, Number(e.target.value) / 100); document.getElementById('out-' + k).textContent = e.target.value; this.g.audio.start(); this.g.audio.applySettings(); if (k !== 'music') this.g.audio.play('hover'); });
    document.getElementById('set-resolution').addEventListener('change', (e) => { Settings.set('resolution', Number(e.target.value)); this.g.resize(); });
    for (const k of ['needle', 'numbers', 'compass', 'tips']) document.getElementById('set-' + k).addEventListener('change', (e) => Settings.set(k, e.target.checked));
    document.addEventListener('fullscreenchange', () => this.refreshSettings()); document.addEventListener('webkitfullscreenchange', () => this.refreshSettings());
  }
  refreshSettings() {
    const v = Settings.values; for (const k of ['master', 'music', 'sfx']) { const n = Math.round(v[k] * 100); document.getElementById('set-' + k).value = n; document.getElementById('out-' + k).textContent = n; }
    document.getElementById('set-resolution').value = String(v.resolution); document.getElementById('set-needle').checked = v.needle; document.getElementById('set-numbers').checked = v.numbers; document.getElementById('set-compass').checked = v.compass; document.getElementById('set-tips').checked = v.tips;
    const b = document.getElementById('set-fullscreen'), d = document, can = d.fullscreenEnabled || d.webkitFullscreenEnabled; b.disabled = !can; b.textContent = !can ? 'Not supported' : d.fullscreenElement || d.webkitFullscreenElement ? 'On' : 'Off';
  }
  toggleFullscreen() {
    const d = document, r = d.documentElement;
    try { const x = d.fullscreenElement || d.webkitFullscreenElement ? (d.exitFullscreen || d.webkitExitFullscreen).call(d) : (r.requestFullscreen || r.webkitRequestFullscreen).call(r); if (x && x.catch) x.catch(() => this.g.hud.toast('Fullscreen is not available here.')); } catch (e) { this.g.hud.toast('Fullscreen is not available here.'); }
  }
}
