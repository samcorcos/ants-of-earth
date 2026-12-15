# Who came back from the peach?

Scout reports is optional under Orders → Recruitment. Choose Balance and assign one Scout in Workers. Follow her when she finds a patch. Orders shows a returning worker and the site she inspected. After she reaches an entrance it shows her report. You can interrupt her trip. The pin remains visible to you.

In this mode an unreported pin alone cannot send a new worker to food. A personal visit, local trail or report heard at home can draw her there. A report conveys relative abundance. It can attract one tester or a pair to a beetle. A visiting worker can find the food already gone. The report loses its strength after two minutes, though workers may recheck the location. Focus, Repeat, a packing order and a player actively walking to food can override this. The colony still shares the pantry, job counts, work commitments, surveyed sectors, alarms and pathfinding. This experiment isolates one kind of information, the location of a newly discovered source.

## Try an empty-handed return

Seed 42, under the oak. Keep Worker 01 under control. Walk to the ground at the plum west of home, return at 0:10, and walk to the peach at 2:39. Avoid collecting either food. Begin returning at 2:46, then repeat the same walk but delay the last return until 2:58. Watch Worker 02 at 3:00. Her destination and the time of the first stored meal change even though the map is the same.

| Recruitment | Worker 01 turns back | First trip for Worker 02 | First food stored |
| --- | --- | --- | --- |
| Scout reports | 2:46 | Peach, recruited by Worker 01 | 3:16.2 |
| Scout reports | 2:58 | Plum, rechecking an old site | 3:32.3 |
| Colony map | Either | Peach | 3:16.2 |

The late peach report reaches the gate after Worker 02 sets out. Her trip stands. In a different experiment, assigning Worker 01 as a dedicated Scout from the start revealed 8 patches by 3:00 with Scout reports, compared with 15 on Colony map. Repeated return trips cost exploration time. The first stored meal still arrived at 3:16.2. These scripted openings isolate information flow. A player can bring back a load much earlier.

Run `node --test tests/gate-report.test.js` for a saved and restored comparison, the interrupted scout, and stale observations. Run `node tests/recruit.js --quick` for a 30-minute worker-led comparison in all three yards.

## Biological boundaries

[The memory review](biology-memory.md) documents the primary field and laboratory archives I inspected. Repeated experience can influence individual routes. Workers can respond to chemical cues, including cues laid by other workers. [Davidson and colleagues’ harvester ant analysis](https://github.com/jacobdavidson/ants-spatial) concerns encounters during foraging. The game combines ideas from different ants. A report compresses recruitment and route following. The game does not establish that scouts communicate map coordinates, that a returning scout normally travels empty, or that all four species release identical chemical signals. The radius, report categories, duration and dispatch limits are design choices. This is AI source review without human scientific signoff.

## When to call a scout back

Twelve paired starts used seeds 42, 73, 1234 and 77 in Oak, Lean and Crossing. Both strategies kept all twelve colonies alive for thirty minutes. Colony map won twelve heat challenges, stored 1,213 loads and spent 131 seconds with an empty sugar pantry across the games. Scout reports won eleven, stored 1,176 loads and spent 549 seconds empty. Each lost one worker. Seed 77 under the oak favored Scout reports, with 106 deliveries versus 97 on Colony map. In Lean on the same seed, Scout reports missed the challenge.

On that Lean start change only when the Scout returns to General. The sugar target still rises at 14:00. Run `node tests/recruit.js --release` to repeat.

| Return to General | Loads | Seconds out of sugar | Heat challenge |
| --- | ---: | ---: | --- |
| 14:00 | 87 | 180 | Missed |
| 16:40 | 87 | 169 | Missed |
| 20:00 | 92 | 110 | Won |
| Remain on Scout | 89 | 150 | Missed |

The 20-minute switch wins but leaves no sugar by minute thirty. It demonstrates a tradeoff on one yard. A player should look for a newly reported rich fruit site before reassigning a Scout, and check how many workers are available to gather.
