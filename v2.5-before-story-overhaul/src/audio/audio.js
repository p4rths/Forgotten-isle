'use strict';
/*
 * audio.js — every sound in the game, generated while you play.
 *
 * There are no audio files. Sounds are built from two ingredients: oscillators
 * (pure tones) and noise (hiss), shaped by filters and volume curves. Wind is
 * noise through a moving filter; a footstep is a 60-millisecond puff of noise.
 *
 * If the browser has no Web Audio, every function here quietly does nothing.
 */
class AudioSystem {
  constructor() { this.ctx = null; this.ready = false; this.music = 'none'; this.levels = {}; this.musicTimer = 2; this.birdTimer = 2; this.beat = 0; }

  /** Browsers only allow sound after a click or key press, so this is called then. */
  start() {
    if (this.ready) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    if (this.failed) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { this.failed = true; return; }
      const c = this.ctx = new AC();
      this.master = c.createGain(); this.musicBus = c.createGain(); this.sfxBus = c.createGain();
      const limiter = c.createDynamicsCompressor(); limiter.threshold.value = -12; limiter.ratio.value = 8;
      this.musicBus.connect(this.master); this.sfxBus.connect(this.master); this.master.connect(limiter); limiter.connect(c.destination);

      this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      // Reverb: an echo made of fading noise.
      this.reverb = c.createConvolver(); const ir = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const b = ir.getChannelData(ch); for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 2.8); }
      this.reverb.buffer = ir; this.reverbOut = c.createGain(); this.reverbOut.gain.value = 0.5; this.reverb.connect(this.reverbOut); this.reverbOut.connect(this.sfxBus);
      this.musicVerb = c.createConvolver(); this.musicVerb.buffer = ir; const mv = c.createGain(); mv.gain.value = 0.8; this.musicVerb.connect(mv); mv.connect(this.musicBus);

      this.buildAmbience(); this.ready = true; this.applySettings();
    } catch (e) { this.failed = true; this.ready = false; console.warn('Sound is unavailable:', e.message); }
  }
  applySettings() {
    if (!this.ready) return;
    const s = Settings.values, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(s.master, t, 0.05); this.musicBus.gain.setTargetAtTime(s.music, t, 0.05); this.sfxBus.gain.setTargetAtTime(s.sfx, t, 0.05);
  }

  /* ---------- Continuous background sounds ---------- */
  loop(name, type, freq, q, lfoRate, lfoDepth, swellRate) {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), swell = c.createGain(), g = c.createGain();
    src.buffer = this.noise; src.loop = true; src.playbackRate.value = 0.7 + Math.random() * 0.3; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = lfoRate; depth.gain.value = lfoDepth; lfo.connect(depth); depth.connect(f.frequency); lfo.start();
    if (swellRate) { const s = c.createOscillator(), sd = c.createGain(); swell.gain.value = 0.55; sd.gain.value = 0.45; s.frequency.value = swellRate; s.connect(sd); sd.connect(swell.gain); s.start(); }
    src.connect(f); f.connect(swell); swell.connect(g); g.connect(this.sfxBus); src.start(); this.levels[name] = g;
  }
  buildAmbience() {
    const c = this.ctx;
    this.loop('rain', 'highpass', 1900, 0.3, 0.21, 500, 0.19);
    this.loop('surf', 'lowpass', 520, 0.4, 0.11, 260, 0.117); this.loop('surf2', 'bandpass', 1500, 0.5, 0.083, 700, 0.083);
    this.loop('wind', 'bandpass', 420, 1.4, 0.07, 210, 0.05); this.loop('leaves', 'highpass', 3600, 0.3, 0.13, 900, 0.16);
    const drone = c.createGain(); drone.gain.value = 0;
    for (const [f, a] of [[41.2, 0.5], [61.8, 0.28], [82.7, 0.2], [123.2, 0.06]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.value = a; o.connect(g); g.connect(drone); o.start(); }
    drone.connect(this.sfxBus); this.levels.drone = drone;
    const cr = c.createOscillator(), tr = c.createOscillator(), tg = c.createGain(), cg = c.createGain(); cr.frequency.value = 4300; tr.type = 'square'; tr.frequency.value = 17; tg.gain.value = 0.5; const am = c.createGain(); am.gain.value = 0.5; tr.connect(tg); tg.connect(am.gain); cr.connect(am); cg.gain.value = 0; am.connect(cg); cg.connect(this.sfxBus); cr.start(); tr.start(); this.levels.crickets = cg;
  }
  /** Called every frame. `env` describes where the player is, each value 0..1. */
  update(dt, env) {
    if (!this.ready) return;
    const t = this.ctx.currentTime, set = (n, v) => this.levels[n].gain.setTargetAtTime(v, t, 0.7);
    this.envTimer = (this.envTimer || 0) - dt;
    if (this.envTimer <= 0) {
      this.envTimer = 0.15;
      set('surf', env.sea * 0.5); set('surf2', env.sea * env.sea * 0.13); set('wind', env.wind * 0.5); set('rain', (env.rain || 0) * 0.16); set('leaves', env.forest * 0.05 * (1 - env.dread * 0.6));
      set('drone', env.cave * 0.3 + env.dread * 0.15); set('crickets', env.night * env.forest * (1 - env.dread) * 0.012);
    }
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = 1.6 + Math.random() * 5;
      const birds = (1 - env.dread) * (1 - env.night) * (1 - env.cave);
      if (Math.random() < birds) { if (env.sea > 0.45 && Math.random() < 0.5) this.gull(); else if (env.forest > 0.2 || Math.random() < 0.4) this.songbird(); }
      if (env.cave > 0.5 && Math.random() < 0.6) this.tone(1300 + Math.random() * 900, 0.16, { type: 'sine', vol: 0.05, slide: 0.55, verb: 1 });
    }
    this.updateMusic(dt);
  }

  /* ---------- Building blocks ---------- */
  out(node, vol, verb, pan, bus) {
    const c = this.ctx, g = c.createGain(); g.gain.value = vol; node.connect(g); let last = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); last = p; }
    last.connect(bus || this.sfxBus); if (verb) { const v = c.createGain(); v.gain.value = verb; last.connect(v); v.connect(bus === this.musicBus ? this.musicVerb : this.reverb); }
  }
  tone(freq, time, o = {}) {
    const c = this.ctx, t = c.currentTime + (o.delay || 0), osc = c.createOscillator(), g = c.createGain(), attack = o.attack || 0.005;
    osc.type = o.type || 'triangle'; osc.frequency.setValueAtTime(freq, t); if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * o.slide), t + time);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + time);
    osc.connect(g); this.out(g, o.vol === undefined ? 0.2 : o.vol, o.verb, o.pan, o.bus); osc.start(t); osc.stop(t + attack + time + 0.05);
  }
  hiss(freq, time, o = {}) {
    const c = this.ctx, t = c.currentTime + (o.delay || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), attack = o.attack || 0.003;
    s.buffer = this.noise; f.type = o.filter || 'bandpass'; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(freq, t); if (o.slide) f.frequency.exponentialRampToValueAtTime(Math.max(30, freq * o.slide), t + time);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + time);
    s.connect(f); f.connect(g); this.out(g, o.vol === undefined ? 0.2 : o.vol, o.verb, o.pan); s.start(t, Math.random() * 3); s.stop(t + attack + time + 0.05);
  }
  shaper(amount) {
    const s = this.ctx.createWaveShaper(), n = 512, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / n * 2 - 1; curve[i] = (1 + amount) * x / (1 + amount * Math.abs(x)); }
    s.curve = curve; return s;
  }
  /** A throat: a buzzing tone and breath, roughened by a fast wobble. */
  throat(f0, f1, time, o = {}) {
    const c = this.ctx, t = c.currentTime, osc = c.createOscillator(), sub = c.createOscillator(), n = c.createBufferSource(), ng = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), am = c.createGain(), f = c.createBiquadFilter(), g = c.createGain(), sh = this.shaper(o.drive || 6);
    osc.type = 'sawtooth'; sub.type = 'square'; n.buffer = this.noise; n.loop = true; ng.gain.value = o.breath || 0.35; f.type = 'lowpass'; f.Q.value = 3;
    for (const [x, k] of [[osc, 1], [sub, 0.5]]) { x.frequency.setValueAtTime(f0 * k, t); x.frequency.linearRampToValueAtTime(f1 * k, t + time * 0.4); x.frequency.linearRampToValueAtTime(f0 * 0.7 * k, t + time); }
    f.frequency.setValueAtTime(o.bright || 500, t); f.frequency.linearRampToValueAtTime((o.bright || 500) * 1.9, t + time * 0.4); f.frequency.linearRampToValueAtTime((o.bright || 500) * 0.6, t + time);
    lfo.frequency.value = o.rasp || 27; lg.gain.value = 0.4; am.gain.value = 0.6; lfo.connect(lg); lg.connect(am.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + time * 0.25); g.gain.setValueAtTime(1, t + time * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + time);
    osc.connect(am); sub.connect(am); n.connect(ng); ng.connect(am); am.connect(sh); sh.connect(f); f.connect(g); this.out(g, o.vol || 0.3, o.verb === undefined ? 0.35 : o.verb);
    for (const x of [osc, sub, n, lfo]) { x.start(t); x.stop(t + time + 0.05); }
  }
  songbird() { const b = 2300 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 4), pan = Math.random() * 1.6 - 0.8, v = 0.012 + Math.random() * 0.02; for (let i = 0; i < n; i++) this.tone(b * (1 + (i % 2) * 0.16), 0.09, { type: 'sine', delay: i * 0.13, slide: 0.8 + Math.random() * 0.5, vol: v, verb: 0.6, pan }); }
  gull() { const pan = Math.random() * 1.6 - 0.8; for (let i = 0; i < 3; i++) this.tone(1150 - i * 70, 0.26, { type: 'sawtooth', delay: i * 0.34, slide: 0.68, attack: 0.04, vol: 0.009, verb: 0.8, pan }); }

  /** Cut off whatever is sounding, for example when a scene is skipped. It fades back in. */
  hush() { if (!this.ready) return; const t = this.ctx.currentTime, g = this.sfxBus.gain; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.03); g.setTargetAtTime(Settings.values.sfx, t + 1.2, 0.4); }

  /* ---------- One-off sounds ---------- */
  play(name, o = {}) {
    if (!this.ready) return;
    try { if (this.sounds[name]) this.sounds[name].call(this, o); } catch (e) { /* a failed sound must never stop the game */ }
  }
  /** Distant, unsettling noises for the forest. */
  far(name, pan) { this.play(name, { pan, far: true }); }

  /* ---------- Music: sparse notes, only now and then ---------- */
  setMusic(m) { this.music = m; this.musicTimer = m === 'combat' ? 0.1 : 1.5; this.beat = 0; }
  updateMusic(dt) {
    this.musicTimer -= dt; if (this.musicTimer > 0 || this.music === 'none') return;
    const bus = this.musicBus, scale = [110, 130.8, 146.8, 164.8, 196, 220, 261.6, 293.7];
    const pick = () => scale[Math.floor(Math.random() * scale.length)];
    if (this.music === 'combat') {
      const b = this.beat++ % 8; this.musicTimer = 0.29;
      if ([0, 3, 6].includes(b)) this.tone(b === 0 ? 62 : 74, 0.4, { type: 'sine', slide: 0.55, vol: 0.5, bus, verb: 0.15 });
      if (b === 4) this.tone(110, 0.14, { type: 'triangle', slide: 0.5, vol: 0.22, bus }); if (b === 0) this.tone([55, 55, 65.4, 51.9][Math.floor(this.beat / 8) % 4], 2.2, { type: 'sawtooth', attack: 0.3, vol: 0.035, bus, verb: 0.4 });
      return;
    }
    const eerie = this.music === 'mystery';
    this.musicTimer = eerie ? 4 + Math.random() * 5 : 5 + Math.random() * 8; const f = pick();
    this.tone(f, 4.5, { type: 'sine', attack: eerie ? 1.2 : 0.03, vol: 0.1, bus, verb: 0.9 }); this.tone(f * 2.003, 2.8, { type: 'sine', attack: eerie ? 1.4 : 0.02, vol: 0.026, bus, verb: 0.9 });
    if (Math.random() < 0.6) this.tone(f * (eerie ? 1.414 : 1.5), 4, { type: 'sine', attack: eerie ? 1.5 : 0.05, delay: 0.6 + Math.random(), vol: 0.055, bus, verb: 0.9 });
  }

  /**
   * The voice. Speech is a buzz (the vocal cords) pushed through resonances
   * ("formants") that change as the mouth moves. Each row below is one mouth
   * shape: [start, duration, formant1, formant2, formant3, buzz, breath].
   */
  voice(volume = 1, onlyLast = false) {
    let rows = [[0, 0.14, 280, 2200, 2900, 0.6, 0.2], [0.14, 0.4, 320, 900, 2300, 1, 0.2], [0.58, 0.05, 900, 1900, 2600, 0, 1.6], [0.63, 0.24, 480, 1900, 2500, 1, 0.2], [0.87, 0.2, 320, 2250, 2850, 0.9, 0.2], [1.07, 0.24, 250, 1000, 2200, 0.45, 0.05], [1.42, 0.05, 220, 800, 2100, 0.5, 0.3], [1.47, 0.6, 720, 1700, 2450, 1.1, 0.3], [2.12, 0.1, 1100, 1750, 2500, 0, 1.7]];
    if (onlyLast) rows = rows.slice(6).map((r) => [r[0] - 1.42, ...r.slice(1)]);
    this.speak(rows, volume);
  }
  /**
   * Any words at all, spoken too unclearly to be sure of. Each letter becomes one mouth
   * shape, so the rhythm is right even though the words are not. `distort` (0..1) roughens it.
   */
  murmur(text, { distort = 0.4, volume = 1, pitch = 100 } = {}) {
    const mouths = { a: [720, 1200], e: [480, 1900], i: [300, 2250], o: [480, 900], u: [320, 900], y: [300, 2200] }, rows = []; let at = 0;
    for (const ch of text.toLowerCase()) {
      if (mouths[ch]) { const last = rows[rows.length - 1]; if (last && last[5] && last[0] + last[1] >= at - 0.001) { last[1] += 0.05; at += 0.05; continue; } const d = 0.1 + Math.random() * 0.07; rows.push([at, d, mouths[ch][0], mouths[ch][1], 2600, 1, 0.25 + distort * 0.5]); at += d; } else if ('sfhtkcpz'.includes(ch)) { rows.push([at, 0.05, 1500, 2300, 3000, 0, 0.9]); at += 0.055; } else if (/[a-z]/.test(ch)) { rows.push([at, 0.05, 280, 1100, 2200, 0.5, 0.1]); at += 0.05; } else at += /[.,?!]/.test(ch) ? 0.1 : 0.05;
    }
    if (rows.length) this.speak(rows, volume * 0.8, { pitches: [[pitch, 0.8], [pitch * (1 + distort * 0.07), 0.5 * distort], [pitch * 0.5, 0.5 * distort]], drive: 3 + distort * 14, top: lerp(3600, 1500, distort) });
  }
  speak(rows, volume, { pitches = [[78, 0.7], [58.5, 0.55], [118, 0.2]], drive = 4, top = 3400 } = {}) {
    if (!this.ready) return;
    try {
      const c = this.ctx, t0 = c.currentTime + 0.05;
      const end = rows[rows.length - 1][0] + 0.4, mix = c.createGain(); mix.gain.value = 1;
      for (const [pitch, level] of pitches) {
        const buzz = c.createOscillator(), bg = c.createGain(), n = c.createBufferSource(), ng = c.createGain(); buzz.type = 'sawtooth'; buzz.frequency.setValueAtTime(pitch * 1.06, t0); buzz.frequency.linearRampToValueAtTime(pitch * 0.84, t0 + end); n.buffer = this.noise; n.loop = true; bg.gain.setValueAtTime(0, t0); ng.gain.setValueAtTime(0, t0);
        const drift = (pitch - pitches[0][0]) / 900;
        const forms = [0, 1, 2].map((i) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.Q.value = [6, 11, 12][i]; g.gain.value = [1, 0.75, 0.35][i]; bg.connect(f); ng.connect(f); f.connect(g); g.connect(mix); return f; });
        for (const [s, d, f1, f2, f3, b, br] of rows) {
          const a = t0 + s + drift; [f1, f2, f3].forEach((v, i) => forms[i].frequency.setTargetAtTime(v * (pitch > 100 && pitches.length === 3 ? 1.12 : 1), a, 0.035));
          bg.gain.setTargetAtTime(b * level, a, 0.018); ng.gain.setTargetAtTime(br * level, a, 0.012); bg.gain.setTargetAtTime(0, a + d, 0.022); ng.gain.setTargetAtTime(0, a + d, 0.022);
        }
        buzz.connect(bg); n.connect(ng); buzz.start(t0); n.start(t0); buzz.stop(t0 + end + 1); n.stop(t0 + end + 1);
      }
      const sh = this.shaper(drive), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = top; mix.connect(sh); sh.connect(lp); this.out(lp, 0.5 * volume, 0.9);
    } catch (e) { /* silence is an acceptable fallback; the words are also shown as text */ }
  }
}

