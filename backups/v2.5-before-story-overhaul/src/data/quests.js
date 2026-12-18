'use strict';
/*
 * quests.js — the main objectives, in order.
 *
 * `needs` lists story flags. When all of them are set, the objective completes and
 * the next one begins. Flags stay set, so doing things early never breaks anything.
 * `target` is where the small compass needle points (optional).
 */
const QUESTS = [
  { id: 'wake', title: 'See what is lying by the boat.', needs: ['opening-done'], hint: () => 'Someone left it there on purpose.', target: (p) => (game.state.has('took-startgear') ? null : p.startgear) },
  { id: 'beach', title: 'Explore the shore.', needs: ['took-relic', 'saw-footprints'],
    hint: () => (game.state.has('took-relic') ? 'Someone left tracks near the trees.' : 'Something glints at the waterline, to the east.'),
    target: (p) => (game.state.has('took-relic') ? p.prints : p.relic) },
  { id: 'footprints', title: 'Follow the footprints.', needs: ['reached-camp'], hint: () => 'They lead north, into the forest.', target: (p) => p.camp },
  { id: 'camp', title: 'Investigate the abandoned campsite.', needs: ['read-note'], hint: () => 'Someone lived here. Look closely.', target: (p) => p.box },
  // Optional in effect: it also completes if you walk past the yard and meet the creature.
  { id: 'yard', title: 'See what is south of the camp.', needs: ['read-drills'], or: ['met-hollowfang'], hint: () => 'A second path leaves the camp, and somebody has kept it clear. Whatever made those tracks is bigger than I am.', target: (p) => p.drillboard },
  { id: 'deeper', title: 'Explore deeper into the forest.', needs: ['met-hollowfang'], hint: () => (game.state.has('drills-done') ? 'The trail continues to the north-east. I am as ready as I will be.' : 'The trail continues to the north-east. The drills would be worth finishing first: quick blows will not get through its bark.'), target: (p) => p.clearing },
  { id: 'hollowfang', title: 'Survive the Hollowfang encounter.', needs: ['hollowfang-defeated', 'inspected-hollowfang'],
    hint: () => (game.state.has('hollowfang-defeated') ? 'It has stopped moving. Look closer.' : 'Dodge or guard when it crouches. Back away when it rears up. Strike while it recovers.'),
    target: () => (game.state.has('hollowfang-defeated') && game.hollowfang ? game.hollowfang : null) },
  { id: 'ruins', title: 'Investigate the ancient ruins.', needs: ['gate-open'], hint: () => 'The northern pass is open.', target: (p) => p.gate },
  { id: 'voice', title: 'Discover the source of the strange voice.', needs: ['tablet-awake'], hint: () => 'It came from underneath.', target: (p) => p.gate || p.tablet }
];
