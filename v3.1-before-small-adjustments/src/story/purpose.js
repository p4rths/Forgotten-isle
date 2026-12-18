'use strict';
/*
 * purpose.js — the two things the player is always trying to do.
 *
 *   1. Get off the island.
 *   2. Find out who I am.
 *
 * Each goal is a list of thoughts. The latest thought whose story flags are all set is the
 * one shown, so the goals grow as the player learns things, in whatever order that happens.
 * Nothing new is saved: the thoughts are worked out from flags that already exist, which
 * means an old save shows the right thoughts as soon as it loads.
 *
 * Shown: briefly at the top of the screen when a thought changes, and always at the top of
 * the journal's Quests page.
 */
const PURPOSE = [
  {
    id: 'escape', title: 'Get off the island',
    steps: [
      { needs: [], text: 'My boat is broken in half, and nobody knows I am here. I need a way off this island.' },
      { needs: ['saw-boat'], text: 'The boat did not break on the rocks. The planks were cut from the inside. Somebody wanted me to arrive here, and not to leave.' },
      { needs: ['read-note'], text: 'Somebody lived at that camp for weeks and never got away. If there were an easy way off, they would have found it.' },
      { needs: ['read-log'], text: 'A ship put a passenger ashore here, then sailed for home for nine hours, and the island never got any smaller. Sailing away is not enough.' },
      { needs: ['saw-starchart'], text: 'Oda keeps her telescope pointed out to sea, at nothing. Whatever holds this island in place, it can be watched.' },
      { needs: ['gate-open'], text: 'The people who built the ruins came and went. If there is a way out, it starts under the ruins.' },
      { needs: ['tablet-awake'], text: 'The way off this island is not across the sea. I need to understand what this place is before it will let me go.' }
    ]
  },
  {
    id: 'self', title: 'Find out who I am',
    steps: [
      { needs: [], text: 'I cannot remember my own name, or how I got here.' },
      { needs: ['took-startgear'], text: 'A spear and a bow were laid out for me by the boat. The cloth on the spear matches my scarf. Somebody knew I was coming.' },
      { needs: ['saw-footprints'], text: 'The tracks leading inland are the size of my own boots. Somebody with my stride came this way before me.' },
      { needs: ['read-note'], text: 'The note at the camp slopes to the left, the way my handwriting would. I knew that without thinking.' },
      { needs: ['inspected-hollowfang'], text: 'The beast in the forest carried the same symbol as the relic in my pocket. The island and I are tied together somehow.' },
      { needs: ['knows-fenn'], text: 'Oda knew my face. She says I have been here before, and that I did something I cannot remember.' },
      { needs: ['tablet-awake'], text: 'The voice under the ruins knew me. Before I can understand what happened to me, I need to discover the truth about this place.' }
    ]
  }
];

const Purpose = {
  /** The current thought for one goal: the furthest step whose flags are all set. */
  step(goal, st) { let at = 0; goal.steps.forEach((s, i) => { if (s.needs.every((f) => st.has(f))) at = i; }); return at; },
  now(st) { return PURPOSE.map((goal) => ({ id: goal.id, title: goal.title, text: goal.steps[this.step(goal, st)].text, step: this.step(goal, st) })); },

  /** Called when a flag changes. If a goal has moved on, say so quietly. */
  check(g) {
    if (!g.state.has('opening-done') || g.mode === 'loading') { this.last = null; return; }
    const now = this.now(g.state), key = now.map((n) => n.step).join();
    if (this.last === null || this.last === undefined) { this.last = key; this.shown = now.map((n) => n.step); this.pending = false; return; }      // first look after loading: nothing has changed yet
    if (key === this.last) return;
    const before = this.last.split(',').map(Number); this.last = key;
    const moved = now.filter((n, i) => n.step > (before[i] || 0)); if (moved.length) this.pending = true;
  },
  /** Wait for a quiet moment: never on top of a scene, a conversation or a menu. */
  update(g) {
    if (!this.pending || g.mode !== 'play' || g.dialogue.active || g.menus.current || (g.hollowfang && g.hollowfang.fighting)) return;
    this.pending = false; const before = this.shown || [], now = this.now(g.state), moved = now.filter((n, i) => n.step !== before[i]); this.shown = now.map((n) => n.step); if (moved.length) this.show(g, moved);
  },
  /** The banner at the top of the screen. `goals` defaults to both. */
  show(g, goals = this.now(g.state)) {
    const el = document.getElementById('goals'); if (!el) return;
    el.innerHTML = ''; const head = document.createElement('p'); head.className = 'goals-head'; head.textContent = goals.length > 1 ? 'What I have to do' : 'I understand a little more'; el.appendChild(head);
    for (const n of goals) { const d = document.createElement('div'); d.className = `goal ${n.id}`; const t = document.createElement('b'); t.textContent = n.title; const s = document.createElement('span'); s.textContent = n.text; d.append(t, s); el.appendChild(d); }
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); clearTimeout(this.timer);
    this.timer = setTimeout(() => el.classList.remove('show'), (goals.length > 1 ? 11 : 8) * 1000);
    if (g.journal) g.hud.journalNote();
  },
  hide() { const el = document.getElementById('goals'); if (el) el.classList.remove('show'); clearTimeout(this.timer); this.pending = false; },

  /** The end of Chapter 1, in the player's own words. */
  closing: 'I need to find a way off this island. But before I can understand what happened to me, I need to discover the truth about this place.'
};
