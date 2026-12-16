# Five seconds left at Stores

Can one carrier still turn home when other players return too late? In one bounded private loopback test all four timely decisions succeeded and arrived back at the client before the five-second deadline. Three obsolete choices were refused. At the exact deadline all seven choices failed.

## What changed

A click may have a valid unused key while its worker is already leaving Stores. The old carrier action rejected the click during execution. The server rolled back the pending group, replayed its earlier valid commands and tried the rest. Under alternating timely and late choices, one group of eight requests triggered four writes of the entire SQLite world.

The carrier now checks eligibility in the read-only planner against the live worker, after simulation and any earlier accepted orders. A late click cannot spend stock, change the chosen leg, write a receipt or force a neighboring order to run again. Payment, teaching and changes of direction still happen during execution. The existing rollback path still protects a failure at that stage. Clock, order keys and save format are unchanged.

## Reproduction

Use Node 24 and the local server directory just before this planner change.

```sh
node --test --test-concurrency=1 tests/server-batch.test.js tests/server-carrier.test.js
node tests/load-carrier.js /path/to/trusted/prior/server 1
```

The deterministic test gives the normal listener eight complete requests in the same turn. It checks the committed write count, four accepted receipts, an identical retry, a conflicting key reuse and actual delivery or lost loads. The new assertion for one world write failed on the prior code with four.

The CLI uses actual loopback sockets. Eight synthetic sessions earn their nursery orders, spend eight stock each to settle and seven pay another eight plus a guard to travel by Root. Three leave at second zero and four at second five. All seven see their worker at Stores at second eleven. With no intervening requests, the eighth client rejoins as the other seven send a Moss return. The world advances for everyone together. This exercises an ordinary 15-second absence, not an independent 24-hour replay or an artificial pause in a running multiplayer world.

The test uses a fresh private SQLite copy per burst, warmed session keys, one socket per client and a trigger counting committed writes. Each side receives one fixed-time burst at second 26, another at 31 and a third starting at 26 with the clock advancing at wall speed. Each burst has eight requests. One pair uses 135 loopback requests including setup and warm-up. No outside traffic or real saves are involved. Extra pairs alternate which implementation runs first.

## One measured pair

Node v24.22.3 ran on a shared host pinned to one core at nice 12 on 16 December 2026. Times are milliseconds from scheduled burst start until the final client in dispatch order decoded its response. The comparison is prior / candidate.

| Clock | Decisions accepted | World writes | Final client | World SHA-256 prefix |
| --- | ---: | ---: | ---: | --- |
| Fixed at 26 | 4 / 4 | 4 / 1 | 1,673.5 / 253.8 | f26657ff452b |
| Fixed at 31 | 0 / 0 | 1 / 1 | 193.4 / 448.0 | b659bced987a |
| Running from 26 | 4 / 4 | 4 / 1 | 291.8 / 19.9 | f26657ff452b |

All six bursts reached the listener in a single group. The unrelated returning client advanced the clock even when no choices succeeded. Both fixed comparisons matched on serialized world, receipt count, stamp and every reply excluding session-specific keys. Backups matched the committed world, stamp and receipt count in all six cases.

The expiry control got slower on the wall. The driver and server share a process and the one-minute host load ranged from 26.49 to 27.93. A single burst per condition cannot separate scheduling, compilation and storage latency, measure browser rendering or support a sustainable player count. The repeatable result is avoiding three redundant writes when this particular group arrives together.
