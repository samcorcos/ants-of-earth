# A wall-clock budget for local workers

A player needs to turn a worker before she reaches the crop. A late response can be perfectly correct about a world where the turn is no longer legal. Poll throughput alone misses this failure.

## Trial

Use Node 24 on one CPU. The local driver, HTTP listener and SQLite service share a process. The driver opens real loopback connections against a private temporary database and never reads an existing profile. The arguments give initial residents, new profiles, milliseconds between new arrivals, duration in seconds and schedule.

```sh
node tests/load-local.js 4 4 1000 20 paced
node tests/load-local.js 4 4 0 20 burst
```

All starts use seed 42 and the original 32 AI. The initial fixture includes synthetic authenticated accounts at the first ten seconds of world time. Residents earn qualification through six yard actions, found on empty ordinary sites across the map and either prepare for steering or send a worker for a seed and teach successful routes. Arrival sites are reserved only by the driver. The server may still reject an occupied site. Each timed entrant makes one real join request, six yard orders and a founding order, spaced 300 ms apart. Only a successful founding counts as completed registration. This is an intentionally fast opening. The real client includes human think time.

Half of the profiles request a worker view every 750 ms. Over eight slots they send two moves near the gate, recall once and read five times. The others read every two seconds and alternate their home and a different region. Half the clients wait an extra 160 ms after each reply. Pulses are staggered in paced mode and synchronized within each cohort in burst mode. A profile can have one request outstanding. The queue retains the original deadlines when behind. This is a pressure test of delayed intent. The browser normally waits after a poll, with fewer attempts when overloaded. No browser rendering, external network, Internet admission or human reactions are measured.

## Interpretation

* Delay runs from scheduled input to parsed reply including the optional wait. HTTP time starts at actual dispatch. Server time starts when Node hands off the request and ends when the response enters the socket. The latter includes queueing and work before the handler replies. Values are nearest-rank percentiles in milliseconds. Small p99s can simply be maxima, and replies in one commit are correlated.
* The 50 ms pulse records event loop delay. CPU time includes the driver. The offered and delivered rates after the last registration sequence use the scheduled interval through the end of the run. Usable inputs are successful worker actions visible within 750 ms. A late drain does not increase the measured rate.
* The trial requires worker p95/p99 within 375/750 ms, read p95/p99 within 750/2000 ms, p99 join within two seconds and p99 completed registration within 3.5 seconds. No missed work, application rejection, transport loss or full refresh interval missed. The field refresh interval is 750 ms and other requests have two seconds. Successful views may trail the elapsed wall clock by at most one whole tick at p99. The queue must finish within 750 ms after the schedule. These are chosen local play budgets.
* The clock runs through backup and restart. The first authenticated read of the restored database must arrive within two seconds of opening and the complete backup, restart, stale rejection, receipt retry and fresh order within five seconds. This measures immediate recovery, separate from long offline catch-up.
* The driver observes the sequence of replies sent by the service. It replays successes at their authoritative ticks, skipping duplicate execution, and compares SHA-256 of each fresh private snapshot after removing only the secret order key. It also checks the entire restored world, session count and per-player retained receipt counts. Any mismatch fails. A second replay follows intended deadlines and compares both worlds at the same horizon. Owner changes fail the budget. Absolute guard and human stock differences and changed worker outcomes show other timing effects. This latter comparison is sensitive to the ordering of simultaneous actions.
* Only after the trial, the driver fills the remaining slots with synthetic unqualified profiles. A refusal must leave the database unchanged. Four further blocked requests compete with a valid existing player's order. These five intended refusals do not enter the play rejection count. The admission cap remains 256 registered profiles, including profiles that have yet to finish the yard. A registration rate ends when the seats fill.

## Measured limits

Nine short runs on Linux, Node 24.22.3, one pinned CPU at nice 12 on a shared four-CPU quota. The service included worker contact at adjacent gates and across shared crops. Overflow still used rollback and prefix replay in these measurements. The admission check described below was tested separately. Each row has as many arrivals as initial residents. For example, the first row grows from four to eight profiles. There are 20–40 worker actions per row. All measured times below are milliseconds except the run duration and tick lag.

