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

The updated Last Crossing closes the busier approach to Willow Creek for new convoys while the bank is repaired. Existing loads finish. The player chooses which two regional colonies will open a direct freight trail. At least one new load must depart across the remaining approach after closure. Earlier shipments still count toward the supplies at each end. Both crews need six delivered sugar and seven in store, then spend six each. Losing an endpoint or the creek fails the trial. The new trail changes supply routes, including automatic relief, while migrations and queen flights retain their existing geography. A saved trial already underway retains its old rules.

The seed 42 starting save had four recorded crossings via Pantry Lane. The remaining approach was through Rose Garden. On seed 73 the roles reversed. I compared these plans from the same seed 42 checkpoint.

| First orders | Outcome |
| --- | --- |
| Send the old three local convoys | All three arrived. Neither crew received supplies. |
| Send from both banks at once | The first convoy occupied the remaining crossing. The second order could not depart. |
| Send twice from the open bank, waiting for the first arrival | Won at 102s without drawing down Willow Creek. |
| Start on the closed side, then try the same stagger | The detour took 75s. The next 50s trip missed the deadline. |
| Start one load from the open bank and one at Willow Creek | Won at 51s. The second load cost Willow Creek six sugar. |

An experimental fixed 120s check produced the same winners and losers. It added 69s of waiting to the split plan. The implementation therefore ends on the first successful check and keeps 120s as a deadline. The timings above predate the deadline correction below.

### Arrivals at the deadline

Checks run at whole seconds from the start of each trial, even if it began between campaign seconds. Arrivals on the final tick count. A 50s freight trip takes 1,500 simulation ticks during the Last Crossing. One tick later still delivers the sugar but cannot rescue a missed crossing. The Atlas flags both exact ties and late shipments before dispatch because the countdown rounds up.

In an earned seed 42 campaign, Willow Creek supplied Sierra Grove first. With 50s remaining, Rose Garden sent sugar to Mojave Wash. The old clock missed a tie by a floating-point fraction and sometimes accepted freight 20 ticks late when the trial started between global seconds. The revised clock accepted ties at three starting offsets and rejected the late delivery. The same timing rule opens the next cutting window exactly 40s into a leafcutter trial. Run `node --test tests/mission-review.test.js` for both reload cases.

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

## When is grain worth more than a full granary?

Florida harvester ants can use large seeds after germination opens their coats. The game borrows this behavior for its red harvesters. For background see Tschinkel and Kwapich, *The Florida Harvester Ant, Pogonomyrmex badius, Relies on Germination to Consume Large Seeds* (PLOS ONE, 2016). Times, costs, weather and yields here are game rules.

After the first grain arrives, Lineage offers an optional damp shelf. Each three seeds cost one sugar to set up. Return the unopened seeds and that sugar stays spent. A sprouted seed can replace two worker upkeep payments. Once open, the batch spoils in 60 seconds. A ripe meal cannot pay for a tunnel or join a convoy. Dry seeds remain available to mill immediately. Existing saved Three Dry Winds trials keep their three original checks.

### The first decision

The revised finale asks for 14 actual meals in two minutes from at most nine seeds in two or more colonies. On seed 42 the board showed Oak Hollow with ten workers, 16 dry seeds and an estimated 57 seconds to open six. Willow Creek had seven workers and could open the same amount in 48 seconds. Choosing the faster large batch left too few mouths at Creek.

| Allocation | Seed 42 | Seed 73 |
| --- | --- | --- |
| Leave everything dry | No meals | No meals |
| Three at Oak, six at Creek | Failed with 12 meals | Failed with 8 meals |
| Six at Oak, three at Creek | Won at 111s | Won at 108s |
| Three each at Oak, Creek and Pantry Lane | Won at 68s | Won at 74s |

Three small batches were fastest in both trials. On seed 17 the large Oak batch with a small Creek batch missed by one meal. Spreading the cost across three nests won at 76s. These tests do not establish a reason to favor a big batch during a well-stocked finale. The stronger reason emerged later at one isolated site.

### The first drought after victory

I continued the winning two-site branch from the same saves, letting existing orders run through campaign minute 79. Mojave had seven workers on both seeds. Seed 42 had five sugar and eight dry seeds. Seed 73 had nine sugar and twelve seeds. Neither received a victory payout.

Each run sent exactly one six-sugar convoy from Willow Creek. The common late dispatch left at 83m45s and arrived 25 seconds later. The early comparison sent that same load at minute 79. At 84m40s I counted worker losses since the split.

| Order at minute 79 | Lost on 42 | Lost on 73 |
| --- | --- | --- |
| Keep weather reserve | 3 | 2 |
| Mill dry grain now | 2 | 1 |
| Start three, mill the rest | 2 | 0 |
| Start six, mill the rest | 0 | 0 |
| Start six, immediately return them, then mill | 2 | 1 |
| Mill and send the convoy early | 2 | 0 |

