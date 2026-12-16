# A turn inside the marker

A tap close to the gold mark at Ford or Cove normally snaps to the center. The same alignment also masked several distinct return paths. Choose **Fine turn** or press **F** while the worker is at home. Move one field unit at a time with the arrows, or tap inside the circle in the enlarged detail. **Enter** or **Walk to turn** sends that one walk. **Esc** cancels the preview. The next order, pickup, return, teaching and guard cost work as usual. Only a successful, paid trip changes what can be taught.

The detail enlarges the current field itself. The [Sunrise bend](shared-sunrise.md) and [Lake Natoma point](frontier-natoma.md) use existing public hydrography. Gates, food, ledge, water levels, mud, worker speed, round-trip clock and the 23-unit click radius are synthetic. The radius is a picking convenience. It provides no shelter. A turn near the gold mark can still lose food. Water is tested by the same loaded-leg intersection as on the server. Mud uses the mapped polygon and the simulated conditions when each leg begins.

The estimate assumes the current worker can leave, continues at the turn without pausing and gets the seed. It changes for a cache that will still be empty, a spill, a different worker, a turn over the edge and a known hostile approach. The preview grants no knowledge of another nest’s plans. If the scout has already walked the turn, an estimate for waiting on a visible renewal rechecks the crossing after that pause. Another worker may still take the seed.

## Reproduce the claim

Run `node --test tests/frontier-aim.test.js`. After building, use `python3 tests/frontier-aim.py /tmp/aim` for keyboard, pointer and normal alignment on a loopback server with its clock advanced for the experiment. The test saves paths in the ordinary world database and restarts from the same earned state for both final decisions.

Use seed 42. Found Ford, walk to a turn at 0 and take east seed at 3. Found Heron at 13. Teach the first delivered route, rear mixed daughters at 120 and 210, and send Ford guards to claim Laurel at 210. Lead Ford's second worker out that same second. At 211, Heron claims Ford for arrival at 223. At 213, choose the east seed or call the worker home. Returning at 223 loses because claims resolve before the worker.

| First turn | Final turn | What happened |
| --- | --- | --- |
| Inside (705,111) | Inside | Seed ready at 215. Home at 222. Ford spends all five guards, keeps its brood and stores the sixth stock from this gate. |
| Inside | Center (712,107) | Loaded return due at 223. The four remaining guards cannot hold. |
| Inside | (711,111) | The flood takes the load. The worker makes it back empty in time to defend. |
| Center | Inside | The seed now renews at 216. Reaching it at 215 sends the worker home empty. Pausing one second at the turn gets the seed but ties the claim. |

Delay Heron’s order to 212 in the last case. The ordinary center now brings food back before the claim. The shorter turn with no pause still arrives at an empty cache. At Cove the same waypoint (173,138) takes 22, 12 or 21 seconds round trip with departures at 9, 32 or 57. The last departure crosses a weather change. None of these comparisons establishes player preference, survival at scale or a real-world travel measurement.

## When an earlier lesson changes Harvest

Worker 2 at Ford can take a blue spare while fallen fruit regrows. The Atlas and the worker’s standing order show the cost **before** the player follows Harvest. A known two-leg turn is projected from its stored coordinates. There is no spare estimate if the client lacks either renewal time, the departure is blocked, the line has extra stops, or the seed is covered by a dropped ration. The clock predicts only the next local check, never which crop a rival will choose.

Use the first two orders above and teach that line at 13. Rear at 120. Go to (594,32) at 128, take fallen fruit at 133 and teach at 152. Switch to Harvest, with the worker still following just her taught route. Activate **Follow colony policy** at 183. Heron goes to (594,378) at 197 and commits to fruit at 203. Try rearing at 210. At 227 Heron teaches only a route that actually paid. Rear at 280 and, if possible, at 355.

| First east-seed turn | Follow Harvest | What Ford sees before committing | Ford and Heron gate stock earned at 227 | Worker 4 at 360 |
| --- | --- | --- | --- | --- |
| (705,111) | 183 | 12s, back for the fruit check at 195 | 11 and 0 | Fallen fruit |
| (705,111) | 184 | 12s, misses the check | 7 and 4 | Same inside turn |
| (712,107) | 183 | 13s, misses the check | 7 and 4 | Center |
| (711,111) | 183 | High water would take this load | 5 and 4 | Rearing already failed at 210 |

Run `node --test tests/frontier-spare.test.js`. The browser test also returns to the same database after the first lesson and follows the inside spare from the Atlas. A full pantry can block that trip. Spending 8 stock and two guards on a daughter may let a successor leave, and someone else can still take the cache.

## Check every available point

`node tests/frontier-turn-scan.js` enumerates all 1,653 integer turns within the normal marker radius at each departure. Both profiles use fresh legal landings on seed 42. For each trial the driver forks that untouched world, pays for both walks, checks actual pickup, follows every loaded leg on the real server and checks arrival or flood loss. The other profile stays home. The test covers the first worker on these seven departures, with no hostile order, wait or spilled ration. Run with `--sample` for a quick subset.

- At Ford at 0 or 114, 488 turns took 12s, 389 took 13s, 706 took 14s and 70 took 15s.
- At 57 or 60, 12 turns took 12s, 79 took 13s, 340 took 14s and 1,222 lost the seed. All 11,571 pickup and outcome predictions across both sites matched the measured legs.
- At Cove at 9, times ranged from 12–22s. At 32 they ranged from 11–14s. At 57 they ranged from 12–21s.
