'use strict';
/*
 * journalEntries.js — everything that can appear in the journal.
 * Story code refers to entries by their key, for example journal.discover('boat').
 */
const DISCOVERIES = {
  boat:        { title: 'Broken boat', text: 'One bench. One oar. The hull is split along its length, too straight for rocks: the planks were cut from the inside. Someone made sure it would not sail again.' },
  relic:       { title: 'The metallic object', text: 'Found at the waterline. It stays cold in direct sun. The symbol on it has perfectly clean edges.' },
  footprints:  { title: 'Bootprints', text: 'Running, from the sand into the trees. The boots are the same size as mine.' },
  bloodrock:   { title: 'Bloodstained rock', text: 'Someone was hurt here. I have no wounds.' },
  driftwood:   { title: 'Stacked driftwood', text: 'Sorted by length and left above the tide. Someone meant to come back for it.' },
  symbol:      { title: 'Symbol in the sand', text: 'Cut deep below the tide line. The sea goes over it twice a day, and it is still here.' },
  shelter:     { title: 'The shelter', text: 'Built by someone patient. The roof fell in later. One bedroll.' },
  campfire:    { title: 'A cold campfire', text: 'Old ash, dry stones. It can be lit again.' },
  backpack:    { title: 'The backpack', text: 'Rotten rope, a tin cup, and a coat folded with care. The coat would fit me. I left it, and took the pack.' },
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
  voice:       { title: 'The voice', text: '"You came back."' },
  // --- added in version 2 ---
  doorpost:    { title: 'Marks on a doorpost', text: 'Heights of children, with names. The tallest mark has had its name scraped away. It is my height.' },
  well:        { title: 'The well at Harrow\u2019s Rest', text: 'The rope is new. A stone took nine seconds to land, and then landed again.' },
  housea:      { title: 'Five bowls', text: 'A meal set out for five and never eaten. No sign of a struggle. They simply stopped.' },
  fenhut:      { title: 'The hut in the fen', text: 'Somebody lives here. They put out the light when I knocked, and they had already left me medicine.' },
  lakemouth:   { title: 'Steps into the dark', text: 'Cut steps, south of the fen. A rope runs along the wall for anyone who cannot see.' },
  hull:        { title: 'The Patience', text: 'Sunk to her rails in Widow\u2019s Cove. I never found a path down to her, only the way through the lake.' },
  mast:        { title: 'The wind mast', text: 'Turning without wind, in the wrong direction.' },
  nest:        { title: 'The high nest', text: 'Two warm eggs the size of my head. Whatever laid them collects things that shine.' },
  shrine:      { title: 'Three bowls', text: 'Someone drew the symbol in the dust of the third bowl. The edges were still sharp.' },
  hermitfire:  { title: 'A fire behind the falls', text: 'One cup half full and hot. A second cup, set out for a guest.' },
  carving:     { title: 'Three keepers', text: 'The first greeted the rising sun. The second never took her eyes from the falling water. The third turned her back on the sunrise.' },
  deer:        { title: 'Fen deer', text: 'They hear running long before they see you. Walk, or let an arrow do the walking.' },
  rabbit:      { title: 'Rabbits', text: 'Never run in a straight line. They sleep once it is properly dark.' },
  // --- added in chapter 1.5 ---
  growing:     { title: 'The prints that grow', text: 'Halfway along the beach trail, the bootprints start to lengthen. By the treeline they are twice the size of mine, and the stride is longer than I can jump.' },
  lastshelter: { title: 'A shelter, still warm', text: 'Somebody slept in the forest last night, and left when they heard me coming. They left me a fish, and a message they did not finish.' },
  'raider-cutter':  { title: 'Thornlings', text: 'Small, quick, and they wear the forest. Alone they are cowards. In threes they are not. They hunt with snares, and they keep what they catch.' },
  'raider-slinger': { title: 'Thornling slingers', text: 'They keep their distance and throw stones. A stone can be dodged. Close in, and they have almost nothing.' },
  'raider-brute':   { title: 'Bramble brutes', text: 'They lift the club high before it comes down, and the ground shakes in a ring. Step out of the ring, then hit them while they straighten up.' },
  'raider-grudge':  { title: 'Grudge', text: 'The one who keeps count. Heavier than any of the others, and it charged in a straight line. It could not turn once it had started.' },
  'raider-mire':    { title: 'Mirefolk', text: 'Long spears and longer lunges. They hear better than they see, and the fen does not slow them down.' },
  'raider-piper':   { title: 'Mirefolk pipers', text: 'Blowpipes and poisoned darts. Fen tonic first, questions afterwards.' },
  'raider-crag':    { title: 'Cragbacks', text: 'The back is stone. Hit them from the front, or while they get their breath back after a charge.' },
  'raider-warden':  { title: 'Wardens', text: 'Something keeps them standing. While a stone nearby still glows, blows barely touch them. The metal object puts the stones out.' },
  'camp-snare': { title: 'Snare Hollow', text: 'A hunting camp. They took a satchel from somebody, and hung it up like a trophy.' },
  'camp-nook': { title: 'Wreckers\u2019 Nook', text: 'They were taking the wreck apart, nail by nail.' },
  'camp-quiet': { title: 'The Quiet Camp', text: 'Bone chimes all round it. They slept soundly because nobody could come close without ringing them.' },
  'camp-reed': { title: 'The Reed Ring', text: 'Two huts of woven reed in the middle of the fen.' },
  'camp-scarp': { title: 'Scarp Fires', text: 'A lookout camp on the edge of the heights. From there you can see three other fires.' },
  'camp-char': { title: 'The Charcoal Post', text: 'A tower, a horn and a wall. They kept a stack of logs roped above the gate, for visitors.' },
  'camp-stilt': { title: 'The Stilt Watch', text: 'Two towers on legs over the fen, and a drum to call for help.' },
  'camp-goat': { title: 'The Goatstair', text: 'A walled camp halfway up the heights. The wind blows the horn when nobody else does.' },
  'camp-hall': { title: 'Grudge\u2019s Hall', text: 'The largest camp on the island. A long hall, a cage, two towers, and a wall covered in accounts.' },
  'camp-watch': { title: 'The Unrelieved Watch', text: 'Three wardens in the old ruins, still standing their watch. Nobody ever came to relieve them.' },
  'camp-listen': { title: 'The Listening Post', text: 'Every sound carries further here. Somebody chose the place for that.' },
  'camp-empty': { title: 'The Emptied Camp', text: 'Nobody fought here. They put everything down and walked away, together, in one direction.' },
  causeway:    { title: 'The roots on the causeway', text: 'They asked who comes back. I answered the way the keepers\u2019 stone told me to, and they let me through. The Hollowfang guards one road to the ruins. This is the other.' },
  boar:        { title: 'Ridge boar', text: 'It paws the ground before it charges. That is the moment to back away. After a charge it needs to catch its breath.' }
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
  },
  memory: {
    title: 'What I can remember', source: 'In my own head',
    text: ['A boat at night. Rain. Two of us in it, I think.', 'Something that gave off light. A hand holding it. I do not know whose hand.', 'Three voices. "Did you find it?" "He\u2019s still alive." "That wasn\u2019t supposed to happen."', 'Somebody standing very still in the rain, much too tall.', 'And one more, which might not be a memory: "Don\u2019t let it find you."']
  },
  unfinished: {
    title: 'A message, not finished', source: 'Left at a shelter in the forest',
    text: ['Whoever wakes on the beach: the spear and the bow are yours. I carried them down while you were still coughing up the sea.', 'Do not follow me. I am not hiding from you. I am hiding from what comes looking whenever you are close.', 'It will speak to you. It knows your name. If it has said it already then you must not, whatever happens, let it see that you'],
    after: ['That is where it ends. The charcoal is snapped off in the middle of the word.']
  },
  marks: {
    title: 'Marks in the stone', source: 'Carved on rocks across the island',
    get text() {
      const st = game.state, n = Encounters.marksFound(st), seen = MARKS.filter((m) => st.has('saw-' + m.id)), know = st.has('found-orders') || st.has('heard-tape2');
      const rows = seen.map((m) => (n >= 6 && know ? `${m.shape}  ${m.word}.` : n >= 3 ? `${m.shape}  A word. I do not know which.` : m.shape));
      if (n >= 6 && know) rows.push('Read in the order they were cut: THE SEA BRINGS THE SLEEPER BACK, AGAIN. SEVEN TIMES. UNTIL THE KEEPER OPENS THE DOOR.', 'Who is the keeper?');
      else if (n >= 6) rows.push('Six words, I am sure of it. Somewhere on this island someone has written the same words plainly.');
      else rows.push(`${n} of them so far.`);
      return rows;
    }
  },
  satchel: {
    title: 'What was in the satchel', source: 'Taken from the thornlings, Snare Hollow',
    text: ['A tin cup. A fire striker. Half a map, folded small: the other half has been torn away.', 'A strip of red cloth, wrapped round and round the strap. The end has been cut, not torn.', 'A list, in handwriting that leans to the right: SPEAR. BOW. TEN ARROWS. LEAVE THEM WHERE HE WILL SEE THEM. DO NOT WAIT.'],
    after: ['Whoever left me the spear carried this.', 'The thornlings caught up with them. I do not know if they got away.']
  },
  halfmap: {
    title: 'The other half of the map', source: 'Found under a stone, the Charcoal Post',
    text: ['Most of the island, drawn by someone who walked it. Camps are marked with small fires and crossed out one by one.', 'In the west, near the sea, one camp is circled instead: GONE. ALL OF THEM. NOT ME.', 'In the far east, past the fen, a single word with a line under it: LISTEN.'],
    after: ['Two places I had not found. They are on my map now.']
  },
  tally: {
    title: 'Grudge\u2019s tally', source: 'Scratched beside the door, Grudge\u2019s Hall',
    text: ['Hundreds of marks in groups. Fish. Boars. Something with antlers. Things I cannot name.', 'Then a different kind of mark, drawn with care: a small figure carrying a spear, with a red line at its neck.', 'There are seven of them. Six have been crossed out.'],
    after: ['The seventh has not.', 'I touch my scarf without meaning to.']
  },
  orders: {
    title: 'Orders of the watch', source: 'Cut into the ruins, the Unrelieved Watch',
    text: ['STAND UNTIL RELIEVED.', 'LET NOTHING THROUGH THAT DOES NOT CARRY THE MARK. LET NOTHING THAT CARRIES IT GO BACK OUT.', 'WHEN THE SEVENTH WAKES, THE WATCH ENDS.'],
    after: ['Nobody came to relieve them.', 'Or somebody did, and they did not recognise who it was.']
  },
  tape2: {
    title: 'The second recording', source: 'Heard at the Listening Post',
    text: ['"Seventh waking. Same beach, same hour as the others. This one got up faster."', '"The other one is with it again. They always are. They leave it weapons. I have stopped taking them away."', '"I asked the tall one what happens if it remembers everything. It turned its head. That is the first time it has ever answered me."'],
    after: ['That voice is not mine.', 'The tape is still warm. Whoever made it was here today.']
  },
  emptied: {
    title: 'Scratched into a tent pole', source: 'The Emptied Camp',
    text: ['I DID NOT DO THIS. IT FOLLOWS ME, NOT YOU. STAY AWAY FROM ME.', 'IF YOU ARE READING THIS YOU ARE AHEAD OF ME AGAIN. GO EAST. LISTEN FOR'],
    after: ['It stops there. The rest of the pole has been cut away.']
  },
  // --- added in version 2 ---
  drills: {
    title: 'DRILLS', source: 'Painted on a board, the training yard',
    text: ['If you are reading this you are late, or I am dead. Either way, start.', 'There is a thing north of here the size of a cart. It crouches before it jumps. It creaks before it bites. So does my post, which is why I built it.', 'Do all eight. The gear is in the crate. The buckler is broken on purpose. You will break things too, so learn to mend them.', 'I do not care if you are brave. I care if you are ready.', 'Oda Brannick, ship\u2019s carpenter'],
    after: ['Ship\u2019s carpenter. The joints in this fence are beautiful.']
  },
  odaletter: {
    title: 'A letter with no name on it', source: 'Found in the locker, the training yard',
    text: ['So you finished. Good. I had a feeling you would do it properly this time.', 'I taught you all of this once already. You had the same bad habit with your left foot.', 'I am going up past the rockfall to see if the surveyors left any iron. If I find some I will build something that does not break.', 'If I am not back, there is no need to come looking. But you will. You did last time.', 'O.'],
    after: ['I look down at my left foot.', '...It is in the wrong place.']
  },
  harrow: {
    title: 'The minutes of Harrow\u2019s Rest', source: 'Found under a stone, Harrow\u2019s Rest',
    text: ['Present, eleven. Absent, none. We are all here. We are always all here.', 'Harrow says again that the animal has never taken anyone. It lay down across the north trail on the night the door opened, and nothing has come past it since. Moved, that we leave out meat for it. Carried.', 'The surveyors sent down salt and lamp oil. We sent up eggs. They asked whether we had seen the fourth one. We said no.', 'Moved, that someone ask the one in the red scarf what they did to the door. Not carried. Nobody wished to second it.'],
    after: ['The animal. They were not afraid of it.', 'They were afraid of what it was lying in front of.']
  },
  survey: {
    title: 'Station log', source: 'Found in the survey station, the Shale Heights',
    text: ['Measured the island again. It is four hundred yards longer than it was in spring.', 'The big bird has had my tin. The crew photograph was in it. I can see it shining up there from the window, if I could only get her to leave.', 'Our fourth has taken the recorder down to the lake south of the fen. Says it is quieter there. Says it needs to be somewhere nobody will hear it by accident.', 'I have written "our fourth" because I have just realised that I cannot remember the name. I have asked the others. We have all gone rather quiet.'],
    after: ['Three handwritings in this log. I keep turning pages, looking for the fourth.', 'It is there. It slopes to the left.']
  },
  captain: {
    title: 'A letter from the mate of the Patience', source: 'Found by the sunless lake',
    text: ['She struck on a reef that is on no chart, in a flat calm, in a place we had already sailed over.', 'The passenger\u2019s fare is buried where we left her. Under the third rib, counting from the bow. I would not have it in my pocket, and nor would anyone else.', 'I came in from the cove to find the way through. There is a way through. I am only going to sit down first.'],
    after: ['The passenger who paid in grey metal. The log in the other wreck mentioned them too.']
  },
  keepers: {
    title: 'The last keeper\u2019s instructions', source: 'Read from the stone behind the falls',
    text: ['THE METAL WILL NOT TAKE A FLAME. IT WILL TAKE A VOICE. SAY WHAT YOU WANT IT TO BE, AND STRIKE IT ONCE.', 'WE WERE THREE, AND ONE TO REMEMBER US.', 'THE ONE WHO REMEMBERS MAY NOT KEEP. THE ONE WHO REMEMBERS MUST GO AWAY, AND COME BACK, AND BE ASKED.'],
    after: ['There is a hammer on the ledge. It fits my hand.', 'I know how this is done.']
  },
  tape: {
    title: 'The recording', source: 'Heard on the isle in the sunless lake',
    text: ['"Day one hundred and six. The others want to go home. I have told them the boat is not safe."', '"That is not true. I looked at it this morning. The boat is perfectly safe."', '"If I come back, and I do not know you... if I ask you to let me out... Don\u2019t."']
  }
};

