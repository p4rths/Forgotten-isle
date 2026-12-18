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
    sneakFactor: 0.52,      // speed multiplier while moving quietly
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
    health: 330,
    stalkSpeed: 105,
    chaseSpeed: 215,
    quickDamage: 16,        // was 18 before the final adjustments
    pounceDamage: 23,       // was 26
    quickWindup: 0.56,      // warning time before the quick bite lands (was 0.5)
    pounceWindup: 0.8,
    slamWindup: 0.95,       // rears up before slamming the ground
    slamRadius: 130,
    slamDamage: 21,         // was 24
    attackCooldown: 0.95,
    leash: 900              // it gives up if you run this far from its clearing
  },

  shalecrab: { health: 34, speed: 62, damage: 9 },

  /* Wild animals. `notice` is how far away they sense you: further if you run, less if you walk. */
  wildlife: {
    most: 7,                // how many roam near you at once
    deer:   { health: 42, walk: 38, run: 262, notice: 230 },
    rabbit: { health: 12, walk: 52, run: 214, notice: 120 },
    boar:   { health: 78, walk: 40, run: 335, notice: 190, damage: 17, windup: 0.75 }
  },

  interactDistance: 46,     // default reach for the E key

  world: { chunkSize: 512, chunkBudgetMs: 4 },

  maxParticles: 260,

  saveKey: 'forgotten-isle.v2.save',
  backupKey: 'forgotten-isle.v2.save.backup',
  olderKeys: ['forgotten-isle.save', 'forgotten-isle.save.backup'],     // version 1. Only ever read, never written
  settingsKey: 'forgotten-isle.settings'
};
