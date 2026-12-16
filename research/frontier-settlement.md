# Harvest cost after one day offline

A cold return on a busy local machine can keep a player waiting longer than the browser's three-minute ceiling, even with regular [progress reports](frontier-recovery.md). In one low-priority v6 run with other Chromium tests active, the original authenticated read took 286.680 seconds wall time and 27.980 seconds of process CPU. This failure is specific to a heavily contended host. It motivates checking the actual work per simulated day.

## Scope and profiling

A seed 42 opening has 256 synthetic profiles, 32 resident AI and 312 sites. Ninety-six ordinary workers taught a route, 64 carriers were in transit and 64 repeat journeys were enabled. No real sessions were used. The first day after the saved opening has 5,760 settlements and 2,880 AI rounds. Advancement already jumps to event boundaries. Skipping a harvest can change stock, the next guard, the next worker's departure and a later takeover.

The earlier [CPU profile](frontier-first-read.md) used v4. For a new diagnostic I attached Node's CPU profiler to the v6 cold read in the `carriers first` fixture of `tests/load-resume.js`, with a 2,500 microsecond sampling interval. The diagnostic paused for a separate browser run. Excluding 24,012 samples attributed to that pause left 7,078 samples, including 1,334 in advance (603 attributed to its income call), 849 in income, 513 in garbage collection, 444 in local harvest and 297 in arrival arbitration. Inlining and sampling on this busy machine make the breakdown approximate. The diagnostic's timings are excluded.

At the end of each 120-second slice I also counted current occupancy. At these 720 observations, 178,033 of 225,082 site observations had twelve guards. Some 162,416 of 207,360 colony observations had no pantry space left. Just 5,127 of 122,069 worker observations had a timed leg. Only 688 of 21,111 ordinary patch observations had neither a worker away nor an automatic route. Route count averaged 17.4 and peaked at 29. These samples all occur at the same point in the harvest cycle. They cannot estimate the fraction of time spent walking.

## Alternatives tested privately

- A calendar grouped worker legs and visitors by due second, with the existing arbitration for simultaneous arrivals. Its complete saved world and home view matched. It cost 32.330 CPU seconds and 398.125 seconds wall in the paired cold run above. I left the existing scheduler in place.
- Reusing per-harvest settlement arrays and avoiding projected report objects saved less than 1% of aggregate CPU over three direct replay pairs. One pair regressed. A separate earlier run regressed from 13.898 to 14.485 CPU seconds.
- Rebuilding a list of away workers each harvest reduced median CPU for a repeated isolated guard-limit pass from 83 to 61 milliseconds. The full day regressed from 9.100 to 12.941 CPU seconds in one pair. That extra index is unnecessary.

The smaller change resolves the current gate layout once per harvest. It uses the existing habitat map, which is rebuilt as sites are added. The lookup returns gate positions only. Guard capacity still reads the worker at that gate and the current relief carrier after all arrivals. The special fig and coastal grounds still use their own gates. A change of owner, pact, route or duty needs no cache invalidation. Orders and individual arrivals use the live lookup as before. This changes no storage format.

## Direct replay comparison

Use a trusted local copy of the v6 server directory from immediately before this lookup change. On Node 24.22.3 the driver and both rulesets ran in one process, at low priority on one shared core.

```sh
nice -n 15 taskset -c 4 node tests/load-settlement.js /path/to/prior/server 42 24 256 3
nice -n 15 taskset -c 4 node tests/load-settlement.js /path/to/prior/server 93 24 256 2
node --test --test-concurrency=1 tests/server-{settlement,resume,return,carrier,corridor,spill,habitat,shore,harvest,wait}.test.js tests/{shared-field,frontier-sight}.test.js
```

The driver prepares a common opening with ordinary simulation commands. It alternates which version advances first each hour and reverses the opening order in the next pair. Each hour uses thirty exact 120-second simulation calls. The driver checks SHA-256 over the entire serialized world and one rotating home view after every hour. All 256 final home views must match. Each measurement below sums simulation time only. Setup, comparisons, HTTP, SQLite, client rendering and checkpoint writes are outside the timers. Each number pair printed by the driver gives CPU and wall milliseconds in that order.

| Seed | Pair | Prior CPU ms | Gate layout CPU ms | Prior wall ms | Gate layout wall ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| 42 | 1 | 23,923 | 23,113 | 72,297 | 58,478 |
| 42 | 2 | 16,113 | 14,857 | 34,944 | 29,645 |
| 42 | 3 | 8,660 | 7,873 | 14,302 | 13,659 |
| 93 | 1 | 27,243 | 24,613 | 82,013 | 62,006 |
| 93 | 2 | 18,730 | 19,104 | 174,948 | 114,006 |

All five pairs reached tick 86,425. Every hourly world hash and sampled home view matched, as did all 256 final views in each pair. Seed 42 matched the separate cold SQLite read's starting world, ending world and first home view. The SHA-256 prefixes were `2507c7862364`, `4c4848b924a6` and `dd88dbb845ac`. The seed 93 check ended with world `ef4a996ec18e` and home `d9b51a98f7fc`.

Combined process CPU fell from 94,669 to 89,560 milliseconds. The second holdout pair used 374 ms more CPU, and only 62 of 120 individual simulated hours were faster by rounded CPU time. Other activity and V8 warm-up varied substantially. The measured difference is small compared with that variation. The change removes repeated layout lookups without speculative state, and the results provide much stronger evidence of outcome equivalence than of speed. They do not establish a throughput guarantee, a reliable three-minute return or support for more simultaneous users.

The focused settlement tests exercise a takeover with and without taught relief, a nurse charge during a siege, two workers away from one nest and simultaneous departures on the three types of ground. They compare a long advance with short restored steps, check the player's food projection, and compare indexed and live guard ceilings every second as workers leave and return.