AudioSystem.prototype.sounds = {
  step({ surface, loud = 0 }) { const v = 0.07 + loud * 0.07; if (surface === 'sand') this.hiss(760, 0.09, { vol: v, q: 0.6 }); else if (surface === 'water') this.hiss(900, 0.2, { vol: v * 1.3, slide: 0.5, q: 0.5 }); else if (surface === 'stone') { this.hiss(1900, 0.035, { vol: v }); this.tone(170, 0.05, { vol: v, verb: 0.25 }); } else { this.hiss(1300 + Math.random() * 700, 0.07, { vol: v * 0.8 }); this.hiss(330, 0.06, { vol: v }); } },
  heavyStep({ loud = 0 }) { this.tone(70, 0.13, { type: 'sine', slide: 0.5, vol: 0.12 + loud * 0.16 }); this.hiss(400, 0.08, { vol: 0.05 }); },
  swing({ heavy }) { this.hiss(heavy ? 620 : 900, heavy ? 0.24 : 0.16, { slide: 2.6, vol: heavy ? 0.22 : 0.16, q: 1.2, attack: 0.03 }); },
  hit({ heavy }) { this.tone(heavy ? 130 : 190, heavy ? 0.2 : 0.12, { type: 'square', slide: 0.4, vol: heavy ? 0.18 : 0.12 }); this.hiss(1500, 0.09, { vol: 0.26 }); },
  ready({ full }) { this.tone(full ? 660 : 440, 0.12, { type: 'sine', vol: 0.05, verb: 0.3 }); },
  raise() { this.hiss(700, 0.07, { vol: 0.08 }); },
  block() { this.tone(128, 0.14, { type: 'square', slide: 0.6, vol: 0.2 }); this.hiss(900, 0.08, { vol: 0.32 }); },
  parry() { for (const f of [1245, 1870, 2490]) this.tone(f, 0.5, { type: 'triangle', vol: 0.06, verb: 0.6 }); this.hiss(4200, 0.06, { vol: 0.25 }); this.tone(96, 0.2, { type: 'sine', slide: 0.5, vol: 0.35 }); },
  perfect() { this.hiss(400, 0.4, { slide: 5, vol: 0.12, attack: 0.1, verb: 0.5 }); this.tone(880, 0.5, { type: 'sine', vol: 0.05, verb: 0.8 }); },
  draw() { for (let i = 0; i < 5; i++) this.hiss(620 + i * 90, 0.035, { delay: i * 0.08, vol: 0.06 }); this.tone(130, 0.4, { type: 'sawtooth', slide: 1.4, vol: 0.018, attack: 0.1 }); },
  loose({ power = 1 }) { this.tone(220 + power * 80, 0.18, { type: 'triangle', slide: 0.6, vol: 0.14 }); this.hiss(2600, 0.16, { slide: 0.4, vol: 0.08 + power * 0.08 }); },
  craft() { for (const [d, f] of [[0, 900], [0.16, 1100], [0.32, 820]]) { this.hiss(f, 0.05, { delay: d, vol: 0.24 }); this.tone(f * 0.24, 0.07, { delay: d, vol: 0.1 }); } },
  chop() { this.tone(150, 0.1, { type: 'square', slide: 0.5, vol: 0.16 }); this.hiss(1100, 0.07, { vol: 0.3 }); },
  mine() { this.tone(1480, 0.18, { type: 'triangle', slide: 0.9, vol: 0.07, verb: 0.25 }); this.hiss(2400, 0.05, { vol: 0.26 }); },
  creak() { for (let i = 0; i < 6; i++) this.tone(150 + i * 12, 0.06, { type: 'sawtooth', delay: i * 0.1, vol: 0.025 }); },
  snort({ deep }) { this.throat(deep ? 58 : 84, deep ? 74 : 70, deep ? 0.55 : 0.32, { vol: 0.2, bright: 520, breath: 0.9, rasp: 38, verb: 0.15 }); },
  squeal() { this.tone(980, 0.2, { type: 'sawtooth', slide: 0.6, vol: 0.03, verb: 0.3 }); },
  slam() { this.tone(52, 0.6, { type: 'sine', slide: 0.4, vol: 0.7 }); this.hiss(180, 0.4, { filter: 'lowpass', vol: 0.6 }); for (let i = 0; i < 5; i++) this.hiss(700 + Math.random() * 900, 0.06, { delay: 0.05 + i * 0.05, vol: 0.14 }); },
  tape() { this.hiss(1900, 1.6, { vol: 0.1, q: 0.4, attack: 0.1 }); this.hiss(1500, 0.03, { vol: 0.3 }); this.tone(60, 1.6, { type: 'sine', vol: 0.05, attack: 0.2 }); },
  dial() { this.hiss(260, 0.7, { filter: 'lowpass', vol: 0.6, attack: 0.1, verb: 0.4 }); this.tone(92, 0.1, { delay: 0.62, vol: 0.3, verb: 0.5 }); },
  hurt() { this.tone(150, 0.2, { type: 'sawtooth', slide: 0.5, vol: 0.16 }); this.hiss(500, 0.14, { vol: 0.3 }); },
  dodge() { this.hiss(520, 0.24, { slide: 1.9, vol: 0.14, attack: 0.04 }); },
  growl({ deep }) { this.throat(deep ? 46 : 66, deep ? 62 : 92, deep ? 0.95 : 0.6, { vol: 0.3, bright: deep ? 420 : 600 }); },
  distantGrowl() { this.throat(44, 54, 1.9, { vol: 0.12, bright: 240, verb: 0.9 }); },
  snap() { this.throat(92, 150, 0.26, { vol: 0.28, bright: 900, rasp: 40, verb: 0.2 }); },
  bite() { this.hiss(2300, 0.06, { vol: 0.35 }); this.tone(95, 0.16, { type: 'square', slide: 0.5, vol: 0.2 }); },
  yelp() { this.throat(140, 210, 0.22, { vol: 0.13, bright: 900, rasp: 33, verb: 0.2 }); },
  howl({ dying }) { this.throat(dying ? 120 : 92, dying ? 76 : 216, dying ? 2.4 : 2.1, { vol: 0.34, bright: 760, breath: 0.2, rasp: 12, drive: 3, verb: 0.9 }); this.throat(61, dying ? 48 : 138, 2.2, { vol: 0.2, bright: 520, rasp: 9, verb: 0.9 }); },
  thud() { this.tone(64, 0.28, { type: 'sine', slide: 0.45, vol: 0.45 }); this.hiss(240, 0.16, { vol: 0.2 }); },
  crack() { for (let i = 0; i < 4; i++) this.hiss(1600 + Math.random() * 1400, 0.04, { delay: i * 0.045 * Math.random() * 2, vol: 0.24 }); },
  branch({ pan = 0 }) { for (let i = 0; i < 3; i++) this.hiss(1300 + i * 320, 0.05, { delay: i * 0.05 + Math.random() * 0.03, vol: 0.13, pan, verb: 0.7 }); this.tone(210, 0.07, { slide: 0.6, vol: 0.07, pan, verb: 0.6 }); },
  rustle({ pan = 0 }) { for (let i = 0; i < 5; i++) this.hiss(3000 + Math.random() * 1800, 0.12, { delay: i * 0.09, vol: 0.05, attack: 0.03, pan, verb: 0.2 }); },
  pickup() { this.tone(523, 0.14, { vol: 0.09, verb: 0.3 }); this.tone(784, 0.22, { delay: 0.07, vol: 0.08, verb: 0.3 }); },
  discover() { [220, 330, 440].forEach((f, i) => this.tone(f, 1.3, { type: 'sine', delay: i * 0.11, attack: 0.03, vol: 0.075, verb: 0.8 })); },
  relic() { [554, 831, 1174].forEach((f, i) => this.tone(f, 2.6, { type: 'sine', delay: i * 0.05, attack: 0.4, vol: 0.05, verb: 1 })); this.tone(58, 2.4, { type: 'sine', attack: 0.3, vol: 0.3 }); },
  quest() { this.tone(294, 0.9, { type: 'sine', vol: 0.085, verb: 0.7 }); this.tone(440, 1.3, { type: 'sine', delay: 0.17, vol: 0.085, verb: 0.7 }); },
  heal() { [392, 494, 587].forEach((f, i) => this.tone(f, 0.5, { type: 'sine', delay: i * 0.08, vol: 0.08, verb: 0.5 })); },
  fire() { this.hiss(700, 0.9, { vol: 0.3, attack: 0.2, slide: 0.6, q: 0.4 }); for (let i = 0; i < 8; i++) this.hiss(2600, 0.02, { delay: 0.2 + Math.random() * 1.2, vol: 0.12 }); },
  crackle() { this.hiss(1800 + Math.random() * 1600, 0.018, { vol: 0.05 }); },
  stone() { this.hiss(150, 2.6, { filter: 'lowpass', vol: 0.9, attack: 0.4, verb: 0.4 }); this.tone(41, 2.6, { type: 'sawtooth', attack: 0.4, vol: 0.14 }); },
  roots() { for (let i = 0; i < 16; i++) this.hiss(380 + Math.random() * 900, 0.14, { delay: i * 0.13 + Math.random() * 0.08, vol: 0.2, verb: 0.3 }); this.tone(52, 2.2, { type: 'sine', attack: 0.4, vol: 0.3 }); },
  splash() { this.hiss(700, 0.5, { vol: 0.4, slide: 0.4, q: 0.4 }); this.hiss(2600, 0.35, { vol: 0.12, slide: 0.6 }); },
  ignite() { this.hiss(420, 0.7, { vol: 0.26, attack: 0.08, slide: 1.8, verb: 0.6 }); this.tone(196, 1.4, { type: 'sine', attack: 0.06, vol: 0.08, verb: 1 }); },
  flash() { this.hiss(3200, 1.4, { vol: 0.2, slide: 0.15, verb: 1 }); this.tone(1480, 1.8, { type: 'sine', slide: 0.5, vol: 0.06, verb: 1 }); this.tone(40, 1.9, { type: 'sine', vol: 0.6 }); },
  rise() { this.tone(55, 3.4, { type: 'sawtooth', attack: 2.6, slide: 1.7, vol: 0.08, verb: 0.6 }); this.hiss(320, 2.6, { attack: 2.6, slide: 5, vol: 0.14, verb: 0.6 }); },
  whisper() { this.voice(0.5, true); },
  thunder({ far = false }) { const v = far ? 0.3 : 0.8; if (!far) this.hiss(2400, 0.25, { vol: 0.4, slide: 0.2 }); this.hiss(far ? 110 : 240, far ? 3.4 : 2.8, { filter: 'lowpass', vol: v, attack: far ? 0.5 : 0.04, slide: 0.35, verb: 0.8 }); for (let i = 0; i < 4; i++) this.hiss(90 + Math.random() * 70, 0.9, { filter: 'lowpass', delay: 0.3 + i * 0.45, vol: v * 0.6, attack: 0.15, verb: 0.6 }); },
  metal() { const f = 620 + Math.random() * 90; for (const [k, v] of [[1, 0.05], [2.76, 0.035], [5.4, 0.02], [1.51, 0.03]]) this.tone(f * k, 2.6 / Math.sqrt(k), { type: 'sine', vol: v, verb: 1, attack: 0.01 }); },
  clack() { for (const [d, f] of [[0, 1500], [0.13, 1250], [0.22, 1350]]) { this.hiss(f, 0.03, { delay: d, vol: 0.3 * (1 - d * 2), verb: 0.3 }); this.tone(f * 0.5, 0.04, { delay: d, vol: 0.06 }); } },
  cough() { for (const d of [0, 0.28]) { this.hiss(900, 0.14, { delay: d, vol: 0.2, q: 0.6, slide: 0.5 }); this.tone(150, 0.1, { delay: d, type: 'sawtooth', slide: 0.6, vol: 0.05 }); } },
  gull() { this.gull(); },
  /** A whole flock leaving at once. */
  birds({ pan = 0 }) { for (let i = 0; i < 18; i++) this.hiss(1500 + Math.random() * 900, 0.07, { delay: i * 0.07 + Math.random() * 0.05, vol: 0.08 * (1 - i / 22), attack: 0.02, pan, verb: 0.4 }); },
  /** Wind across the mouth of something hollow. */
  hollow() { for (const [f, v] of [[98, 0.14], [147.5, 0.07], [196.6, 0.05]]) this.tone(f, 2.8, { type: 'sine', attack: 1.1, slide: 0.94, vol: v, verb: 1 }); this.hiss(420, 2.4, { attack: 1.2, q: 6, vol: 0.1, verb: 1 }); },
  chapter() { [110, 165, 220, 330].forEach((f, i) => this.tone(f, 5, { type: 'sine', attack: 0.5 + i * 0.3, vol: 0.12 / (1 + i * 0.4), verb: 1, bus: this.musicBus })); },
  hover() { this.tone(880, 0.03, { type: 'sine', vol: 0.018 }); },
  click() { this.tone(440, 0.07, { vol: 0.07 }); this.tone(660, 0.09, { delay: 0.04, vol: 0.05 }); },
  click2() { this.hiss(2100, 0.03, { vol: 0.2 }); this.hiss(1500, 0.03, { delay: 0.07, vol: 0.17 }); },
  page() { this.hiss(2600, 0.09, { vol: 0.05, slide: 1.4, attack: 0.02 }); },
  type() { this.hiss(3100, 0.012, { vol: 0.018 }); },
  /** Camp creatures: thornlings chatter high, brutes and cragbacks rumble, mirefolk croak, wardens grind. */
  grunt({ kind = 'cutter', ask, hurt, dying, low }) {
    const base = { cutter: 190, slinger: 210, brute: 80, grudge: 62, mire: 120, piper: 140, crag: 70, warden: 50 }[kind] || 150, f = base * (0.92 + Math.random() * 0.16);
    if (kind === 'warden') { this.hiss(240, dying ? 1.4 : 0.4, { filter: 'lowpass', vol: dying ? 0.5 : 0.25, verb: 0.5 }); this.tone(f, 0.5, { type: 'sawtooth', slide: ask ? 1.3 : 0.8, vol: 0.05, verb: 0.6 }); return; }
    if (ask) { this.throat(f, f * 1.45, 0.42, { vol: 0.14, bright: 700, rasp: 30, verb: 0.3 }); return; }
    if (dying) { this.throat(f * 1.1, f * 0.55, 0.9, { vol: 0.2, bright: 600, rasp: 24, verb: 0.4 }); return; }
    this.throat(f, f * (hurt ? 1.5 : low ? 0.9 : 1.25), hurt ? 0.26 : low ? 0.3 : 0.5, { vol: hurt ? 0.18 : 0.22, bright: 640, rasp: 34, verb: 0.25 });
  },
  horn() { this.tone(92, 2.6, { type: 'sawtooth', attack: 0.3, slide: 1.06, vol: 0.12, verb: 0.9 }); this.tone(138, 2.2, { type: 'sawtooth', attack: 0.4, vol: 0.05, verb: 0.9 }); this.hiss(520, 2.4, { attack: 0.3, q: 3, vol: 0.08, verb: 0.8 }); },
  drum() { for (let i = 0; i < 9; i++) this.tone(i % 3 === 2 ? 70 : 58, 0.45, { type: 'sine', delay: i * 0.21 + (i % 3 === 2 ? 0.05 : 0), slide: 0.6, vol: 0.5, verb: 0.6 }); },
  chimes() { for (let i = 0; i < 7; i++) { const f = 900 + Math.random() * 900; this.hiss(f, 0.05, { delay: i * 0.07 + Math.random() * 0.06, vol: 0.16, q: 4, verb: 0.5 }); this.tone(f * 0.5, 0.12, { delay: i * 0.08, type: 'triangle', vol: 0.03 }); } },
  tap({ far = 0 }) { this.hiss(1800, 0.04, { vol: 0.12 * (1 - far * 0.8) }); this.tone(330, 0.08, { type: 'triangle', vol: 0.04 * (1 - far * 0.8) }); },
  deny() { this.tone(140, 0.12, { vol: 0.1 }); }
};
