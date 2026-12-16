# A reason to revisit an empty patch

The [long campaign study](empire.md) showed why a full sugar store can conceal a succession problem. In one Rose Garden colony the last two workers kept guarding aphids and bringing home sugar even as six larvae waited for protein. Elsewhere, workers spent most of the time idle and never lacked protein. A blanket shortage would have made the weakest site less recoverable.

## What changes after 75 minutes in a nest

**Foraging orders → Hunting** lets the player tell free workers to take insects immediately or leave a potential breeding group and revisit successful catches. The default is **Rest and revisit**. Direct commands, focused gathering and export runs can claim the last load. A hungry colony with under two protein also stops waiting for a hatch.

Every ten minutes a few insects can settle at a depleted site. The selected half of the map alternates, and the same initial group size applies to a consecutive east and west opportunity near a host. At least one insect must remain there for 210 seconds. Two more can emerge if the same fruit still has two loads or the host rose supports at least four aphids. Red gathers from the same patch. The new yield is on the ground and both sides must carry it home. Leftover insects disperse after 20 minutes. Original sites age out gradually, and committed pickups and returning carriers get time to finish. Stranded beetles on the shore follow their local tide.

Foragers physically returning protein teach the colony a location for an hour. A worker leaving a nest entrance can recheck an old report after 270 seconds. The colony spaces repeat checks on that report at least 140 seconds apart. The assignment explains which worker brought the old load home. A scout can set out for an empty site because that location was productive in the past. No current remote inventory is read to choose this trip.

Outside, a hunter can close on an unfamiliar savory scent within 530 map units. Only a worker within 180 can see a fresh hatch countdown. Under Scout reports, Old trail and Discovery, a returning worker who saw a final breeding insect can also bring home a [dated estimate](hatch-race.md). Free carriers can use that report for two minutes. An older forecast can prompt a visit but cannot promise a hatch. The automatic search limit is one scout while at least two protein remain, then two scouts as stores fall. This applies when sugar demand is covered. Dedicated scouts retain their roles. **Fan out** overrides the hunt circuit and the scout limit.

The host associations, timing, dispersal and group sizes are game abstractions. Real local insect populations, carcasses, parasites and fruit visitors have different life histories. No claim about the reproductive cycle of an individual cricket or moth follows from the three-and-a-half-minute game clock.

## Reproducing the comparisons

Use ordinary earned campaign saves. The measurements below used the stable-ground seed 17 and 73 pledged saves from the long campaign study. Seed 42 comparisons across species used each primary campaign victory at `dc45250`. The historical control used that revision's source. The experimental source added the prey model over the same snapshot. Later integrated builds may change these results.

```sh
node --test tests/prey.test.js tests/hunt.test.js
node tests/hunt-study.js /tmp/73-pledge.json garden circuit 10
node tests/hunt-study.js /tmp/73-pledge.json garden harvest 10
node tests/campaign-run.js seed --save /tmp/achieved.json
node tests/hunt-study.js /tmp/achieved.json home circuit 10
node tests/hunt-study.js /tmp/achieved.json home harvest 10
```

For the historic control, copy only `tests/hunt-study.js` into a `dc45250` source tree and use `baseline`. Each run isolates one habitat, drops its outbound pledge, resets the traffic queue and keeps real ant movement, local Red competition, habitat cycles, turnover, climate and lineage traits. No other nest supplies or raids it. Local Red can become extinct without being resettled. This design distinguishes the local effects from the [regional study](red-reserve.md), where reinforcements can arrive.

Waiting is the number of one-second samples with one or more larvae and zero protein. Idle and scout refer to percentages of worker time. A worker's task at the sampling instant determines the classification. The observation model is too coarse to attribute a particular death to a particular missed trip. Stock is final pantry protein. The site can have many incubating daughters when the trial stops.

