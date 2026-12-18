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
