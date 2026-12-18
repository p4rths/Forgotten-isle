'use strict';
/*
 * journalEntries.js — everything that can appear in the journal.
 * Story code refers to entries by their key, for example journal.discover('boat').
 */
const DISCOVERIES = {
  boat:        { title: 'Broken boat', text: 'One bench. One oar. The hull is split along its length, and the planks bend outwards.' },
  relic:       { title: 'The metallic object', text: 'Found at the waterline. It stays cold in direct sun. The symbol on it has perfectly clean edges.' },
  footprints:  { title: 'Bootprints', text: 'Running, from the sand into the trees. The boots are the same size as mine.' },
  bloodrock:   { title: 'Bloodstained rock', text: 'Someone was hurt here. I have no wounds.' },
  driftwood:   { title: 'Stacked driftwood', text: 'Sorted by length and left above the tide. Someone meant to come back for it.' },
  symbol:      { title: 'Symbol in the sand', text: 'Cut deep below the tide line. The sea goes over it twice a day, and it is still here.' },
  shelter:     { title: 'The shelter', text: 'Built by someone patient. The roof fell in later. One bedroll.' },
  campfire:    { title: 'A cold campfire', text: 'Old ash, dry stones. It can be lit again.' },
  backpack:    { title: 'The backpack', text: 'Rotten rope, a tin cup, and a coat folded with care. The coat would fit me.' },
  lantern:     { title: 'The lantern', text: 'Broken glass, full of oil. The wick has never been lit.' },
  giantprints: { title: 'Enormous tracks', text: 'Each print is longer than my forearm. The edges had not yet dried.' },
  crab:        { title: 'Shalecrab', text: 'They sit among the rocks until something walks close. Slow, stubborn, and not worth the trouble.' },
  wreck:       { title: 'The wreck', text: 'The bow of a ship much larger than the boat I found. The rest of it is nowhere.' },
  pond:        { title: 'The still water', text: 'No insects, no ripples. My reflection took a moment to look up.' },
  stones:      { title: 'The leaning stones', text: 'Nine stones in a ring. When I stood in the centre, every one of them was leaning towards me.' },
  cairns:      { title: 'Seven graves', text: 'Six cairns in a careful row. The seventh grave is open and empty. It is about my height.' },
  grove:       { title: 'The blue grove', text: 'The flowers open as I come near and close behind me.' },
  hollowfang:  { title: 'The Hollowfang', text: 'Bark grown through fur, and light in the cracks. The symbol was carved into its side long ago, and healed over. It matches the metal object exactly.' },
  roots:       { title: 'The living roots', text: 'They closed the northern pass. When I touched the symbol on the creature, they let go.' },
  statue:      { title: 'The faceless statue', text: 'Every other surface is worn by rain. The hollow where the face should be is polished smooth, as if by hands.' },
  gate:        { title: 'The sealed door', text: 'No handle, no hinge. It opened when I held up the metal object, and something underneath spoke.' },
  chamber:     { title: 'The chamber', text: 'The braziers lit themselves, one pair at a time, at walking pace.' },
  water:       { title: 'Something in the water', text: 'The note was right. It has hands.' },
  voice:       { title: 'The voice', text: '"You came back."' }
};

const DOCUMENTS = {
  note: {
    title: 'A handwritten note', source: 'Found in the wooden box, the abandoned campsite',
    text: ["If you're reading this, don't go near the water after sunset."],
    after: ['The handwriting slopes to the left. The same way mine would.', '...How would I know that?']
  },
  papers: {
    title: 'Scattered pages', source: 'Found on the ground, the abandoned campsite',
    text: ['Day 38. Walked north. The trail was longer than yesterday.', 'Day 40. It watched me from the trees again. It does not hunt. I think it is waiting to be sure.', 'Day 41. I have stopped marking the paths. They do not move to lose me. They move to make room.', 'Day 42.'],
    after: ['The last entry is only a date.']
  },
  log: {
    title: "Page from a ship's log", source: 'Found in the wreck, the Driftwood Coast',
    text: ['The passenger still gives no name. Paid in a metal the mate could not scratch.', 'Asked to be put ashore alone, in the small boat, before light. Would not be argued with.', 'We turned for home at noon. We have had a fair wind for nine hours.', 'The island is no smaller.']
  },
  inscription: {
    title: 'Words cut into a wall', source: 'Copied from the Ancient Ruins',
    text: ['WE KEPT THE DOOR.', 'WE KEPT THE BEAST.', 'WE KEPT THE NAME UNTIL THERE WAS NO ONE LEFT TO SAY IT.'],
    after: ["I've never seen this alphabet before.", 'I read it without slowing down.']
  }
};
