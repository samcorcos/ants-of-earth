# Does a player have to be present for prey to breed?

The regional simulation used to skip the insect life cycle along with the absent player's hunting orders. Beyond 75 minutes this gave a Red-only yard three insects immediately at fertile sites, even where a disputed yard could get only one or two. No later dispersal applied to that group. The same ground now uses the same local age and fruit requirements. Only a player colony keeps a Hunting policy and harvest reports.

## Matched plots

```sh
node --test tests/red-prey.test.js tests/hunt.test.js tests/prey.test.js
```

The controls use Oak ground seed 42. Start at the stated local age with the single-worker prey exhausted and all original fruit intact. The pulse selects the physical site. After arrival, try leaving two loads or just one on the nearest ripe fruit. Count insects, excluding anything in a worker's jaws. Isolate dispersal from a new arrival at the same second.

| Age in seconds | Prey and nearest ripe fruit | At arrival | After 210s with two loads | After 210s with one load |
| --- | --- | ---: | ---: | ---: |
| 4200 | Cricket #5 near Plum #18 | 3 | 3 | 3 |
| 4800 | Moth #15 near Peach #11 | 1 | 3 | 1 |
| 5400 | Cricket #5 near Plum #18 | 1 | 3 | 1 |
| 6000 | Moth #15 near Peach #11 | 2 | 4 | 2 |
| 6600 | Cricket #5 near Plum #18 | 2 | 4 | 2 |

The earlier 4200s pulse retains its original rule. Each older group disperses at 1200 seconds if nobody is on the route. The old Red-only simulation retained all three indefinitely in this control. The new values match the disputed plot, including losses from a stripped host.

## A scout and a fresh settlement

One controlled Red scout takes a search leg toward (2270, 375). Her nestmate stays behind. At 4806.2s the scout sees the moth and remembers one insect. The gate still has no report. She checks an older empty patch on her own, returns to the moth, collects the lone insect at about 4818.5s and shares the empty count at 4828.2s. Only her deposit at about 4834.2s adds protein. The original forecast passes without a hatch.

An unsuccessful raid and a mid-cycle save preserve the host and deadline. In version 7 a successful raid removed that simulation and refilled every ordinary patch. Version 8 retires the colony while the site keeps its crop. In the 4800s control both a replacement Red settlement and a newly landed daughter start at local age zero. The same moth can breed in 210 seconds for an immediate replacement or 175 seconds after the 35-second flight.

## An earned raid and a choice about founding

Replay `tests/vacant-ground-save.js` on the v7 source at `cc192db` as described in [the save notes](../tests/fixtures/saves/README.md). The run continues Oak Hollow from a Chromium summer. At 1800.33 seconds Workers 1, 3 and 4 reduce Rose Garden's defenses. At 1847.50 seconds, with 17 sugar, Workers 9, 6 and 1 set out. The v7 save is on this second departure. Red withdraws at 1869.53 seconds. There are 12 sugar at home. Sending a queen immediately costs ten. The flight takes 35 seconds.

The table compares that same minute, including the flight. No fruit or prey pulse was due there. The new queen has spent just under three seconds on the ground by the end.

| Wild source | At Red withdrawal | v7 at 1907.50s | v8 at 1907.50s |
| --- | ---: | ---: | ---: |
| Cricket #5 | 7 | 13 | 7 |
| Peach #7 | 0 | 12 | 0 |
| Moth #8 | 0 | 5 | 0 |
| Plum #14 | 3 | 15 | 3 |

The reset added 24 sugar loads and 11 protein portions at these four sites. The daughter still receives the Garden's opening peach cap and managed aphids. Red knows two familiar landmarks when settling on old ground. Its first choices on a depleted pair and a full pair match until a worker inspects them.

Atlas warns of earlier harvesting without revealing remaining quantities. Following the queen lets a player scout. Holding back sugar helps a later shipment but can lose the site to an approaching queen. The replay proves the difference in available food. It does not test which decision a new player will enjoy or whether waiting is profitable across seeds.

### Boundaries

- The site keeps ordinary matching sources, including empty ones. Colonies do not pass on storage, loads in transit, private reports, standing orders, danger or trails. The old ledger still records a fall. A dish, tended aphids, a dropped hopper and relocated terrain have their own habitat rules.
- Remaining fruit, lost hosts, arrivals, dispersal and hatching use the ordinary surface rules during simulated vacancy. A paused or closed solo campaign earns no wall-clock growth. The surface clock uses completed seconds. A fresh colony can restart the current fraction of a second. Its brood and workers use local age.
- A replacement in the same campaign tick consumes the vacant record once. A save one tick before hatching gives the same population after the tick. Losing either the last breeder or the second host load prevents that hatch. Peak drought removes exposed fruit, and a new fall can follow the peak even while the site stays open.
- Older empty sites lack a prior food record. Their next settlement uses the original starting board. A living pre-v8 colony retains its current food and age.

Run `node --test tests/vacant-ground.test.js tests/vacant-preview.test.js tests/red-prey.test.js`. The minute comparison runs through the live campaign loop. The event-boundary controls isolate selected clocks and sites.
