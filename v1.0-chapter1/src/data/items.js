'use strict';
/*
 * items.js — every item in the game, as plain data.
 *
 * To add an item, add an entry here. The inventory screen will show it without
 * any other change. `icon` draws in a box from -32 to 32. `use` is optional: it
 * returns true if the item was used up.
 */
const ITEMS = {
  relic: {
    name: 'Strange Metallic Object',
    description: 'Smaller than a palm and far too heavy. It never warms, however long you hold it. A symbol is cut into one face.',
    inspect: ["It's cold. Much colder than it should be.", 'I keep finding it already in my hand.'],
    important: true,
    icon(c) {
      const g = c.createLinearGradient(-20, -22, 20, 22); g.addColorStop(0, '#e4eef3'); g.addColorStop(0.45, '#748792'); g.addColorStop(1, '#202b34');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -25); c.lineTo(20, -13); c.lineTo(20, 12); c.lineTo(0, 24); c.lineTo(-20, 12); c.lineTo(-20, -13); c.closePath(); c.fill();
      c.strokeStyle = '#0e161c'; c.lineWidth = 2; c.stroke(); Sigil.draw(c, 0, -0.5, 29, '#0c2233', 9); Sigil.draw(c, 0, -0.5, 29, 'rgba(110,200,255,0.55)', 3);
    }
  },
  spear: {
    name: 'Improvised Wooden Spear',
    description: 'A straight length of driftwood, sharpened and bound with red cloth. Reliable reach, honest weight.',
    inspect: ['It was in my hand when I woke.', 'The cloth matches my scarf.'],
    important: true,
    icon(c) {
      c.save(); c.rotate(Math.PI / 4); c.lineCap = 'round';
      c.strokeStyle = '#1b1411'; c.lineWidth = 6.5; c.beginPath(); c.moveTo(0, 34); c.lineTo(0, -18); c.stroke(); c.strokeStyle = '#9b7850'; c.lineWidth = 4; c.stroke();
      c.strokeStyle = '#b4554a'; c.lineWidth = 5.5; c.beginPath(); c.moveTo(0, -12); c.lineTo(0, -19); c.stroke();
      c.fillStyle = game.state.has('spear-hardened') ? '#54463e' : '#d9cbab'; c.strokeStyle = '#1b1411'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-5, -19); c.lineTo(0, -37); c.lineTo(5, -19); c.closePath(); c.fill(); c.stroke(); c.restore();
    }
  },
  wood: {
    name: 'Dry Wood',
    description: 'A few dry branches. Enough of them would bring a dead campfire back.',
    icon(c) {
      c.lineCap = 'round';
      for (const [a, b, d, e] of [[-20, 12, 18, -8], [-18, -6, 20, 10], [-14, 18, 10, -17]]) { c.strokeStyle = '#1b1411'; c.lineWidth = 10; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); c.strokeStyle = '#8b7357'; c.lineWidth = 7; c.stroke(); c.strokeStyle = 'rgba(225,205,170,0.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(a, b - 2); c.lineTo(d, e - 2); c.stroke(); }
    }
  },
  bitterleaf: {
    name: 'Bitterleaf',
    description: 'Pale leaves that numb the tongue and close a wound. Restores 40 health. Press H to use one quickly.',
    inspect: ['How did I know this was safe to eat?'],
    use(g) {
      if (g.player.health >= CONFIG.player.maxHealth) { g.hud.toast('You are not hurt.'); return false; }
      g.player.heal(40); g.audio.play('heal'); g.particles.burst(g.player.x, g.player.y, 14, { speed: 24, vz: 46, life: 1.1, size: 1.6, color: '170,235,185', glow: true, z: 10 });
      return true;
    },
    icon(c) {
      for (let i = 0; i < 5; i++) { c.save(); c.translate(0, 22); c.rotate((i - 2) * 0.46); const g = c.createLinearGradient(0, 0, 0, -44); g.addColorStop(0, '#2f5248'); g.addColorStop(1, '#c6e4cc'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-11, -24, 0, -44); c.quadraticCurveTo(11, -24, 0, 0); c.fill(); c.strokeStyle = 'rgba(240,255,245,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -3); c.lineTo(0, -38); c.stroke(); c.restore(); }
    }
  }
};
