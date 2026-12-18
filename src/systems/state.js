'use strict';
/*
 * state.js — the story's memory: a set of "flags" such as 'took-relic'.
 * Anything that happens once in the story is recorded here, and saved.
 */
class GameState {
  constructor() { this.flags = new Set(); this.playTime = 0; this.onChange = null; }
  has(flag) { return this.flags.has(flag); }
  /** Returns true the first time a flag is set. */
  set(flag) {
    if (this.flags.has(flag)) return false;
    this.flags.add(flag);
    if (this.onChange) this.onChange(flag);
    return true;
  }
  count(prefix) { let n = 0; for (const f of this.flags) if (f.startsWith(prefix)) n++; return n; }
}
