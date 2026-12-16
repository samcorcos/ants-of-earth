# A queen can change while you are away

I started at Oak Hollow in the [Heavy sire campaign](sire-post.md), after paying for one guard post at the first warning. At 2200 campaign seconds, Oak had eight workers, two pupae, 20 sugar and six protein. Eleven larvae had finished feeding under the queen. Both Pantry Lane and Willow Creek were independent.

## Try the handoff

1. Open **Atlas → Lineage** and choose **Delegate · least sugar per worker**. Canopy walkers average 12% lower sugar use for new workers. Valley foragers have the best local climate fit but higher average use once body size is included.
2. While still paused, open **Pantry Lane → Back this branch instead**. There is no transfer fee. The confirmation now points out that Oak could spend four sugar and two protein on its own successor within one game second.
3. Back Pantry, then back Oak immediately. Try it again, this time leaving Oak independent through the next full campaign second. Compare **Queen replacements here** in Lineage.
4. Plan a chamber at Oak. All ten places were occupied, so the new family needed somewhere to lay. After the first new worker emerges, look for her number in **Family record**. Choose **Follow** and watch her carry food.

The warning uses the same candidate list, climate ranking and scent tie break as the independent workers. It appears when the cohort and stores are ready, flights are open and handing over could change the decision. Before Lineage opens, it gives the cost without naming unavailable choices. Any spending or change in eligibility before the next check can still postpone succession. The previous delegation rule returns with your control. It cannot change a queen who already took over.

## Two sisters with the same job

Both branches spent four sugar and two protein at 2201. The chamber opened at 2239.8 and an egg filled a vacancy that second. Workers 12 and 13, already pupae at the decision, emerged under their original family. Worker 03 fed the new larva. Worker 14 emerged at 2546.1 in both trials and picked up sugar at Plum 9 at 2561.7.

| Control at the check | Queen | Worker 14 | Stored Plum 9 | Oak sugar at 2600 | Oak sugar at 2800 | Oak sugar at 3000 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Mine, least sugar | Canopy walkers | Small · 1000 / 0000 | 2591.8 | 36 | 35 | 44 |
| Independent | Valley foragers | Large · 1101 / 1101 | 2586.2 | 34 | 37 | 41 |

The large worker stored her load 5.6 seconds sooner. The small worker used less sugar, and her colony finished with three more sugar despite making one fewer delivery. The lead changed twice across these three samples. Both reached 13 workers without losing another. The 22% carried-speed penalty for small workers, four size loci, queen costs, ten-larva threshold and check interval are game rules. The old queen's living workers and developing brood retain their inherited traits.

Choosing Canopy or Valley directly reproduced each Oak run’s chamber, egg, emergences, first deliveries and stocks at each 100-second check. Keeping the original queen saved four sugar and two protein immediately. Worker 14 then brought back Peach 13 at 2589, and Oak ended with 41 sugar after 211 deliveries. A manually chosen Sun runners worker reached home as quickly as the Valley worker, with 39 sugar left at 3000. The best forecast for an average new worker cannot guarantee a better outcome for a whole nest.

## Desktop check

Four automated Chromium sessions used the saved decision and the two real first pickups. At 1024×768 and 1280×800 the confirmation showed both candidates and their different costs. The warning and the button to proceed fit together. In the first replay the queen history said 36:40 for a change at 36:41. The clock now uses the same rounding as the game HUD. This changes the printed time only.

From each pickup, I opened **Family record → Inspect Worker 14**. The inspector showed Worker 03 as the feeder and the two inherited sets. The large worker needed 22% extra sugar. Size alone saved the small worker 22%, but her local climate cost was +4%, for a net saving of 18%. **Follow** kept her on Auto. Pausing as soon as the browser detected her first delivery stopped the clock at 2586.3 and 2591.9. The table uses exact simulation ticks. These tests exercise the controls. They cannot tell us whether a new player would notice the choice or enjoy the wait.

## Replay

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/sire-post.js /tmp/rose strong --prepare
node tests/release-queen.js /tmp/rose
node --test tests/release-queen.test.js
node build.js
python3 tests/release-queen.py /tmp/rose --screenshots /tmp/rose/succession
```
