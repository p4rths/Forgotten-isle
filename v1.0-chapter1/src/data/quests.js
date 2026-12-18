'use strict';
/*
 * quests.js — the main objectives, in order.
 *
 * `needs` lists story flags. When all of them are set, the objective completes and
 * the next one begins. Flags stay set, so doing things early never breaks anything.
 * `target` is where the small compass needle points (optional).
 */
const QUESTS = [
  { id: 'beach', title: 'Explore the beach.', needs: ['took-relic', 'saw-footprints'],
    hint: () => (game.state.has('took-relic') ? 'Someone left tracks near the trees.' : 'Something glints at the waterline, to the east.'),
    target: (p) => (game.state.has('took-relic') ? p.prints : p.relic) },
  { id: 'footprints', title: 'Follow the footprints.', needs: ['reached-camp'], hint: () => 'They lead north, into the forest.', target: (p) => p.camp },
  { id: 'camp', title: 'Investigate the abandoned campsite.', needs: ['read-note'], hint: () => 'Someone lived here. Look closely.', target: (p) => p.box },
  { id: 'deeper', title: 'Explore deeper into the forest.', needs: ['met-hollowfang'], hint: () => 'The trail continues to the north-east.', target: (p) => p.clearing },
  { id: 'hollowfang', title: 'Survive the Hollowfang encounter.', needs: ['hollowfang-defeated', 'inspected-hollowfang'],
    hint: () => (game.state.has('hollowfang-defeated') ? 'It has stopped moving. Look closer.' : 'Dodge when it crouches. Strike while it recovers.'),
    target: () => (game.state.has('hollowfang-defeated') && game.hollowfang ? game.hollowfang : null) },
  { id: 'ruins', title: 'Investigate the ancient ruins.', needs: ['gate-open'], hint: () => 'The northern pass is open.', target: (p) => p.gate },
  { id: 'voice', title: 'Discover the source of the strange voice.', needs: ['tablet-awake'], hint: () => 'It came from underneath.', target: (p) => p.gate || p.tablet }
];
