# When the daughter keeps the granary

Use the [Mojave drought checkpoint](grain-relief.md). Before choosing **Grant independence** in the Atlas, read the forecast beside that choice. An independent branch can mill its own grain if a worker is in danger. A colony under delegated care still leaves that purchase to you. An explicit food focus pauses the decision.

The keeper reviews local conditions every nine game seconds. With an empty pantry, she checks whether the next heat could come too late. In her last two reviews before a loss she may mill once. A visible fruit carrier or a damp batch buys one more review. She can wait for a load already being put away or a paid shipment due in time. She leaves the damp shelf alone and keeps Weather reserve for the next harvest. The local decision appears under **Independent decisions**.

## The same party can arrive too late

Mill ten seeds at Willow Creek, give Mojave independence and spend all 12 sugar on reunion. A party crosses in 25 seconds carrying six sugar. Which sister left Willow Creek 612 seconds ago changes how much time the keeper has.

| Worker sent to Mojave | First possible loss | Keeper's purchase | Dry seeds at reunion |
|---|---:|---:|---:|
| 8 | 23.8 s | 12 | 4 |
| 4 | 25.3 s | 0 | 16 |

With Worker 8 the keeper gave a returning sister another chance. Worker 09 was carrying fruit at ten seconds. By 19 seconds the keeper had milled once. Without a reunion party, kin kept ten workers and ten sugar after 25.5 seconds. With reunion they had six extra sugar, and the keeper stepped down. With Worker 4 the party could beat hunger by a fraction of a second and the keeper waited.

## A bill one seed cannot pay

Compare the same workers after these ordinary orders, all issued while paused.

1. Visit Mojave and mill 12 of 16 dry seeds. Restore Weather reserve.
2. Move three seeds to the damp shelf. Return them and start the same size batch again. Setup costs two sugar in total.
3. Send six sugar to the creek. Spend four on a guard post. The ten workers now have no sugar, one dry seed and three damp seeds.
4. Leave the batch alone, mill only the dry seed, or return the batch before milling all four seeds. Return to the creek and grant independence.

Upkeep is due immediately. A single sugar disappears before the hunger check. Returning all three damp seeds gives up the future six sprout meals and the setup sugar stays spent. It can still be worth doing before release.

Use the same directory as the drought saves.

```sh
node tests/grain-kin-run.js /tmp/creek
```

At 25.5 seconds, waiting and milling the one dry seed had each left nine workers. Returning the batch before milling kept all ten. The pantry was empty again in all three cases. The run also reloads five seconds before reunion. Trying a stale milling order after rejoining must leave the bill unchanged.

## Why both clocks can show six seconds

The comparison uses simulation ticks. A sister who finishes unloading on the hunger tick can feed her family. A convoy arriving on that tick lands after the hunger check. Heat opens the weather reserve after that check too. The small scenarios in `tests/grain-kin.test.js` put the next heat about 5.3 seconds away. With 5.7 seconds until a loss, the keeper waits. With 5.1 seconds she spends grain. Rounding both clocks first led to a premature purchase of 12 sugar in the first case. Waiting for heat left five more seeds dry.

**One second left.** Try delaying independence in the Worker 8 history. After 22.9 seconds the first check is two ticks away. Kin mill in time. After 23.3 seconds the first check is 20 ticks away. Both forecasts still show one second until a loss, but in the second case the player must act sooner. Releasing immediately costs a worker. Mill first and all ten survive to the 25.5 second comparison.

The same choice comes up when you change which family you follow. From Creek, select Mojave and **Grant independence**. Or visit Mojave and select **Back this branch instead** at an independent Rose. Both decisions leave Mojave to its workers. Check the warning for the nest you are leaving. You can keep control and mill before trying again.

```sh
node tests/grain-handoff.js /tmp/creek
```

Both paths gave the same three outcomes from the earlier Worker 8 save. At 25.5 seconds, either an early handoff or milling before a late handoff left ten workers and eleven sugar. A late handoff alone left nine workers, zero sugar and sixteen dry seeds.

These costs and timings are game rules. The intervention uses the existing mill policy, local hunger, heat and visible workers. It does not predict which unseen food patches will survive the drought.
