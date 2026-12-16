# What pays for the next two workers?

Run `node tests/policies.js --standing --rotation` with the flags below to challenge [repeated Focus](reserve-choices.md). Fork an isolated yard at six adults and known fruit, or replay a Turning point with its regional traffic. Decisions use discovered food, warnings, visible brood timers and the colony's own workers. The game charges travel, excavation, meals and lost loads. The controller can check every second without paying for attention.

**Rotate** chooses the nearest sweet patch, switches to prey if hungry larvae outnumber stored and incoming protein, and switches or releases on an alarm. Below three sugar it accepts risk. **Care** leaves foraging on Auto. At 28 seconds to hatch or a waiting larva it makes the nearest free General a Nurse, then releases her when no eggs or hungry larvae remain. **Staffed** combines both.

## Lean 77

`--choices=auto,rotate,care,staffed` starts at 659s with nine sugar, six protein, one egg and two pupae. Count adults and hungry larvae once a second through 1,070s.

| Policy | Orders | Hungry larva-seconds | Adult-seconds | Ninth / tenth emerge | Sugar / protein |
| --- | --- | --- | --- | --- | --- |
| Auto | 0 | 22 | 3,147 | 951 / 1,049 | 29 / 6 |
| Rotate | 3 | 51 | 3,118 | 965 / 1,064 | 78 / 6 |
| Care | 4 | 12 | 3,157 | 945 / 1,045 | 29 / 6 |
| Staffed | 7 | 12 | 3,157 | 945 / 1,045 | 99 / 4 |

Auto gains 29 adult-seconds over Rotate. A player can erase that advantage. Two Nurse shifts cost 68 worker-seconds and four role changes.

`--yard=crossing --seed=20 --until=1380 --choices=staffed,care --grow` adds two paid chambers. Both colonies spend 272 worker-seconds nursing and reach 13 adults with identical birthdays, 48 hungry larva-seconds and no deaths. Nine additional Focus changes leave Staffed with 87 sugar and six protein against 41 and five for Care.

## A pantry full of jam

`--pantry` starts with seven wood ants, six sugar loads in transit, no protein and an egg due in 52s. All branches pay for Nurse shifts. Continue past the 150s story report to see the first birth.

| Food policy | Orders to +331s | Meals | Eighth emerges | Sugar / protein at +150s | At +331s |
| --- | --- | --- | --- | --- | --- |
| Staffed | 15 | 90 / 191 / 258 | 330 | 129 / 0 | 171 / 7 |
| Release Jam | 7 | 58 / 158 / 258 | 298 | 52 / 7 | 34 / 7 |
| Full crops | 7 | 58 / 158 / 258 | 298 | 76 / 7 | 85 / 7 |
| Anticipate eggs | 15 | 58 / 158 / 258 | 298 | 101 / 5 | 170 / 3 |

**Full crops** leaves Jam selected. Returning carriers can pause after meeting full sisters. Protein arrived at +40s. Worker 03 fed the larva at +58s. Waiting for hunger before switching to Moth 16 delayed the first birth by 32s and occupied Nurses for 167 seconds instead of 102. A stronger player can count visible eggs too. Send the colony to Moth 16 immediately, then switch back when a worker picks up its last load. This matched all three meals for eight extra orders with four fewer protein left.

## An order that can save Worker 09

`--until=1360 --choices=renew,rotate,mark` returns to Lean 77. Renew picks the next closest fruit whenever Focus expires. Mark adds a direct trail on a substantial detour with an alarm and no visible danger along the proposed route.

Both choose Peach 13 at 1,157s. Once a sister teaches the route at 1,187s, Orders shows **Auto ~83s · Direct ~46s**. Her 3,589-unit trail loops through the north. A loaded worker can choose her own way back. Direct covers 1,195 units each way.

Choose **Plan trail → Direct → Set trail** to mark both legs. At 1,360s Mark has 111 sugar, 121 deliveries and ten adults. Renew has 97 sugar, 114 deliveries and nine adults. Worker 09 was lost at 1,350s. Rotate also kept her alive by releasing the route twice and retrying, with 67 sugar and 99 deliveries.

## Three plums before the raid

`--raid` starts at ten workers with no young. Counting eggs makes the same decisions as Rotate. Red enters at +16s and can take sugar at +36s. Each rotation starts on Plum 9 and switches to Peach 13 at +17s.

| Policy | Guard worker-seconds | Minimum sugar | Sugar at +120s | Heat held |
| --- | --- | --- | --- | --- |
| Auto | 0 | 6 | 23 | Yes |
| Rotate | 0 | 2 | 13 | No |
| Rotate and call 10 and 09 on the first food alarm at +17s | 40 | 2 | 11 | No |
| Rotate and call 05 and 06 immediately | 74 | 6 | 31 | Yes |
| Use the heat forecast | 0 | 4 | 13 | Yes |

