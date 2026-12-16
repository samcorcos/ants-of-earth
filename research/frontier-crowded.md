# A final second under load

Can a defender clear a real watch before a third claim while three
neighbors steer workers? The [synchronized sweep](frontier-sweep.md)
showed how much a single batch can save. Here independent clients
arrive over loopback HTTP on a running clock. The listener rarely gets
a whole table of decisions together.

## Reproduce with Node 24

```sh
node tests/load-crowded.js 1 36
node tests/load-crowded.js 2 36
node tests/load-crowded.js 4 36
node tests/load-crowded.js 2 75
node tests/load-crowded.js 4 36
node tests/load-crowded.js 1 75
```

The first argument is the number of regions with four synthetic profiles
apiece. The driver starts a temporary local SQLite world with 32 regular
AI profiles. Each synthetic resident qualifies and pays to settle using
the ordinary game rules. The setup installs generated session digests.
No subscriptions, outside service or player data. No public load test.

All clients get a warm home view before timing starts at world second
80. The same three paid claims as in the synchronized trial are in
flight at each gate. At 90.600, each defender attempts a sweep, giving
the server 400 ms before the final landing. In even-numbered regions,
a live watch must be cleared. In odd ones it expires at 90 and the sweep
is already unnecessary. This is a preplanned last-second attempt even if
a refresh has just shown the scout leaving. The test does not assume
people spot or click a control in 400 ms.

* Poll every 750 ms with staggered starts. One outstanding request per
  client. Two attackers aim at seeds and the main crop in turn, every
  three seconds. An independent neighbor changes targets every six
  seconds to let more trips finish. A latest home view showing a worker
  returning disables that move, replacing it with a read. A worker can
  still turn for home before the click reaches the server.
* Defenders visit a region eight places away every six seconds and
  otherwise read home between decisions. Two attackers per region incur
  80 ms artificial delay in each direction. That delay and role vary
  together, so differences between groups do not isolate network effects.
  Opposing AI remain live. The driver counts successful home views with
  a visible AI worker away on the player's own ground.
* Original deadlines remain in force even when behind. Actual browser
  polls may wait longer. The driver, server and response parsing share
  one process, so the same scheduling pause can delay all three. Elapsed
  time uses a monotonic clock. Every request gets a response or the run
  fails. No rendering, Internet traffic, real players or fresh admissions.

### Accuracy and budget

The driver records the server's actual clock read for each service group
and the order replies leave the listener. Replay must match every
successful private snapshot after removing the order key, each play
refusal and its precise reason, the full restored world, the session
count and retained receipt counts. Refused orders replay on disposable
copies so a refusal alone cannot advance time. Backup and restore check
a cold read, refusal of an unused pre-restart key, recognition of a paid
retry and acceptance of a fresh policy order.

A separate run of the same issued commands at their intended seconds
asks whether timing changed play. It preserves the actual choice to skip
disabled controls. It compares acceptance, ownership, guards, resident
stock and returning worker outcomes at a common horizon. Different
choices caused by different views are outside this comparison. A correct
authoritative replay can still fail this timing challenge.

Use the [local budgets](frontier-local.md) for input p95/p99 of 375/750
ms, read p95/p99 of 750/2,000 ms and p99 age of at most one world
second. An individual response over 750 ms, queue extending 750 ms
beyond the schedule, changed command acceptance or changed owner
fails this trial. Expected rule refusals count as input samples, not lost
traffic. A cold restored read must take at most two seconds and the whole
backup through first fresh order at most five. The first pass field in
the output covers timing only. The last also checks outcomes and recovery.

## Host observations on 16 December 2026

Node 24.22.3 pinned to one core at nice 12 with other tests running.
Delays include the client's dispatch backlog and both artificial waits.
All percentiles use nearest rank, so p95 of a handful of refusals is
their maximum. These are single runs, including failures. Each phase
uses new temporary state of the same seed.

