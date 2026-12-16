# A decision before the bend

The [crowded field trial](frontier-crowded.md) found that even a sub-second round trip could put a direction on the wrong side of a pickup. A direction sent late must still lose. A worker can now carry **one instruction for the next bend** on an ordinary regional field.

Walk her to a point on the ground. While she walks, choose **Then fallen fruit** or **Then seed** at Heron. The actual main food depends on the field. The blue dashed line shows the next leg privately. The ordinary food buttons still turn her immediately, and Home still recalls her along the way back. Either change clears the pending instruction. She occupies a guard slot until she returns. Reaching the turn starts the next segment at its actual time, with the usual terrain checks. A rival can take the food first. A successful delivery can become a taught trail.

The optional order identifies the current waypoint and its server arrival second. The server accepts only a live, manually directed, unblocked turn in the player's own field. It checks the current leg and remaining path budget, then looks up the selected crop itself. A stale order has no effect and cannot reserve food, shorten the current leg, skip a collision or alter tie priority. The existing movement queue survives restart. An observer sees where the worker is headed on the present leg. The field gives a rival bend countdown from that public information. The rival's later destination is private until the turn.

## Timing challenge

Run `node --test tests/server-next-turn.test.js` and `node tests/load-next-turn.js` on Node 24. These are synthetic local players using seed 42. Both earn their colonies. Heron walks from the lower bank to (594, 378) at second 0. Ford starts for (594, 32) at second 2 or 3. The server clock jumps over setup and between decisions. The instrumented click adds a real outbound wait, samples the server's elapsed time on the listener and adds a real inbound wait after the reply. The printed milliseconds depend on the host. A run that misses the intended service second reports a failed comparison.

| Ford start | Heron order | Wait each way | Click ms | Server ms | Reply delay ms | Heron / Ford stock earned |
|---:|---|---:|---:|---:|---:|---|
| 3 | Immediate fruit | 0 | 6,950 | 6,962 | 32 | 3 / 0 |
| 3 | Immediate fruit | 80 | 6,950 | 7,033 | 195 | 0 / 3 |
| 3 | Fruit after turn | 80 | 4,950 | 5,044 | 197 | 3 / 0 |
| 2 | Fruit after turn | 80 | 4,950 | 5,042 | 196 | 0 / 3 |
| 2 | Seed after turn | 80 | 4,950 | 5,039 | 205 | 1 / 3 |
| 3 | Expired turn | 80 | 5,950 | 6,038 | 206 | Refused, key retained |

When Heron's turn is two seconds away, the public Ford bend clock shows **4s** in the first race or **3s** in the second. The later Ford start leaves Heron time to win fruit. Earlier departure reverses that bet. The fast approach can also be a feint. Redirecting Ford to seed at second 5 beats a Heron seed order and concedes the fruit. Waiting until 7 to cut across hits a stump. At high water, choosing the same seed after two different bends can yield a delivery over the gold ledge or a lost load in the channel.

The HTTP run restarts the listener on its SQLite world before the queued turn. Retrying the same receipt must show the identical worker and queue. The headless test compares the world after queued and punctual play, excluding only the activity timestamp and brief idle marker of the manual stop. This exercise measures a particular handoff, and it cannot compensate for every missed direction in a crowded region.

After `node build.js`, run `python3 tests/frontier-next-turn.py queue,late,fast,seed,expired /tmp/next-turn` to exercise the acting player's real controls across a server restart. The rival enters ordinary HTTP orders from a second browser context. The shared clock steps through the measured receipt seconds. Browser rendering time is outside the timing trial.

## Cutting the corner

An earlier click can also skip the last part of a bend. At Heron, against the faster Ford start, a manual fruit turn at second 5 beats either waiting plan. It takes the fruit for 3 stock and teaches a different trail once the carrier gets home. Try the same cut on another field and it can run into an obstacle. Committing early is reversible while still outbound. Losing the gate discards the whole assignment. The capture test restarts with an instruction on file at 100 and loses the gate at 102, before the turn at 104.

Run `node tests/load-turn-grounds.js`. On each side of the ordinary patches in seed 42, use every open upper and lower gate pair in a fresh shared world. Each lower player starts at 0, each upper rival at 2 or 3. Each approaches the central crop by way of a fixed bend. Upper players turn on arrival. Lower players either match that timing, name the food one second before the bend, aim at it one second late or cut toward it one second early. This models discrete server times. The same harvest and tie rules apply. The table counts stock earned by lower workers through 36.

| Side | Rival start | Pairs | On arrival or named ahead | One second late | Cut early |
|---|---:|---:|---:|---:|---:|
| Left | 2 | 17 | 64 | 0 | 64 |
| Left | 3 | 17 | 64 | 64 | 64 |
| Right | 2 | 31 | 96 | 8 | 94 |
| Right | 3 | 31 | 113 | 96 | 94 |

Naming the next pickup and turning exactly on arrival produced matching worlds across all four schedules after excluding only the lower workers' two activity markers. Among 96 paired races, 46 lost stock when the click arrived a second late. Against the early cut the queue did better in eight, worse in five, and otherwise tied. These are repeated locations with fixed approaches on a single seed. They do not predict win rates.
