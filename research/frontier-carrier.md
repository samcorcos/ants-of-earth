# One second short at Rose gate

Choose **Lead a worker** from a frontier nest and **Lead a supply run** on the trail screen. The quick detour still works immediately. A live supply run can bring a larger party home before an attack. One worker leaves the garrison with eight stock. Use the lit landmarks, W or S, or the named roads. The departure and the homeward route can differ. Pick the way back before the worker reaches Stores to leave immediately. You can change that choice up to arrival. If no route was chosen, the laden worker waits 20 seconds before abandoning the supplies and running home via Moss.

| Trail | Out to Stores | Loaded return | Exposure |
| --- | ---: | ---: | --- |
| Root | 6 s | 9 s | Exposed four seconds after departure or six seconds after leaving Stores |
| Moss | 8 s | 12 s | Covered in either direction |

A hostile scout present as the worker completes the exposed segment takes the worker and the food. Clearing the scout costs an additional guard and stock. Dropping a load saves time after the current leg and forfeits the eight stock. It cannot move the worker past an interception. Regional expeditions resolve before carrier arrivals on exact ties. The owner sees the worker's leg and load. Rivals can observe guard counts when they have sight.

A full delivery returns the worker and adds up to eight guards, limited by room at the nest. A successful trade sent from the same nest in the preceding 90 seconds can provide a ninth. Both endpoints must still belong to those same occupations. The load is fixed at pickup. Only a successful round trip can teach that sequence. Repeats start at a harvest with 2–6 guards and at least 20 stock, skip a known blocked Root and share the 75-second relief cooldown with the quick route. Stopping repeats preserves the quick lesson. A departing worker counts against recruitment space, including when the local forager is away too.

## Three decisions from one opening

On seed 42, settle Mill pond, Rose gate and Honeydew stand in that order with all 32 resident AI colonies active. Mill pond sends two claims at 60 seconds and a scout at 65. At 71 seconds the defender has two guards. A worker leaving now reaches the exposed marker at 75, one second ahead of the scout. The mobile worker's return route can still change.

| Response at Rose gate | Result against two more claims at 90 |
| --- | --- |
| Existing quick Root lesson | Seven defenders before the wave. Lost. |
| Paid Moss out and back | Home at 91. Lost with the worker away. |
| Paid Root out and back | Intercepted at 83. Lost the guard and the cargo. |
| Paid Root out, Moss home | Home at 89 with ten defenders. Held with zero. |
| Same route, departure at 72 | The scout wins the first tie at 76. Lost. |

Advancing the second wave one second defeats even the timely carrier. The zero-guard hold buys a window. In an unattended continuation a resident AI took the site by 165 seconds.

**The next decision comes from teaching.** Replay the same Root–Moss return. Teach it at 89 and switch to Harvest at 120. Honeydew stand sends a single claim at 123, arriving at 135. Five guards remain. The automation waits for the scout to leave, then spends eight stock and sends a worker at 165. The worker travels home from 171 to 183.

| Mill pond's next move | No repeat | Repeat, keep the load | Repeat, drop after seeing the threat |
| --- | --- | --- | --- |
| One claim arriving at 182 | Hold, zero guards | Lose with four guards | Hold, zero guards |
| Two claims arriving at 184 | Lose | Hold, two guards | Lose |

A third case concerns trade. Found Mill pond, Bluff, Rose gate and East bank. Sign a pact between the ports. Mill pond launches a trade at 15 seconds. At 92 it sends the carrier via Root in both directions and a scout toward Rose gate. Two claims from Rose gate and two from East bank arrive at 103 and 108. The trade reaching Bluff at 98 coincides with pickup. Mill pond has ten guards at 107 and holds. A trade sent a second later still pays out but misses the worker, leaving only nine defenders. Mill pond falls.

## Reproduction

- Run `node --test --test-concurrency=1 tests/server-carrier.test.js tests/server-blockade.test.js tests/server-wait.test.js`. The old-format checkpoint at `tests/fixtures/frontier/root-v4.json.gz` is a synthetic world earned through the six sanctuary actions, three landings, teaching Root, two claims and a watch. It contains no sessions or receipts. The migration changes only the regional format version. Older instant trails and pending expeditions continue. The live trip is optional, with its next absolute event preserved across save and restart.
- After building, run `python3 tests/frontier-carrier.py --screenshots /tmp/carrier --repeat`. Three Chromium profiles use their own cookies. The restored checkpoint at 76 compares two laden routes. A second checkpoint after the repeated departure tests dropping a load in time or holding it for two later attacks. The clock advances in steps to test exact decisions. The test does not measure human reaction times.

The carrier adds an observable commitment, two route choices, a timing cost for taking a worker away and a reason to intervene after automation has learned. The quick trail remains useful for immediate relief or when a worker cannot safely leave. This is a small landmark graph with server-timed travel. Timing and the eight-guard payload are game rules. A player still needs to notice and interpret the threat in time. These deterministic cases leave that question open.
