'use strict';
/* journalUI.js — the journal screen: Discoveries, Documents and Quests. */
class JournalUI {
  constructor(g) {
    this.g = g; this.tab = 'quests'; this.body = document.getElementById('journal-body'); this.tabs = [...document.querySelectorAll('#journal [data-tab]')];
    for (const t of this.tabs) t.addEventListener('click', () => { this.tab = t.dataset.tab; this.g.audio.play('page'); this.render(); });
  }
  render() {
    for (const t of this.tabs) t.setAttribute('aria-selected', String(t.dataset.tab === this.tab));
    const b = this.body, j = this.g.journal, add = (tag, cls, text, to = b) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to.appendChild(e); return e; };
    b.innerHTML = ''; b.scrollTop = 0; j.unread = false;
    if (this.tab === 'quests') {
      if (this.g.state.has('opening-done')) { const box = add('div', 'purpose'); for (const n of Purpose.now(this.g.state)) { const a = add('article', `goal ${n.id}`, '', box); add('h3', '', n.title, a); add('p', '', n.text, a); } }
      const c = this.g.quests.current; if (c) { const a = add('article', 'current'); add('h3', '', c.title, a); add('p', '', c.hint ? c.hint() : '', a); } else if (this.g.state.has('chapter-1-complete')) { const a = add('article', 'current'); add('h3', '', 'Chapter 1 is complete.', a); add('p', '', `${Purpose.closing} The island still has corners I have not seen.`, a); }
      const S = this.g.state, side = SideQuests.active(S); if (side.length) add('p', 'tally', 'Things you could look into'); const say = (t) => (typeof t === 'function' ? t() : t);
      for (const q of side) { const a = add('article', 'side'); add('h3', '', q.title, a); for (const s of q.steps) { const done = SideQuests.stepDone(s, S); if (done || s === SideQuests.current(q, S)) add('p', done ? 'did' : '', say(s.text), a); if (!done) break; } }
      for (const q of SideQuests.complete(S)) { const a = add('article', 'done'); add('h3', '', q.title, a); }
      for (const q of [...this.g.quests.completed].reverse()) { const a = add('article', 'done'); add('h3', '', q.title, a); }
    } else if (this.tab === 'discoveries') {
      add('p', 'tally', `${j.discoveries.length} of ${Object.keys(DISCOVERIES).length} found`);
      for (const id of [...j.discoveries].reverse()) { const a = add('article'); add('h3', '', DISCOVERIES[id].title, a); add('p', '', DISCOVERIES[id].text, a); }
    } else {
      if (!j.documents.length) add('p', 'tally', 'No documents found yet.');
      for (const id of [...j.documents].reverse()) { const d = DOCUMENTS[id], a = add('article', 'document'); add('h3', '', d.title, a); add('p', 'source', d.source, a); for (const line of d.text) add('p', 'hand', line, a); }
    }
  }
}
