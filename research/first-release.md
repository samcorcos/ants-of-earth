# The first chance to leave Rose

Start a fresh transport-network colony at Oak Hollow. Follow the near moth scent once, queue a meal for the larva on the way back and dig after serving. Press E to reach the surface. Repeat the peach trail. When the Atlas opens, plan another room at Oak and compare the queens for Rose Garden.

This run uses seed 42 with the ordinary unlocks. No Established colony or Show all shortcut. Times below are elapsed simulation seconds. Colony growth, upkeep, flight times and breeding projections are game rules. They are not estimates of biological rates.

## What I could see

At 618 seconds I had six workers, eleven sugar and seven protein. Launching cost ten sugar and two protein, leaving one sugar before that extra chamber. I tried **Delegate founding** with two mate choices from the same save.

| Choice | Expected upkeep at Rose | Worker 1 at arrival |
| --- | ---: | ---: |
| Canopy walkers | −7% | −7% |
| Sun runners | +15% | +17% |

Both workers arrived at about 653 seconds. Visit Rose, reopen its Atlas and select **Inspect Worker 01**. Before Lineage opens, this link compares the mother's forecast with this worker's local climate cost. Her record says generation 1 and shows her full upkeep, including size. The difference in the second row comes from founder sampling.

The link uses the daughter's own founding record. It stays hidden if that record cannot be matched, Worker 1 has gone, or the nest was founded by a party of adults. Looking at Rose from Oak does not inspect a remote worker.

The standard Atlas offered no independence at landing. With the same Canopy founder, I tried two approaches.

| First chamber | Time | Workers at Rose | Sugar at Rose |
| --- | ---: | ---: | ---: |
| Visit Rose at arrival, press K | 690.8 | 1 | 4 |
| Leave the first room on Auto | 1011.4 | 3 | 9 |

The early dig opened the choice about 321 seconds sooner. It put a single worker in charge of a much thinner pantry. On Auto, Worker 2 started digging when space ran out.

Previously Rose's own Atlas showed **Delegate care** but no independence. Selecting Oak while visiting Rose offered to release Oak. To release Rose required visiting Oak, opening the Atlas again and selecting Rose. The lesson mentioned food and worker transfers.

Now use **View routes** when the first chamber opens. It selects the daughter even when you are still at Oak. Look beside **Delegate care** on Rose's own Atlas. Delegation keeps your authority over flights and shipments. **Grant independence to Rose Garden** puts those decisions in local hands and returns you to Oak. **Keep control** cancels before release. The confirmation names both places. Selecting Oak from Rose explicitly identifies the original nest before you can release it.

A departure, crossing, convoy or active threat can block the direct return. If Oak is no longer managed, the Atlas points to an available managed sister. From another nest you can still decide to release a branch with a shipment on the way and risk the loss. After release, backing kin switches which nest you lead. Restoring both requires twelve sugar and an open route.

## How far is local selection?

The first worker's inherited climate cost is visible about 38 seconds before the early dig opens independence, or 358 seconds before Auto opens it. Raising a new worker under selection at Rose took much longer.

I kept control after the automatic dig. Rose reached six workers at 1416.1 seconds. The standard Lineage controls opened after Oak survived the next full summer at 1617.1. Rose then had seven adults, one full chamber and no brood. I chose **Isolate**, spent four sugar and one protein on a projection and planned the next chamber. I tried both breeding grounds from that same save.

Neither projection changed the seven adults. Both produced an egg at 1653.9 seconds. Worker 8 emerged at 1958.5, about 16 minutes after the first automatic opportunity to release Rose. In the model, she was generation 251. The projection represents 250 generations of selection without passing simulation time.

| Breeding ground | Worker 8 climate at Rose | Worker 8 including size | Mean climate cost across eight residents | Sugar at birth |
| --- | ---: | ---: | ---: | ---: |
| Wet canopy | −10% | +12% | −7.37% | 14 |
| Dry ridge | +4% | +26% | −5.62% | 14 |

Both still had six protein. Worker 8 grew large enough to lift beetles alone in both histories. This adds 22 percentage points to upkeep in the model. Her inspection record includes the cost of that size. At Mojave the predicted climate adjustments would reverse to +31% for Wet canopy and −4% for Dry ridge. I did not move these two workers.

One new worker changed the average only a little. At the same 65 deliveries, Dry ridge paid for upkeep 232 ticks after emergence. Wet canopy still had 16 sugar against 15 and paid four ticks later, a delay of about 0.13 simulation seconds.

This branch by itself cannot establish the adaptation objective, which also requires a successful dry branch. The paired costs do not establish a winning strategy or whether a first player would discover the choice.

## How to replay

```sh
node tests/release-opportunity.js /tmp/rose
node tests/first-upkeep.js /tmp/rose
node --test tests/independent-return.test.js tests/founder-link.test.js
node build.js
python3 tests/independent-return.py /tmp/rose --screenshots /tmp/rose-shots
python3 tests/founder-link.py /tmp/rose --screenshots /tmp/rose-shots
```

The desktop run also accepts `--grain DIR` with the two saves from `tests/grain-handoff.js` to check release warnings when changing stewardship or granting independence remotely.
