# Two sisters on a fruit trail

Open Orders (O) after a fruit delivery. Expand **Fruit relay** and pick a taught trail. A picker shuttles between the patch and a two-load cache. A porter walks out to the cache and takes one load through the main entrance to the pantry. Watch either sister from Orders. The two dots on the ground show how much food is waiting.

This is a temporary division of labor. The selected worker stays available. Both assistants must be healthy generalists or carriers on Auto without loads, short shifts or group assignments. A relay spends their labor for three game minutes. Other workers still follow Focus or Balance. The picker can work a second source while the rest of the crew concentrates on the first. Stop lets the porter empty the cache. Losing a worker or taking her off Auto can cost everything still waiting there.

## Where it helped

The comparisons below start from colonies grown with ordinary orders, then branch from identical saved simulation state. Each run lasts 180 game seconds. Site numbers match the Orders screen. Loads count only completed fruit deliveries by all workers. Delay sums worker-seconds yielded to traffic. It excludes time waiting for a partner.

| Seed and time | Orders | Fruit loads | Delay | Lowest sugar | Final sugar |
|---|---|---:|---:|---:|---:|
| 42 at 8:50 | Balance | 5 | 0.0 | 6 | 8 |
| 42 at 8:50 | Balance, relay 4 | 10 | 0.0 | 9 | 18 |
| 42 at 8:50 | Focus 4 | 11 | 4.2 | 8 | 20 |
| 42 at 8:50 | Focus 4, relay 4 | 15 | 0.1 | 9 | 28 |
| 12 at 13:00 | Focus 11 | 25 | 0.0 | 5 | 37 |
| 12 at 13:00 | Focus 11, relay 11 | 25 | 0.0 | 5 | 37 |
| 12 at 13:00 | Focus 11, relay 4 | 27 | 0.0 | 6 | 41 |
| 42 at 17:50 | Focus 13 | 36 | 12.9 | 6 | 56 |
| 42 at 17:50 | Focus 13, relay 9 | 35 | 11.5 | 4 | 54 |
| 42 at 17:50 | Focus 13, relay 13 | 35 | 12.1 | 4 | 54 |

At 8:50 all four groups fed two larvae. The busiest route improved when one worker could keep picking without walking underground. At 13:00 the split crew beat both concentrated approaches. At 17:50 a single rich patch supplied ten workers well. Under both relay choices the colony spent more of its reserve before food arrived. Queuing time alone does not predict productivity. Crew availability, path length, the initial wait for a porter and how soon the patch runs out all matter. The later trials use the available 32-sugar target in every branch. The 8:50 colony has five workers and uses ordinary demand. These are small deterministic comparisons, not estimates across all maps.

## What changes hands

The cache follows the current planned route, or a navigable path to the taught fruit. The split compensates for about 5.6 seconds spent in the nest per delivery. The crew keeps that path for the shift. Existing movement, traffic, heat, contacts and web checks still apply. The cache itself does not feed ants or fulfill exports. A picker removes one fruit at the patch. Her handoff moves that load and its observation into the cache. A porter collects it on arrival. Only a real pantry delivery credits her career, informs search and packs a pledge. Recruitment uses local observation times. Trail memories record the picker to the cache and the porter from there. No new ant is created.

An unladen Red forager or scout passing within 40 ground units can take one cached load. She must carry it home herself. This was tested in a controlled encounter with the same worker outside and inside that distance. The earned comparisons had no observed cache theft. The theft rate in ordinary play remains unmeasured. The game abstracts the handoff and timing. It does not assert a particular species uses these thresholds.

## Repeat

- `node tests/satellite-run.js` prints all 16 branches. Add `--save /tmp/relay.json` to keep the playable 8:50 opening.
- `node --test tests/satellite.test.js tests/traffic.test.js tests/tracememory.test.js tests/pledge.test.js tests/recruit.test.js tests/shipment.test.js` covers conservation, theft, stopping, save continuity, source reports and both recorded legs.
- Build, then `python tests/satellite.py --screenshots /tmp/cache` uses Chromium to open Orders, start the Plum 4 relay, reload, wait for two handoffs and stop the relay.
