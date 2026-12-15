# Which trail do I wish I had built?

## The gap between expansion and victory

I compared eight earned seed 42 victories from the December 15 campaign runner (the `8c` saves) and replayed older qualified saves through ordinary orders. These are scripted choices and accelerated game seconds. No uncoached player has confirmed the motivation to replay.

Eight of nine qualifying goals were common across all four lineages. The species goal was often complete several times over before the last site succeeded. In these runs the wood ants made 257 escorted deliveries against a requirement of six. The leafcutters harvested 87 crops against five required. The campaign asks for two of three distant habitats. The runner deliberately cleared all three. Its timings cannot tell us the minimum time to victory.

| Species | Two winning paths in the original saves | Where the decision lost its force |
| --- | --- | --- |
| Pavement | Three convoys, or 49 marked trips against eight required | A triangle of well-provisioned neighbors satisfied the relay in 25s, with 95s left. No regional colony needed the food. |
| Red wood | Three waves repelled, or 18 sheltered loads | The first 40s produced 12 of eight required loads. The defense path deducted posts at two sites without ever closing an entrance. |
| Harvester | Eighteen seeds spent, or 19 seeds collected | Six fresh seeds already met the target by the first check. On a separate earned qualified save both paths won without further input. |
| Leafcutter | Nine crops grown, or three cuttings saved | The crop path also won hands-off on a separate qualified save. The cutting path required three visits to a menu, with no later difference between descendants of the three donors. |

The standing orders that produced these outcomes are worth keeping. The missing question is where the player can afford to depend on them. The original plan asks whether a transport network survives losing a crossing, whether a defended colony can lose its entrance, whether a granary can support a long drought, and whether a leafcutter can secure enough tending labor. The most convincing pressure already came **after** the victory screen. In the earlier [empire comparison](empire.md) the same seed 73 network kept only four of seven sites on local supplies. Automatic relief held all seven without starvation deaths. A standing pledge also held seven but lost four workers. That is a useful test of the meaning of an ending.

## A permanent supply link

The updated Last Crossing closes the busier approach to Willow Creek for new convoys while the bank is repaired. Existing loads finish. The player chooses which two regional colonies will open a direct freight trail. One load must come across the remaining approach. Both crews need six delivered sugar and seven in store, then spend six each. Losing an endpoint or the creek fails the trial. The new trail changes supply routes, including automatic relief, while migrations and queen flights retain their existing geography. A saved trial already underway retains its old rules.

The seed 42 starting save had four recorded crossings via Pantry Lane. The remaining approach was through Rose Garden. On seed 73 the roles reversed. I compared these plans from the same seed 42 checkpoint.

| First orders | Outcome |
| --- | --- |
| Send the old three local convoys | All three arrived. Neither crew received supplies. |
| Send from both banks at once | The first convoy occupied the remaining crossing. The second order could not depart. |
| Send twice from the open bank, waiting for the first arrival | Won at 102s without drawing down Willow Creek. |
| Start on the closed side, then try the same stagger | The detour took 75s. The next 50s trip missed the deadline. |
| Start one load from the open bank and one at Willow Creek | Won at 51s. The second load cost Willow Creek six sugar. |

An experimental fixed 120s check produced the same winners and losers. It added 69s of waiting to the split plan. The implementation therefore ends on the first successful check and keeps 120s as a deadline. Checks run once a second. A nominal 50s trip can be observed on the next check.

## A reversal after the win

I saved and reloaded on the exact winning second, continued without orders, then deliberately waited until Mojave had gone 90s without sugar. That left about 30s before a worker would die. I branched that save again, sending one six-sugar shipment either from Monterey Dunes or Sierra Grove. I counted the workers 55s later.

| Link built earlier | Send from Monterey | Send from Sierra |
| --- | --- | --- |
| Mojave ↔ Monterey | 25s, all seven lived | 50s, one lost |
| Mojave ↔ Sierra | 50s, one lost | 25s, all seven lived |

The pattern held for both seeds. The decision came at campaign second 4,809 on seed 42 and 4,885 on seed 73. Seed 42's Monterey had only ten sugar, compared with 30 or 31 at Sierra. The smaller donor was sometimes the only one of these two that could reach the workers in time. This late intervention tests recovery. Earlier relief or supplies staged at the creek can avoid that emergency entirely.

Chromium checks with mouse and touch used a real seed 42 offer, selected Mojave and Monterey, visited the two donors, saved and reloaded both shipments in flight and verified the 25s route after victory and another reload. Compare the red barred crossing with the green supply trail in the captures.

