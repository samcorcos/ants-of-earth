# How long can a seven-nest colony run unattended?

These are accelerated, deterministic **simulation hours**. They measure survival, worker turnover and ecological pressure. Human attention, enjoyment and willingness to return still need separate playtests.

## Reproduce

Use a fresh results directory on the same source tree throughout. The default campaign runner uses seed 42. The experiment here uses 17 and 73.

```sh
nice -n 4 taskset -c 0 bash tests/empire-run.sh /tmp/empire-results 17 73
node tests/empire-report.js --hours 2 /tmp/empire-results/*.endurance.json
node tests/empire-report.js --sites /tmp/empire-results/*-pledge.json.endurance.json
```

The Linux prefix limits the launcher and descendants to one CPU. Select an available core or omit the prefix on other systems. The runner saves the exact campaign controller and game hashes in the results directory. Repeating the command verifies those files and resumes from the last checkpoint. Every five simulated minutes it samples all sites. Every half hour it atomically saves the live world and the accumulated samples. Dashboard checkpoints include the observations. The save-size measurement serializes only the ordinary playable save, with one copy of the active site.

For storage diagnostics, run the watcher in a second terminal once the output directory exists. It reads new checkpoints as they replace previous versions. Stop it with Ctrl+C. The summary reports the observed range of each component, the number of stale inbound records at the first and last observation, and the maximum number of other stale references. It can start midway through a run. The first two columns after the label show which hours it covered.

```sh
node tests/empire-memory.js --watch /tmp/empire-results >> /tmp/empire-sizes.jsonl
node tests/empire-memory.js --summarize /tmp/empire-sizes.jsonl
node tests/empire-memory.js /tmp/empire-results/*.endurance.json
```

For a short comparison, run a single profile. Replace `pledge` with `aid`, `both` or `local` to compare the same victory. Profile creation refuses to overwrite an existing fixture.

```sh
node tests/campaign-run.js trail --seed 17 --save /tmp/victory.json
node tests/empire.js /tmp/victory.json /tmp/pledge.json pledge
node tests/endurance.js /tmp/pledge.json --hours 2
node tests/empire-report.js --json /tmp/pledge.json.endurance.json
```

## What changes between runs

Each run starts by earning the first heat victory, colonizing all six daughter sites, completing their habitat challenges and winning the Relay ending with ordinary player commands. The management script ends at campaign second 4,499 for these seeds. At that point every run uses the same 30 Hz campaign steps as the client, with no further orders. Traveling workers, old age, climate, local Red colonies, rival expeditions and raids continue.

| Policy | Commitment |
| --- | --- |
| Local | Retain the established colony's standing roles and habitat policies. No new relief routes. |
| Aid | Share existing surplus when the destination has under seven sugar. |
| Pledge | Teach a trail for newly delivered sugar. Workers switch to another demonstrated source when a route dries up. |
| Both | Allow both forms of relief over the same routes. |

All relief policies pair Willow Creek with Mojave Wash, Pantry Lane with Monterey Dunes, and Oak Hollow with Sierra Grove. Pledges use the nearest known active sugar patch at setup. The network leaves Rose Garden to its existing aphid tender. No run adds a plum shelter. This tests one network design, one species and a high-reserve strategy. It cannot identify a universally optimal policy.

All four profiles run to two hours and ten hours. The standing-pledge profile also reaches the 50 and 200 hour checkpoints. Compare matched durations with `--hours`. A report using a partial checkpoint prints its actual last sample time.

## Reading the evidence

- **Empty** sums seconds with zero sugar across living nests. A shortfall can end before any sister dies. **Thin** counts seconds below seven, the emergency aid threshold.
- **Hunger** counts worker losses specifically attributed to sugar exhaustion. A nest's final event identifies its immediate cause of collapse. Earlier shortages, raids and weather may have contributed. A growing population can hide losses if young workers emerge at the same time.
- **Aid** counts completed six-sugar deliveries from either policy. **Red** counts returns to a vacant rival entrance inside an inhabited site. A local Red return leaves the player's ownership intact.
- **Issued** counts new worker identities. The three frame counts are light, standard and heavy. A change in the living worker mix may simply reflect which daughters of the same queen survived. Track queen generation, reproductive eras and inherited climate and recognition markers separately.
- **Save size** is UTF-8 JSON in KiB. The peak is the largest five-minute sample. Actual browser storage includes other keys and depends on the browser.

