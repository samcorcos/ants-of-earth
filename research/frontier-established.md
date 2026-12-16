# A minute after everyone lands

Four residents and four intermittent visitors have qualified, taken
charters and settled gate sites before this private trial. Two residents
steer real workers every few slots among 750 ms polls, including near-gate
moves and recalls. The other two residents inspect home and remote areas.
The six non-steering profiles have already taught seed routes. Every
twelve seconds four profile owners reconnect using existing cookies at
850 ms offsets, read home and switch regions. Each cohort includes two
clients with 160 ms of extra latency. There are no fresh registrations
during measurement. The admission latency column in the driver now
measures returning joins in this mode.

```sh
node tests/load-local.js 4 4 850 60 paced established
node --test --test-concurrency=1 tests/server-{batch,index,lesson}.test.js
```

See [local budgets and driver limits](frontier-local.md). Both runs used
a single core, Node 24.22.3, private SQLite files and real loopback HTTP.
A diagnostic copy sampled transaction stages with thread CPU and wall
timers. The normal driver omits this instrumentation. Both trials started
at world digest prefix `131019d71bcf76be`, with 280 scheduled requests,
60 inputs and 20 authenticated returns.

## Costs

Initially, 214 transaction groups took 12.047 s wall. COMMIT accounted for
5.596 s of that, including any scheduling interruptions. Total transaction
thread CPU was 1.812 s. Of that, view preparation used 379 ms, COMMIT
313 ms, serializing and writing the world 303 ms, simulation 101 ms and
applying the actual worker orders 23 ms. This made redundant writes worth
checking.

An authenticated rejoin already has a session. A successful receipt retry
already has a result. Neither alone needs a second write if the world has
not advanced. Both still get a fresh private view in queue order. The
transaction still validates identity and revision, and flushes elapsed
time, new registrations and any newly accepted order before replying.

A fixed-clock control compared the seven groups covered by the returning
profile test on both implementations. Serialized worlds, timestamps,
receipt counts and responses excluding private keys matched at every step.
Region writes fell from seven to five. During the changed minute, eight
groups avoided a rewrite that the old condition would have required.
Ninety-two region writes remained. No journal settings changed. A separate
48-transaction rollback experiment found that TRUNCATE and DELETE reversed
their elapsed-time ranking between pairs.

## Failures under contention

| Metric | Prior | Changed |
| --- | ---: | ---: |
| Accepted requests | 280 | 277 |
| Worker p95 / p99 ms | 1125 / 1303 | 5913 / 7679 |
| Resident p95 / p99 ms | 1587 / 2052 | 5165 / 7524 |
| Intermittent visitor p95 / p99 ms | 2021 / 2347 | 3227 / 3485 |
| Returning join p95 / p99 ms | 880 / 971 | 3365 / 3402 |
| Missed deadlines | 38 | 109 |
| Usable inputs/s at one offered per second | 0.8 | 0.5 |
| First-half p95 dispatch delay ms | 1111 | 5596 |
| Event loop p99 delay ms | 646 | 1439 |
| Whole trial process CPU s | 5.788 | 4.234 |
| COMMIT wall s | 5.596 | 10.793 |
| Transaction thread CPU s | 1.812 | 1.294 |
| Backup and recovery ms | 462 | 3415 |

Neither run met the budgets. The second run was substantially worse on
latency despite lower measured CPU. Two moves came while a worker was
already returning and a recall reached a worker already home. All 291 and
288 successful views, including setup and recovery, matched authority.
Ownership, stocks and final worker state agreed with punctual execution.
Aggregate absolute guard error was zero and four respectively. Lag at
p99 was two ticks in both cases.

The driver retained old input deadlines while the server and driver shared
a busy event loop. Host contention and differing transaction grouping
make this a failure case, with no reliable evidence of a speedup or a
sustainable population. The verified reduction concerns redundant writes.
An independently timed driver on reserved hardware would better separate
late dispatch, service time and contention for the disk.
