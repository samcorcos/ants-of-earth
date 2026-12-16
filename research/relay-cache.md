# Where should they put the fruit?

Open Orders on a taught fruit trail. With two available workers, expand **Fruit relay**. A picker brings loads to a two-place cache. A porter carries each one down to the pantry. Only that last step pays the colony. Check which jobs they would leave. **Stop** lets the last loads go through. A picker with a load for the cache still owes that leg. Once she sets it down she can start other work while the porter finishes.

Mark a bend in the trail before committing. **Auto cache** tries to balance their work. **Turn 1** puts the cache on your first reachable mark. Pick and haul estimates cover repeated round trips, including the porter's time underground. Travel to start the job and waits for fruit or space are extra. Moving the trail later [doesn't move their cache](relay-silk.md). Use **Watch picker** and **Watch porter** to see where the delay is.

## Same fruit, twenty seconds later

Run `node tests/relay-choice.js --save /tmp/plum.json` for an Oak Hollow opening you can import just before the second comparison. See [the opening commands](../tests/relay-yard.js). Seed 42, 30 ticks per second. In each fork mark (1720, 1069) on Plum #18, play 125 seconds and reload after 55. Auto estimated 15s for each job. The marked cache cut the picker's trip to 4s and stretched the porter's to 26s. Neither worker gets a speed bonus.

| Start in seconds | Orders | All pantry deliveries | Porter pickups | Sugar at end |
| --- | --- | ---: | ---: | ---: |
| 820 | Keep existing work | 6 | 0 | 24 |
| 820 | Focus | 8 | 0 | 32 |
| 820 | Auto cache | 7 | 4 | 27 |
| 820 | Turn 1 | 7 | 0 | 24 |
| 840 | Keep existing work | 6 | 0 | 23 |
| 840 | Focus | 6 | 0 | 28 |
| 840 | Auto cache | 5 | 2 | 22 |
| 840 | Turn 1 | 7 | 3 | 28 |

At 820, eight portions remained. With Worker 04 picking and 03 hauling, the marked cache lost a load before a handoff. At 840 there were six portions and Worker 06 was the picker. On the marked route she picked at +2.3, +5.4 and +11.3s. Red got one portion at the fruit, down from three with Auto. The cache held fruit for 57s, including 25s with both places full. Focus also finished with 28 sugar. These are two forks of one history. They challenge a rule of always using a balanced cache and leave a serious question about the strength of Focus.

## Stand on the approach or keep working?

Run `node tests/relay-defense.js` from the earlier fork. Mark (1786, 1054). The preview warns **Red near cache**. Reload at +4s. In the two interventions, send the player's worker to the given point at the start and release to Auto at +7s. Read the result after 63s.

| Intervention | Red took a cached load at | Porter's pantry deliveries | Final sugar |
| --- | --- | --- | ---: |
| Leave the pair alone | +5.80s | None | 25 |
| Walk to fruit side (1858, 1020) | +5.80 and +25.20s | +27.63s | 29 |
| Walk to approach (1752, 1088) | +57.60s | +27.63 and +55.27s | 31 |

All three relays ended early. A third worker delayed a loss on one approach. She could have done other work in those seconds.

## Who saw it?

Run `node tests/relay-witness.js` from 860s. Red took a load at +33.20s. With a scout 317 units away the colony reported the loss at +33.23s. Giving 02 a Nurse assignment at +22s left the nearest worker 425 units away. The last seen count stayed up through a reload. Only when the porter checked at +33.97s did the count change. A missing load gives no pantry credit. The v9 save [fixture generator](../tests/relay-save.js) preserves an earlier, still-stocked cache for migration coverage.

These comparisons use ordinary commands and simulation snapshots. They measure changes in one seed. Whether a new player notices the trade, tries a different approach or enjoys watching the pair still needs play with people.
