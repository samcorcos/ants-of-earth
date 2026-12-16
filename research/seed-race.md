# Two nests arrive at one seed

At Lake Natoma, Cove and Granite can forage for the same west seed. Ford and Heron can compete for the east seed at the Sunrise crossing. These are [mapped public approaches](frontier-landmarks.md) with simulated ground conditions. A losing worker walks back empty. A worker can also pick up first and lose the load in the river, leaving both nests empty.

A resident can compare her present leg with another nest's visible approach to the same seed. The field shows time to arrival in simulated seconds. Only a current, unblocked approach counts. If a worker is still aiming for a bend, a turn by itself reveals no destination. The cue omits a cache that regrows after the first arrival, a loose ration and a loaded or waiting worker. It compares actual legs across all public fields, without looking up another player's queued turns, worker experience, report or standing orders. A tie says that priority rotates. Steering or a recall can still change the race.

## Reproduce the public contest

Run `node --test tests/frontier-seed-race.test.js` and `node tests/landmark-race.js`. The second uses two HTTP clients in a new temporary loopback world for each row and approach. World seed 42, two trail charters and six nursery orders each. Each founder spends 8 stock at time zero. The upper player either targets the seed immediately or moves to the marked ledge or point and selects the seed on arrival. The lower player always goes directly to the same seed. Both see the racing legs after the upper turn, or as soon as the lower player commits on a straight run.

At 18 s after departure each player with a successful delivery teaches it. At the later of 120 s or 95 s after departure, a player with a qualifying taught delivery can spend 8 stock and two guards to rear a daughter. Each table entry gives the absolute upper and lower pickup times, followed by the player who actually paid. The clients use a controlled clock and the normal HTTP endpoints. A rival cannot read a taught route or brood.

| Upper and lower | Upper departure | Lower delay | Straight | Marked turn |
| --- | ---: | ---: | --- | --- |
| Cove and Granite | 0 | 1 | 6 vs 5, Granite | 5 vs 5, Cove |
| Cove and Granite | 45 | 1 | 49 vs 50, Cove | 50 vs 50, Granite |
| Ford and Heron | 60 | 2 | 64 vs 66, neither | 66 vs 66, Ford |
| Ford and Heron | 120 | 2 | 124 vs 126, Ford | 126 vs 126, Heron |
| Ford and Heron | 60 | 3 | 64 vs 67, neither | 66 vs 67, Ford |
| Ford and Heron | 120 | 3 | 124 vs 127, Ford | 126 vs 127, Ford |

Soft mud slows Cove on the direct trip, then hardens. At Ford the shortcut saves time until the returning load meets high water. With a two-second delay the tied pickup changes hands as priority rotates. The three-second control shows how either Ford approach can win in low water. No approach dominates this small comparison.

## Acting after the other worker appears

Repeat row one with a straight order. At 1 s both clients see Granite ahead. At 4 s Cove still sees two seconds to the seed and Granite one. At that point try the following branches. Granite teaches at 18 s as before. Cove teaches its own successful seed head delivery at 38 s in every branch.

| Cove decision at 4 s | First return from Seed head | Cove's taught deliveries by 120 s | Granite's taught deliveries |
| --- | ---: | ---: | ---: |
| Home, then Seed head from the gate | 5 stock | 1 | 2 |
| Finish the miss, then Seed head from the gate | 5 stock | 1 | 2 |
| Steer directly to Seed head now | 5 stock | 0 | 2 |

A mid-trip turn saves the actual bend at approximately (139.55, 141.12) in the soft margin. Teaching carries that bend forward. The two starts from the gate save only the food endpoint. All three earn the same manual delivery. Only the first two earn a daughter at this checkpoint. The third might qualify later. This explains why the racing cue distinguishes **Home** from **Recall** and warns that teaching a successful detour keeps its turns.

These are synthetic clock comparisons. They establish a reachable decision, including adverse branches. They do not establish whether people notice the cue in time under ordinary network and rendering delays, whether a player would figure out the tactical response or whether it improves retention.