## Starting conditions

The stable-ground experiment used a frozen copy of the game. Its JavaScript matched `95613fd` except for a single earlier rule in `src/campaign.js`. Regional Red sources qualified at `n.stores>=5` without the additional two-worker requirement. The SHA-256 of the ordered `sha256sum src/*.js` manifest was `b111e8e1560d7ce40b3fa79e91ba4b4bb4f2b793025f3340b0ccc464d1101be9`. The frozen version selected the initial game seed in a Node loader. The checked-in runner exposes that choice as `--seed`. Later builds may change outcomes.

| Seed | Relay won at game second | Habitat terrain seeds in Atlas order |
| --- | ---: | --- |
| 17 | 3,731 | 17, 13273, 13352, 13431, 13510, 13589, 13668 |
| 73 | 3,944 | 73, 54321, 54400, 54479, 54558, 54637, 54716 |

At the start, the founder's lineage had already taken two explicit jumps of 250 generations. The daughter nests' generation counters were 1, 1, 2, 3, 3 and 3. The initial generations matter because a high final number could otherwise be mistaken for autonomous evolution.

## Replay the seed 73 supply failure

These commands produce ordinary game saves without editing state. The replay time is an absolute campaign second. A younger nest shows a different local clock. Use fresh filenames.

```sh
node tests/campaign-run.js trail --seed 73 --save /tmp/73.json
node tests/empire.js /tmp/73.json /tmp/73-pledge.json pledge
node tests/empire-replay.js /tmp/73-pledge.json 4770 /tmp/peak-73.json
node tests/empire-replay.js /tmp/peak-73.json 5011 /tmp/shortfall-73.json
node tests/empire-replay.js /tmp/peak-73.json 5699 /tmp/baseline-73.json
```

In the frozen trial, the Creek's workers first pledged Peach #13 to Mojave Wash. Pantry Lane pledged Jam #1 to Monterey Dunes and Oak Hollow pledged Peach #1 to Sierra Grove. Each order was issued at campaign second 3,944.

| Campaign second | Observation in the frozen run |
| ---: | --- |
| 4,770 | Ninety seconds before peak drought. Willow Creek has 18 sugar and has shipped 18. Mojave has 26. |
| 5,011 | Creek has just 9 sugar, 36 shipped. Mojave has 7. A delivery is in transit. |
| 5,101 | The Creek trail runs dry. Five seconds later Mojave runs out of sugar. |
| 5,155 | The supplying nest also runs out. |
| 5,398 | Creek workers switch to Peach #1. Worker 7 finishes packing six seconds later. |
| 5,429 | The convoy arrives after four workers have starved in Mojave. |
| 5,699 | Mojave has recovered to 27 sugar but only 3 of its original 7 workers remain. |

Reloading the 4,770-second fixture and simulating forward to 5,699 matched the uninterrupted run's worker counts, sugar and cumulative losses at every site. Both serialized saves measured 397,668 bytes. This checks a specific recovery path. It does not establish equivalence across versions.

The other seed illustrates a positive feedback loop. Willow Creek had no resident Red workers at the start of the first drought. A party from Rose Garden settled at second 5,213. At second 5,919 the new Red nest had enough surplus to send two workers onward to Mojave Wash, where the previous residents had died out. Both crossings happened without scripted arrivals or intervention.

## Paired two-hour results

| Seed | Policy | Nests held | Workers | Starved | Empty nest-seconds | Deliveries of six sugar | Save KiB start → peak → end |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 | Local | 6 | 42 | 13 | 1,073 | 0 | 399 → 450 → 382 |
| 17 | Aid | 7 | 50 | 0 | 0 | 27 | 399 → 510 → 425 |
| 17 | Pledge | 7 | 51 | 0 | 34 | 30 | 400 → 477 → 425 |
| 17 | Both | 7 | 51 | 0 | 0 | 31 | 400 → 475 → 445 |
| 73 | Local | 4 | 26 | 20 | 1,399 | 0 | 418 → 415 → 316 |
| 73 | Aid | 7 | 48 | 0 | 449 | 27 | 418 → 458 → 418 |
| 73 | Pledge | 7 | 48 | 4 | 580 | 28 | 418 → 460 → 427 |
| 73 | Both | 7 | 49 | 4 | 554 | 30 | 418 → 461 → 435 |