| Profiles | Seconds | Requests / groups | Paid count, p50 / p95 ms | Refused count, p50 / p95 ms | Read p95 ms | Over 750 ms | Timing and outcome |
|---|---:|---:|---:|---:|---:|---:|---|
| 4 | 36 | 192 / 191 | 14, 214 / 304 | 2, 178 / 221 | 283 | 0 | Pass |
| 8 | 36 | 384 / 346 | 29, 212 / 276 | 3, 170 / 197 | 274 | 0 | Pass |
| 16 | 36 | 768 / 636 | 60, 179 / 328 | 8, 171 / 543 | 350 | 2 | Fail |
| 8 | 75 | 800 / 778 | 58, 173 / 249 | 4, 173 / 481 | 233 | 0 | Fail |
| 16 | 36 | 768 / 701 | 60, 171 / 327 | 9, 164 / 547 | 382 | 3 | Fail |
| 4 | 75 | 400 / 398 | 25, 169 / 250 | 2, 165 / 377 | 221 | 2 | Fail |

| Profiles × seconds | Process CPU ms | Peak RSS KiB | Verified views | AI views | Decisions changed | Cold read / recovery ms |
|---|---:|---:|---:|---:|---:|---:|
| 4 × 36 | 863 | 58,816 | 197 | 107 | 0 | 90 / 220 |
| 8 × 36 | 1,339 | 60,632 | 392 | 163 | 0 | 18 / 138 |
| 16 × 36 | 2,641 | 64,208 | 779 | 258 | 2 | 85 / 109 |
| 8 × 75 | 2,985 | 68,036 | 807 | 163 | 3 | 11 / 28 |
| 16 × 36 | 3,659 | 63,520 | 778 | 259 | 4 | 21 / 38 |
| 4 × 75 | 2,448 | 58,972 | 405 | 107 | 0 | 8 / 22 |

Verified views include setup and recovery. CPU covers the timed client
and server interval together. Peak resident memory includes setup up
through the timed interval. Neither includes the verification replay.
Service groups count flushes, including read-only groups. They are not a
count of database writes.

### Where a turn changed

In the 75-second eight-profile case a move at site 18 was due at
3,703 ms. The listener saw it at 4,103.1 ms. In that interval the worker
picked up food. Changing direction was legal at world second 83 but
refused at 84 because she was returning. The entire delay was 481 ms,
including an artificial 80 ms wait after decoding. Nearly all the time
before that wait had already elapsed when the listener saw the request.

Two later orders at seconds 92 and 101 flipped in the opposite direction.
Both were accepted, though the punctual replay would have found her
returning. The worlds still differed at 155 by a total absolute two stock
across residents and one changed worker outcome. All 800 responses had
arrived within one poll interval. Delayed clients saw 294 ms p95 against
107 ms for near clients. The listener itself took 21 ms at p95.

At 16, the first run's stock and workers converged by 116 despite two
changed decisions. In the repeat, both sites 40 and 43 missed the change
of direction at 107, then accepted a later order at 113. At 116 the
differences were two guards, one stock and two workers. Both attempts
at this population missed the 750 ms budget, with the slowest responses
on the delayed side. All four defenders held in each attempt. Neither
failure implies that a watch was cleared after its deadline.

An initial 16-second four-profile smoke redirected all workers every
three seconds. It recorded no finished trips. Allowing the independent
neighbor six seconds before another turn produced one, three and six
trips in the first three 36-second cases. Movement options were disabled
by return trips at 15, 30 and 56 scheduled choices. The script sent home
reads in their place. Repeated steering can waste a forager's time even
when the listener can handle it.

### Limit

Four and eight profiles completed the shorter interval without misses.
Eight saw about 10.7 scheduled requests per second including 0.8
accepted inputs per second. Even four profiles failed the longer test.
Two reads took over 750 ms, one on each side. The maximum handler time
was 193 ms, with dispatch as late as 691 ms and socket time as high as
737 ms. No issued decision changed in this run. Neither population is a
demonstrated sustainable bound under this load. The evidence here alone
does not justify relaxing commit rules, claiming a host capacity or
backdating a move to a user-provided time.

## Independent event loops and a stale display

```sh
node tests/load-crowded.js 2 36 --split
node tests/load-crowded.js 2 24 --split --timers --edge
node tests/load-crowded.js 2 24 --split --timers --edge --refresh
```

The split option runs the same unmodified listener in a Node worker
thread with its own event loop. Both threads share a monotonic clock
origin, one process and the same pinned core. The listener records
handler entry, service tick and reply time in memory. The driver only
collects these observations after the timed interval. This separates
event loops without granting a second core or simulating physical network
distance. The added 80 ms sleeps on two profiles per region remain.

