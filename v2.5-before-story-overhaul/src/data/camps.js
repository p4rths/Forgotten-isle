'use strict';
/*
 * camps.js (data) — where the camps are, what stands in them, who lives there, and why.
 *
 * Everything is measured from the middle of the camp: [dx, dy], x to the right, y down.
 *   size     'small', 'outpost', 'settlement', 'guardian' or 'empty'
 *   r        radius. Trees and rocks inside it are cleared away when the island is made
 *   pieces   [what, dx, dy, options]    the names are listed in world/campBuilder.js
 *   people   [id, kind, job, dx, dy, options]   kinds are in data/raiders.js
 *              jobs: guard, stand, lookout, patrol (needs `path`), sit, eat, talk, sleep, smith
 *              options: night = a different job after dark; perch = height of the tower;
 *              key = carries the key; unique = never comes back; reserve = only comes if the alarm is raised
 *   chest    where the storage is. In small camps you may open it whenever nobody is fighting you.
 *            Anywhere larger it is locked until you have the key or the camp is yours
 *   gives    what is in it (only ever once)
 *   alarm    'horn' or 'drum': someone will run to sound it, and everybody comes
 *   returns  seconds of play after which a cleared camp may be lived in again. Leave out for never
 *   clues    things to look at. `doc` opens a document, `flag` is remembered by the story
 */
