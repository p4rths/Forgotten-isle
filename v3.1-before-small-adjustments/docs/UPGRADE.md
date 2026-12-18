# Version 2.0: audit and plan

The checkpoint from before the upgrade is `backups/v1.0-chapter1/`. It is a complete, playable copy:
double-click its `index.html`. Nothing in the game loads files from there.

## Audit of version 1.0

5,200 lines, no dependencies, all 59 automated checks passing before any change.

| System | State in 1.0 | Decision |
| --- | --- | --- |
| Loop, input, camera, particles, lighting, renderer | Solid, about 2 ms per frame | Keep. Extend input for holding buttons, lighting for dark caves |
| Terrain from distance fields | Solid, but the island's outline is one ellipse and the ridge crosses all of it | Keep. Allow extra land, inland water and new ground types |
| Maps | `island` and `chamber` are named directly in several files | Generalise so a cave is a block of data |
| Inventory | Item id and a count. No weight, categories or wear | Extend. Old saves must still load |
| Combat | One weapon, one attack, values in one table | Rework. Keep the feel of the spear thrust |
| Player | Health and stamina fixed at 100 in six places | Make them properties of the player |
| Enemy base class, Hollowfang, shalecrab | Good state machines with honest warnings | Keep. Add poise, parries, poison and one new attack |
| Quests | One straight list, each needing the one before | Keep for the main story. Add a separate side-quest system |
| Story script | One class that sets up everything on a map | Keep. New areas get their own script files beside it |
| Cutscenes | Readable async functions | Keep |
| Save | Versioned, with a backup copy | Extend to version 2, with a step that upgrades version 1 |
| Map screen, crafting, equipment, wildlife, choices, weather | Did not exist | New |

Faults found: the pass could not be walked around only because the old coastline closed it off;
any new land would have opened a way past the Hollowfang. The new land has its own living roots for that reason.


## Stages

| Stage | Status | What exists, and what does not |
| --- | --- | --- |
| 1 Audit | Done | This file, and the checkpoint |
| 2 Open world | Done | Training yard, Harrow's Rest, falls and cave, fen, cove, highlands with survey station, nest and shrine. Map that fills in as you walk, with your own marks. The ruins were not expanded |
| 3 Backpack and crafting | Done | Weight limit, 3 pack sizes, 28 recipes, 4 armours, 3 shields, 2 bows, 4 arrow types, wear and mending |
| 4 Combat | Done | Light, heavy, charged, guard, perfect guard, perfect dodge, bows, stagger, poison, one new boss attack |
| 5 Tutorial and progression | Done | Oda's training yard, 8 drills, 5 skills bought with insight |
| 6 Creatures | Started | Deer, rabbit, boar, shalecrab, Hollowfang. Missing: birds, fish, insects, Ashen Stalker, Thornback, Mirewraith, Skyrend, Deepmaw, Ancient Guardian |
| 7 Story and cinematics | Started | Letters, the photograph and the survey log. Missing: any living character to talk to, the data-driven cutscene system, the 10 cinematic moments, dialogue kept in the journal |
| 8 Choices and endings | Not started | Nothing tracks choices yet, and there is one ending |
| 9 Optional content | Started | 6 side quests of 15, one puzzle (the dials) |
| 10 World simulation | Not started | No weather and no day and night cycle. Dusk still follows the story |
| 11 Polish | Ongoing | |

Suggested order from here: 6, then 10, because creatures and weather give stage 7's scenes something to use; then 7 and 8 together, because
a choice needs a character who cares about it; then 9.

## Things to know

- **Save slots.** Version 2 writes only to `forgotten-isle.v2.save`. Opening the version 1 copy and version 2 in the same browser is safe.
- **Trees moved.** The island is wider, so the random scatter of trees in the old areas came out differently. Story places did not move.
- **Second road block.** The long way round through the highlands ends at living roots too, so it does not skip the Hollowfang.

# Chapter 1.5: immersion, story, weapons and camps

Checkpoint from before this upgrade: `backups/v2.0-before-chapter1.5/` (a complete, playable copy).
Saves stay version 2. The new camp state is one extra field, `camps`. A save without it loads as "no camps cleared yet".

## What was added, and where

| Part | Files |
| --- | --- |
| Reusable scene player (camera moves, fades, sound, voices, captions, poses) | `src/story/cinema.js` |
| The opening, about three minutes, skippable | `src/story/opening.js`, `src/art/vistaScenes.js`, `src/story/tallOne.js` |
| Starting spear, handmade bow, 10 arrows, 3 stones; 1/2 to switch; arrows weaken past the bow's range; heavy arrows; X to move quietly; Z to throw a stone | `src/player/*.js`, `src/data/equipment.js`, `src/data/items.js` |
| Eight camp creature types, drawn in code | `src/art/raiders.js`, `src/data/raiders.js` |
| Their minds: unaware, suspicious, searching, fighting, camp alarm | `src/enemies/raider.js` |
| Twelve camps and their pieces | `src/data/camps.js`, `src/art/camps.js`, `src/world/campBuilder.js` |
| Camps while you play: appearing, alarms, clearing, saving, living in again | `src/systems/camps.js` |
| Chests, sacks, clues, log traps, chimes, horns, glowing stones, the cage | `src/story/campStory.js` |
| Growing bootprints, the shelter somebody just left, the silent forest, six carved marks, six roaming encounters | `src/story/encounters.js` |
| Hollowfang: quick blows glance off while it circles; openings matter | `src/enemies/hollowfang.js` |

## The camps

