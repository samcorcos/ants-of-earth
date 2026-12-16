# A familiar turn after losing Ford

A colony can lose its working trail to a takeover. The former owner's **Private record** now remembers the last successful guided path from one lost gate. Before the owner wins it back, that record names the worker at the post, the gate's total deliveries and stored stock, the destination and the number of turns. The new occupant gets none of that information.

After recapture, use **Revisit Ford** to open the new occupation. The old turns appear in purple. Hide them, compare the ground or click a dot to send the current worker to that one point. She must walk every leg again on today's surface. Food, positions, guards, the taught order, the previous family and progress toward a new daughter all follow ordinary rules. The recovered drawing is a guide. A different successful route leaves it available for comparison.

## Repeat the fork

Run `node --test tests/frontier-memory.test.js`. For a real client pass, build the game and run `python3 tests/frontier-memory.py /tmp/ants-old-turn`. The optional screenshot directory is local. The two sessions use normal orders, a disposable database and a controlled server clock.

1. In seed 42 choose Ford with the trail charter. Walk to (712, 76) at 0, then the east seed at (712, 205) at 3. The first point is 31 units north of the existing gold marker, beyond its snap radius. Teach the successful load at 14. The second profile founds Heron at 14.
2. Rear a mixed daughter at 120. At 211 send claims from Ford to Laurel and Willow bend. Have Heron claim Ford as the two parties depart. At 223 Ford falls with Worker 2 at the post. The gate had delivered five loads for five stock.
3. Stop the server. At 255 on a cold start send two claims back to Ford from Laurel. When Ford returns at 266 its former workers and orders are gone. Revisit from the record and try teaching before a delivery. The old order cannot run and the new worker has earned no route.
4. At 270 the channel is low. Compare walking the old turn and going directly. Teach each path immediately when that worker returns. Both ordinary policies leave again at 315 in high water.

| Choice at 270 | First load home | First taught trip | Rebuild family at 387 |
| --- | ---: | --- | --- |
| Walk straight | 280 | Flood takes the load by 325 | No proof of an automatic delivery or trade |
| Rewalk the old turn | 284 | A second stock arrives at 329 | Mixed daughter costs 8 stock and 2 guards |

Both gates have 80 stock and 12 guards at 387. Both have matured. The latter payment leaves 72 stock and 10 guards. The player who wanted a single load could have taken the faster first trip. Earning the second delivery before the pantry fills changes the later option.

## Limits and compatibility

This is one public field over several minutes. Sunrise's bank geometry is tied to the [mapped river crossing](shared-sunrise.md), while gate positions, inundation and the ledge are game rules. The solo yard stays separate. No personal map or private yard path is read or sent.

The newest saved path sits in an optional, versioned field of the losing owner's loss or defeat event. It contains the gate and at most 13 outward points from a completed manual delivery. Exact positions include fractional mid-leg turns. A click issues one integer field coordinate using the ordinary movement command. The most recent attempted leg, automatically chosen spare and old worker's pending orders are excluded. A full pantry can leave the new worker without a paid automatic delivery.

Prior v7 histories remain valid and receive no invented drawings. Earlier saves keep the established migration path. The server checks bounds, source, ownership, occupation and event time before sending the record. It omits the coordinates while the site is lost. A changed gate or endpoint suppresses the guide. A separate last-nest loss test takes Ford on the same tick as a loaded return and checks that the unfinished trip cannot overwrite the old turn. These controls establish a reproducible handoff between occupations. Whether a person can find and use the old path without coaching remains open.
