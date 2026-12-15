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
