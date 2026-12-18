'use strict';
/*
 * progression.js — getting better at surviving.
 *
 * You earn *insight* by doing things worth remembering: reaching new places, learning
 * from what others left, winning a hard fight. Killing the same animal twenty times
 * earns nothing. Insight is never stored: it is added up from the story flags, so it
 * can never disagree with what you have actually done. Only what you spent is saved.
 */
const INSIGHT = {
  'visited-camp': 1, 'visited-yard': 1, 'visited-settlement': 1, 'visited-falls': 1, 'visited-fallscave': 1, 'visited-fen': 1, 'visited-lake': 1, 'visited-cove': 1, 'visited-heights': 1, 'visited-station': 1, 'visited-nest': 1, 'visited-shrine': 1,
  'saw-stones': 1, 'saw-cairns': 1, 'saw-grove': 1, 'read-inscription': 1, 'drills-done': 2, 'hollowfang-defeated': 3, 'dials-solved': 2, 'heard-tape': 1, 'dug-patience': 1, 'read-keepers': 1, 'tablet-awake': 2
};
const SKILLS = [
  { id: 'vigour', name: 'Vigour', step: '+12 health', text: 'Being hurt is something you have done before.' },
  { id: 'wind', name: 'Wind', step: '+12 stamina', text: 'Run further, dodge more often, hold a guard for longer.' },
  { id: 'arms', name: 'Arms', step: '+7% damage', text: 'Your hands remember more than you do.' },
  { id: 'craft', name: 'Craft', step: 'Gear wears 12% slower', text: 'Knots that hold. Edges that last.' },
  { id: 'burden', name: 'Burden', step: '+6 pack room', text: 'Pack it properly and it weighs less.' }
];
const SKILL_COSTS = [1, 1, 2, 2];           // the price of each level in turn

class Progression {
  constructor(g) { this.g = g; this.levels = {}; }
  level(id) { return this.levels[id] || 0; }
  get earned() { let n = 0; for (const f in INSIGHT) if (this.g.state.has(f)) n += INSIGHT[f]; return n; }
  get spent() { let n = 0; for (const s of SKILLS) for (let i = 0; i < this.level(s.id); i++) n += SKILL_COSTS[i]; return n; }
  get free() { return this.earned - this.spent; }
  nextCost(id) { return (SKILLS.some((s) => s.id === id) && SKILL_COSTS[this.level(id)]) || null; }
  raise(id) {
    const cost = this.nextCost(id); if (!cost || cost > this.free) { this.g.audio.play('deny'); return false; }
    const p = this.g.player, before = [p.maxHealth, p.maxStamina]; this.levels[id] = this.level(id) + 1; this.apply(); p.health += p.maxHealth - before[0]; p.stamina += p.maxStamina - before[1]; this.g.audio.play('discover'); return true;
  }
  /** Copy the effects to where they are used. */
  apply() {
    const p = this.g.player, C = CONFIG.player; p.maxHealth = C.maxHealth + this.level('vigour') * 12; p.maxStamina = C.maxStamina + this.level('wind') * 12 + (this.g.state.has('drills-done') ? 10 : 0);
    this.damageFactor = 1 + this.level('arms') * 0.07; this.wearFactor = 1 - this.level('craft') * 0.12; this.g.inventory.bonusRoom = this.level('burden') * 6;
  }
  /** Called whenever a story flag is set. */
  onFlag(flag) { if (INSIGHT[flag]) this.g.hud.toast(`Insight +${INSIGHT[flag]}`, 'insight'); if (flag === 'drills-done') this.apply(); }
  serialize() { return this.levels; }
  load(data) { this.levels = {}; for (const s of SKILLS) { const v = data && data[s.id]; if (Number.isInteger(v)) this.levels[s.id] = clamp(v, 0, SKILL_COSTS.length); } if (this.free < 0) this.levels = {}; this.apply(); }
}
