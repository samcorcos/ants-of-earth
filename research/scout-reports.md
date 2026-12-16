# Who came back from the peach?

Scout reports is optional under Orders → Standing orders → Recruitment. Choose Balance and assign one Scout in Workers. Follow her when she finds a patch. After she reaches an entrance, Orders can show her report. An active warning or agreement takes priority over a new scout still in the field. You can interrupt her trip. The pin remains visible to you.

In this mode an unreported pin alone cannot send a new worker to food. A personal visit, local trail or report heard at home can draw her there. One report attracts a tester or a pair to a beetle. A visiting worker can find the food already gone. The report loses its strength two minutes after inspection, though workers may recheck the location. Focus, Repeat, a packing order and a player actively walking to food can override this. The colony still shares the pantry, job counts, work commitments, surveyed sectors, alarms and pathfinding. Colony map remains the default and uses known stocks.

## Two sisters agree, then a third sees Red

Workers inspect food within 180 map units. A crop of four loads or more counts as rich. If two different workers have returned with rich reports from the same fruit, and no other unopposed rich fruit has been reported, as many as three workers can take that route when the pantry needs sugar. The earlier inspection must still be less than a minute old, including the walk home. One sister circling back cannot confirm herself. Another rich discovery splits the search again.

Seeing Red within 180 units of both the observer and the fruit changes what she tells the nest. New recruits who hear the warning try another reported fruit. If the only news is of contested fruit, each such trail still gets a tester. The warning can fade, or a newer inspection can replace it. It gives no live tracking of Red. Workers already walking keep their orders. A worker with her own recent observations can act on those.

Try `node tests/scout-agreement.js`. Lean 77 starts with Scout reports, a walk to the peach, a harvest, then the moth and two digs. Both local and regional clocks run. At 7:10 Worker 01 is carrying sugar. Compare her normal return with pausing her for ten seconds.

| At 7:18 | Worker 03's next job | Sugar and protein stored | Loads by 8:30 | Loads by 10:00 |
| --- | --- | ---: | ---: | ---: |
| Earlier rule, normal return | Search for new supplies | 4 and 5 | 21 | 28 |
| Two witnesses, normal return | Join Worker 04 at Plum #9 | 4 and 5 | 23 | 27 |
| Two witnesses, delayed return | Follow a cricket scent | 2 and 5 | 20 | 26 |

The first two rows isolate a changed decision with identical supplies. The delayed carrier also delays delivery. By 7:12 on the normal return, Orders names Workers 02 and 01 with 19 seconds left on their agreement. At 8:00, the earlier rule leads 20 loads to 19. The lead changes twice thereafter. That is a reason to inspect the routes and labor, even when the colony keeps feeding itself.

In a separate fork of that same opening, give Worker 02 a Scout shift at 9:00. She reports another plum. Near 9:31, Worker 03 sees Red there and carries the news toward the gate. At 9:34, either let her finish or take control and stop her for twelve seconds.

| At 9:40 | Sugar | Loads | Can Worker 01 test Plum #18? | Where she actually goes at 9:48 |
| --- | ---: | ---: | --- | --- |
| Let 03 return | 10 | 26 | No, she heard the warning | Plum #9 |
| Stop 03 | 10 | 26 | Yes, the nest heard only 02 | Plum #18 |

At 10:00, 03's news has reached the gate in both branches, with 11 sugar and 27 deliveries in each. The late warning leaves 01 on her original trip. At 10:20 the delayed branch has completed one more delivery, then at 11:20 it trails 32 to 33. Neither result guarantees safety or a winning policy.

Inspect the witness in Workers before she reaches home. Her inspector shows how long she has to confirm a report or relay a warning. No departing sister can see her news yet. If she changes to Nurse, she still brings the report to the nest and unloads any cargo before starting nursery work.

At 9:40 in the first branch, take Worker 04, open Standing orders and give Worker 01 the two-minute haul shift. The shift card warns of Red at Plum #18. In an early test, the colony accepted this order but sent her to #9 anyway. With the fix, she sets off for #18 at 9:41. She carries sugar home by 9:55 and begins unloading at 10:10. Worker 02 stays a Scout, 04 remains under direct control, and 05 still heeds the warning.