Peak size here is the largest sample after setup, so an initial save can be larger. Seed 73's unassisted Monterey Dunes illustrates why the last incident is a poor explanation for colony loss. It began the storm peak with seven workers. Six died of starvation. The final worker died of old age at elapsed second 3,143.

Both pledged networks kept all seven sites. In the first half hour of seed 17, Mojave's workforce changed from four light and three standard sisters to five light and two standard. Neither seed advanced a queen generation or changed its inherited climate or recognition markers during the two hours. The histories record new workers and altered local competition without a new heritable branch.

Ordinary aid prevented starvation deaths in both seeds. On seed 73, it spent more time with fewer than seven sugar than the pledged network did (1,917 vs 1,123 nest-seconds), yet Willow Creek ran completely dry for only 12 seconds instead of 190. Mojave received 11 emergency loads instead of nine pledged ones. The timing and distribution of deliveries matter even when the networks end with identical total worker counts.

Combining both rules limited the time under seven sugar to 98 nest-seconds on seed 17. On seed 73, the same combination still cost four lives in Mojave. Both relief mechanisms drew from the same stressed donor. A useful decision before a drought would be whether to reserve emergency supplies at a second nest.

## Paired ten-hour results

| Seed and policy | Held | Workers | Issued | Age deaths | Starved | Thin s | Empty s | Aid | Red | Peak KiB | End KiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 17 local | 4 | 30 | 255 | 245 | 31 | 3,172 | 2,355 | 0 | 8 | 450 | 323 |
| 17 aid | 7 | 50 | 341 | 342 | 0 | 4,933 | 0 | 116 | 18 | 510 | 433 |
| 17 pledge | 7 | 48 | 341 | 340 | 0 | 1,078 | 248 | 145 | 18 | 477 | 409 |
| 17 both | 7 | 49 | 344 | 345 | 0 | 389 | 0 | 147 | 18 | 489 | 427 |
| 73 local | 4 | 26 | 208 | 214 | 20 | 1,568 | 1,399 | 0 | 5 | 415 | 296 |
| 73 aid | 7 | 47 | 338 | 342 | 0 | 6,100 | 581 | 129 | 18 | 468 | 393 |
| 73 pledge | 7 | 46 | 341 | 343 | 4 | 2,055 | 752 | 154 | 18 | 500 | 409 |
| 73 both | 7 | 51 | 345 | 340 | 4 | 1,567 | 576 | 164 | 18 | 467 | 434 |

The two local networks converged on the same four surviving sites. Seed 17 lost Mojave at 782s, Sierra at 15,444s and Monterey at 19,471s. Seed 73 lost the same sites by 7,169s. Their low-supply time stops accumulating when a site falls, so a smaller total can reflect a worse outcome.

Ordinary aid kept every nest alive with the fewest shipments and no starvation deaths on either seed. Combining both policies minimized exposure below seven sugar on both seeds. It used 66 more shipments across the pair and still lost four workers to hunger. For a player concerned primarily with keeping all sites, the cheap emergency rule was enough here. Future balance experiments could make early preparatory shipping more valuable when there is a credible risk of a late convoy being blocked.

No assisted run suffered another starvation death after hour two. The repeated danger was almost completely predictable for Red. The player saw 108 severe local weather events across the six assisted runs. Each had a recorded local Red collapse in the affected basin. Neighbors had already settled 102 of those old entrances by the cutoff. That motivated the [Red reserve experiment](red-reserve.md).

**Storage.** Half-hour observations from hour two through ten show stale inbound carrier records in the frozen build. Seed 17's pledged network accumulated 5 → 43 stale keys and 1,754 → 3,044 serialized bytes for local ecology. Seed 73 showed 7 → 37 keys and 1,841 → 2,804 bytes. The number of missing IDs in active group members, escorts, the selected worker, raid pairs, trace logs, ecological staff and recruitment memory stayed at zero in the same samples. Ant paths and trail data fluctuated enough to obscure this steady growth in the total save size.

