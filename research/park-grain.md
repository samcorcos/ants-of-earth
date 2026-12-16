# One peach run before the gathering hours change

Start as **Red harvester** at **Fair Oaks & Lake Natoma → Choose on satellite map → River north**. Starting over replaces a local game. After digging the first chamber, use **Orders → Peach → Repeat**. On a loaded return, click the goal when the seed clock appears. In Orders, the map button beside Peach compares the next trip. **Set trail** changes future pickups for the colony. The worker keeps carrying this load home on her existing path.

In the Atlas, press **G**, then **R**. The caption names the marked trail. A gold route can put the selected worker's next deposit inside her gathering hours. Press **1** or **2** to inspect it before committing. The other route can still make sense for sugar, rival contact or another sister. Both buttons stay neutral if the comparison is inconclusive. **Lineage → Damp shelf** can take six dry seeds and two sugar after a chamber opens. Atlas and Lineage are available early through **Show everything**.

## Changing one decision

The driver starts a fresh campaign on each site, sends Worker 1 once for Peach along the quicker sunny route and digs. She stays idle after digging while her sisters work. At the stated departure age, mark Direct and order her to Repeat. Reload as she picks up sugar. Give her five more seconds before comparing two marks. Neither edit redirects the loaded worker.

The following ages are seconds on the local clock. Count the morning stocks at 310, after both second trips. Count evening stocks at 675. Each pair gives Direct first and the suggested rim second. Every six-seed order that succeeds spends two sugar and removes six dry seeds. Shelf meals take time to open and can spoil.

| Colony and departure | First deposit | Next deposit | Dry seeds | Sugar before shelf |
| --- | ---: | ---: | ---: | ---: |
| River north, 232 | 278.00 | 297.20 / 304.47 | 7 / 5 | 12 / 12 |
| River north, 585 | 634.27 | 654.03 / 661.07 | 5 / 6 | 10 / 10 |
| River south, 585 | 639.73 | 658.93 / 661.77 | 6 / 6 | 10 / 10 |
| Folsom South Canal, 570 | 633.20 | 653.27 / 655.80 | 6 / 5 | 12 / 10 |
| Canal after an early moth, 570 | 633.20 | 653.27 / 655.80 | 1 / 1 | 13 / 11 |

Morning seed hours close around 302.87. Both sisters miss that limit on South rim. In the evening the same worker resumes at 657.13. The longer trail can now earn the sixth seed earlier. Direct recovers at 692.93 if left running. At the canal both second trips are early, but a third Direct load reaches storage at 672.47. Adding one moth before digging grew a busier colony with no dry seeds at departure. Worker 3 earns a seed via the rim and Worker 1 via Direct. The extra direct sugar still matters.

## Red arrives first

A first Chromium attempt paused during a visible scout encounter and failed to find the seed advice. The worker could still call for help. The comparison now yields to that decision throughout the scout's visible approach, including when she is still outside the route's narrower risk band. The second test waits until five seconds after pickup, leaving roughly sixteen seconds before Worker 1 reaches the tunnel. The pause to edit costs no game time.

At River north, departing at 585 and calling with **C** one or three seconds after pickup drew Worker 2 away from Cricket. She stored at 667.00 or 672.37, earning the sixth seed even on Direct. At 675 the colony had fed three larvae and held one protein. Without calling it had fed four and held none. Calling immediately brought a different result. Worker 2 switched to Peach and returned too early on Direct. In another run with a moth before digging, one peach remained at pickup. Worker 6 collected it first. The editor now qualifies the second trip when a sister could take the last fruit.

The clock uses the selected carrier's own inherited gathering hours and carrying speed. It includes the committed return, pantry work, waypoints and changing light. It treats a finish within a second of a boundary as uncertain. A visible scout, route danger, competing workers, an unobserved patch, queued jobs, little room or uncertain water geometry can suppress the suggestion. It cannot promise future stock, replacement meals, or the behavior of a rival or another worker.

## How much depends on the map?

Take the worker emerging at 592.73 from the River north game. Price the same two Direct trips with identical departure, light, route and body. Change only the public surface used to price her steps. This is a calculation. The actual colonies above grew separately.

| Surface | Window | First deposit | Next deposit |
| --- | ---: | ---: | ---: |
| River north | 1800001391 | 634.27 | 654.03 |
| River south | 1800001446 | 639.73 | 658.93 |
| Folsom South Canal | 1800001502 | 640.50 | 659.70 |
| US 50 | 1800001611 | 640.50 | 659.70 |

These windows have zero of 24 cells above the green threshold. The public river line approaches the peach trails from different sides. The game cools bare ground within a modeled 80 map meters of the American River centerline. A faster first trip on River north puts the next Direct delivery just before reopening. No temperature or ant travel measurements were made at Hazel Avenue.

Landsat 8 data courtesy of the U.S. Geological Survey. See the [June 25, 2021 scene and CC0 Bureau of Reclamation hydrography](earth.md) and the [2019 National Bridge Inventory checks](hazel.md). The crop, ants, nests, weather and trails are fictional. The imagery has roughly 30 m source pixels. Its compressed yard cannot locate an ant trail or a shady plant on the ground.

Dry air and encounters matter to [red harvester foraging](harvester.md). Seed gathering on food deliveries, inherited daily shifts, setup costs and yields are game rules. The shelf borrows an example from [Florida harvesters using germinated seeds](https://doi.org/10.1371/journal.pone.0166907). See the [biology review](biology-review.md) for the limits of that analogy. These deterministic plays test decisions in the model. They cannot show whether a person enjoys them or returns.

## Replay

```sh
node tests/park-grain-run.js /tmp/park-grain
node --test tests/park-grain.test.js tests/answer-help.test.js
npm run build
python3 tests/park-grain.py /tmp/park-grain --dispatch --screenshots /tmp/park-grain-shots
```

Omit `--dispatch` to begin at pickup. The browser uses Orders before revealing advanced tools, checks both routes, follows the selected mark through the Atlas, verifies paid and unavailable shelves and checks the contested last portion. The headless driver also compares both banks, the canal and four timings for the call.
