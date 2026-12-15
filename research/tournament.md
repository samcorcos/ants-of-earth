# First summer tournament

## Play the decision

Use Node 24 and Python 3. Build the client, then generate a case with ordinary movement, harvesting, dig and role commands. Run the server from the repository root.

```sh
npm run build
node tests/tournament.js --seed 7961 --save /tmp/trial
python3 tests/tournament-play.py /tmp/trial-oak-7961-fan-20m.json
```

Open the printed loopback URL. Space resumes. Reload to reset the experiment. The temporary server keeps the normal save and archive separate. Use locally generated, trusted fixtures only.

* **Minute 5.** Run with `--seed 39637 --matrix opening` and use `/tmp/trial-oak-39637-5m.json`. The first worker is carrying protein outside. Press Tab and click Dig. She should finish her delivery, open chamber two and avoid stranding the population at seven.
* **Minute 9.** Use `/tmp/trial-oak-7961-opening.json`. Try Orders → Search and give the first sister a scout shift. Return her to general work at 15:40. Each strategy starts with identical food, paths, workers, messages and rival intelligence.
* **Minute 20.** The `fan-20m` and `adapt-20m` cases have the same 59 loads delivered, eight larvae fed and six sugar remaining. Leave both untouched until cooling. Fan out drops to two sugar at 25:26. Adapt just holds at three. Both deliver 99 loads by minute 30. Fan out finishes with six sugar versus three for Adapt. A final inventory cannot tell you which colony maintained a safe reserve.
* **Rescue.** Replay the Fan out save. In Atlas select Oak Hollow and Stockpile 32 sugar. The minimum through the heat rose to 21 in this run. On seed 15880 with Adapt the same intervention turned failure into a win, but the colony lost one worker. To compare both paths headlessly run `node tests/tournament-recovery.js /tmp/trial-oak-7961-fan-20m.json`.

These are observed outcomes from development snapshots. The exact second can change as rules evolve. Headless Chromium restored the nine and twenty minute cases, verified isolation from the normal save and reset on reload. Both the key and button queued Dig from the five minute case. The button run reached two rooms by 05:59.

## What was measured

```sh
node tests/tournament-geometry.js 1024
node tests/tournament.js --count 1024 --matrix pair > /tmp/oak.ndjson
node tests/tournament-report.js /tmp/oak.ndjson
```

The cohort samples Restart seeds beginning at 42 and stepping by 7919 modulo 100000. The stride is coprime with the range. Every trial uses the trail lineage. One worker follows the near peach and moth, with food orders at 00:08 and 00:45. She receives dig orders at 01:15 and 05:00, then returns to Auto at 02:05 and 06:00. The driver knows the locations of the two fixed starter patches. Later orders do not look up hidden stocks.

At 09:00 each branch takes a copy of the same full campaign. The controller chooses a search order once four workers make it available. The first sister scouts until 15:40. There is no other intervention, including no expansion or player rescue. The active site runs step, history and campaign advance in client order at 30 ticks per simulated second. The benchmark excludes rendering. A win requires at least eight workers and three sugar throughout a full heat warning. Missing that challenge and extinction are separate outcomes. Empty pantry time covers only the period after branching.

Each paired yard compares Adapt against one fixed policy, rotating Roam, Fan out and Retrace by sample index. Compare each fixed policy only with its own matched Adapt runs. Use `--from N` to resume at index N. `--matrix rest` runs the other two policies. The report accepts both files and checks the starting world hashes. Omit `--matrix` for all four at once. `--plan` requests a second chamber at 09:00 if missing. `--reserve` requests a larger pantry target then. Keep different interventions in separate reports.

## Results from 1,024 paired Oak yards

The primary run used one frozen development build after the chamber queue fix and before the contested plum shortcut. The nearest committed simulation is `4b2cb91`. The later introduction and refuge features in that revision were unused by this protocol. Node 24.22.3 took 1,798 process CPU seconds and 4,975 elapsed seconds on a shared machine, with the job pinned to one core at nice 8. The harness simulated the first nine minutes once per seed and forked 21 minutes twice, or 870.4 total simulated hours.

| Fixed order | Same-yard pairs | Both won | Neither won | Only fixed won | Only Adapt won |
| --- | ---: | ---: | ---: | ---: | ---: |
| Roam | 342 | 224 | 59 | 30 | 29 |
| Fan out | 341 | 237 | 58 | 17 | 29 |
| Retrace | 341 | 215 | 56 | 30 | 40 |
| Total | 1,024 | 676 | 173 | 77 | 98 |

