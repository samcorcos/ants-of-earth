# Where worker competition starts

This records the harvest-only experiment. The later [first-contact replay](frontier-contact.md) adds departures when a founder creates a new contact between harvests. The drift script keeps harvest-only reference policies and compares the current server in its last row.

A founder at site 9 shares a crop with Cinder at Oak knoll (1), two links away. Under the previous contact test, settling at 9 before harvest let a worker sent at t17 take three stock on seed 42. Settling at the directly linked site 2 instead drew a competitor. The two-link founder could see the empty patch, even though Cinder would normally leave at t15 and arrive at t25, one second ahead of either human.

Each harvest now checks for a human on the same crop or one link from the AI gate. A resident keeps the contest alive while away. Inspecting a field has no effect. A departure still costs a guard and is subject to the stock reserve, siege, incoming threat, weather, worker availability and crop clocks. On seed 42 the t17 walk from site 9 now misses. Leaving at t13 still earns three and permits teaching.

## Why adjacent gates count too

Using only the crop would create a switch. Settle Dry creek (5), choose Harvest, commit a Root round trip and send the field worker for seed. Raid Oak knoll at t17 and claim at t21. The Dry creek player sees the missing guard without having access to the other crop. On seed 42 the owner and guards at t33 depend on the second founder at site 9 as follows.

| Departure rule | No second founder | Founded t13 | Founded t16 |
| --- | --- | --- | --- |
| Prior contact | Cinder 0 | Cinder 0 | Cinder 0 |
| Same crop alone | Cinder 0 | Dry creek 1 | Cinder 0 |
| Same crop or adjacent gate | Dry creek 1 | Dry creek 1 | Dry creek 1 |
| Always consider a trip | Dry creek 1 | Dry creek 1 | Dry creek 1 |

The early t8 raid warns Cinder and loses under the new rule in all three cases. The regression replays each branch across a cold restore after dispatch.

## Measuring what remains approximate

Use a clean copy of the server immediately before this contact change for PRIOR. The script copies only source modules for alternate models, changes one condition and fails if it cannot locate that condition. All experiments create their own synthetic worlds.

```sh
node tests/load-field-drift.js "$PRIOR/server" 42 93 507
node --test --test-concurrency=1 tests/server-{field-distance,rival-field,spill,harvest}.test.js
```

The reference considers every otherwise eligible AI trip, even at a solitary nest. The comparison uses the same worker movement, crop timing and regional economy. It does not simulate every insect in a colony. The rivals variant activates competition between different AI owners on the same crop as well as human contacts. Each sample starts with 32 AI founders and no humans. The script compares all serialized fields after direct advance, five segmented advances and a restore at t15. Prior and current no-human snapshots match at every sample.

| Seconds | Different owners vs reference, seeds 42 / 93 / 507 | Sum of absolute guard errors | Sum of absolute stock errors |
| --- | --- | --- | --- |
| 15 | 0 / 0 / 0 | 32 / 32 / 32 | 0 / 0 / 0 |
| 60 | 0 / 0 / 0 | 1 / 3 / 1 | 113 / 113 / 113 |
| 180 | 0 / 0 / 0 | 2 / 2 / 0 | 123 / 116 / 149 |
| 600 | 0 / 0 / 0 | 0 / 0 / 0 | 9 / 0 / 0 |
| 1800 | 2 / 12 / 4 | 54 / 201 / 61 | 49 / 59 / 63 |

The t600 agreement in ownership and guards did not last. The rivals variant diverged at 19 / 8 / 1 sites by t1800, worse on seed 42. A larger activation radius needs its own evaluation. At t15 the reference had 32 departing workers and about 42 kB of raw world JSON, compared with zero and 31 kB under the previous and proposed rules. CPU and wall milliseconds include sampling and copying the five worlds, exclude validation and arrivals and vary under shared load. These short runs provide no throughput or player limit.

All five no-human samples matched across both rules. Final SHA-256 prefixes of the JSON world were `968920cc371b6a35`, `6ff7a3720de4ca92` and `c35cb5857c2679b9`. A second run confirmed every count, arrival and final hash. With one CPU under competing load, the final run recorded the following process CPU milliseconds for segmented advance plus sampling. Fixed model order and JIT warmup make speed rankings unreliable.

| Model | Seed 42 | Seed 93 | Seed 507 |
| --- | --- | --- | --- |
| Always consider | 297 | 1044 | 539 |
| AI rivals | 1315 | 311 | 347 |
| Previous | 707 | 355 | 212 |
| Current | 245 | 217 | 541 |

The separate arrival replay returns the competitor’s departure status at t17, stock earned by t42 and the next crop tick. Across the three seeds, founding at t13 changed the result from three stock to zero. **A first founder arriving at t16 still gets three** if no human could see the missed t15 harvest. The always-on reference awards zero. The game does not invent past departures when a player arrives. Future harvests react to residence and a cold start mid-walk gives identical results.

## Earlier saves

```sh
node tests/earn-cargo.js "$PRIOR/server" 13 > /tmp/contact-v7.json.gz
node tests/earn-cargo.js "$PRIOR/server" 80 > /tmp/cargo-v7.json.gz
```

Both fixtures come from ordinary orders on seed 42. The t80 save exactly matches the migrated v5 return. The t13 save resumes before harvest and matches a fresh replay under the new rule. At t80 Sable has delivered fruit (+3 stock), its patch shows the crop ready at 80 and Cinder has a worker en route from West hedge with one guard away. The test checks the exact regional message, complete worlds and all player views, including remote regions. The RNG seed and occupation counters are unchanged. No state format changes. Historical orders stay committed. The SQLite case checks the v5 backup, upgraded v7 world and a backup restored mid-recovery before a repeated order.

Returning foragers can influence departures in red harvester ants, as discussed by [Prabhakar, Dektar and Gordon (2012)](https://doi.org/10.1371/journal.pcbi.1002670). The fixed reserve, contact boundary, guards and durations are game decisions. That study supplies no calibration of these values or evidence for applying them across species.

## A different unattended day

Run the last test in `server-harvest.test.js` with the 32 AI founders and one synthetic player at each of the 160 vacant sites. The three neighboring partners at Saddle, Dam and Ridge pay for their watch on seed 42. All field and scouting orders finish by t12. The unprepared control still loses Ridge to Shale at t1901. Moss (three guards for three stock) and Root (five for six, closed by hostile scouts) both reassemble six guards after one relief call by t3500.

The older contact rule let the Moss watch run to expiry. On Root, two claims by Cedar reached Dam at t54552 and broke the watch. Under the new contact rule, the old Moss regression failed because Cedar owned Dam by t86412. On Root, relief reached Ridge at t1792, t12633 and t13473. The route saw six uses, and the three original owners still held their gates with 11, 12 and 11 guards at t86412. The watch closed on schedule with all three calls spent.

To reproduce the losing control in a disposable copy, change the Ridge scouting sequence in the full day case from `[4,5,6]` to `[1,2,3,6]` and run the same test. The first failing day assertion should show owner 9 in place of 51. The original test in PRIOR already uses this latter route. Switching the sequence there reconstructs the old Root counterexample.

Two additional interventions also failed. Teaching Moss at both Dam and Ridge lost Ridge at t46032 after three calls. Allowing Ridge’s taught worker to recall on threats from the outset with Moss at Ridge alone shifted first relief to t1732 and lost Ridge at t1841. This one crowded seed favors a particular road under these contact rules. A player cannot know the far-off departures or use these timings to predict the same result on a different map.