During drought the small shelf opened in 80 seconds and the large shelf in 160. On 42 the large shelf lost five of twelve portions to spoilage. Those seven payments came late enough to keep workers fed until the convoy arrived. Sending help early had left a longer final gap. On 73 a small shelf sufficed and all six portions were eaten. These observations end 30 seconds after the later arrival. Neither branch establishes indefinite survival.

```sh
npm run build
node tests/campaign-run.js seed --seed 42 --qualified --save /tmp/grain-42.json
node tests/campaign-run.js seed --seed 73 --qualified --save /tmp/grain-73.json
node tests/storeroom.js /tmp/grain-42.json --drought
node tests/storeroom.js /tmp/grain-73.json --drought
python tests/storeroom.py /tmp/grain-42.json --screenshots /tmp/shelves
node --test tests/storeroom.test.js
```

## Which worker should stay on the tree?

> These measurements describe an earlier campaign. See the [16 December replay](mesquite-watch.md) for the current two-climate escort goal, the unstaffed Mojave branch and fresh drought outcomes.

The original wood-ant finale charged three posts at each of two nests. I replayed seed 42 and 73 with the existing workforce. Leaving the entrances alone lost at the first check in both. Spending 24 sugar at the two richest sites won both and awarded a post to every nest. No defender needed to visit a contested resource. Those checks still apply to saves already playing Night at the Gates.

The other route, Through the Gap, needs eight sheltered deliveries from two or more nests. Toggling Shelter at Oak, Pantry and Garden gave 14 on seed 42 and 17 on seed 73. Shipping six loads of supplies from those sites to create demand raised the counts to 18 and 19. Leaving Patrol alone failed both. The easier alternate route preserves the option of staying with a familiar approach.

### A territorial alternative

The Wild Stem puts a mesquite outpost in Mojave Wash. This is a hypothetical habitat for the simulated colony. The behaviors behind it are real. Wood ants can patrol persistent trails to honeydew sources and interfere with aphid predators. The number of aphids, threshold for attracting a second hunter, season length and precise economics are game assumptions.

An existing post or four local sugar pays for an attempt. A named worker has to scout the stem before the player gets a report. Ladybirds feed on aphids, Red workers can find and compete for honeydew, and both teams must physically collect their loads. The watch succeeds after 60 defended seconds, at least one hunter driven away and at least five live aphids still defended, within two minutes. Failure releases the patrol and keeps the cost spent. An empty stem cannot become a windfall of twenty plums.

| Orders from the same qualified save | Seed 42 | Seed 73 |
| --- | --- | --- |
| No orders, or collect without scouting | Failed, all six lost | Failed, all six lost |
| One Guard | Failed, three aphids eaten and none driven off | Won, two hunters driven off |
| Two Guards | Won, no honeydew delivered | Won, one load delivered |
| One Guard and collect at four drops | Won, five loads delivered | Won, seven loads delivered |

On seed 73 I checked the exact moment of the reversal. At second 46, Worker 03, a generalist scouting nearby, walked within the defense radius of Worker 02 and helped her drive off both ladybirds. During the 42 run, three aphids grew back but no hunter was repelled. The test continued every run to 120 seconds to measure deliveries. In Chromium I sent Worker 02, followed her to the stem, saved and reloaded, then watched a ladybird approach. The patrol remained editable from Lineage after victory on desktop and emulated phone.

### Do the workers still need the tree?

I let the harvesting branch continue under its standing orders. At minute 75 I replayed the same save three ways, keeping extra collection on. The pair branch reassigned an existing generalist. No later orders were given. At minute 92 the results were as follows.

| Patrol at drought onset | Seed 42 aphids / sugar / workers lost | Seed 73 aphids / sugar / workers lost |
| --- | --- | --- |
| Release the Guard | 0 / 0 / 6 | 0 / 0 / 6 |
| Leave one | 0 / 3 / 1 | 4 / 14 / 1 |
| Post two | 6 / 45 / 0 | 6 / 57 / 0 |

On seed 42, sisters reported Red within sight of the stem for 236 seconds in the single-Guard branch. The second Guard kept the food source working. Dedicating two workers for the entire drought was worth the labor on both tested seeds. A future human test should check whether a player notices the injured guard in time and understands when an extra trip at noon costs too much. This experiment does not show a reason to release a Guard during drought.

```sh
npm run build
node tests/campaign-run.js guard --seed 42 --qualified --save /tmp/hood-42.json
node tests/campaign-run.js guard --seed 73 --qualified --save /tmp/hood-73.json
node tests/mesquite.js /tmp/hood-42.json --drought
node tests/mesquite.js /tmp/hood-73.json --drought
python tests/mesquite.py /tmp/hood-42.json --screenshots /tmp/stem
node --test tests/mesquite.test.js
```