Adapt won on 774 yards versus 753 for the rotating fixed orders. The modest average difference hides **175 reversals**. In 67 of those, the winner finished with less sugar. In 60 it had delivered fewer loads. Those sets can overlap. The heat watch tests timing. A player looking only at the final totals could reasonably misunderstand why it failed.

* **Predictable start.** All 1,024 first deposits rounded to 00:19 and all first chambers to 01:51. All 1,024 colonies had five workers and two chambers by 09:00. In 242, the worker was still carrying food outdoors when told to dig again. Worker eight emerged at 13:25 or 13:26 in 1,861 of the 2,048 branches. This regularity partly reflects fixed coordinates, identical opening commands and timed brood stages.
* **Different pressures.** Red appeared before branching on 327 yards. First sightings ranged from 02:19 to 27:45. Red delivered between 42 and 87 loads. Starting fruit ranged from 156 to 180 loads. On the 226 yards at 165 or fewer, 312 of 452 branches passed. On the 235 yards at 171 or more, 395 of 470 passed. Stock and position vary together, so this comparison alone cannot identify the cause.
* **Risk after victory.** 1,527 branches passed. Of these, 236 ended with zero sugar by minute 30. Forty player workers were lost across the entire sample. No player colony went extinct. A useful next playtest is whether players notice an impending shortage after the celebration and know which trail can prevent it.

Try seed 10925 to see how the same opening can lead to first contact at 10:22 under Retrace versus 26:51 under Adapt. On 90477 both passed, but Retrace lost two workers and spent 127 seconds empty after branching versus no losses and 27 seconds under Adapt. On 47392 neither player colony went hungry. Red delivered 68 loads and lost one worker against Retrace, versus 42 and seven against Adapt. Avoid assuming the same policy is good for the neighbor and for the player's colony.

## A command lost between the surface and the nest

A first audit of 32 Oak starts showed five failures to dig chamber two. In each, a worker returning above ground with a protein load received Dig, but the return converted that order to Deposit. A sister already carrying the same load through the tunnels queued Dig correctly. After extending the queue to the surface, all 32 built the chamber. The extra three slots matter because seven residents cannot satisfy the heat challenge.

Comparing the first 82 starts before and after the fix, both strategies on all 68 previously successful excavations kept identical measured outcomes. On the other 14 starts, zero of 28 branches passed the watch before the change and 19 passed afterward. Both snapshots were taken during concurrent development. The direct regression cases in `tests/tournament.test.js` cover the specific mechanism including lost cargo, replacement orders and JSON reload.

## Geography and pressure

A separate audit of 1,024 seeds in each mode found 1,024 different Oak food layouts and 352 supply combinations. The first three sources varied in quantity across 16 combinations. Rock geometry and the Red entrance were fixed. Lean and Crossing each had one layout and one supply combination across all seeds. The seeds can still affect worker search headings. Choosing a named river site also intentionally fixes the start.

A scratch trial on fresh Lean and Crossing seeds varied the Red entrance, moved outer food by up to 170 units on each axis and redistributed some fruit while preserving the total. Opening sources 0–2, Red's first source 6 and the southern plum 8 stayed in place. No named site changed. All 1,024 seeds in each mode had distinct layouts with at least 180 units between sites and 80 units of obstacle clearance.

Each pilot compared the same 32 seeds with the same two search orders per seed, before the Dig fix. Earlier or later contact can matter. A cosmetic increase in layout count is insufficient evidence to ship the change.

| Pilot | Red seen by minute 9, yards | Median contact, seconds | Mean empty pantry, seconds | Workers lost | Yards where the two search orders differed on victory |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lean, original | 1/32 | 736 | 48 | 7 | 6/32 |
| Lean, varied | 5/32 | 620 | 27 | 7 | 1/32 |
| Crossing, original | 27/32 | 431 | 37 | 2 | 4/32 |
| Crossing, varied | 20/32 | 438 | 70 | 6 | 4/32 |

Differences in return timing changed how often the earlier Dig bug appeared. Among trials where both boards completed the second chamber, five Lean outcomes changed each way out of 20. Three Crossing wins became losses and one loss became a win out of 12. Keep the authored layouts for now. A smaller test could shift one rich crop between a protected and a disputed route, with visible clues before the player commits a scout.
