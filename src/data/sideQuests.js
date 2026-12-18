'use strict';
/*
 * sideQuests.js — optional stories. Unlike the main objectives these can be found in
 * any order, and nothing is lost by ignoring them.
 *
 *   starts  any one of these flags puts it in the journal
 *   steps   shown one at a time; each is done when its `needs` flags are all set
 *   Steps can use a function for text, so it can show progress.
 */
const SIDE_QUESTS = [
  { id: 'drills', title: 'Oda\u2019s Drills', starts: ['read-drills'], steps: [
    { text: () => `Work through the drills on her board. ${Drills.done()} of ${Drills.LIST.length} done.`, needs: ['drills-done'] },
    { text: 'She left a key on the nail behind the board. The locker is at the back of the yard.', needs: ['locker-open'] }] },
  { id: 'prepare', title: 'Something Between You and Its Teeth', starts: ['read-drills', 'crafted'], ends: ['hollowfang-defeated'], steps: [
    { text: 'Make some armour. Branches and fibre will do.', needs: ['made-any-armour'] },
    { text: 'Make a better weapon than a sharpened stick.', needs: ['made-any-weapon'] },
    { text: 'Make a shield, or a bow.', any: ['made-any-shield', 'made-any-bow'] }] },
  { id: 'up', title: 'The Way Up', starts: ['saw-rockfall'], steps: [
    { text: 'Rocks have closed the path north of the fen. A pickaxe would shift them.', needs: ['rockfall-open'] },
    { text: 'Follow the old path up into the heights.', needs: ['visited-heights'] }] },
  { id: 'survey', title: 'The First Summer', starts: ['visited-station', 'read-survey', 'read-harrow'], steps: [
    { text: 'Find the survey station. Harrow\u2019s people traded with it. It stands somewhere high, in the north-east.', needs: ['visited-station'] },
    { text: 'Read what the surveyors left.', needs: ['read-survey'] },
    { text: 'There were four of them. Find the photograph they mention.', needs: ['saw-photograph'] },
    { text: 'They carried a recorder down to the sunless lake, south of the fen. Find it.', needs: ['heard-tape'] }] },
  { id: 'keepers', title: 'Three Keepers', starts: ['saw-dials', 'saw-carving'], steps: [
    { text: 'Three stone faces behind the falls can be turned. Somebody must have written down which way they look.', needs: ['saw-carving'] },
    { text: 'Turn each of the three to face the way the carving says.', needs: ['dials-solved'] },
    { text: 'See what they were keeping.', needs: ['read-keepers'] }] },
  { id: 'patience', title: 'Under the Third Rib', starts: ['read-captain', 'saw-hull'], steps: [
    { text: 'The Patience went down somewhere on the south-east coast. No path leads to her. The mate wrote: "under the third rib".', needs: ['saw-hull'] },
    { text: 'Dig under the third rib of the buried hull.', needs: ['dug-patience'] }] },
  { id: 'marks', title: 'Marks in the Stone', starts: ['saw-mark-sea', 'saw-mark-sleeper', 'saw-mark-again', 'saw-mark-seven', 'saw-mark-keeper', 'saw-mark-door'], steps: [
    { text: () => `The same hand carved shapes into rocks across the island. ${Encounters.marksFound(game.state)} of 6 found.`, needs: ['saw-mark-sea', 'saw-mark-sleeper', 'saw-mark-again', 'saw-mark-seven', 'saw-mark-keeper', 'saw-mark-door'] },
    { text: 'Somebody on this island wrote the same words plainly. The old ruins, perhaps, where something still stands guard.', any: ['found-orders', 'heard-tape2'] }] },
  { id: 'other', title: 'The Other One', starts: ['found-satchel', 'saw-lastshelter'], steps: [
    { text: 'Somebody carried a satchel with red cloth on the strap. The thornlings at Snare Hollow took it from them, south-east of the beach trail.', needs: ['found-satchel'] },
    { text: 'The satchel held half a map. The thornlings at the Charcoal Post, north of the leaning stones, have been burning the other half.', needs: ['found-halfmap'] },
    { text: 'The map circles a camp in the west, near the sea: "GONE. ALL OF THEM. NOT ME."', needs: ['read-emptied'] },
    { text: 'Go east past the fen, and listen.', needs: ['heard-tape2'] }] },
  // --- added with the story overhaul ---
  { id: 'cup', title: 'The Second Cup', starts: ['heard-tape2', 'read-emptied'], steps: [
    { text: 'Somebody keeps a fire behind the White Falls, with a second cup set out beside it. Go and sit by it.', needs: ['met-maren'] }] },
  { id: 'road', title: 'The Other Road', starts: ['heard-causeway'], ends: ['roots-open'], steps: [
    { text: 'The roots on the causeway in the heights asked me who comes back. Somebody on this island must have written down the answer.', needs: ['causeway-open'] }] },
  { id: 'hart', title: 'The Pale Hart', starts: ['met-pike'], steps: [
    { text: 'Pike wants the Pale Hart\u2019s antlers. He says it beds down in the old bones on the south shore, past the wreck.', any: ['hart-killed', 'hart-spared'] },
    { text: () => (game.state.has('hart-killed') ? 'Take the antlers back to Pike.' : 'Go back to Pike. What will I tell him?'), needs: ['hart-done'] }] },
  { id: 'traps', title: 'Nan\u2019s Eel Traps', starts: ['met-nan'], steps: [
    { text: 'The mirefolk of the Reed Ring, west of Nan\u2019s hut, took her eel traps. Fight for them, take them back quietly, or find out what the mirefolk want.', needs: ['took-traps'] },
    { text: 'Take the traps back to Nan, at the hut in the fen.', needs: ['traps-back'] }] },
  { id: 'eleven', title: 'The Eleven Lanterns', starts: ['saw-lanterntree'], steps: [
    { text: 'Eleven lanterns hang on the great tree, and every name tag has been scratched clean. They need a flame.', needs: ['lanterns-lit'] },
    { text: () => `${Tales.lanternsLit(game.state)} of the 11 lanterns are lit. ${Tales.knownNames(game.state).length >= 11 ? 'I know all of their names now.' : 'Somebody on this island must remember the rest of the names.'}`, needs: ['lanterns-named'] }] },
  { id: 'observatory', title: 'The Locked Observatory', starts: ['saw-obsdoor', 'heard-observatory'], steps: [
    { text: 'Somebody lives in the stone dome on the heights, past the rockfall. Find a way in.', any: ['oda-open', 'oda-forced'] },
    { text: 'Climb up to the telescope.', needs: ['saw-starchart'] }] },
  { id: 'peddler', title: 'The Peddler', starts: ['bram-met'], steps: [
    { text: () => (game.state.has('bram-fled') ? 'Bram ran, and dropped his pack on the road. Somebody should look in it.' : game.state.has('bram-saved') ? 'Bram Weller said he would set up shop at the well in Harrow\u2019s Rest.' : 'Somebody on the road is in trouble.'), any: ['bram-at-well', 'searched-pack'] }] }
];

