# Returning to a crowded frontier

The shipped server permits 256 human identities in a local world. There are another 32 resident AI colonies. A saved world advances synchronously on demand for at most 86,400 seconds after a gap. No request in a returning wave gets a response until the shared simulation has advanced and its transaction has committed. The client used to abort the first request at eight seconds and show installation instructions on a slow return, even for an intact save. It now keeps the single opening request alive for at most 30 seconds and shows a waiting message after eight. A timeout or HTTP 408 offers an explicit retry. There is no automatic resubmission of a join. Normal polling and order deadlines remain eight seconds.

## Reproduce

Run from the repository root on a disposable machine with Node 24. The driver creates temporary databases, binds to loopback and deletes its own files on exit.

```sh
node --test --test-concurrency=1 tests/server-resume.test.js tests/load-replay.test.js tests/server-index.test.js tests/server-habitat.test.js tests/server-blockade.test.js
node tests/load-resume.js - 256 1,8,24
```

For a paired run, replace `-` with the path to the earlier checkout's `server` directory. Use otherwise matching game rules. The remaining arguments are the number of profiles, comma-separated absence lengths in hours, number of repetitions, world seed and either `workers` or `none`. A second repetition reverses the order of versions. For example, `node tests/load-resume.js /path/to/prior/server 32 0.25 2 93 none` tests a 15-minute absence without the worker opening. Use `taskset -c 4` before `node` to reproduce the single-core constraint on a Linux host where that CPU is available.

1. Each synthetic session joins over HTTP. The fixture commits ordinary sanctuary, settlement and automatic outpost commands directly into an offline copy of the world, omitting HTTP order receipts during setup. Each takes the first available landing. Every worker on an ordinary patch aims for the seed on its own side. At ten seconds, only workers already home with a successful route teach it. The seed 42 opening at capacity has 312 sites, 252 workers and 96 taught trails. Some workers lose a race.
2. Restore an actual SQLite backup for each gap. All profiles request their home region together. Hold the injected server clock fixed during both waves. Then one in four players switches to Harvest and the others refresh. Timings start before submitting each entire wave and stop for each response after JSON parsing. The driver lets late responses finish so that a timeout cannot hide state divergence. HTTP 408 responses count at their actual response time, then the driver rechecks each failed read once outside that wave. An unconfirmed write fails the experiment.
3. Run SQLite integrity checks. Back up again, reopen the backup and repeat a committed order using its original cookie and receipt. Check that the returned identity and policy survive, the world digest is unchanged and no receipt was added.
4. Advance the same opening directly to isolate simulation cost. Apply the same policy changes and compare the entire serialized world to the HTTP result. Paired runs also compare SHA-256 digests before the writes, after the writes and across every home view in session order, excluding fresh per-session order keys. Mixed response views can depend on network ordering and are excluded. The smaller regression test compares a continuous replay to frequent saves across arrivals, harvests and AI turns on two seeds.

## What changed

A long absence meant rebuilding a map of holdings and many arrays every 15 seconds for standing orders and every 30 seconds for AI. The replay now reuses scratch lists indexed by owner for the duration of one advance. It refills them in map order, including a separate census after the AI phase because a founding can displace another owner. Event selection scans routes and deals directly. No scratch data enters saves or subsequent requests. The schema, admission limit, interaction rules and one-day ceiling are unchanged.

## Contended baseline

On Node 24.22.3, AMD EPYC 9V74, one shared CPU ran both the driver and server. A paired pass used the same seed 42 opening backup for every row. The schedule and V8 warm-up varied significantly. CPU measures process time in a separate direct advance. Wall times measure a simultaneous local HTTP burst including client parsing. Each row is one observation.

| Gap | Census | Replay CPU ms | First reply ms | Reconnect p95 ms | Replies at or above 8 s | Mixed p95 ms | Retained land |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 h | Previous | 1,096 | 4,993 | 11,415 | 128 | 6,164 | 151 |
| 1 h | Reused lists | 759 | 3,287 | 5,410 | 0 | 1,636 | 151 |
| 8 h | Previous | 3,054 | 10,554 | 14,983 | 256 | 3,461 | 138 |
| 8 h | Reused lists | 3,087 | 20,371 | 25,339 | 256 | 7,261 | 138 |

