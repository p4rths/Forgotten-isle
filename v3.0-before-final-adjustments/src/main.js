'use strict';
/* main.js — the entry point. Creates the game and shows the loading bar. */
let game;

window.addEventListener('DOMContentLoaded', () => {
  const bar = document.getElementById('loading-bar'), label = document.getElementById('loading-label'), screen = document.getElementById('loading');
  for (const el of document.querySelectorAll('[data-sigil]')) el.innerHTML = Sigil.svg(Number(el.dataset.sigil));
  Settings.load();
  game = new Game(document.getElementById('game'));
  game.load((done, text) => { bar.style.transform = `scaleX(${done})`; label.textContent = text; if (done === 1) screen.classList.add('done'); })
    .catch((e) => { console.error(e); label.textContent = 'The island could not be loaded: ' + e.message; });
});