const SideQuests = {
  started(q, state) { return q.starts.some((f) => state.has(f)); },
  stepDone(s, state) { return s.any ? s.any.some((f) => state.has(f)) : s.needs.every((f) => state.has(f)); },
  finished(q, state) { return (q.ends && q.ends.some((f) => state.has(f))) || q.steps.every((s) => this.stepDone(s, state)); },
  current(q, state) { return q.steps.find((s) => !this.stepDone(s, state)) || null; },
  active(state) { return SIDE_QUESTS.filter((q) => this.started(q, state) && !this.finished(q, state)); },
  complete(state) { return SIDE_QUESTS.filter((q) => this.started(q, state) && this.finished(q, state)); },
  /** Compare before and after a flag changes, and mention anything new. */
  announce(g) {
    const now = { on: this.active(g.state).map((q) => q.id), off: this.complete(g.state).map((q) => q.id) }, old = this.seen; this.seen = now; if (!old) return;
    for (const q of SIDE_QUESTS) { if (now.on.includes(q.id) && !old.on.includes(q.id)) g.hud.toast(`New in your journal: ${q.title}`, 'insight'); if (now.off.includes(q.id) && old.on.includes(q.id)) { g.hud.toast(`Finished: ${q.title}`, 'insight'); g.audio.play('quest'); } }
  }
};