| Camp | Kind | Who | Special |
| --- | --- | --- | --- |
| Snare Hollow | small | 2 thornlings, slinger | the satchel (story) |
| Wreckers' Nook | small | thornling, slinger, brute | on the beach |
| The Quiet Camp | small, hidden | sleepers | bone chimes; Thornling Cloak |
| The Reed Ring | small | mirefolk, piper | fen |
| Scarp Fires | small | 2 cragbacks, slinger | heights |
| The Charcoal Post | outpost | 5 + 2 called by horn | tower, log trap, workbench, half a map, Thorn Recurve |
| The Stilt Watch | outpost | 6 + 1 called by drum | two towers, chimes, Barbed Fen Spear |
| The Goatstair | outpost | 5 + 1 called by horn | log trap |
| Grudge's Hall | settlement | 12 + 2, and Grudge | cage, hidden hoard, the tally (story), Grudge's Maul |
| The Unrelieved Watch | guardian | 3 wardens | glowing stones shield them; Warden's Shield; the orders (story) |
| The Listening Post | guardian, hidden | warden, 2 pipers | every sound carries twice as far; the second recording |
| The Emptied Camp | nobody | | the end of the Other One's trail |

Small camps' chests open whenever nobody is fighting you. Larger ones need the key one of them carries, or the camp cleared.
A cleared camp comes back to life after 25 to 60 minutes of play, if you are far away. Its chest is never refilled, and Grudge never returns. Guardian camps never come back.

## Tests

`node tests/playtest.mjs` now runs 11 suites, 179 checks. New: `camps` (stealth, noise, alarms, chests, clearing, saving, repopulation, wardens, heavy arrows, a fight, speed), `mystery` (story additions), `opening` (full opening, saving in the middle of it, skipping).

# Story, freedom and adventure overhaul

Checkpoint from before this overhaul: `backups/v2.5-before-story-overhaul/` (a complete, playable copy).
Saves are unchanged: everything new is stored as story flags, which old saves simply do not have yet. An old save loads, and the new people and places are waiting for it.
The full story, what is true, who knows it, and chapters 2 to 5 in outline, is in `docs/STORY.md`.

## What changed

| Part | Files |
| --- | --- |
| The story bible: the truth, the layers it comes out in, the cast, the endings | `docs/STORY.md` |
| Quests no longer point at every goal; later steps count as done if you got there another way | `src/data/quests.js`, `src/systems/quests.js` |
| Hollowfang can be found through any of three clues; the causeway opens to a riddle, not a key item | `src/story/chapter1.js`, `src/story/wilds.js` |
| Four far landmarks, seen as smoke by day and light by night at the edge of the screen | `src/art/landmarks.js`, `src/world/landmarks.js`, `src/world/regions.js` |
| Living people: Pike the boastful hunter, Nan of the fen, Oda in the observatory, Bram the peddler, Maren in the falls cave | `src/story/people.js`, `src/story/tales.js`, `src/art/figures.js` |
| Optional storylines with more than one way through: the hart, the eel traps (return, steal or raid), the Reed Ring's pact, the eleven lanterns, the observatory door (answer, honesty or the shutter), the peddler under attack | `src/story/tales.js`, `src/data/sideQuests.js` |
| New rewards that are not just numbers: Longshot bow, Oda's buckler, the Harrow Lantern (a torch that does not burn out quickly) | `src/data/equipment.js`, `src/data/items.js` |
| The ending remembers what you did and who you met | `src/story/epilogue.js`, `src/story/cutscenes.js`, `src/ui/menus.js` |
| The Reed Ring stays peaceful while you keep the pact; hitting one of them breaks it | `src/enemies/raider.js` |

## Tests

`node tests/playtest.mjs` runs 12 suites. New: `freedom` (the people, every way through each storyline, finishing the chapter without the main quest's pointers, old saves loading).

# Final adjustments: Hollowfang, compass, tutorial, purpose

Checkpoint from before these changes: `backups/v3.0-before-final-adjustments/`.
Saves are unchanged. Everything new is a story flag (`goals-shown`, `cache-*`, `read-caches`, `tut-*`) or a setting (`compass`, `tips`).

| Part | Files |
| --- | --- |
| Hollowfang: bites 18 to 16, pounce 26 to 23, slam 24 to 21, quick-bite warning 0.5 s to 0.56 s. Health unchanged | `src/config.js` |
| Three optional caches between the camp and the clearing (Hide Armour and medicine; arrows and heavy arrows; the Survey Spear), each marked with red cloth, plus a list on the camp shelter that says roughly where | `src/story/preparation.js`, `src/data/equipment.js`, `src/data/journalEntries.js`, `src/data/quests.js` |
| Compass strip at the top: facing direction, N E S W, the objective (gold), your own map marks, nearby places you have found (named when you face them) | `src/ui/compass.js`, `index.html`, `style.css` |
| Tutorial: 16 short lessons shown one at a time when they become useful, gone when you do the thing; Pause > Help lists them all; Settings > Tutorial tips | `src/systems/tutorial.js`, `src/ui/menus.js` |
| The two goals, "Get off the island" and "Find out who I am": said at the end of the opening, shown when they change, always at the top of the journal, closing words at the end of Chapter 1 | `src/story/purpose.js`, `src/story/opening.js`, `src/story/chapter1.js`, `src/story/cutscenes.js`, `src/ui/journalUI.js` |

Balance was measured with a simulated player who reacts late and misses about one dodge in three:
starting gear won about three fights in four, narrowly; with the caches it won comfortably.

New test suite: `guide` (26 checks). All 13 suites, 246 checks, pass.
