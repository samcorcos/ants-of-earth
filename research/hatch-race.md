# Race Red or leave one to breed

**Foraging orders → Hunting** opens after 75 minutes at a nest. With two protein in store, Rest and revisit can leave one insect alive. That buys a chance at two more. Red can take the breeder first. Harvest immediately, Focus on the insect or make a personal pickup to race them. A packing order can also claim it. Workers can stop waiting below two protein.

In Scout reports, inspect a returning worker. She can report a possible hatch even if she is carrying nothing. Reach an entrance to share the news. In Hunting, look for the report's age and the projected hatch. If you have seen the Red entrance, the map can tell you when Red's entrance is closer than either of yours. That comparison says nothing about their current stores or which nest will get there first.

**Old trail**, **Discovery** and **Scout reports** now use a worker's own recent observations or news brought to an entrance. A worker who finds only the last breeder on arrival can return empty. A report can discourage another trip for 120 seconds from inspection, even if Red has already taken the insect. A dated reminder can last until 45 seconds after the expected hatch. Once the count expires, a worker can check the site again. Colony map retains its live count.

## What a remote change used to reveal

On unchanged Oak terrain at seed 5, give an isolated test colony two protein and leave Peach #11 as the only ripe fruit. The ordinary prey pulse at 6600s puts two Moths at #16. Worker 01 walks there, inspects them and retreats. On reaching a gate she is over 900 units from the insects. Her private count is two. Scout reports passes one opportunity. At seed 42 the same fruit attracted insects to Cricket #5, so that setup did not exercise this route. Seed 5 was the first small positive seed to place the chosen breeding group at #16.

In the previous simulation, removing one insect **after** she returned made Worker 02 scout instead of following her report. Deleting the hidden clutch alone switched her back. All three recruitment modes reproduced the error. The test now compares the worker's briefing, first job and planned path across all three conditions. The difference should emerge on arrival. Two insects permit a pickup. A last breeder sends her home empty. A last insect with no breeding opportunity can be taken.

## A controlled contest

```sh
node --test tests/hatch-report.test.js
node tests/hatch-race.js
node tests/hatch-race.js --look rest-carrier direct focus
node tests/hatch-race.js --offset=10 rest-carrier
node tests/hatch-race.js --pause=3 rest-carrier
```

This fixture uses Oak seed 2 with a synthetic late clock and stores. Peach #7 is the only ripe fruit. At seed 1 the nearest empty site on the right side was 824 units away, outside the 800-unit breeding range. At seed 2 it lies 494 units from the host. Red begins with its usual two nearby addresses, including one possible load at the depleted Moth site. The 4800s pulse places one breeder at Moth #8. Both nests must walk to it. Start Red with seven or eight protein and leave the rest of the setup the same. Neither their stores nor their orders appear in our report.

Worker 01 walks toward (2450, 655), then retreats as soon as she has seen the patch. She returns with a projected hatch at +210s. Turn Worker 02 from Nurse to Carrier. Keep Rest and revisit or choose Harvest immediately. In the two Carrier follow-ups, also release Worker 01 to Carrier at the original projected time. The runner separately counts pickups, deposits and hatches through +360s and checks both protein balances.

In both starts the scout reached home at +21.2s with exactly the same report. Each cell below gives the **stored moths in our nest and in Red's**. It excludes insects left on the ground and loads in transit.

| Choice | Red starts with 7 protein | Red starts with 8 protein |
| --- | --- | --- |
| Rest and revisit | 0 and 1 | 0 and 1 |
| Harvest immediately | 1 and 0 | 1 and 0 |
| Rest, then release Worker 01 | 0 and 1 | 2 and 1 |
| Harvest, then release Worker 01 | 1 and 0 | 1 and 0 |

The early Red pickup happens at +169.8s. When Red starts with eight protein, demand comes later. Two extra insects hatch at +210s. Resting alone leaves two there at +360s. Releasing Worker 01 to Carrier at the estimate gives her time to collect two, one on each side of Red's +269.2s pickup. Her deliveries reach storage at +269.5s and +326.1s. Harvest immediately brings one home by +77.6s and leaves nothing to breed.

With `--look`, walk a little farther toward (2490, 655) to see Red's nearby entrance. The report reaches home three seconds later and the warning can now mention the shorter distance. In either start, taking Worker 01 straight back to the site stores the insect at +69.6s. Focus sends Worker 02 and stores it at +80.6s. Neither leaves a breeder. The timed assignment still yields zero or two deliveries for us depending on which Red nest we face.

An eight-second difference in the first delivery looked like an advantage from seeing the entrance. To isolate timing, use `--pause=3` at the earlier report. Worker 02 then leaves at the later time without anyone seeing Red's gate. Her search changes what reaches the nest. In both later departures, Worker 01 checks Moth #8 first at +210s. With the earlier departure, she checks the empty Beetle #3 first. The detour costs time.

Without the extra walk, delaying the Carrier assignment ten seconds preserves both sides of the result. With seven initial Red protein, there is no insect left to claim. With eight, Worker 01 stores her second moth at +337.4s.

One trial stopped at +330s. To include returns from the delayed assignment, the replay extends the same accounting window to +360s for every choice. Early instrumentation read a worker's source after depositing and missed stored loads. The runner now records the source before the tick and checks the increase in her career deliveries.

The competing nests' opening positions, food supply and protein reserves here are controls. They do not show how often a campaign reaches this situation or whether people enjoy it. The clocks and group sizes are game rules. See [the longer hunting study](hunting.md) for biological limits.
