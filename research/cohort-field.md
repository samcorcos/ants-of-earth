# Two sisters, two open places

At Willow Creek, which worker should leave for Mojave Wash? Both volunteers are healthy General workers with the same build. Worker 4 can gather seeds on arrival. Worker 8 would have to wait 75 seconds. She costs much less to feed in the desert. Sierra Grove has room for the other sister. There, Worker 8 can gather immediately and costs much more to feed.

In **Atlas → Mojave Wash → Choose which sister to send**, read each worker’s climate cost, remaining life and gathering hours. Compare the same workers at **Sierra Grove**. The two walks each take 40 seconds and cost one sugar. The gathering window applies when a worker finishes unloading, so a few seconds of access on arrival may have little value.

## Reaching the choice

Begin with the [open Rose Garden branch](corridor.md) on seed 42. An independent daughter settles Willow Creek. Take stewardship of that branch, supply it through the first floods and found Mojave Wash. At the next chance to send Worker 4 to the desert, keep her at the creek for now.

1. Send a Canopy queen to Sierra Grove for 16 sugar and three protein. The creek has seven workers and no brood. Both daughter populations are now settled or en route.
2. Choose Dry ridge. Compare isolating the creek with allowing gene flow there. Pay for three projections, using the mill between them to replenish sugar. Return to Weather reserve. Feed the remaining two projections from new deliveries. In total, selection costs 20 sugar and five protein in each history.
3. Dig a second creek chamber for the next egg. Shelter the Mojave plum before drought and maintain both receiving nests. At 405 seconds, each has exactly one open place. The creek has eight workers, 11 sugar, seven protein and 16 dry seeds.
4. Send Worker 8 to Mojave Wash and Worker 4 to Sierra Grove. Replay from the same pause with the assignments reversed. The creek spends the same two sugar and loses the same two workers. Let all three nests run without intervention for 1,260 game seconds.

The two gene-flow choices produced identical receiving nests at dispatch, down to the individual worker states. The creek workers both had the same frame genes, ordinary size, full health and the same inherited search preference. Their histories differ. Worker 4 had delivered 12 loads before departure, while Worker 8 had just emerged. Both had enough life left to survive the interval even on continuous field duty.

## What the forecasts miss

Five 250-generation projections move the breeding population from Model Gen 2 to 1252. The isolated population reaches the modeled split in mating seasons. With gene flow the offset reaches only 16%. Worker 4 keeps her earlier traits through every projection. The worker raised after selection inherits the new population’s profile.

| Worker at the creek | Mojave climate upkeep | Gathering at arrival | Sierra climate upkeep | Gathering at arrival |
|---|---:|---|---:|---|
| 4 in either history | +5% | 587 s left | −4% | Opens in 277 s |
| 8 after isolation | −27% | Opens in 75 s | +42% | 15 s left |
| 8 after gene flow | −9% | Opens in 19 s | +13% | Opens in 314 s |

The table below shows pantry sugar and dry seeds with the **isolated** family. At 252 seconds the regional drought begins. At 612 seconds the exposed fruit disappears. At 1,152 seconds the peak ends.

| Seconds since dispatch | Mojave with 8 | Mojave with 4 | Sierra with 8 | Sierra with 4 |
|---:|---:|---:|---:|---:|
| 252 | 21 / 16 | 23 / 16 | 29 / 8 | 30 / 8 |
| 612 | 0 / 16 | 0 / 16 | 31 / 12 | 30 / 12 |
| 900 | 11 / 13 | 10 / 7 | 30 / 12 | 31 / 12 |
| 1,152 | 6 / 16 | 4 / 14 | 26 / 12 | 26 / 12 |
| 1,260 | 15 / 16 | 15 / 16 | 25 / 12 | 28 / 12 |

At the drought’s start, the more expensive Mojave team had completed an extra delivery and held two more sugar. By 900 seconds the local climate match paid in both places. At peak end the desert teams had each delivered 95 lifetime loads, yet the team with Worker 8 still held two additional sugar and two additional seeds. Each had already lost a worker. The desert advantage disappeared once ordinary fruit returned. At Sierra Grove, the cheaper Worker 4 delivered 17 loads after arrival against Worker 8’s 15. Her team held three more sugar at the last check.

**How much did isolation matter?** Send Worker 8 to Mojave after allowing gene flow. At 750 seconds that team had lost two workers, leaving eight. The isolated team lost one and had nine left. By peak end the connected team had completed 98 deliveries, raised replacements and recovered to ten workers with 11 sugar and 16 seeds. The isolated team also had ten workers, with five fewer sugar. Counting only the pantry would miss the losses. Sending Worker 4 to Mojave produced the same peak-end result in both histories.

On the wet ground, the ranking changes. Sierra ended with 30 sugar with Worker 8 from the connected population, 28 with Worker 4 and 25 with Worker 8 from isolation. The two teams with Worker 8 had each delivered 97 lifetime loads. They had the same 12 dry seeds, seven workers and six protein left. The two birth families of Worker 8 therefore gave different answers to the same assignment question.

This is a timing decision. Job assignments, paths and subsequent deliveries can diverge as hunger changes. The comparison follows workers carrying an inherited strategy. Moving them leaves the receiving queen’s genes alone. For a matched test of the queen’s founding population, see [one projection before the split](clade-compare.md).

## Replay

```sh
mkdir -p /tmp/creek
node tests/branch-harvest-run.js /tmp/creek
node tests/corridor.js /tmp/creek/plum.json /tmp/creek
node tests/cohort-field.js /tmp/creek
```

Open `close-pair.json` or `open-pair.json` to assign the two workers yourself. Each `-settled.json` save follows their arrival. The `-612.json` saves preserve the moment that exposed fruit vanishes.

The [red harvester gathering model](grain-window.md), [worker size model](first-family.md) and [population projection](evolution-review.md) simplify different processes. Each projected step covers many modeled generations. Living workers keep their histories while the population changes. The exact shifts, costs, climate values, adoption across nests and ability to select a breeding environment are game rules. The trial measures one seed under automated play. It cannot establish a biological species boundary, strategic balance or human enjoyment.
