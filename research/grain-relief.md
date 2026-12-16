# Two seconds short of heat

At the peak of the drought, Mojave Wash has ten workers, no sugar and 16 dry seeds. The first worker could be lost in 24 seconds. **Weather reserve opens in 26 seconds.** The best stocked donor offers six sugar in 50 seconds.

Open the sugar watch or choose **Review sugar aid** on the drought alert. Compare the incoming convoy, any fruit carriers and the clock on the granary. At zero sugar, **Mill 12 now** spends 12 local seeds and keeps four dry. Future deliveries still follow Weather reserve. This makes the same purchase as visiting Mojave, choosing **Mill now** in Lineage and switching back to **Weather reserve** before time resumes.

## Replay the decision

Start with the two isolated histories from [Two sisters, two open places](cohort-field.md). In the same directory as the earned saves, use the situation 612 seconds after sending the sisters. For a headless comparison, run the following command from the repository root after that experiment.

```sh
node tests/grain-rescue-run.js /tmp/creek
```

In both histories Willow Creek has only two sugar. For a short convoy, mill ten of its own seeds to reach 12 sugar, restore Weather reserve and send six directly to Mojave. Sierra Grove can afford to send six without milling, but its route takes twice as long.

| Worker sent to Mojave | Choice at peak | First loss | Workers at 55 s | Sugar and dry seeds at 55 s |
|---|---|---:|---:|---:|
| 8 | Wait | 23.8 s | 9 | 9 and 12 |
| 8 | Visit and leave | 23.8 s | 9 | 9 and 12 |
| 8 | Send from Sierra | 23.8 s | 9 | 15 and 12 |
| 8 | Mill at the creek and send | 23.8 s | 9 | 9 and 16 |
| 8 | Mill at Mojave | None | 10 | 8 and 7 |
| 4 | Wait | 25.3 s | 9 | 8 and 12 |
| 4 | Mill at the creek and send | None | 10 | 9 and 16 |

Worker 8 has the cheaper desert upkeep. Her colony had already gone longer without food when the drought reached its peak. With Worker 4, the 25-second convoy restored feeding at 25.03 seconds. A single rounded countdown can hide a close call. The heat gate opened at 25.93 seconds in both histories.

Both directions cost something. The short shipment spends grain at Willow Creek and occupies a trail. The local mill saves a worker with less grain left in Mojave. When a prior meal or a returning carrier buys enough time, waiting for heat can leave more seeds dry.

A worker's inherited schedule determines which trips collect seeds. [Pavement heat](grain-window.md) governs when Weather reserve fills the pantry to six sugar. A dry seed represents one unit of energy in this game. These times, prices and inheritance rules are design choices. This single-seed comparison measures an automated campaign with no further intervention for 55 game seconds.
