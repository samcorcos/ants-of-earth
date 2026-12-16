# A second room or a second egg?

Use [the first ordinary flight](first-release.md) at Oak Hollow. This time choose **Follow queen**. I used the same seed 42 colony in each run. The queen left at 618 simulation seconds and Worker 1 took over at 665. Her own clock started at zero. These times and sugar prices are game rules.

I left the initial scout mark on fruit, went to the nearby protein scent instead, pressed N on the way back and K after the meal. At 61.6 seconds the chamber opened. The one worker had already delivered protein and fed the larva. There was room for three more eggs.

At this point the brood clock still showed 79 seconds. At Rose, the worker's hint now shows the 44 seconds until rain. A second dig took until 104 seconds. Reaching the surface took until 111.4. The rain removed the peach at 105. On Pantry Lane I could still reach the jam. Both nests laid their next batch at 140 seconds.

## What changed the batch

Rose started the decision with four sugar. A second dig cost one. With Sun runners, upkeep took two more before laying, leaving one. With Canopy walkers it took one, leaving two. Each extra egg needs one sugar while keeping one in reserve. Both sisters were ordinary size.

| Rose Garden | Worker 1 climate | Dig twice, miss the peach | Collect peach after one dig |
| --- | ---: | ---: | ---: |
| Sun runners | +17% | 1 egg | 3 eggs |
| Canopy walkers | −7% | 2 eggs | 3 eggs |

I repeated the flight to Pantry Lane. Sun runners had the lower climate cost there. With the free sire both workers grew large. That added 22 percentage points to each worker's upkeep. After two digs without jam, either family could support only one egg. Getting jam after the second dig supported three eggs in both families.

I then paid two protein at Oak for **Light sires** before launching. Both workers grew to ordinary size. Worker 1's record separates the climate adjustment from her total sugar use. Here is the choice at Pantry Lane with two digs and no jam.

| Family | Mating investment | Worker climate | With body size | Eggs |
| --- | --- | ---: | ---: | ---: |
| Sun runners | Free | −5% | +17% | 1 |
| Canopy walkers | Free | +11% | +33% | 1 |
| Sun runners | Light sires | −5% | −5% | 2 |
| Canopy walkers | Light sires | +11% | +11% | 1 |

Paying for different size odds helped Sun runners in this comparison. Canopy walkers paid the same two protein and gained no egg. Neither the temperature forecast nor the size odds alone predicted the outcome.

At Rose I tried the same Light sires. This time both Worker 1s were small. Sun's total sugar use was −5% and Canopy's was −29%. After two digs both queens laid two eggs. The smaller worker saved sugar but carried the protein more slowly. She finished feeding at 31.4 seconds instead of 28.8 and opened the second room at 106.6, already past the rain.

## What the worker can tell you

The worker's field goal estimates sugar due by laying at the current rate. It uses her actual inherited cost, current size, weather, and the energy already spent toward her next payment. It recalculates if these change. It only compares another dig when a lone manually controlled worker is idle in the first room. If the meal was delivered but just one egg appeared, the report explains the space and sugar requirements. Later stores cannot reveal which resource ran short.

At laying, check **Sugar**. Previously, after the second dig, the Canopy pantry reported only a worker meal and a dig. It left out the sugar spent on the second egg. Extra eggs now appear in the existing receipt. The first egg stays free. The HUD groups recent charges for 12 seconds. The pantry lists each kind separately for 60 seconds. These brief receipts clear on reloading a save.

These runs stop at laying. More eggs can mean more hungry larvae. They do not establish which colony grows faster or which plan stays viable.

## Replay

```sh
node tests/release-opportunity.js /tmp/rose
node tests/clutch-cost.js /tmp/rose
node --test tests/clutch-cost.test.js tests/egg-cost.test.js
node build.js
python3 tests/clutch-cost.py /tmp/rose --screenshots /tmp/rose-shots
```

Use `--prepare` on the second command to save the first chambers alone. Use `--prepared` to compare the follow-up choices from those saves.
