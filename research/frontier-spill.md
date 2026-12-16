# Recovery after a supply interception

A scout cutting a loaded Root return used to destroy the entire shipment. The only evidence left on the ground was a report for the owner. Now the fallen cargo leaves one ration worth up to three stock by the nearest seed site. The rival and the owner can both see it on their shared ground. Neither sees the other's planned path.

## The choice

Moss buys protection at the cost of three seconds on the return leg. Root can get reinforcements home sooner but an interception takes the worker, spends the eight-stock fee and can feed a competing nest. A cut before pickup leaves no ration. Deliberately dropping the load at a safe marker leaves none either. An ant already committed to the exposed segment still has to cross it.

Choose **Forage as a worker** to inspect the two seed sites. A gold ring marks the ration. It replaces a seed for 36 seconds. Take a clear route and reach it before another worker. The clock concerns pickup. The worker then has to walk the load home, leaving one less guard at the nest. A route cut off by changing terrain can still lose the load. Stock limits and harvest watch sharing still apply.

One patch holds at most one ration. Further losses cannot refresh it. Picking it up consumes the site and restarts the seed's normal renewal. Uncollected food expires at the original deadline and exposes the underlying seed clock. Rations cannot germinate. Teaching the path repeats the journey even when there is only a one-stock seed. A rival who keeps that worker away on a long trip for ordinary seeds may regret it.

## The race at Rose gate

Seed 42. Two local profiles settle at sites 4 and 3. The neighbor at 4 sends a scout at second 65. The owner at 3 sends a worker via Root at 71 and commits to returning on Root at 76. The scout intercepts the loaded worker at 83. The left seed site now has three stock until second 119. In the comparison the owner chose Moss at 76. No ration appeared.

The rival's straight run hits a stump at 88 and ends empty at 93. Steering along the upper edge to (188, 56) instead, then turning down at 97, produces a pickup at 101. She brings the three stock home at 125. The next scout leaves at 151. Another supply worker leaves at 157. The rival teaches that upper path at 159. The new carrier takes Root home, dropping another ration at 169.

| Owner's choice after second loss | First pickup | Rival's total on this route by 201 | Owner's recovery by 201 |
| --- | --- | ---: | ---: |
| Leave the worker guarding | Rival at 177 | 6 | 0 |
| Set out from the near gate at 170 | Owner at 174 | 3 | 3 |

Both branches share the same saved world at 169. The shorter response buys three seconds. It cannot refund the dead guard, restore the whole shipment or undo a lost nest. These are synthetic comparisons. They do not establish what human players will notice in real time.

## Reproduction

Use Node 24 and the repository's Python browser setup.

```sh
node --test --test-concurrency=1 tests/server-spill.test.js tests/server-carrier.test.js
npm run build
python3 tests/frontier-spill.py --screenshots /tmp/frontier-spill
```

The compressed v5 fixture records the two-profile opening above at second 80. It came from a v5 simulation with regular orders and no edited inventory. The first test earns the same position with current commands, compares every field and checks a minute of one-second restarts against an uninterrupted run. Version 6 adds optional ground and worker markers. Earlier saves start without them. An authenticated SQLite test checks the pre-upgrade backup, restores a backup with a worker carrying the ration and resends the same order key. Only one trip earns food. No solo save, solo inventory, browser token or public service participates in the transfer.

The 50 focused Node checks passed across carrier, spill, sight, habitat, shore, wait and shared-field tests. The first browser run reached the regional race control and correctly showed three neighboring nests on the patch. The test assumed one other nest and stopped. It now checks for neighbors without excluding resident AI from the count.

The second Chromium run passed both branches in separate profiles. The rival saw a live recovery button while inspecting Rose gate, steered around the stump and picked up the cargo. The owner's live race button reverted to ordinary foraging. Both profiles reconnected after a restart in the middle of the carry. The rival taught the route. The next interception created another opportunity, and the same committed database at 169 produced both outcomes in the table. The owner saw the near seed button change to **Ration +3** and back after pickup. The losing rival saw another worker had arrived first. The additional tie test sends both sides to arrive at 101, reversing command order and restoring around the pickup. Only the owner earns the ration in this seed's rotating priority.