Both versions matched on the direct replay, all 256 home views, persisted world and restored receipt. The saved world hashes begin `2397fa3af4e1` at one hour and `759a5ce9eb16` at eight. The eight-hour backup occupied 499,712 bytes with 64 receipts. The current version took 22 ms for that explicit backup. The combined process peaked at 274 MiB through these four runs.

Eight hours was the first sampled gap in this pass where every return missed the original deadline on both builds. A separate profiler run missed that deadline even at one hour. On the first baseline attempt at 24 hours, a server HTTP 408 stopped the harness. Server-side timeouts can still fail a return during a long synchronous replay, independently of how long the browser waits. The driver now records that status separately. Treat these as evidence of a latency risk, with no reliable speed ratio from the busy-host run.

After building, `python3 tests/frontier-grace.py` holds one Chromium join for the full eight seconds before letting the real server process it. It separately injects a 408 after a restart and verifies an explicit retry returns the same player. `python3 tests/server-return-browser.py` reproduced both 72-hour outcomes on the new build. Another profile kept time advancing daily. The returning player lost Mekong Harbor with ordinary assistance and held with advance relief.

## Repeat with the order reversed

Run `taskset -c 4 node tests/load-resume.js /path/to/prior/server 256 1,8,24 2`. The previous server copy contained the same worker, AI and blockade rules with the old census and event selection. Each cell gives the first and second measurements, in that order. In the first run the previous server went first. In the second the current server went first.

| Gap | Census | Direct replay CPU ms | First reply ms | Reconnect p95 ms | Mixed p95 ms |
| --- | --- | ---: | ---: | ---: | ---: |
| 1 h | Previous | 743 / 865 | 4,478 / 2,874 | 6,152 / 4,645 | 1,017 / 965 |
| 1 h | Reused lists | 674 / 627 | 2,702 / 824 | 3,791 / 3,693 | 1,225 / 947 |
| 8 h | Previous | 3,057 / 4,972 | 6,119 / 5,172 | 7,187 / 6,020 | 497 / 931 |
| 8 h | Reused lists | 1,704 / 3,081 | 4,987 / 5,370 | 5,411 / 7,476 | 340 / 705 |
| 24 h | Previous | 9,289 / 10,313 | 14,073 / 11,656 | 14,956 / 12,612 | 448 / 395 |
| 24 h | Reused lists | 10,328 / 15,599 | 12,955 / 10,222 | 14,894 / 10,769 | 1,640 / 587 |

The repeat lasted 217 seconds, from 00:15:11 to 00:18:48 UTC on December 16, 2026 according to the host. The one-minute load average rose from 2.55 to 11.81. The shared cgroup used 864.7 CPU seconds of a possible 868 and experienced throttling in 2,148 of 2,164 scheduler periods. That includes unrelated work. Even with lead tests paused at the start, this was a saturated machine. The two direct 24-hour measurements regressed with reused lists while the shorter ones improved. The data do not establish a consistent speedup. Direct CPU and HTTP wall times come from separate calls and can vary independently.

**The first repeatable failure in this pass was the opening deadline after a full day away.** No response took eight seconds in either shorter case. All 1,024 full-day reads took at least eight seconds. All completed before the new 30-second opening deadline, with no HTTP 408 in this repeat. The first valid response alone took at least 10.2 seconds after a day, before the other clients could benefit from a warm world. Six of twelve mixed waves had p95 above the 750 ms worker polling delay. All were below the two-second regional delay. The client polls after completing a request, so these delays add to response time.

All twelve rows matched their respective simulation and saved-world checks. After a day, the world hash started `d5b5c3347a09` and the digest of all regional responses started `859d11bdb3e5`. There were 314 sites, 121 players retaining territory, 23 routes in flight and 49 surviving taught workers. The 184 remaining workers accounted for 47,842 trips, excluding trips by workers lost with their sites. The final backup contained 64 receipts and occupied 507,904 bytes. Explicit backups took 8–319 ms across the runs. Peak combined RSS reached 315 MiB.

These are synchronized loopback returns at the local admission cap. They exclude remote networks, rendering 256 browser windows, long receipt histories and ongoing traffic during replay. A first entrant can still block everyone else until simulation commits. Increasing admission or extrapolating a public concurrent player count would require evidence under sustained mixed activity with controlled resources and independent clients.
