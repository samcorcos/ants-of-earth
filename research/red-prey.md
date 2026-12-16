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

An unsuccessful raid and a mid-cycle save preserve the host and deadline. A successful raid removes that simulation. Both a replacement Red settlement and a newly landed daughter retain the layout and start with local age zero. Ecological history across replacement settlements remains a limitation. The matched controls cannot establish a general balance advantage or a player's enjoyment.