| Residents | Schedule and join spacing | Seconds | Inputs | Input p95 / p99 | Read p95 / p99 | Found p99 | Lag p99 (ticks) | First restart read | Full recovery | Budget |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | paced 1000 | 20 | 40 | 338.6 / 523.2 | 271.4 / 358.6 | 2483.5 | 1 | 39.2 | 83.8 | pass |
| 4 | burst 0 | 20 | 40 | 506.6 / 663.5 | 465.2 / 527 | 2376.9 | 1 | 86.9 | 155.2 | fail |
| 2 | burst 0 | 20 | 20 | 219 / 280.1 | 239.2 / 264.6 | 2280.8 | 1 | 44.8 | 138.9 | pass |
| 2 | paced 1000 | 20 | 20 | 311.5 / 353.8 | 259.6 / 298.3 | 2297.3 | 1 | 117.1 | 176.9 | pass |
| 2 | paced 1000 | 24 | 24 | 306.2 / 403.3 | 321.1 / 427 | 2607.6 | 1 | 91.4 | 320.3 | pass |
| 2 | burst 0 | 24 | 24 | 411.9 / 793.9 | 306.4 / 682.3 | 2314.6 | 1 | 63.7 | 143.3 | fail |
| 2 | paced 2000 | 24 | 24 | 357.6 / 373.9 | 270.1 / 536.2 | 2427.3 | 1 | 85.4 | 220.5 | pass |
| 4 | burst 0 | 20 | 40 | 1415.2 / 2161.4 | 1290.1 / 1631.2 | 4398.8 | 1 | 49.6 | 121.4 | fail |
| 4 | paced 1000 | 20 | 40 | 419.3 / 785.3 | 711.7 / 911.3 | 2566.9 | 1 | 217.1 | 374.3 | fail |

The first seven rows share a Node process with separate databases and listeners. The last two repeat the opening pair in reverse order in a fresh process. Other work ran on the same host. Row six spanned a transition from tests to a build. Rows seven through nine ran during the build and browser testing period. CPU demand and scheduling noise changed between rows, so differences in latency cannot be attributed solely to arrival pattern.

**A short local target is four active profiles with staggered arrivals.** The two residents plus two entrants case passed all three paced runs. Each covered only two new registrations, one or two seconds apart, then approximately 3.6 successful replies and one worker input per second. The 160 ms delayed cohort reached 508 ms p95 across all request types in one of these runs versus 101 ms in the faster cohort. Burst results at this population were mixed. One of the two bursts missed a single field deadline.

The four plus four case reached about 7.2–7.3 replies and 2.0–2.1 offered worker inputs per second after onboarding. The first paced run passed and the repeat missed three deadlines. Both bursts failed. The latter missed 24 deadlines and delivered only 1.7 usable inputs per second. On that run p95 dispatch delay fell from 2048 ms to 324 ms between halves, showing a large early backlog even though the queue eventually drained.

All 1,142 scheduled requests including 272 worker inputs completed without rejection or loss. The 1,195 successful views including setup and restart matched replay. At the comparison horizon, ownership, guard counts, human stock and worker earnings, trips, absence and load agreed with punctual execution. The ideal schedule had no rejected orders. All 45 intentional overflow joins were refused and a valid existing order still committed each time.

### Failure outside this window

A separate pilot sharing a saturated CPU with other jobs missed 48 of 68 deadlines in the two plus two burst over 15 seconds. The 50 ms event loop pulse was 1,418 ms late at p99. Actual commits still replayed exactly. Against punctual execution absolute guard differences summed to six and human stock differences to nine. Recovery took 6.18 seconds. In another early pilot four plus four over 16 seconds drained in 26.34 seconds and six late steering inputs were rejected because the worker was already returning. One instrumented run also lost a loopback socket. The final driver expires idle connections after 3.5 seconds and reports dropped schedules on transport failure. None of the pilot results enter the nine-row totals.

These are short arrival ramps on a new map. They do not establish a sustained player cap or registration service level. Longer campaigns, many independent repetitions, larger saved worlds, time spent rendering and actual client backoff may change the answer. The 256-profile limit is a storage and admission rule.

## Keeping a full world responsive

At the last available seat, a read-only refusal used to throw out a batch containing valid commands. A deterministic test sends two yard orders interspersed with the final accepted arrival and two refusals in one event loop turn. This produced two world writes. Returning a pending capacity error before assigning a profile lets the batch commit once and preserve response order. The test forces a storage failure first. No successful join or refusal dependent on the new occupant may leak from that failed transaction. A later batch consisting only of refused arrivals leaves world time unchanged.

The mixed-traffic tests above use only one or two AI harvest rounds. Before trying more concurrent players, repeat longer runs under controlled load and check whether pacing background reads helps late players without delaying steering. Preserve commit-before-reply behavior and the same worker arrival times. An exact replay of accepted commands alone cannot detect a missed decision.
