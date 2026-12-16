# Lake Natoma on two boards

Choose **Lake Natoma** in the private yard and compare the shortcut to the eastern point in the Ground atlas. In the public Folsom Lake district, select **Cove**, then **Forage as a worker**. Find the same shoreline in the northwest of the field. Click the gold point or choose **Walk to gold point**. Wait for the worker to reach it, then choose **Take west seed**. Teach this trail after the load reaches home.

## One public feature

The mapped point lies on Lake Natoma, downstream from Folsom Lake. The district label groups those neighboring places. The shore comes from the US Bureau of Reclamation American River study, NHD waterbody polygon, CC0. See the [pinned source, license and checksums](earth.md) and [solo projection](natoma.md). Both modes use vertices 420–434 of the embedded lake path. The public field keeps north up and scales solo coordinates uniformly around the point using `X = 170 + 0.4(x − 1600)` and `Y = 113 + 0.4(y − 775)`. The solo pass at (1650, 805) becomes (190, 125).

The food, gates, terrain underfoot and timing are fictional. Workers cross soft mud at 42% of normal empty speed and 12% carrying a load. The field clips each segment against every crossed shore edge and sums the time over dry and muddy pieces. A worker visibly slows inside the margin. The private yard models a single muddy drawdown. In the shared field the ground firms for the last 30 seconds of Dry and becomes soft again in Wet. Each leg keeps its starting conditions.

No private save, identity, order, learned path, home location or camera state selects the shared terrain. The same public site is available independently to any qualified player. The delivery forecast assumes an available source, no competition and an immediate turn. Markers and the field key do not grant a delivery or replace a player's path without an order.

## How the clock changes the better move

Run `node --test tests/place-lake.test.js tests/server-natoma.test.js`. The first compares the source vertices, solo trips and a dry counterfactual. The second uses server orders, server seconds and synthetic profiles in seed 42. The two clocks are independent.

* **Soft at 9.** Cove sees Shale's raid due in seven seconds. On the straight path the seed is picked up at 15 but the return is due at 29. Steering around the point instead gets it home at 21. Granite launches a claim at 15. When it arrives at 27, the straight path leaves only four guards, and Cove falls. The turn leaves five and Cove holds with none to spare. A two-second pause at the turn still works. A six-second pause loses because a claim resolves before a worker reaching home that same second.
* **Firm at 45.** In a quiet replay, Cove teaches the point route after returning at 21. At 45 a direct trip takes ten seconds versus twelve around the point. Ridge departs at 47. The taught route ties at 50 and Ridge wins this pickup under rotating priority. Taking control at 45 and steering straight gets there at 49. Across both trips the worker earnings change from 1–1 to 2–0. The rival's later departure is hidden at the decision. Soil and trip costs are visible.
* **Compatibility.** The pre-change v6 fixture is a real return from the same seed. Its worker left the west cache at 13, is halfway at 16 and remains due at 19. Existing legs retain their times and the saved destination. Subsequent legs use the current surface. No new fields are persisted. The test compares minute-long chunked and uninterrupted replays.

The cost difference is specific to departures and origins. Ridge's near gate lies below the point and its direct approach misses the mud. One tied pickup does not guarantee the same winner at other times. A public gate post can change workers between generations. This does not establish lifetime continuity for one biological individual or demonstrate human recognition of the landmark.