All rotations repelled Red with eight sugar left at +36s. The two losses came later. Both released Peach on an alarm at +23s, switched to patch 11 at +67s and fell to two sugar at +92s. Choose **Field party → Hold threatened entrance** before focusing. With that early watch, Peach stayed selected through the raid.

A player using the **heat forecast** can hold without a party. At +23s the colony needs four loads by cooling. Two are on the way. With no safer fruit, keep Peach despite the alarm. This rule releases it at +25s. Those two seconds changed the outcome even though Forecast and Rotate both finished with ten adults, 13 sugar, seven protein and 83 deliveries.

These are deliberately selected simulation forks. Their reversals depend on what the player notices and how often they can act. The advantage of rotating Focus in ordinary yards remains open. See [what changes while following one worker at another nest](regroup.md).

### Should a party match the defense at Rose Garden?

Replay **Three plums before the raid**. Leave the opening orders alone. At the chosen second, pause and open Atlas. Post guards at Oak Hollow, then select Rose Garden and use the regular **Contest** button. Rose has four defense. Red can add a defense with three workers and ten sugar. The party takes 22 seconds to arrive.

* At +51s only Workers 06 and 11 can leave. Two posts and the party cost 13 of Oak’s 14 sugar. Red has ten sugar. Four strength clears Rose by +74s.
* Rewind and wait until +68s. Oak has 20 sugar. Workers 03, 05 and 06 can leave. One post and the party cost nine sugar. Red has nine sugar but brings more home and repairs before the party arrives. At +91s Rose holds one defense and Oak has nine sugar.
* Buy the second post at that same +68s pause. The same three workers clear Rose with five strength. Oak has five sugar at +91s.

All three choices jeopardize the heat watch. The early launch leaves one sugar until the next delivery. Both later launches leave seven workers, ending the watch on the next tick. To hold through cooling, keep eight workers home and three sugar in the pantry.

### Can two workers take Rose and save summer?

During an active heat watch, **Keep 8 home** takes the first eligible sisters from the same party. It appears only if the regular launch would leave fewer than eight and a smaller team can still go. Both parties cost five sugar. Guard posts cost four each and stay at Oak. The smaller party cannot protect a depleted pantry.

Run `node tests/heat-party.js` from the repository root. It samples the untouched opening every second for 120 seconds. At none of those samples could the regular team match Rose with affordable posts and still leave eight workers and three sugar. Without a contest Oak survives with 23 sugar at +120s, while Red holds Rose with five defense.

Pause at +56s or +68s in the same opening. Buy the indicated posts and launch once. Compare the lowest sugar count on any tick and the outcome after +120s.

| Launch | Posts | Workers sent | Strength | Sugar after launch / low | Summer | Rose at +120s |
| --- | --- | --- | --- | --- | --- | --- |
| +56s | 2 | 05, 06, 07 | 5 | 8 / 5 | Lost | Open |
| +56s | 2 | 05, 06 | 4 | 8 / 4 | Held | Open |
| +56s | 3 | 05, 06 | 5 | 4 / 0 | Lost | Open |
| +68s | 2 | 03, 05, 06 | 5 | 7 / 4 | Lost | Open |
| +68s | 2 | 03, 05 | 4 | 7 / 4 | Held | Red, 1 defense |
| +68s | 3 | 03, 05 | 5 | 3 / 0 | Lost | Open |

The two posts and two workers arrive before a repair on the earlier trip. On the later trip Red repairs one second before they arrive. Buying a third post clears Rose but leaves exactly three sugar. The next charge breaks the watch at +69.43s. All six teams return intact. A strong launch and a successful summer are separate outcomes.

### When can Oak afford the daughter?

Run `node tests/heat-party.js --queens`. Check once a second, buy enough posts to match the visible defense and send the first regular queen with **Delegate founding**. The first two rows differ only in when she flies. Times are seconds from the opening. Sugar counts are at +240s.

| Contest | Queen leaves | First worker at Rose | Summer | Oak sugar | Rose sugar |
| --- | --- | --- | --- | --- | --- |
| Two workers at +56s | +108s | +143.03s | Lost | 27 | 8 |
| Two workers at +56s, wait for cooling | +118s | +153.03s | Held | 27 | 6 |
| Three workers at +56s | +79s | +114.03s | Lost | 30 | 8 |
| Wait for cooling, three workers at +118s | +141s | +176.03s | Held | 5 | 7 |
| Two workers at +68s and a second pair at +113s | +152s | +187.03s | Held | 15 | 7 |

Opening Rose at +78s leaves Oak short of a queen's ten sugar. Flying as soon as the price is met spends the whole pantry. Waiting ten seconds keeps the heat watch and costs the daughter one delivery. Waiting to contest until the heat has passed delays that first worker by another 23 seconds. In the last run workers 04 and 06 go back after the first party misses. The two posts still count, so the second trip costs only five sugar. No branch lost another Oak worker. These are measured outcomes in a single history.