// --- added with the story overhaul ---
Object.assign(DISCOVERIES, {
  lanterntree: { title: 'The Lantern Tree', text: 'Older than the ruins. Eleven lanterns hang from its lowest limbs, every name tag scratched clean. The twelfth hook is empty.' },
  skull:       { title: 'The Ribs', text: 'The bones of something larger than a ship, with the symbol cut between its eyes while it was still alive. The keepers kept more than one beast.' },
  hart:        { title: 'The Pale Hart', text: 'White all over, even its eyes, and it does not run. A wooden tag on one antler says ILSE, like the tags on the lantern tree.' },
  obsdoor:     { title: 'The Observatory', text: 'A stone tower with a copper dome on the heights. Barred from the inside. Somebody in there has biscuits, and opinions.' },
  fenn:        { title: 'The tall one', text: 'Oda says it held its hat in both hands, the way Tobias Fenn did when he had bad news. Tobias Fenn led the survey. He tried to pull me away from the door.' },
  twelfth:     { title: 'The twelfth hook', text: 'Eleven lanterns for eleven names. The twelfth hook has a tag with the name scraped away, and under it: COME HOME.' }
});

Object.assign(DOCUMENTS, {
  eleven: {
    title: 'The eleven', source: 'Told to me by Nan Tull, the fen',
    text: ['Bede Harrow, who kept the minutes. Agna Harrow, who kept Bede.', 'Ilse, who sang flat and did not care. Tam, who followed her everywhere.', 'Wenna and Corin, who were going to be married in the spring. Lark and Hollis, twins, and nobody could tell them apart but me.', 'Marit, who made the bowls. Edda, who broke most of them. Joss, who was eight.', 'Eleven. And a twelfth chair at the Harrow table that nobody ever sat in, and nobody would tell me why.'],
    get after() { const st = game.state; return [...(st.has('hart-name') ? ['Ilse. The name on the white hart\u2019s antler.'] : []), st.has('saw-lanterntree') ? 'Eleven names. Eleven lanterns on the great tree.' : 'Eleven names. Somewhere there must be somewhere to say them.']; }
  },
  starchart: {
    title: 'The last star chart', source: 'Pinned beside the telescope, the Observatory',
    text: ['The same four stars, drawn on four nights running, in Maren\u2019s neat hand.', 'Night one: the island is where the old charts say it is. Night two: eleven miles north. Night three: eleven miles north again.', 'Night four is in different handwriting, sloping left: IT IS NOT DRIFTING. IT IS FOLLOWING SOMETHING.', 'Underneath, in Maren\u2019s hand again, pressed so hard the pen went through: FOLLOWING WHO?'],
    after: ['The handwriting that slopes left is mine.']
  },
  caches: {
    title: 'A list of supplies', source: 'Nailed to the post of the shelter, the abandoned campsite',
    text: ['Printed at the top, almost faded away: ISLAND SURVEY. FOUR BERTHS. Underneath, in pencil:', 'Crate: north-east of here, a long walk uphill, under the leaning pine. Coat, medicine, resin.', 'Hunting blind: past the big prints, a little way downhill. Arrows, the heavy ones too.', 'Spare spear: below the clearing to the south, by the split rock.', 'And in newer ink, pressed hard: Do not go to the clearing without all three. I did, the first time.'],
    after: ['Four berths. A crew of four came here once, with supplies for a long stay.', 'Whoever lived at this camp found their caches, and left them for the next person. For me?']
  },
  ledger: {
    title: 'Bram\u2019s ledger', source: 'In the pack Bram dropped on the road',
    text: ['Sold to Pike: one kettle, eleven buttons, a hat. Paid: never.', 'Sold to the woman in the red scarf: rope, fifty feet, the good rope. Paid in grey metal I cannot scratch. Asked me to forget her face. Done. Easy. Already have.', 'Note to self: stop selling things to people who live on this island.'],
    after: ['A woman in a red scarf. The same red as mine.']
  }
});
