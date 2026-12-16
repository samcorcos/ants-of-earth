# Can one guard post save a daughter’s next flight?

In the [search trial](search-flight.md) the scouting family at Pantry Lane reached the creek just as quickly as the free family. Meanwhile, Red took 27 sugar from Oak in one run and none in the other. Was scouting the problem?

## What moved first

I replayed the first flight on seed 42 with the free sire and each of the four two-protein offers. All queens took the Sun runners option to Pantry Lane at 618 seconds. I set the scouting colony to Roam on landing, then switched each colony to Fan out and granted independence when it had a room, four workers and at least 1150 seconds on the campaign clock.

At 645.1, before any daughter arrived, Oak Worker 03 chose Plum 18 in the free run and Beetle 3 in all four paid runs. Oak held three sugar in every run, with five protein after the free flight and three after a paid one. Auto scores the shortfall in protein after counting returning loads. The first difference in work was already visible at the tunnel exit.

- Free Worker 03 stored sugar at 673.6. Workers 01 and 04 brought in the beetle.
- Paid Worker 03 went out with 04 and then 06. She stored protein at 665.3 and again at 690.7.

By 700 all Oak colonies held 14 sugar and seven protein. The paid colonies had made 41 deliveries against 39 for free. The four paid runs had the same recorded task, target, cargo, job, role and stock transitions at Oak through 980. Paying had an immediate opportunity cost even when the selected sire gave the daughter the same size odds.

## Same bill, different descendants

The table compares Pantry Lane at 1542. Each solo lift counts a heavy-prey delivery recorded by a worker. The last column follows each colony without intervention.

| Offer | Independent at | Workers | Large | Solo lifts | Sugar, protein | First Willow Creek settlement |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Free | 1203.3 | 6 | 2 | 1 | 20, 5 | Kin at 1680 |
| Scouting | 1203.3 | 6 | 2 | 1 | 20, 5 | Kin at 1680 |
| Three sires | 1203.3 | 6 | 3 | 1 | 20, 5 | Kin at 1678 |
| Light | 1183.9 | 7 | 0 | 0 | 29, 7 | Kin at 1502 |
| Heavy | 1269.4 | 4 | 4 | 13 | 14, 9 | Red at 1839 |

Heavy Workers 01, 02 and 03 delivered four, five and four solo loads respectively. Worker 04 had yet to make one. A large worker costs an extra 22% in the size component of sugar use. Each solo lift brings one protein. Heavy gave this family the most protein at 1542 and the fewest adults. Light had already sent the next queen. These are outcomes on one map under the same handoff rule. The handoff time itself depends on the brood.

## What the player could see

Each paid campaign showed Red approaching Oak from the southeast at 1542. **Alerts** gave 25 seconds until entry, 45 until the theft check, 30 sugar and no post at the single entrance. **P → Hold threatened entrance** named Workers 02 and 06. In the free run the first alarm came at 1718 and offered Workers 04 and 06. I restored each alarm separately and used its ordinary controls.

The table follows Heavy until 2200. Post once spends four sugar. Hold once takes two workers off their usual jobs through this raid. **Call 2** teaches an automatic watch for later raids. Repeated posts buy one on each new warning when possible. Late posts wait until the theft clock reads one second.

| Response | Sugar after first raid | Sugar stolen in all raids | Lowest sugar | Final workers | Workers lost | Final sugar | Creek |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Leave Auto alone | 18 | 8 | 12 | 10 | 1 | 30 | Red |
| Post once | 22 | 2 | 0 | 8 | 3 | 20 | Kin |
| Hold once | 26 | 8 | 6 | 10 | 1 | 34 | Kin |
| Hold and Call 2 | 26 | 0 | 11 | 9 | 2 | 29 | Kin |
| Repeat posts | 22 | 0 | 0 | 8 | 3 | 16 | Kin |
| Late posts | 22 | 2 | 0 | 8 | 3 | 18 | Kin |

All paid choices had the same first raid results. After a single post, Oak lost Workers 09, 08 and 04 to rivals. The field log gave the cause, and each loss preceded the first hunger reading. Hold once preserved more workers here. Call 2 prevented the later theft and kept the pantry above ten, with one more worker lost. The free run challenges a default Hold order. Left alone, its workers scattered both raids with zero theft and a minimum of 25 sugar. A single Hold led to eight stolen in a later raid and a minimum of 15. Both free runs finished with ten workers and 32 sugar.

## How the first raid changed the map

Only afterwards could I reconstruct the timing. In the Heavy run, eight stolen sugar and all three raiders returned to Rose Garden. That left four Red workers and 16 sugar. At the 1727 check Red had six workers, ten sugar and a vacant site next door. The Atlas showed preparations for Willow Creek. Red launched at 1774 and arrived at 1839.

Posting left three Red workers and eight sugar after the raid. Calling 02 and 06 left one and eight. By 1727 those colonies had five and three workers respectively, below the six required to prepare a queen. In both runs Pantry cancelled two attempts one sugar short, then sent her queen at 1861 and settled the creek at 1911. Both responses kept the Heavy branch in play.

Faster Pantry branches had occupied Willow Creek by that check. Without help, Scouting, Light and Three sires all saw Red take 27 sugar from Oak in four raids. Holding a better region came with a different threat at home. There is no player forecast of the future worker count or raid sequence. The exact timings, bills, size effects and response rules are simulation choices.

## Replay

Each row uses the normal opening and thirty simulation steps per second. The first comparison writes one save per first alarm. The next command reuses three of them for the standing and delayed controls.

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/sire-post.js /tmp/rose
node tests/sire-post.js /tmp/rose strong,scout,free watch,repeat,late --prepared
```