With eight profiles across 36 seconds, 384 requests formed 377 groups.
All 392 private views matched and the complete restored hash began
`afe92957f56521e3`, identical to the first eight-profile case. The
listener thread used 1,067 ms CPU and the whole process 2,244 ms over
36,128 ms wall. This includes client effort in the same process. Loop
separation increases memory and overhead. One-minute load average
before play was 7.44 on this shared machine with a four-core CPU quota.

| Event | p95 ms |
|---|---:|
| Intended time to client's timer firing | 27.1 |
| Intended time to listener entry, including any outbound wait | 136.9 |
| Listener entry to response submission | 19.0 |
| Submission to decoded reply ready, including any inbound wait | 95.4 |
| Complete time for 29 accepted inputs | 380.3 |
| Complete time for three refused inputs | 166.7 |

These percentiles are not additive. No client missed 750 ms. The input
p95 still missed 375 ms. The oldest tick used to issue any command was
one world second behind its service tick. At site 18 it was always
current. Each client received replies at most one second after the
service tick. The site 7 worker had two return locks and defender 14
tried to clear an expired watch. Effective age uses whole game seconds.
The driver prints per-site ages, response delays and misses.

### A correction worth testing in the browser

The timer model uses a 750 ms interval after a forager receives a reply
and two seconds for the region screen. It queues a move made during an
unfinished poll and otherwise submits immediately. A returning worker
disables the next direction. This is a protocol simulation of the client
code, not a browser playtest. It models input moments and rotating region
reads but omits drawing, time spent choosing, camera changes and the
effects of real users changing their minds.

The edge option adds 320 ms outbound at site 18 for just the 3,703 ms
move in the two-region test. This reproduces the measured timing window
in a controlled way. Both runs saw world second 82 on the previous
screen. The move would have been legal at 83. Both handlers correctly
refused at 84. All times below are milliseconds from scheduled start
except the last row, which starts at refusal display.

| Site 18 | Current timer model | Immediate read after return lock |
|---|---:|---:|
| Intended redirect | 3,703 | 3,703 |
| Client awake | 3,727.6 | 3,749.9 |
| Request sent | 4,139.4 | 4,158.5 |
| Listener entry | 4,140.4 | 4,166.0 |
| Response starts | 4,148.5 | 4,167.9 |
| Decoded | 4,149.3 | 4,168.9 |
| Visible refusal after artificial delay | 4,230.3 | 4,253.2 |
| Wait for a corrected home response | 926.7 | 171.7 |

In the first arm site 7 also received a return lock and waited 928.6 ms.
This second refusal did not recur in the other arm. Each 24-second
test issued 200 requests. Host contention and available actions differed.
The treatment could increase traffic in other workloads. Both repeated
exactly against authoritative replay, both held their two gates and both
differed from punctual play by one worker, one stock and one guard.
Neither passed the outcome budget.

In the client code a queued click can miss pickup. The notice explains
the refusal but the last field response stays on screen until a poll
succeeds. An immediate ordinary read after a refused move can shorten
the time the player sees outdated information. It cannot make an expired
redirect legal. It must not retry an order, issue a second payment,
trust a client clock or expose a tentative world from a rolled-back
transaction. These timings motivate a separate browser check. They do
not justify changing server authority or the simulation.

### Browser check

Run after building the client. The optional flag is for the older
bundle before the correction change.

```sh
python3 tests/frontier-correction.py --before
python3 tests/frontier-correction.py
```

Two synthetic Chromium profiles use the actual HTTP listener and SQLite.
A player at Rose gate watches Mill pond. The Mill pond worker goes to
the right seed. Separate simulated clocks let a real click arrive exactly
as she lifts the seed at second 4. The next command is refused. Later the
player sees a scout at 11 but tries to clear it at 86, after it has left.
The browser verifies that the food control disables on the way home,
the expired sweep disappears and the server's refusal stays visible.

The original client issued neither follow-up read during the first
100 ms of virtual timer advancement. The regular 750 ms and two-second
timers supplied the next views. After the change each case scheduled
one read promptly, with no second order. Another deliberate steering
attempt on the canvas while still carrying food got its own refusal
without a second prompt read. The limiter allows at most one such
correction per 750 ms. Normal polling resumes and realtime latency still
depends on the server and connection. Advancing the browser clock tests
scheduling only.