Run `node --test tests/scout-agreement.test.js tests/gate-report.test.js tests/recruit.test.js tests/opening.test.js` for these choices, save and reload, independent and simultaneous observations, aging, manual orders and delayed returns. After building, run `python3 tests/scout-agreement.py` to inspect the gate and the responding workers in Chromium. The browser cases start from saves earned by the same commands.

## What changed over thirty minutes?

Nine paired campaigns used the same opening with Scout reports, the Scout shift from 9:00 to 14:00, then a 32-sugar reserve. Red, the regional clock and the local yard ran together. No Focus or short shift was used. Each cell gives the result before and after adding independent witnesses and warnings. Empty counts one sample per second from 7:11 through 30:00 when the sugar pantry was empty.

| Seed and yard | Loads | Empty | Workers lost | Heat |
| --- | ---: | ---: | ---: | --- |
| 77 Lean | 94 → 92 | 48 → 135 | 1 → 1 | Both won |
| 77 Oak | 98 → 99 | 0 → 45 | 0 → 0 | Both won |
| 77 Crossing | 93 → 92 | 53 → 61 | 3 → 1 | Both won |
| 42 Lean | 90 → 99 | 143 → 0 | 2 → 1 | Missed → won |
| 42 Oak | 101 → 100 | 0 → 0 | 0 → 1 | Both won |
| 42 Crossing | 89 → 91 | 117 → 105 | 1 → 0 | Won → missed |
| 73 Lean | 101 → 104 | 0 → 0 | 0 → 0 | Both won |
| 73 Oak | 98 → 98 | 33 → 33 | 0 → 0 | Both won |
| 73 Crossing | 93 → 90 | 118 → 108 | 0 → 1 | Both won |

All colonies survived. Totals changed from 857 to 865 deliveries, 512 to 487 empty samples and seven to five deaths. Both rules won eight heat challenges. Seed 42 flips in opposite directions in Lean and Crossing. Extra food and fewer losses in Crossing still missed heat. On 77 Lean the new rule more than doubled the time sampled without sugar. First departures citing two reports appeared in eight of the nine new games. Eight games also showed departures citing a warning. The surveys change both rules together. Their totals cannot attribute the cost or benefit to one rule, establish a dominant strategy, or measure player enjoyment.

To repeat the comparison in a temporary directory, start from the repository root with dependencies installed. The baseline is `64146fc`. The second run changes only recruitment. The recorded comparison predates the Inspector wording and interruption fixes, which have no effect on this fixed-order survey.

```sh
base=$(mktemp -d)
git archive 64146fc src package.json | tar -x -C "$base"
mkdir "$base/tests"
ln -s "$PWD/node_modules" "$base/node_modules"
cp tests/scout-agreement.js "$base/tests/"
node "$base/tests/scout-agreement.js" --survey
cp src/recruit.js "$base/src/"
node "$base/tests/scout-agreement.js" --survey
```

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

## When to call a scout back in the earlier model

Before the two-witness rule, twelve paired starts used seeds 42, 73, 1234 and 77 in Oak, Lean and Crossing. These older runs advanced the local yard alone. Both strategies kept all twelve colonies alive for thirty minutes. Colony map won twelve heat challenges, stored 1,213 loads and spent 131 seconds with an empty sugar pantry across the games. Scout reports won eleven, stored 1,176 loads and spent 549 seconds empty. Each lost one worker. Seed 77 under the oak favored Scout reports, with 106 deliveries versus 97 on Colony map. In Lean on the same seed, Scout reports missed the challenge.

On that Lean start change only when the Scout returns to General. The sugar target still rises at 14:00. Run `node tests/recruit.js --release` to repeat the comparison with the current rules.

| Return to General | Loads | Seconds out of sugar | Heat challenge |
| --- | ---: | ---: | --- |
| 14:00 | 87 | 180 | Missed |
| 16:40 | 87 | 169 | Missed |
| 20:00 | 92 | 110 | Won |
| Remain on Scout | 89 | 150 | Missed |

The 20-minute switch wins but leaves no sugar by minute thirty. It demonstrates a tradeoff on one yard. A player should look for a newly reported rich fruit site before reassigning a Scout, and check how many workers are available to gather.