| Seed | Site | Rule | Workers at 10h | Minimum | Stock | Fed | Waiting s | Idle % | Scout % |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | Oak | Earlier build | 10 | 7 | 6 | 65 | 0 | 75.2 | 1.3 |
| 17 | Oak | Revisit | 8 | 7 | 6 | 66 | 0 | 76.0 | 2.2 |
| 17 | Oak | Immediate | 9 | 7 | 5 | 64 | 0 | 74.1 | 4.6 |
| 17 | Rose | Earlier build | 7 | 3 | 6 | 48 | 0 | 56.3 | 0.0 |
| 17 | Rose | Revisit | 6 | 3 | 6 | 49 | 0 | 52.3 | 4.3 |
| 17 | Rose | Immediate | 4 | 3 | 0 | 47 | 11,048 | 39.7 | 16.4 |
| 73 | Oak | Earlier build | 10 | 6 | 6 | 66 | 0 | 78.6 | 1.1 |
| 73 | Oak | Revisit | 6 | 6 | 5 | 67 | 0 | 77.2 | 2.1 |
| 73 | Oak | Immediate | 10 | 6 | 6 | 67 | 0 | 74.3 | 5.3 |
| 73 | Rose | Earlier build | 5 | 4 | 6 | 49 | 0 | 56.1 | 0.5 |
| 73 | Rose | Revisit | 7 | 4 | 6 | 50 | 0 | 54.9 | 1.3 |
| 73 | Rose | Immediate | 7 | 4 | 4 | 51 | 0 | 49.2 | 6.9 |

Seed 17 Rose had 33 of 52 clutches mature on the circuit and 14 of 52 with immediate harvesting. Both branches finished alive, though the immediate branch ended without protein. At the other extreme, seed 73 Oak had the same number of feedings and no blocked brood with either policy. The lower end count of adults there would overstate the cost of revisiting if read alone.

The effect on idle labor was modest. Among the four default circuits, scouting rose by 0.8–4.3 percentage points compared with the original. Worker time spent directly carrying protein, targeting prey or feeding brood remained below 1% of the total. An early trial of posting a guard at each immature site sometimes worsened shortages. In seed 17 Oak it yielded over 6,000 seconds of blocked brood. We dropped the guard, kept an ordinary worker's ability to bring back a report and limited redundant search assignments instead.

## Four species at Oak Hollow

Ten more hours after each seed 42 primary victory exposed a difference between crops and hunting. The table uses the same per-second sampling method. Parentheses give the lowest worker count in each run.

| Species | Rule | Workers at 10h (min) | Stock | Fed | Waiting s | Idle % | Scout % |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pavement | Earlier build | 9 (6) | 5 | 66 | 0 | 75.9 | 1.2 |
| Pavement | Revisit | 9 (6) | 6 | 65 | 0 | 75.8 | 1.7 |
| Pavement | Immediate | 8 (6) | 0 | 64 | 3,275 | 70.9 | 8.7 |
| Red wood | Earlier build | 9 (6) | 6 | 64 | 0 | 75.1 | 0.9 |
| Red wood | Revisit | 10 (6) | 6 | 63 | 0 | 76.7 | 1.7 |
| Red wood | Immediate | 9 (6) | 6 | 66 | 0 | 73.6 | 5.0 |
| Harvester | Earlier build | 8 (7) | 6 | 66 | 0 | 74.7 | 1.4 |
| Harvester | Revisit | 9 (7) | 6 | 65 | 0 | 76.1 | 2.0 |
| Harvester | Immediate | 4 (1) | 0 | 53 | 12,824 | 62.1 | 15.0 |
| Leafcutter | Earlier build | 10 (5) | 1,159 | 66 | 0 | 76.9 | 1.3 |
| Leafcutter | Revisit | 10 (5) | 1,146 | 65 | 0 | 77.1 | 1.2 |
| Leafcutter | Immediate | 10 (5) | 1,146 | 65 | 0 | 77.1 | 1.2 |

The immediate policy left the Harvester colony with just one worker at its lowest point. It still recovered to four workers by hour ten. At the opposite extreme, both Leafcutter branches ended with 1,146 protein in store. With a staffed fungus garden supplying the brood directly, a different hunting policy changed little. Those results motivated a separate look at the fate of excess fresh crops. This sample tests one earned start per species and cannot estimate failure probabilities across maps.

## Inspecting an actual trip

```sh
node tests/empire-replay.js /tmp/73-pledge.json 18000 /tmp/check.json --until-revisit
npm run build
python3 tests/hunt.py /tmp/check.json --evidence /tmp/hunt-check
```

A development fixture from the earlier route experiment recorded Worker 18 checking Cricket #5 because Worker 21 had returned a load 4:39 earlier. The 1366 × 768 Chromium check showed the explanation, accepted both orders and restored the selected policy across reload. The exact worker and first check time may differ because the final pilot only dispatches return checks at a nest entrance.
