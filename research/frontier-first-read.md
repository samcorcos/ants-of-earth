# The first read after a day away

The local frontier advances once before answering the first authenticated request after downtime. A burst benchmark mixes this work with all the returning clients' views. The `first` mode of the restore benchmark isolates one home-region GET from a reopened backup. It measures from sending the request through reading and parsing its reply, including the simulation and durable commit. Opening SQLite, joining the synthetic profiles and preparing the backup are outside the timer.

## Finding the cost

On a 256-profile seed 42 worker world, a Node 24.22.3 CPU profile around the first GET after one day collected 11,482 samples. Self samples were concentrated in event advancement (1,697), settlement and recruitment (1,182), local harvesting (887), individual food arrivals (661), rotating pickup arbitration (605), deciding when to dispatch workers (453), advancing field clocks (445) and iterating the patches at harvest (394). These are sample counts from a contended machine. In particular, caller attribution and inlining mean they are approximate. The profile used the earlier v4 rules without supply carriers. The profiler itself added substantial overhead and is excluded from the comparison.

The server now schedules each patch's next worker event as it finishes harvesting that patch. It reuses the field already selected by the authoritative simulation, recognizes exact crop positions while preserving the old distance tolerance and only checks for expiring treaties or arriving columns when their deadlines are reached. It keeps an earliest carrier event in memory during a single advance. Departures and captures still happen in the original order. A capture deletes the carrier and leaves nothing to unload when the old deadline is reached. No elapsed harvest, scout check, AI turn or worker trip is discarded.

## Reproduce with active workers

Use a prior v5 checkout with the same supply rules. The last option selects either one timed request or the usual synchronized reads and mixed writes. A dash in place of the prior server directory runs just the current code.

```sh
taskset -c 4 node tests/load-resume.js /path/to/previous/server 256 24 2 42 carriers first
taskset -c 4 node tests/load-resume.js /path/to/previous/server 12 0.25 1 93 carriers waves
node --test --test-concurrency=1 tests/server-resume.test.js tests/server-carrier.test.js tests/server-habitat.test.js tests/server-wait.test.js
```

The `carriers` opening extends the regular seed race. One in four founders sends a paid worker out and home via Root, then teaches the demonstrated trip. Another quarter departs via Root and queues a loaded return through Moss. The SQLite checkpoint is taken at second 25. In the 256-player case the backup starts with 32 resident AI colonies, 312 sites, 284 workers on the crop grounds, 96 taught food routes, 64 taught supply routes and 64 other supply trips underway. The comparison injects an absence of exactly 86,400 seconds. The same authenticated player returns in each run. No network service beyond loopback is involved.

## Results

Both builds restored the same backup, with SHA-256 beginning `118d6333a0a4`. Each row measured a fresh SQLite copy and server in the same Node process. The second comparison reversed the order to reduce warm-up bias.

| Run | Prior CPU ms | Updated CPU ms | Prior wall ms | Updated wall ms |
| --- | ---: | ---: | ---: | ---: |
| Prior build first | 22,995 | 19,339 | 37,941 | 33,190 |
| Updated build first | 24,431 | 14,174 | 82,143 | 39,332 |

All four runs committed the same serialized world at tick 86,425, digest `bbb3a0271ce2` (first twelve hex digits), and returned the same home snapshot, digest `dd88dbb845ac`, after removing only the new order key. All integrity checks passed. No order receipts appeared during the read. Final SQLite files were 831,488 bytes and the process peaked at 170 MiB RSS including the driver.

**All four requests would have exceeded the client's 30-second opening deadline.** The test deliberately lets the request finish to inspect the resulting world. This remains a failure for a player returning to this workload on this machine. The improvement did not make a full day's absence safe under heavy contention. The request also blocks active clients waiting behind it.

The Node process was pinned to CPU 4 on a shared Linux x64 machine. During the 216-second experiment the four-core cgroup used 858.7 CPU seconds including unrelated tasks. It was throttled in 2,110 of 2,154 scheduler periods. One-minute load fell from 20.48 to 15.22. The lower CPU measurements in these two pairs are encouraging. They do not establish a speed ratio under other conditions. An earlier worker-only v4 experiment with a partial patch showed mixed results, including one regression from 16.4 to 18.7 CPU seconds.

For interaction parity, the smaller seed 93 run mixed polls and policy orders after 15 minutes, verified all twelve players' views, restored the post-order SQLite backup and repeated a committed order. The server regression test advances another world one second at a time alongside a less frequently polled copy. It checks their worlds and home views across in-flight carrier returns, changing patch ownership, harvest boundaries and a pact expiring at second 300.

Short returns varied too. In the final twelve-profile single-read check the updated code took 1,075 CPU ms against 429. An earlier run of the same fixture measured 173 versus 352. Both produced the same `47e55746805c` world. A larger, controlled sample is needed to separate warm-up, scheduler interference and any cost to shorter sessions.
