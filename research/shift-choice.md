# Who stays on the plum?

At 3:45 in Lean 77, Worker 02 is returning with sugar. Her two-minute assignment has 75 seconds left. She has already made one delivery. Thirteen loads are still out on the plum. The colony has four sugar, one protein, two hungry larvae and no automatic nurse. Worker 01 is looking for food.

Wait for the shift to end, keep 02 on the plum, or let Scout 01 take over. The last choice interrupts exploration and frees 02 to nurse after this delivery. A fourth comparison sends 01 to the same source while 02 finishes the shift. That takes a separate Repeat order. All four choices keep the camera on 01.

## Play it

Use **Show everything** to expose worker duties early. In Lean 77 with pavement ants, click the first peach, queue Dig while unloading the second load, click the moth once the chamber opens, and make 01 a Scout as she carries protein home. Around 3:00, choose **Haul plum** for Worker 02 in Orders → Standing orders. Try the choice after her first delivery. The buttons also appear on the shift card. For the fourth comparison, leave the card alone and give 01 a Repeat order on plum #18.

The extra commitment appears only for a working, taught trail when the estimated remaining trips could outlast the shift. Rival alarms, health, changing roles and other jobs can close the offer. An extra button for a Scout appears only if the selected worker is an available automatic Scout and no worker is on automatic nursing duty. Release a Repeat order in Orders to resume her standing role.

## Reproduce

Run `node tests/shift-choice.js` for this comparison or `node tests/shift-choice.js --survey` for eight starting combinations. The campaign and nest clocks both run. The script checks actions once per second and makes a copy at the first eligible loaded return at least 45 seconds into the shift. Each branch then runs to 10:00 without additional orders. The screenshot test uses `python3 tests/shift-choice.py` against a fresh build.

| Lean 77 choice | Sugar | Protein | Workers | First meal | Meals | Finds by 01 | Colony deliveries |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Let shift finish | 4 | 3 | 3 | 5:32 | 5 | 17 | 16 |
| 02 repeats | 20 | 1 | 2 | None by 10:00 | 0 | 17 | 17 |
| Scout 01 takes over | 17 | 6 | 5 | 4:06 | 5 | 13 | 27 |
| Assign both | 22 | 4 | 3 | 5:32 | 5 | 14 | 26 |

The handoff buys 86 seconds on the first meal compared with assigning both. It gives up five sugar and one discovery. Repeating 02 keeps all 17 finds and banks 16 more sugar than the short shift, but the larvae are still waiting at 10:00. That trade is visible from the workers' own records, even though no branch has lost a worker or emptied the pantry.

## Challenge it

* Lean 42 with wood ants, Lean 314159 with harvesters and Lean 73 with leafcutters repeat the sugar, worker and first-meal rankings. Their maps share the opening geometry. Treat those as related cases.
* In Oak 314159 with wood ants, repeating 02 alone banks **14 sugar** by 10:00. Assigning both banks **13**, handing off **11**, and waiting **9**. The handoff still raises five workers. In Oak 77 with leafcutters, handing off ties doubling up on sugar at **11**, but leads on protein **8 to 7**.
* In Oak 42 with pavement ants, 01 needs rest. Only the short and longer order on 02 are available. Waiting feeds the first larva 36 seconds sooner and grows four workers versus three. Repeating holds 12 sugar versus seven.
* In Crossing 42 with harvesters no eligible loaded decision appeared in this opening window. The survey retains this miss.

These runs measure consequences of specific early orders. They neither identify a best strategy across the season nor establish whether players notice, enjoy or return for the choice.
