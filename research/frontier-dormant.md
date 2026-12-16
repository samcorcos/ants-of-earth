# The first shared day without a player

The seed 72 crowd replay puts a whole day of elapsed time on the first
join. In a contended private run with actual SQLite commits and recovery
files that request took 29.234 s wall, 13.585 s process CPU. The browser
automation client's 30-second deadline is within reach of scheduling noise.

Thread CPU samples wrapped the income, field harvest, agent census,
decision and landing stages. Each sample used thirty 120-second advances,
one simulated hour, before the change.

| Interval | Total | Income | Field harvest | Census | AI decisions | Landings |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0–1 h | 488 | 127 | 59 | 12 | 121 | 140 |
| 24–25 h | 829 | 292 | 177 | 52 | 133 | 113 |

Units are ms of thread CPU including instrumentation. For the mature
sample, the synthetic unqualified player from the first join was omitted.
Re-registering produced byte-identical saved JSON. These samples locate
costs. They do not establish an end-to-end speedup.

## What can be skipped

No user can register inside a synchronous advance. If every profile is
computer-controlled, no launch can satisfy the human-contact test. Still
process any existing field normally, including old saves with active
workers. Once a person has registered, even logging out leaves the ordinary
rules active. A taught relief path requires an explicit order, so index the
taught sites on the first harvest of each advance. Keep map order, retry
after all guard changes, and recheck the live path and owner before paying.

For a fixed 192-site day without human profiles, patches or teaching, this
avoids 5,760 contact scans and replaces 5,760 searches for taught roads
with 720. AI turns, worker clocks, weather, combat, notifications and disk
checkpoint timing remain unchanged.

## Replay

Copy the server directory from immediately before this change. Then run

```sh
node tests/load-dormant.js /path/to/prior/server 72 24 1
node --test --test-concurrency=1 tests/server-{dormant,settlement,targets,landing-race,field-distance}.test.js
```

The synthetic replay alternates order each simulated hour and compares
the SHA-256 of full serialized worlds after every 120-second slice.
It registers a founder, compares the initial world and private snapshot,
plays six nursery orders, takes the suggested landing (or an open local site) and checks the
world and private view after another minute. Timers cover advance only.
The driver excludes hashing, HTTP traffic, validation and disk I/O.

On Node 24.22.3 with one pinned core and competing processes, all 720
slices matched. SHA-256 prefixes were `4201b796cb1e9e57` at second 86400,
`5672df0669cd5733` after registration (also identical to the SQLite JSON
from the HTTP run), and `0aa61fafbd2acf3f` after taking 135 and waiting a
minute. The two private views matched as well.

| Advance time | Prior | Changed |
| --- | ---: | ---: |
| Main thread CPU | 5.285 s | 4.055 s |
| Process CPU | 8.511 s | 7.244 s |
| Wall | 48.834 s | 47.313 s |

The first hour of this pair was slower with the change (783 vs 462 ms
thread CPU). Two separate one-hour trials favored the change (569 vs
909 ms, 539 vs 598 ms). Compilation and shifting contention matter.
Throughput and deadline compliance need an independent HTTP test. The
13.585 s HTTP sample and these isolated numbers are different workloads.

## Cold HTTP check

Run `node tests/load-cold-door.js 86400 10815 12` for a private loopback
trial, including actual SQLite checkpoints, commits, automatic backup and
a restart. Each cold request measures time from dispatch to parsed join
response in the same process as the server. The driver imposes no browser
deadline. It runs with a fixed clock at each jump, using synthetic sessions
and a temporary directory. The waiting time for access to the shared test
machine is excluded.

| Prior residents | Elapsed world seconds | Thread CPU | Process CPU | Wall |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 86400 | 10.493 s | 15.560 s | 76.791 s |
| 12 | 10815 | 1.774 s | 3.351 s | 14.161 s |

The empty-world join exceeded 30 seconds, slower than the earlier HTTP
sample. Load averages were 20.19 and 25.31 at the two dispatches. The
earlier trial and this one were separate runs under different contention.
There is no evidence here of meeting a 30-second first-join deadline.

The first registration and home view matched the independent replay. Using
ordinary yard, founding and satellite orders, the twelve founders held
twelve sites with seventeen parties in transit. After 10,815 s they held
nine sites with eight parties traveling. The thirteenth session joined.
All 96 receipts survived the second gap. Reopening the automatic backup
restored the first player's view and replaying its last accepted command
did not spend again. Each check included the full saved world digest.
