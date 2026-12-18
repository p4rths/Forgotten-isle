'use strict';
/*
 * quests.js — the main objectives, in order.
 *
 * `needs` lists story flags. When all of them are set, the objective completes and
 * the next one begins. Flags stay set, so doing things early never breaks anything.
 * `target` is where the small compass needle points (optional).
 */
const QUESTS = [
  // Since the story overhaul the needle only points at the gear by the boat and at the fallen Hollowfang.
  // Everything else is found by looking: tracks, smoke, lights, landmarks, and people who give directions.
  { id: 'wake', title: 'See what is lying by the boat.', needs: ['opening-done'], hint: () => 'Someone left it there on purpose.', target: (p) => (game.state.has('took-startgear') ? null : p.startgear) },
  { id: 'beach', title: 'Explore the shore.', needs: ['took-relic', 'saw-footprints'],
    hint: () => (game.state.has('took-relic') ? 'Someone left tracks near the trees.' : 'Something glints at the waterline, to the east.') },
  { id: 'footprints', title: 'Follow the footprints.', needs: ['reached-camp'], hint: () => 'They lead north, into the forest. They are getting longer.' },
  { id: 'camp', title: 'Investigate the abandoned campsite.', needs: ['read-note'], hint: () => 'Someone lived here for weeks. They would have kept anything important shut away.' },
  // Optional in effect: it also completes if you walk past the yard and meet the creature.
  { id: 'yard', title: 'See what is south of the camp.', needs: ['read-drills'], or: ['met-hollowfang'], hint: () => 'A second path leaves the camp, and somebody has kept it clear. Whatever made those tracks is bigger than I am.' },
  { id: 'deeper', title: 'Explore deeper into the forest.', needs: ['met-hollowfang'], hint: () => { const s = game.state, ready = ['crate', 'blind', 'spear'].filter((c) => s.has('cache-' + c)).length; return 'The big tracks go north-east, where the birds stop singing. ' + (!s.has('read-caches') ? 'There is a list nailed to the shelter at the camp. Somebody did not want the next person going in unprepared.' : ready < 3 ? `The list mentions three caches. I have found ${['none', 'one', 'two'][ready]} of them.` : !s.has('drills-done') ? 'The drills would be worth finishing: quick blows will not get through its bark.' : 'I am as ready as I will be.'); } },
  { id: 'hollowfang', title: 'Survive the Hollowfang encounter.', needs: ['hollowfang-defeated', 'inspected-hollowfang'],
    hint: () => (game.state.has('hollowfang-defeated') ? 'It has stopped moving. Look closer.' : 'Dodge or guard when it crouches. Back away when it rears up. Strike while it recovers.'),
    target: () => (game.state.has('hollowfang-defeated') && game.hollowfang ? game.hollowfang : null) },
  { id: 'ruins', title: 'Investigate the ancient ruins.', needs: ['gate-open'], hint: () => (game.state.has('roots-open') ? 'The roots have let go of the northern pass.' : 'Something is waiting in the ruins to the north.') },
  { id: 'voice', title: 'Discover the source of the strange voice.', needs: ['tablet-awake'], hint: () => 'It came from underneath.' }
];
