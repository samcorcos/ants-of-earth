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

## The lid

Look east of the jam for a tin lid when the chair scrapes. Once the diner leans in, two jam workers moving together within the dashed ring can give the trail away. Approaches and loaded returns both count. A mask only clears floor scent. A lid blocks new pickups until 115s and spoils this chance at a safe breakfast. Carriers keep any jam already picked up. The dish reopens with exactly the remaining amount. A floor wipe takes priority if both happen in one second and destroys the remaining jam instead.

**Single file** in Habitat Orders spaces automatic trips until this inspection ends. One worker can head out as the last clears the rim carrying jam. It leaves trips in progress alone, so a late order can fail. Change edges as well if the floor is dangerous. **Hide at breakfast** holds ordinary automatic jam departures from 47s to 115s, including generalists balancing stores. A hand order can still risk a run. Other traffic across the tiles can still draw a wipe.

In the model the rim extends 68 map units from the jam. A person can see the crowd only after actual passes drew a visit. Workers in tunnels, idle workers and rivals do not count. The diner’s timing, field of view and decision to cover the jar are invented. Single file represents a player dispatch rule.

### Return during a real expansion

Run these commands after building. The third breakfast starts from the same seed 42 growth, room plans and reserve orders as Willow Creek. At campaign second 2,021, visit Pantry Lane instead of preparing an expedition. All three workers are generalists. The chair scrapes at local age 347, second 47 of the cycle.

```sh
node tests/review-creek.js --breakfast /tmp/first.json
node tests/jam-rim-run.js --earned /tmp/first.json --save /tmp/kitchen.json
python3 tests/jam-rim.py --earned /tmp/kitchen.json --screenshots /tmp/pantry
```

| Choice at the chair | Jam loads | Sugar at 115s | Outcome |
| --- | ---: | ---: | --- |
| Keep balancing or mask after exposure | 5 | 24 | Lid at 71s with 31 left |
| Hide | 5 | 24 | Safe, 77% exposure |
| Shift south, then north at 78s | 7 | 34 | Safe, three toast |
| Single file alone | 5 | 22 | Wiped at 89s |
| Single file and shift twice | 6 | 30 | Safe, three toast |

During development, Hide paused only workers focused on jam early enough. On this run the generalists still drew a lid at 71s. Applying the same departure rule to balancing workers kept the dish open.

### Challenge the extra work

`node tests/jam-rim-run.js` stages two, four and eight carriers on tiles at six seconds. On the four-worker board before the lid, repeated masking cost 24 sugar and preserved a 24-load harvest. Now a rush draws the lid at 65s with 20 left. It still banks 47 sugar by 115s. A player who already secured a safe breakfast may prefer that to spacing and switching twice, which leaves 43 sugar and six protein instead of three. With eight workers, spacing and switching finishes with 77 sugar, ahead of both the rush at 74 and Hide at 65. With two, switching alone earns 35 against 28 with spacing.

`python3 tests/jam-rim.py --choice shift` plays the four-carrier choice from a controlled pre-change save. Omit `--choice` to include a reload with the lid on and a separate Hide attempt. These are automated comparisons. They leave open whether players notice the lid or find the extra decision worth repeating.