```sh
npm run build
node tests/campaign-run.js trail --qualified --save /tmp/mission-qual-42.json
node tests/mission-review.js /tmp/mission-qual-42.json
node tests/mission-review.js /tmp/mission-qual-42.json split grove --save /tmp/relay42 --drought
python tests/mission-review.py /tmp/mission-qual-42.json --screenshots /tmp/mission-screens
node tests/campaign-run.js trail --seed 73 --qualified --save /tmp/mission-qual-73.json
node tests/mission-review.js /tmp/mission-qual-73.json split grove --save /tmp/relay73 --drought
```

To test passive endings, create a qualified save for another species and pass it to `tests/mission-review.js` without a policy. The script starts each chapter from the same untouched save and leaves the established workforce to act. Recheck after changing ecology or staffing. A newer run can reach the same decision with different reserves.

## Does the same garden work in two climates?

Leafcutter queens carry some fungus from their natal nest to start a new garden. In this game a daughter inherits the variety separately from her own genes. Dry, Wet and Mixed are invented varieties. Their growth rates, moisture costs and sensitivity to weather are game rules. A garden starts Mixed. The optional variety controls appear after the first harvest, inside Lineage. No early order is required.

In the revised White Bloom, grow a crop of the same variety in a dry nest and a wet nest within two minutes. Each replacement costs two leaves and the unfinished ordinary crop. A matching variety grows twice as fast. In the opposite climate one Nurse spends all her time tending moisture. Both changes persist after the challenge ends. The original trial continues in old saves that were already playing it.

I replayed earned seed 42 and 73 saves. For each variety I assigned one Nurse to each site, then compared an extra Nurse at Mojave, an extra Nurse at Sierra and none. All runs grew sugar for adults. The clock stopped for victory when both gardens had yielded food, then I let the colonies continue to second 120 for a common comparison.

| Variety | Extra Nurse | First joint success on seed 42 | First joint success on seed 73 | Seed 42 crops at Mojave / Sierra by 120s |
| --- | --- | --- | --- | --- |
| Dry | Sierra | 55s | 45s | 2 / 2 |
| Dry | Mojave or neither | Failed | Failed | 2 / 0 |
| Wet | Mojave | 102s | 90s | 1 / 5 |
| Wet | Sierra or neither | Failed | Failed | 0 / 4 or 0 / 5 |

On seed 42 the extra grower at the right site cost three deliveries in each winning run compared with a single Nurse there. Dry finished sooner. Wet gave the forest more food and left Mojave with just 18 seconds of slack.

On seed 73, before moving the second worker, Missions showed Mojave with ten leaves and “Needs 2 Nurses · 1 inside · 0% grown”. Sierra had one Nurse and was ready. The Lineage panel warned that growth had stopped and explained why. In Chromium I used Workers, reassigned one generalist, checked both gardens, saved, reloaded and won at 90s. I then changed the variety after victory. The same controls worked at 1366 by 768 and on an emulated 390 by 844 phone.

### Another three minutes after the common checkpoint

I replayed the successful Wet choice on seed 73 from second 120. These are new Mojave harvests, deliveries and ending stores over the next 180 seconds.

| Choice in Mojave | Crops | Deliveries | Sugar left | Leaves left |
| --- | --- | --- | --- | --- |
| Keep two Nurses | 2 | 10 | 32 | 12 |
| Return one to general work | 0 | 12 | 29 | 12 |
| Replant Dry and return one | 4 | 8 | 35 | 10 |

Replanting did not always pay off within three minutes. On seed 42 after a Dry win, Sierra grew five more crops either way. Keeping two nurses left two leaves, while replanting and releasing one worker emptied the garden. Releasing one without replanting brought three extra deliveries and zero new crops. The separate weather test changes a creek chamber during drought and checks the effect on growth and deep-bed labor. These short branches do not establish a best ten-hour strategy.

```sh
npm run build
node tests/campaign-run.js fungus --seed 42 --qualified --save /tmp/bed-42.json
node tests/campaign-run.js fungus --seed 73 --qualified --save /tmp/bed-73.json
node tests/culture.js /tmp/bed-42.json
node tests/culture.js /tmp/bed-73.json
python tests/culture.py /tmp/bed-73.json --screenshots /tmp/bloom
node --test tests/culture.test.js
```

The new route and the garden give players reasons to revisit daughters after victory. Solo territory still stops at seven sites. The next human test is whether a player can predict the cost of a second Nurse before opening the Workers panel and whether they reconsider that assignment after the first harvest.
