# AI target selection after a gap

A local diagnostic wrapped decision, landing, field, movement and economic
sections with thread CPU samples. For 40 synthetic outposts on seed 42 over
one hour, decisions were the largest measured section (361 ms of 1564,
followed by landings at 326 and field harvest at 290). These are instrumented
samples, including measurement overhead, useful for choosing a first change.

Agents now reject their own sites and already targeted destinations before
checking alliances and orchard condition. A temporary list per target holds
eligible origins in the order trails are visited. Each agent starts a fresh
round, truncates every list it uses on first encounter and scores only this
round's list in encounter order. The lists expire at the end of each advance.
Ownership, incoming routes, guards, truces and reconnaissance are still
evaluated on the current state. This changes no save or command format.

## Replay

Copy the prior server directory to a private location before applying the
change. On the distance + rebuild + admission base with Node 24.22.3 run

```sh
node tests/load-settlement.js /path/to/prior/server 42 1 4 3
node tests/load-settlement.js /path/to/prior/server 93 1 40 2
node --test tests/server-targets.test.js
```

The driver alternates the two implementations, each advancing the same
opening in thirty 120-second slices. The timer excludes opening, hashing,
storage and view checks. Each pair matched whole world JSON at tick 3625
and every human home view, including active worker state. The table gives
prior → changed milliseconds on a single pinned core with shared load.

| Seed | Profiles | Pair | Process CPU | Elapsed |
| --- | ---: | ---: | ---: | ---: |
| 42 | 4 | 1 | 2079 → 1910 | 9695 → 21465 |
| 42 | 4 | 2 | 2159 → 1503 | 20368 → 20906 |
| 42 | 4 | 3 | 1842 → 886 | 14113 → 11484 |
| 93 | 40 | 1 | 2879 → 2225 | 15107 → 6101 |
| 93 | 40 | 2 | 3123 → 2208 | 18802 → 6004 |

The two world SHA-256 prefixes were `8b595423857b141e` and
`c4ec9dcc4d0d055c`. A separate counter run of seed 42 reproduced the
first digest. Of 30,926 origin links considered for attacks, 18,375 led
to own sites. Across 1,877 agent selections the old implementation made
7,099 target records. Counting distinct eligible target ids per advance and
summing gave 2,972 records needed with reuse. These are logical records,
excluding array backing storage and engine optimizations. Shorter advances
will see less reuse.

Elapsed time worsened in two of five pairs. Host contention and runtime
warmup make the size of the CPU improvement uncertain. This offers evidence
for reducing repeated work in a specific catch-up path. Active throughput,
reconnect latency under independent load and public-scale capacity remain
unmeasured by this replay.