## Follow-up with delegated queens

A separate check at `2f5378c` loaded the frozen seed 73 pledged save at second 4,499. I visited every site, called `queenOrder(w,'local')` and returned to Oak Hollow without advancing the clock. Then I ran ten hours with the same endurance runner. All seven sites survived with 49 workers. The network had issued 343 new worker identities and had 340 old-age deaths. The local queens changed 7, 5, 4, 5, 5, 4 and 4 times in Atlas order. The 34 transitions left every site with different inherited markers from its original ones. Final search tendencies were Retrace in the yard and house, Fan out in the garden and coast, and Roam at the three remaining sites.

The save peaked at 518 KiB and ended at 457 KiB. The final snapshot had no stale inbound entries and none of the other checked references were missing. This version includes both succession and cleanup of dead carriers. Its balance also differs in other respects from the frozen study. Use `tests/queen-comparison.js` with one build and one starting save for a direct comparison of queen choices.

## When sugar is not the shortage

The first site loss on a pledged network came after 21 hours on seed 73. Rose Garden's last two workers died of old age at elapsed second 76,198 while the nest still held thirteen sugar. The final six larvae had no protein. Other nests received assistance, and every lane carried sugar. Rose Garden stayed above the emergency sugar threshold throughout its life and accumulated 5,220 seconds with larvae waiting at zero protein.

The episode can be reconstructed using the frozen source and the original pledged save with `tests/empire-replay.js`. Reproduce the runner's reloads at campaign seconds 11,699 and 40,499 before advancing to the desired second. For this investigation a single pass recorded every snapshot below. Rose Garden's sugar, protein and cumulative feedings matched the long run at **every** five-minute checkpoint through elapsed second 76,200.

| Elapsed seconds | Atlas seconds | Observation |
| ---: | ---: | --- |
| 67,500 | 71,999 | Seven workers. Two protein in the pantry. |
| 68,700 | 73,199 | Five workers. First interval with a larva waiting at zero protein. |
| 69,900 | 74,399 | Seven workers again, with one protein during peak drought. |
| 70,500 | 74,999 | The drought has eased. Seven workers, zero protein, five scouting. Red is absent. |
| 71,100 | 75,599 | Red has returned. All seven workers are generalists. One tends the rose, two are bringing sugar home, four scout. The only remaining prey patch is undiscovered. |
| 71,700 | 76,199 | Six workers. One hungry larva. No prey anywhere. |
| 72,000 | 76,499 | Twenty-nine sugar. Three of six workers are scouting. The larva waited at zero protein throughout the five-minute interval. |
| 72,600 | 77,099 | Four workers, two hungry larvae. Another feeding had succeeded but no prey remains. This is the final feeding in the run. |
| 74,700 | 79,199 | Five hungry larvae. Worker 108 tends the stem. Worker 109 forages. One unseen prey patch remains. |
| 75,900 | 80,399 | Worker 109 is bringing sugar to a pantry with 15 and a target of 32. Worker 108 is still guarding. Two patches now hold unseen prey. |
| 76,200 | 80,699 | The last two workers have died. Three unseen prey patches hold one meal each. |

The early shortage was real even when many sisters searched. By the late stage their usual duties occupied the survivors. The regional log announced the weather, raids and Red's return. It did not flag failed brood replacement. A useful warning would distinguish running out of known prey with time to scout from having no available worker to follow a new scent. These findings concern the frozen run. Newer builds can change its outcome.

## Fifty hours on standing pledges

| Seed | Held | Workers | Issued | Age deaths | Starved | Other losses | Idle | Scouting | Brood wait | Shipments | Red returns | Save KiB start → peak → end |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 17 | 7 | 48 | 1,719 | 1,716 | 0 | 7 | 67.2% | 6.6% | 0 s | 702 | 89 | 400 → 491 → 424 |
| 73 | 6 | 43 | 1,590 | 1,592 | 4 | 3 | 66.2% | 7.5% | 5,220 s | 749 | 76 | 418 → 521 → 451 |

