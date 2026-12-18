'use strict';
/*
 * config.js — every number you are likely to want to tweak lives here.
 *
 * Distances are in "world units". The player is about 50 units tall and the
 * screen always shows `viewHeight` units from top to bottom, whatever the
 * size of the window. Times are in seconds.
 */
const CONFIG = {
  viewHeight: 600,          // smaller = camera closer to the player

  player: {
    radius: 10,             // size of the collision circle at the feet
    walkSpeed: 122,
    sprintSpeed: 212,
    wadeFactor: 0.55,       // speed multiplier in shallow water
    acceleration: 11,       // higher = snappier starts and stops
    maxHealth: 100,
    maxStamina: 100,
    sprintCost: 15,         // stamina per second
    staminaRegen: 24,       // stamina per second
    staminaRegenDelay: 0.7, // pause after using stamina before it refills
    dodgeCost: 22,
    dodgeSpeed: 400,
    dodgeTime: 0.42,
    dodgeSafeTime: 0.32,    // part of the dodge where nothing can hurt you
    dodgeCooldown: 0.12,
    hurtSafeTime: 0.9       // protection after being hit
  },

  hollowfang: {
    health: 300,
    stalkSpeed: 105,
    chaseSpeed: 215,
    quickDamage: 18,
    pounceDamage: 26,
    quickWindup: 0.5,       // warning time before the quick bite lands
    pounceWindup: 0.8,
    attackCooldown: 0.95,
    leash: 900              // it gives up if you run this far from its clearing
  },

  shalecrab: { health: 34, speed: 62, damage: 9 },

  interactDistance: 46,     // default reach for the E key

  world: { chunkSize: 512, chunkBudgetMs: 4 },

  maxParticles: 260,

  saveKey: 'forgotten-isle.save',
  backupKey: 'forgotten-isle.save.backup',
  settingsKey: 'forgotten-isle.settings'
};