const CAMPS = [
  { id: 'snare', name: 'Snare Hollow', size: 'small', x: 3660, y: 4580, r: 165, returns: 1500, after: 'The snares hang empty. Something small hops across the hollow, and nothing stops it.',
    pieces: [['fire', 0, 12], ['spit', 0, 14], ['tentA', -84, -58], ['leanto', 60, -70], ['rack', 128, 6], ['seat', -42, 26], ['seat', 40, 34], ['totemRed', -134, 30], ['snare', -60, 118], ['snare', 96, 110], ['snare', 168, 66], ['sack', -138, -20], ['bed', 52, -48]],
    people: [['a', 'cutter', 'eat', -42, 24, { night: 'sit' }], ['b', 'slinger', 'talk', 40, 32, { seat: true, night: 'sleep' }], ['c', 'cutter', 'patrol', 120, 80, { path: [[130, 84], [10, 128], [-128, 80], [-150, -40], [-20, -118], [130, -80]] }]],
    chest: [112, -52], gives: { arrow: 10, hide: 2, meat: 2, feather: 4 },
    clues: [{ id: 'satchel', at: [-18, -44], label: 'Look at the satchel', art: 'sack', doc: 'satchel', flag: 'found-satchel', lines: ['A satchel, hung on a peg like a trophy. It is not theirs. The strap is cut.', 'Red cloth, tied round the buckle. The same red as my scarf.'] }] },

  { id: 'nook', name: 'Wreckers\u2019 Nook', size: 'small', x: 4520, y: 5190, r: 160, tone: [148, 124, 88], returns: 1500, after: 'The tide comes a little further up than it did before. It takes the fire first.',
    pieces: [['fire', 6, 8], ['leantoDry', -78, -62], ['tentB', 66, -66], ['crate', 120, -10], ['crate', 146, 8], ['crate', 128, 26], ['weapons', -140, 2], ['seat', -30, 34], ['totemRed', 8, 122], ['sack', -116, -34], ['plank', 96, 66], ['plank', -64, 92]],
    people: [['a', 'cutter', 'smith', 98, 2, { facing: 0, night: 'sit' }], ['b', 'slinger', 'lookout', -120, 76, { facing: 1.9 }], ['c', 'brute', 'sit', -30, 32, { facing: 0.2, night: 'sleep' }]],
    chest: [4, -70], gives: { oldmetal: 1, plate: 2, arrowStone: 6, wood: 5 },
    clues: [{ id: 'nookplank', at: [96, 66], label: 'Look at the planks', lines: ['Ship\u2019s timber, sorted by length. They have been taking the wreck apart.', 'Every nail has been pulled and straightened. Somebody taught them that.'] }] },

  { id: 'quiet', name: 'The Quiet Camp', size: 'small', x: 1260, y: 3500, r: 160, hidden: true, embers: true, returns: 2400, after: 'Quiet. This time it is only quiet.',
    pieces: [['fire', 0, 6], ['tentB', -86, -58], ['tentB', 78, -66, { flip: true }], ['bed', -44, 40], ['bed', 52, 36, { flip: true }], ['bed', 4, -50], ['chimes', 0, 138], ['chimes', -150, 46], ['chimes', 148, 60], ['rack', -136, -26], ['totemGreen', 124, -30]],
    people: [['a', 'cutter', 'sleep', -46, 38], ['b', 'cutter', 'sleep', 54, 34], ['c', 'slinger', 'sleep', 4, -52], ['d', 'brute', 'sit', 74, -30, { facing: 1.7, night: 'sleep' }]],
    chest: [-34, -86], gives: { armourCloak: 1, poultice: 1, bitterleaf: 3 }, clues: [] },

  { id: 'reed', name: 'The Reed Ring', size: 'small', x: 7560, y: 3200, r: 140, tone: [70, 66, 44], returns: 1500, after: 'The frogs begin again, one at a time.',
    pieces: [['fire', 4, 14], ['reedhut', -66, -58], ['reedhut', 70, -50, { flip: true }], ['totemGreen', 0, -104], ['seat', 40, 34], ['rack', -120, 18], ['sack', 118, 4], ['bed', -32, 50]],
    people: [['a', 'mire', 'patrol', 90, 70, { path: [[96, 76], [-84, 84], [-118, -20], [0, -120], [120, -30]] }], ['b', 'piper', 'eat', 40, 32, { night: 'sit' }], ['c', 'mire', 'sleep', -32, 48]],
    chest: [2, -62], gives: { mirecap: 3, arrowPoison: 8, antidote: 2, fibre: 6 }, clues: [] },

  { id: 'scarp', name: 'Scarp Fires', size: 'small', x: 6420, y: 1715, r: 150, tone: [104, 100, 92], returns: 1800, after: 'From here you can see smoke from two other fires. One of them has just gone out.',
    pieces: [['fire', 0, 10], ['tentC', -74, -62], ['tentC', 72, -58, { flip: true }], ['weapons', 128, 10], ['seat', -40, 28], ['totemBlue', -128, 20], ['crate', 4, -84], ['sack', 108, 48]],
    people: [['a', 'crag', 'sit', -40, 26, { facing: 0.3, night: 'sleep' }], ['b', 'crag', 'guard', 70, 92, { facing: 1.6 }], ['c', 'slinger', 'lookout', -112, 72, { facing: 2.2 }]],
    chest: [36, -62], gives: { ironstone: 5, arrowHeavy: 5, roast: 2 }, clues: [] },

  { id: 'char', name: 'The Charcoal Post', size: 'outpost', x: 4620, y: 2780, r: 250, alarm: 'horn', returns: 2100, bench: [-104, 92], after: 'Without anyone to feed it, the charcoal stack gives one long breath of smoke and settles.',
    pieces: [['tower', -40, -134], ['fire', 16, 24], ['tentA', 118, -84], ['leanto', -134, -40], ['tentB', 34, -110], ['logs', -176, 44, { roll: 0.28 }], ['palisade', -214, -10], ['palisade', -190, 132], ['palisade', -92, 178], ['palisade', 112, 172], ['palisade', 212, 104], ['palisade', 220, -24], ['stakes', -36, 196], ['stakes', 170, 206], ['horn', 70, -34], ['rack', 178, -40], ['weapons', -70, -18], ['seat', -24, 44], ['seat', 56, 46], ['totemRed', -50, 152], ['totemRed', 62, 152], ['sack', -150, -2], ['workbench', -104, 92], ['crate', 150, 34]],
    people: [['tower', 'slinger', 'lookout', -40, -134, { perch: 78, facing: 1.6 }], ['gate', 'cutter', 'guard', 8, 168, { facing: 1.57 }], ['walk', 'cutter', 'patrol', -240, 150, { path: [[-256, 160], [0, 252], [262, 170], [276, -70], [100, -200], [-160, -190], [-268, 0]] }], ['big', 'brute', 'sit', 56, 44, { facing: 3, key: true, night: 'sleep' }], ['cook', 'cutter', 'eat', -24, 42, {}], ['r1', 'cutter', 'guard', 330, -160, { reserve: true }], ['r2', 'slinger', 'guard', 350, -110, { reserve: true }]],
    chest: [150, -30], gives: { bowThorn: 1, arrowStone: 8, resin: 4, wood: 8 },
    clues: [{ id: 'halfmap', at: [146, 46], label: 'Look at the paper', doc: 'halfmap', flag: 'found-halfmap', lines: ['Paper, under a stone. The creatures have been using it to start fires, and this is the half that is left.'] }] },

  { id: 'stilt', name: 'The Stilt Watch', size: 'outpost', x: 8040, y: 3980, r: 205, tone: [68, 64, 44], alarm: 'drum', returns: 2100, after: 'The drum has split. The fen keeps the beat a little longer than it should.',
    pieces: [['towerLow', -104, -92], ['towerLow', 118, 30], ['reedhut', -8, -120], ['reedhut', 96, -84, { flip: true }], ['fire', 0, 20], ['drum', -58, -22], ['chimes', -10, 168], ['chimes', -170, 62], ['stakes', 102, 132], ['seat', 40, 34], ['totemGreen', -62, 120], ['totemGreen', 48, 124], ['sack', 150, -54], ['rack', -156, -8], ['bed', -40, 60]],
    people: [['tower', 'piper', 'lookout', -104, -92, { perch: 54, facing: 2.2 }], ['tower2', 'slinger', 'lookout', 118, 30, { perch: 54, facing: 0.8 }], ['walk', 'mire', 'patrol', 150, 120, { path: [[158, 128], [10, 186], [-166, 110], [-190, -60], [-40, -180], [180, -90]] }], ['gate', 'mire', 'guard', -8, 130, { facing: 1.57, key: true }], ['sit', 'piper', 'sit', 40, 32, { facing: 3 }], ['bed', 'mire', 'sleep', -40, 58, {}], ['r1', 'mire', 'guard', -280, -150, { reserve: true }]],
    chest: [46, -76], gives: { spearMire: 1, mirecap: 4, antidote: 2, hide: 2 },
    clues: [{ id: 'token', at: [-60, 112], label: 'Look at the thing on the pole', lines: ['A metal disc, nailed where the eyes should be. The symbol is on it, upside down.', 'No. I am holding mine upside down. Every one of us is.'], give: { oldmetal: 1 }, flag: 'found-token' }] },

  { id: 'goat', name: 'The Goatstair', size: 'outpost', x: 6660, y: 2180, r: 205, tone: [104, 100, 92], alarm: 'horn', returns: 2100, after: 'The wind finds the horn and tries it, very softly.',
    pieces: [['towerLow', 92, -116], ['tentC', -96, -76], ['tentC', 10, -118, { flip: true }], ['fire', 0, 10], ['logs', 140, -30, { roll: 2.5 }], ['palisade', -186, 46], ['palisade', -116, 128], ['palisade', 120, 138], ['stakes', 178, 78], ['horn', -70, -12], ['weapons', 68, -44], ['seat', 38, 30], ['totemBlue', -38, 116], ['totemBlue', 48, 120], ['crate', -154, -18], ['sack', 150, 24]],
    people: [['tower', 'slinger', 'lookout', 92, -116, { perch: 54, facing: 1.2 }], ['gate', 'crag', 'guard', 4, 132, { facing: 1.57, key: true }], ['walk', 'crag', 'patrol', -180, 110, { path: [[-190, 110], [0, 186], [186, 130], [190, -60], [-30, -180], [-200, -60]] }], ['sit', 'cutter', 'talk', 38, 28, { seat: true, night: 'sleep' }], ['talk', 'cutter', 'talk', -14, 52, { night: 'sit' }], ['r1', 'crag', 'guard', -270, -120, { reserve: true }]],
    chest: [-34, -84], gives: { skyglass: 2, ironstone: 6, hide: 3, arrowHeavy: 4 }, clues: [] },

  { id: 'hall', name: 'Grudge\u2019s Hall', size: 'settlement', x: 5600, y: 3760, r: 390, alarm: 'horn', returns: 3600, bench: [-206, 64], after: 'Nobody has told the fires yet. They go on burning for an empty hall.',
    pieces: [['hall', 0, -168], ['fire', 0, 22, { big: true }], ['fire', -196, -44], ['fire', 190, 10], ['tower', -262, 112], ['tower', 276, -110], ['tentBig', -214, -118], ['tentA', -128, 92], ['tentB', 110, 120], ['tentA', 226, -18], ['leanto', -300, 8], ['rack', 120, 40], ['rack', -110, -40], ['weapons', 92, -92], ['weapons', -96, -96], ['drumdecor', -56, -86], ['horn', 60, -62], ['cage', 168, 176], ['logs', -90, 216, { roll: 0.35 }],
      ['palisade', -352, -80], ['palisade', -366, 70], ['palisade', -300, 196], ['palisade', -196, 262], ['palisade', -96, 292], ['palisade', 96, 292], ['palisade', 200, 262], ['palisade', 312, 190], ['palisade', 368, 96], ['palisade', -300, -206], ['palisade', -190, -262], ['palisade', 190, -262], ['palisade', 290, -212],
      ['stakes', -60, 338], ['stakes', 130, 344], ['totemRed', -48, 280], ['totemRed', 46, 280], ['totemRed', -70, -112], ['totemRed', 72, -112], ['seat', -44, 42], ['seat', 44, 46], ['seat', -8, 64], ['seat', -232, -24], ['bed', 110, 152], ['bed', -126, 126, { flip: true }], ['sack', 262, 12], ['sack', -250, -90], ['sack', 60, 150], ['workbench', -206, 64], ['crate', 320, 40], ['crate', -330, 120]],
    people: [['grudge', 'grudge', 'stand', 0, -78, { facing: 1.57, unique: true, key: true }], ['t1', 'slinger', 'lookout', -262, 112, { perch: 78, facing: 2 }], ['t2', 'slinger', 'lookout', 276, -110, { perch: 78, facing: 0 }], ['g1', 'cutter', 'guard', -40, 310, { facing: 1.57 }], ['g2', 'brute', 'guard', 352, -14, { facing: 0 }], ['p1', 'cutter', 'patrol', 250, 330, { path: [[260, 330], [0, 372], [-270, 326], [-430, 120], [-424, -120], [-240, -330], [60, -320], [300, -300], [430, -60], [424, 150]] }], ['p2', 'cutter', 'patrol', 60, 200, { path: [[40, 220], [210, 110], [210, -60], [60, -30], [-160, -20], [-170, 150]] }], ['s1', 'cutter', 'eat', -44, 40, {}], ['s2', 'brute', 'sit', 44, 44, { facing: 3, night: 'sleep' }], ['s3', 'slinger', 'talk', -8, 62, { seat: true }], ['s4', 'cutter', 'smith', 100, -74, { facing: -1.6, night: 'sleep' }], ['s5', 'mire', 'sit', -232, -26, { facing: 0, night: 'sleep' }], ['r1', 'brute', 'guard', -470, -260, { reserve: true }], ['r2', 'cutter', 'guard', -480, -220, { reserve: true }]],
    chest: [128, -120], gives: { maul: 1, oldmetal: 3, skyglass: 1, hide: 4, arrowHeavy: 8 },
    secret: { at: [-150, -216], label: 'Lift the loose board', lines: ['Behind the hall, one board is cleaner than the rest. People who count things always keep a second pile.'], gives: { skyglass: 2, oldmetal: 2, poultice: 2, arrowHollow: 4 } },
    clues: [{ id: 'tally', at: [0, -122], label: 'Look at the tally', doc: 'tally', flag: 'found-tally', when: 'calm', lines: ['The wall beside the door is covered in scratches. Not decoration. Accounts.'] }] },

  { id: 'watch', name: 'The Unrelieved Watch', size: 'guardian', x: 2760, y: 1240, r: 240, tone: [92, 96, 92], blue: true, after: 'They do not fall like dead things. They fall like people who have been told they may sit down.',
    pieces: [['obelisk', -120, -70], ['obelisk', 124, 66], ['fire', 0, 0, { blue: true }], ['pillar', -196, 60], ['pillar', 200, -56], ['pillar', -70, -156], ['wall', 70, -150], ['wall', -170, 140], ['pillar', 90, 164], ['tentless', 0, 0]],
    people: [['a', 'warden', 'stand', -62, -64, { facing: 1.57 }], ['b', 'warden', 'stand', 62, -64, { facing: 1.57 }], ['c', 'warden', 'patrol', 150, 130, { path: [[160, 140], [-10, 190], [-176, 100], [-190, -70], [0, -190], [180, -110]] }]],
    chest: [0, -100], gives: { shieldWarden: 1, oldmetal: 3, skyglass: 1 },
    clues: [{ id: 'orders', at: [64, -132], label: 'Read the wall', doc: 'orders', flag: 'found-orders', lines: ['Letters, cut very straight by someone with all the time in the world.'] }] },

  { id: 'listen', name: 'The Listening Post', size: 'guardian', x: 9000, y: 3380, r: 165, hidden: true, blue: true, echo: 1.9, tone: [84, 88, 78], after: 'For a moment you can hear the sea, the falls and your own heart, all at the same distance.',
    pieces: [['obelisk', 0, -84], ['chimes', -60, 120], ['chimes', 70, 116], ['chimes', -142, 10], ['chimes', 140, 0], ['reedhut', -92, -70], ['fire', 10, 18, { blue: true }], ['seat', -26, 34], ['crate', 60, -60], ['pillar', 128, -84]],
    people: [['a', 'warden', 'stand', 24, -46, { facing: 1.57 }], ['b', 'piper', 'sit', -26, 32, { facing: 0.2 }], ['c', 'piper', 'patrol', 100, 70, { path: [[104, 70], [-94, 78], [-120, -20], [60, -110]] }]],
    chest: [92, -44], gives: { arrowHollow: 6, oldmetal: 2, skyglass: 1 },
    clues: [{ id: 'tape2', at: [62, -46], label: 'Listen to the recorder', doc: 'tape2', flag: 'heard-tape2', when: 'calm', sound: 'tape', lines: ['Another recorder. This one is newer, and its wheels are still turning.'] }] },

  { id: 'empty', name: 'The Emptied Camp', size: 'empty', x: 1740, y: 4460, r: 160, cold: true, after: '',
    pieces: [['fire', 0, 10], ['spit', 0, 12], ['tentA', -80, -60], ['tentB', 74, -66], ['weapons', 118, 4], ['weapons', -124, 14], ['seat', -40, 28], ['seat', 42, 34], ['bed', 70, -36], ['bed', -82, -30], ['totemfallen', 20, 112], ['sack', 108, -40], ['chimes', -10, 146]],
    people: [], chest: [-20, -84], gives: { poultice: 1, arrow: 8, arrowStone: 4, roast: 1 },
    clues: [{ id: 'emptied', at: [-60, -34], label: 'Look at the tent pole', doc: 'emptied', flag: 'read-emptied', lines: ['Their weapons are still in the racks. The meat has burned to the spit.', 'Nobody fought here. They put everything down and walked out, all in one direction.', 'Something has been scratched into the tent pole. Not by them. The letters lean to the right.'] }, { id: 'emptyprints', at: [52, 96], label: 'Look at the ground', lines: ['Their tracks go as far as this, side by side. Then they stop.', 'There is one other print. It is narrow, and nearly as long as I am.'] }] }
];
