'use strict';
/* questLog — works out which objective is current by looking at the story flags. */
class QuestLog {
  constructor(state) { this.state = state; this.index = 0; this.onAdvance = null; }
  get current() { return QUESTS[this.index] || null; }
  get completed() { return QUESTS.slice(0, this.index); }
  isDone(q) { return this.own(q) || QUESTS.slice(QUESTS.indexOf(q) + 1).some((later) => later.needs.every((f) => this.state.has(f))); }
  /** Done by its own flags. A step is also done once any later step is: the island can be explored in any order. */
  own(q) { return q.needs.every((f) => this.state.has(f)) || !!(q.or && q.or.some((f) => this.state.has(f))); }
  /** Call after any flag changes. `silent` is used when loading a save. */
  check(silent) {
    const done = [];
    while (this.current && this.isDone(this.current)) { done.push(this.current); this.index++; }
    if (done.length && !silent && this.onAdvance) this.onAdvance(done, this.current);
  }
}
