# A diner notices the jam trail

Pantry Lane keeps the fast opening. Discover the jam east of the nest and bring back three loads before inspection, or carry one home during breakfast. Keep the jam intact through 115 seconds. Each safe jam delivery earns its normal sugar plus one. Calling off carriers early still works.

To keep hauling, open the Atlas with **B** while visiting Pantry Lane and choose **Tiles trail**, **North trail** or **South trail** under Habitat Orders. Choosing one replaces the standing jam path. The same trails can be drawn by hand. On seed 42 the estimated pantry circuits take 18, 26 and 28 seconds respectively. The short route pays quickly. Ten worker-seconds on bright tiles during breakfast trigger a wipe, even if the route is otherwise quiet.

## Read the room

A cup shadow slides in from the side where someone is about to check the floor. A dashed outline and countdown mark the approaching check. The red edge counts toward the same exposure meter as the bright tiles. Reroute before the shadow arrives. Two crumbs land on the opposite edge when the diner leans in. Returning jam carriers can pick one up apiece. Each extra sugar is credited when a worker delivers, so a worker lost on the way home costs both rewards.

The choice follows the ants. Each simulated second, the game samples moving workers within the middle 140 units of the counter and its two edges. A worker has a four-second cooldown between sightings. Sightings expire after 42 seconds. An unused plan, stationary worker or hidden opponent cannot draw a visit. The diner needs three or four sightings on an edge. A busy central line can also attract the first visit from the household’s usual side. The first clue can appear from 47 seconds onward. Extra exposure starts no earlier than breakfast at 65 seconds. The seed and breakfast number vary the preferred side, sensitivity and 10–14 second warning time, extended if breakfast has yet to start.

Once the diner watches an edge, traffic on the opposite side can attract another check. The previous edge remains dangerous until the countdown expires. A quiet kitchen generates neither extra checks nor free toast. A wipe removes the jam and ends the opportunity. A new cycle starts at 150 seconds. These routines are invented gameplay, including treating a crumb as an extra reward on a jam load. They make no claim about human behavior or ant carrying capacity.

## Comparison

With seed 42, walk east to find jam, set a northern trail at six seconds and assign two carriers. Use the same save for three choices.

| Decision | Jam loads | Extra crumbs deposited | Exposure at 115s | Result |
| --- | ---: | ---: | ---: | --- |
| Stay north | 5 | 0 | 100% | Wiped at 83s |
| Shift south on the first warning at 47s | 7 | 2 | 100% | Wiped at 110s |
| Shift south at 47s and north at 81s | 8 | 4 | 44% | Jam survives |

This comparison uses a controlled colony and fixed timing. It demonstrates how a single successful reroute can attract the next check. Other colonies may benefit from fewer workers, shorter shifts or drawing their own wider detours. The timings measure game behavior, not how easily a new player anticipates the switch.

Run `node --test tests/kitchen.test.js tests/ecology.test.js` for worker behavior, save recovery, approach direction, lost rewards and opening regression tests. After building, `python tests/kitchen.py --screenshots /tmp/pantry` loads an isolated campaign at the first warning and uses the Atlas controls for both shifts.