The shares of worker time use one-second observations in living sites. Brood wait counts seconds with at least one larva and no protein in the nest. Every recorded second of brood wait was in Rose Garden. Sierra Grove, two freight legs away through Willow Creek, ended with 209 protein in seed 73 and 116 in seed 17. Its vent policy can earn a protein every 150 seconds. These networks had enough protein in aggregate but no order to ship it.

All five ten-hour intervals on seed 17 rounded to 67% idle. Each saw 193–195 Red attacks and 688–856 sugar stolen. In the last 40 hours no site dropped below four workers. New sisters keep replacing the founders, and neighboring competitors keep recolonizing, but the established network has few reasons to change strategy. Neither run advanced the queen generations in this frozen build.

Stale inbound carrier IDs reached 189 on seed 17 and 167 on seed 73. Other checked reference types stayed clean over the 97 half-hour snapshots from hour two to hour fifty on each run. Accumulated samples and events in diagnostic files are excluded from the save sizes above.

### 100 hours on seed 17

The frozen run held all seven sites. A total of 3,459 workers emerged and 3,461 died, including 3,448 deaths from old age and none from exhaustion of the sugar store. Workers spent 66.5% of sampled time idle, 7.3% scouting and 11.1% loaded. The network received 1,389 sugar shipments and saw 1,938 attacks. At 66.4 hours Rose Garden had 236 seconds of unmet brood demand, then recovered. Sierra Grove ended with 198 of the network's 234 protein. The frozen build still had no change of queen generations or genes. Its save ended at 462 KiB and had peaked at 526 KiB. Stale inbound carrier IDs reached 372 in the old implementation.

### 200 hours on seed 17

Seven sites survived with 48 workers. The run produced 6,899 new workers and lost 6,903. Of those deaths 6,883 were from aging and none from starvation. Of all worker-seconds 66.8% were idle, 7.0% scouting and 11.1% carrying. Red attacked 3,873 times and returned to 353 abandoned local entrances. The nests received 2,770 sugar shipments. They spent 1,053 site-seconds with no sugar and 8,765 below seven sugar. Rose's 236 seconds of unmet brood demand in the first half remained the only such episode. Sierra ended with 81 of the 116 stored protein. The save peaked at 528 KiB and ended at 427 KiB. The frozen build accumulated 733 stale inbound carrier IDs across 397 half-hour checkpoints. No queen lineage or gene changes arose in this version.

These averages combine spare labor in refuges and heavy scouting during crises. Over the first 160 hours of this run, Oak and Pantry workers spent about three quarters of their time idle. In five-minute samples that contained a local crop closure, workers at Mojave, Sierra and Dunes spent 76–80% of their time scouting and just 12–17% idle. A useful test of a new late-game order is whether it can put that donor labor to use when an exposed nest cannot collect locally.

### 200 hours on seed 73

Six sites survived with 45 workers. Rose Garden fell in the first 50 hours. No other site fell. The network raised 6,045 workers and lost 6,052, including 6,036 from aging and four from starvation. Across worker-seconds in living sites, 67.6% were idle, 7.2% scouting and 11.3% carrying. Red attacked 2,405 times and returned to 275 abandoned local entrances. The nests received 3,035 sugar shipments. All 5,220 seconds of unmet brood demand occurred in Rose Garden. At the end Sierra Grove held 208 of 238 protein. The frozen build recorded no new queen generations or gene changes.

The nests spent 27,330 site-seconds below seven sugar and 5,498 at zero. Mojave and Sierra accounted for 4,637 of those empty seconds. Only three of 2,400 five-minute windows included two or more sites under seven sugar, and only one included two sites touching zero. Those windows cannot establish whether the shortages overlapped to the second. A donor usually had room to help, even when two exposed sites took turns running low.

The save peaked at 523 KiB and ended at 429 KiB. Across 397 half-hour checkpoints the old implementation accumulated 602 stale inbound carrier IDs. One forager referred to an absent raid partner at 199.5 hours. No such reference remained at 200 hours. The run resumed from the previous half-hour checkpoint after a host interruption. The resulting 2,400 observation windows are contiguous.
