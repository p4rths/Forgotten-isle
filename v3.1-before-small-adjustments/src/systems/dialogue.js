'use strict';
/*
 * dialogue.js — the text box at the bottom of the screen.
 *
 *   await dialogue.say(['One line.', 'Another line.']);
 *   await dialogue.say([{ speaker: '???', text: 'Hello.', pause: 1 }]);
 *   const choice = await dialogue.ask('Light it?', [{ label: 'Yes', value: 'yes' }, ...]);
 *
 * `await` means "wait here until the player has finished reading".
 */
class Dialogue {
  constructor(audio) {
    this.audio = audio;
    this.el = document.getElementById('dialogue');
    this.speakerEl = document.getElementById('dialogue-speaker');
    this.textEl = document.getElementById('dialogue-text');
    this.choicesEl = document.getElementById('dialogue-choices');
    this.moreEl = document.getElementById('dialogue-more');
    this.reset();
    this.el.addEventListener('mousedown', (e) => { if (e.target.tagName !== 'BUTTON') this.advance(); });
  }
  get active() { return this.lines !== null; }
  reset() { this.lines = null; this.resolve = null; this.line = null; this.choices = null; this.el.classList.remove('open'); }

  say(lines, options = {}) {
    if (this.active) this.finish(undefined);
    return new Promise((resolve) => {
      this.lines = lines.map((l) => (typeof l === 'string' ? { text: l } : l));
      this.resolve = resolve; this.index = -1; this.choices = options.choices || null;
      this.el.classList.toggle('cinematic', !!options.cinematic);
      this.el.classList.add('open');
      this.next();
    });
  }
  ask(text, choices) { return this.say([text], { choices }); }

  next() {
    this.index++;
    if (this.index >= this.lines.length) { this.finish(undefined); return; }
    this.line = this.lines[this.index];
    this.shown = 0; this.wait = this.line.pause || 0; this.age = 0;
    this.speakerEl.textContent = this.line.speaker || '';
    this.speakerEl.style.display = this.line.speaker ? '' : 'none';
    this.textEl.textContent = ''; this.choicesEl.innerHTML = ''; this.moreEl.style.visibility = 'hidden';
  }
  finish(value) {
    const done = this.resolve;
    this.reset();
    if (done) done(value);
  }
  get complete() { return this.line && this.shown >= this.line.text.length; }

  /** Letters appear one at a time, with a small breath at the end of a sentence. */
  update(dt) {
    if (!this.active) return;
    this.age += dt;
    if (this.wait > 0) { this.wait -= dt; return; }
    if (this.complete) return;
    const before = Math.floor(this.shown), text = this.line.text;
    this.shown = Math.min(text.length, this.shown + dt * (this.line.speed || 46));
    const now = Math.floor(this.shown);
    if (now > before) {
      this.textEl.textContent = text.slice(0, now);
      if (/[.?!]/.test(text[now - 1]) && now < text.length) this.wait = 0.22; else if (now % 3 === 0) this.audio.play('type');
    }
    if (this.complete) this.showEnd();
  }
  showEnd() {
    this.textEl.textContent = this.line.text;
    if (this.choices && this.index === this.lines.length - 1) {
      this.choicesEl.innerHTML = '';
      for (const c of this.choices) {
        const b = document.createElement('button');
        b.textContent = c.label; b.disabled = !!c.disabled;
        b.addEventListener('click', () => { this.audio.play('click'); this.finish(c.value); });
        this.choicesEl.appendChild(b);
      }
      const first = this.choicesEl.querySelector('button:not([disabled])'); if (first) first.focus();
    } else this.moreEl.style.visibility = 'visible';
  }
  /** Player pressed E: complete the sentence, or go to the next one. */
  advance() {
    if (!this.active || this.age < 0.12) return;
    if (!this.complete) { this.shown = this.line.text.length; this.wait = 0; this.showEnd(); return; }
    if (this.choices && this.index === this.lines.length - 1) return;
    this.audio.play('page');
    this.next();
  }
}
