# How one more egg enabled a flight

I followed [the first two digs at Rose](first-clutch.md) beyond the next batch. Both histories began from the same ordinary Oak Hollow colony. I kept the free sire, chose either Sun runners or Canopy walkers and followed the queen. I delivered protein, fed the larva and dug twice before waiting for the next batch. All times below are simulation seconds at Rose.

At 140 seconds both pantries had one sugar. I chose **Delegate care** at Rose and pressed **T**. The first command alone left my current worker on manual control. I stayed at Rose without sending help.

## Which egg did the work?

I followed the eggs laid at 140 until their own pupae opened. I then matched each new worker to her own deliveries and the feeding record in her inspector. The two older sisters from the founding brood do not count toward this batch.

| Family | Batch egg | Worker | Adult at | First delivery | Deliveries by 600 |
| --- | --- | --- | ---: | ---: | ---: |
| Sun runners | First | 04 | 445.8 | 475.8 | 5 |
| Canopy walkers | First | 04 | 445.8 | 477.9 | 1 |
| Canopy walkers | Second | 05 | 481.7 | 565.1 | 2 |

Worker 02 fed all three. Canopy Worker 05 grew large, adding 22 percentage points of upkeep to her −7% climate adjustment. Sun also had a large Worker 05 by 600, fed by Worker 02. She emerged at 545.4 from a later egg and had yet to deliver. Looking only for her number, size or nurse would give the wrong answer.

Open **Workers**, then inspect **Worker 05**. The Canopy inspector credits her two-egg batch and its one sugar cost. The Sun inspector can only identify a local egg. This evidence survives reloading. A worker number can change after migration, so there is no batch attribution for migrants.

## When the cheaper family ran out first

The **Sugar** panel predicted another meal in about 22 seconds for Canopy, versus 53 for Sun at the current workforce. Canopy spent its last sugar at 161.3. Sun spent its last at 186.2, after Worker 02 had joined at 180. Neither lost a worker.

Canopy had paid for an extra egg. It was also closer to its next upkeep payment. The two pantries showed the same balance and the first workers had different ongoing costs. I needed the timing of the next payment as well as the balance to judge the immediate risk.

At 600 seconds Canopy had six workers, 13 sugar, six protein and 28 deliveries. Sun had five workers, 11 sugar, six protein and 27 deliveries. Only Canopy could launch from Rose to Willow Creek. I sent a queen from Rose, leaving three sugar and four protein. This verifies a real departure. It does not establish the long-term safety of that choice.

## If I collect the peach instead

I returned to the first room, pressed **E** and sent Worker 01 to the peach before rain. Both families laid three eggs. I gave the same care and Auto orders. Worker 01 fed the larva that became Worker 05 in both histories. At Sun, Worker 05's first contribution was feeding a larva at 478.8. At Canopy, her first delivery reached home at 500.3. Delegated workers opened the second room in both runs.

| Plan | Sugar at 446 | Workers at 600 | Deliveries | Sugar | Protein | Sugar left after launching |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Sun, dig twice | 12 | 5 | 27 | 11 | 6 | Cannot launch |
| Canopy, dig twice | 11 | 6 | 28 | 13 | 6 | 3 |
| Sun, get fruit | 10 | 7 | 33 | 15 | 5 | 5 |
| Canopy, get fruit | 8 | 7 | 32 | 18 | 5 | 8 |

The best answer for a flight at 600 was to gather fruit early. This also left one less protein. The two-dig colonies had more sugar at 446, the first whole-second check after laying with Worker 04 present in all four runs. The question then was how soon I needed to spend it.

At the first room I needed the **44 seconds until rain**, the **79 seconds until laying** and the sugar due before then. The 30 seconds shown for digging exclude walking. Once the eggs appeared the immediate concern changed to the next upkeep payment. The hint predicts expenses at the current rate. How much the workers will gather remains unknown.

## What the inspector can establish

The inspector uses the recorded local birth time, feeding record and the time of the first batch laid in a guided nest. Both clocks advance in the same simulation. Switching sites, changing game speed, playing through heat and replacing a queen leave the difference between them intact. Arriving migrants can have their age rebased.

The game takes at least 100 seconds to lay the next egg, 55 for the egg and 240 for the pupa. A nurse may add a wait. A large sister raised on two meals spends 45 more seconds growing. The inspector leaves a one-second margin before a later egg could possibly emerge and omits uncertain births. Two workers from the same batch can have the same birthday. The inspector gives the cost of the batch, never a worker's exact position in it. These timings are game rules.

## Replay

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/clutch-cost.js /tmp/rose --rose
node tests/clutch-workers.js /tmp/rose dig
node tests/clutch-workers.js /tmp/rose fruit
```

The saved `balance-garden-*` histories stop at 446. The `workers-garden-*` histories stop at 600 before launching. These are headless experiments with simulation orders. They cannot show how clearly a first-time player connects Worker 05 with the earlier choice.
