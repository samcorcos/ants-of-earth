# When the scout leaves one second early

This local rehearsal asks whether an expiring watch in one region delays
the next player's paid intervention in another. It also checks whether
there is any point in spending a guard to clear the watch.

## One second to choose

In each of 1, 4 or 16 regions, four synthetic profiles complete a nursery,
spend eight stores each to settle and take neighboring gates. All share
one SQLite world with 32 original AI players. The defender scouts and
teaches Root. One neighbor sends a watch. Two neighbors send paid claims
to the same gate, timed to land together at second 90. One sends again
for second 91. All three neighbors direct real field workers to seeds at
second 90, so some contend for the same food.

At 89 the defender can still see a watch in both histories. The listener
takes a sweep between the first worker order and the next two in each
region at 90. The order key is current. The decision can still be late.

* **Live.** The scout left home at 5 and covers Root until 91. The first
  two claims leave two guards. Spend one guard and one stock to clear the
  scout, and the taught road brings five guards for six more stock.
  Six guards face the last claim. One remains. Waiting saves seven stock
  but costs the gate, even though the scout leaves just as that claim lands.
* **Late.** The scout left at 4 and expires at 90. Root already sent
  relief. Seven guards face the last claim. Two remain whether or not
  the defender tries to clear. A rejected sweep spends nothing.

The no-sweep branch forks the earned 90-second state and repeats all other
orders, changing only the defenders' choices. It is a sequential rules
control outside the cost measurement. The measured client decisions use
a fixed simulation clock. They do not test a human's ability to react
within one second.

## Why a failed sweep could delay another region

Previously, even a refusal that changed nothing threw from inside order
execution. The transaction rolled back. A valid prefix ran again and
committed separately before the rest could resolve. An interleaved burst
could therefore rewrite the whole world once per expiring watch plus
once for the last group of accepted orders.

The planner now checks ownership, presence of a rival scout and ability
to pay in order against the live gate, after elapsed simulation and
earlier commands. Those checks are read-only. A refusal now stays in the
same group until it commits. Execution still owns payment, watch removal,
logging and relief. Failed execution and failed storage still roll back.
No new cache, clock, saved fields, delayed settlement or approximation.

## Reproduction

Use Node 24 with a trusted copy of the server just before planSweep.

```sh
node --test --test-concurrency=1 tests/server-{batch,blockade}.test.js
node tests/compare-sweep.js /path/to/prior/server 3
```

The comparison runs each arm in a fresh Node process, alternating order
between pairs. Each arm warms its own game code. The setup uses normal
orders and inserts generated session digests into a temporary database.
The real HTTP listener receives complete requests together in one turn
without sockets. A SQLite trigger counts committed region replacements.
The measured interval starts before the first order and ends after all
replies. It includes one second of simulation, all snapshots, order keys,
receipt bookkeeping and storage. It excludes preparation, the preceding
poll, parsing responses, verification, backup and recovery. Peak RSS
includes startup and preparation through the measured burst.

Each arm verifies every initial, successful, retry and final private view
against a fresh sequential snapshot at the correct point, omitting only
the random order key. The comparison also checks refusal text, whole
world hashes at 89, 90 and 120, the branch without sweeps, actual field
deliveries and receipt counts. A cold restore from the new SQLite backup
retries the first paid order before the last 30 seconds elapse. A second
spend, receipt or world rewrite fails the check.

## Costs on 16 December 2026

Node 24.22.3, one pinned core at nice 12 on a contended development
machine. Three fresh processes per cell and arm. Arrows show previous
to planned sweep. CPU and listener p95 are medians of three bursts in
milliseconds. RSS is the largest process peak through a burst in MiB.
The within-burst p95 uses nearest rank over all replies including rule
refusals. A group shares one response deadline and its timings are
correlated. A four-order p95 is simply the last reply.

| Watch and regions | World writes | Thread CPU | Process CPU | Listener p95 | Peak RSS |
|---|---:|---:|---:|---:|---:|
| Live 1 | 1 → 1 | 7.2 → 7 | 8.5 → 8 | 12.4 → 9.5 | 49.0 → 48.8 |
| Live 4 | 1 → 1 | 14.8 → 14.9 | 17.7 → 17.6 | 21.7 → 19.2 | 51.7 → 52.8 |
| Live 16 | 1 → 1 | 53.3 → 35.1 | 69.1 → 48.8 | 118.4 → 66.6 | 57.8 → 57.5 |
| Late 1 | 2 → 1 | 11 → 8.7 | 16.8 → 10.1 | 19.4 → 11.2 | 49.3 → 49.3 |
| Late 4 | 5 → 1 | 41.7 → 14.6 | 50.5 → 18.3 | 92.9 → 21.5 | 53.2 → 51.7 |
| Late 16 | 17 → 1 | 123.5 → 31 | 165.4 → 41.4 | 231.3 → 43.5 | 69.8 → 56.6 |

At 16 regions, all three expired-watch bursts used less thread CPU than
any previous one (24.6–35.9 vs 104.1–149.5 ms). End-to-end listener
time ranged from 40.1 to 86.2 ms against 204.7 to 413.3 ms before.
The biggest prior sample already exceeded the [local input p95
budget](frontier-local.md) of 375 ms before adding transport, rendering
or queueing behind another request. This is a warning about that burst,
not an estimate of a sustainable population. Valid controls overlapped
and one live 16-region pair got slower, from 51.3 to 77.6 ms. No
reduction in writes or systematic benefit is expected for live sweeps.

Across 1, 4 and 16 regions, the late cases used 4, 16 and 64 orders,
paid for 3, 12 and 48 directions and delivered 1, 7 and 30 actual trips
by second 120. Workers compete for a limited number of seeds. The live
cases paid for every sweep as well, with the same trip totals. All
six cases agreed on full state and view hashes in all repetitions.
At 16 regions the late world measured 109,513 serialized bytes at 90
and its hashes began `e97195f1b2` at 90, `bf76393d93` at 120 and
`edc2bab741` for the combined views. The live world measured 112,342
bytes with prefixes `4e3f9d3e14`, `8f7e1c7209` and `71616e9733`.

The previous single-gate regression failed on two writes instead of one.
All 22 batch and blockade tests passed after the change. An earlier pilot
loaded the current simulation to prepare both fixtures but imported an
additional copy of the previous game only for the previous listener.
That asymmetry affected process memory and code warmup. Those pilot
numbers and the earlier two-claim scenario are excluded. The final
three-claim sample combines individual driver calls and a paired run.

## What this buys

Median process CPU per accepted late direction went from 5.60 to 3.37 ms
at one gate and 3.45 to 0.86 ms at 16. These averages include the other
orders, one second of simulation and all replies. Under this ordering the
old path serialized a growing world once per stale gate and once more
for the tail. The new path writes it once per group. At 16 regions that
removes 16 replacements of a roughly 107 KiB world per burst. This is
logical serialization work, not measured disk traffic. Gains depend on
how many refusals fall between valid orders. An isolated refusal saves
no world write, and accepting 64 orders still requires 64 private views.

The listener groups at most 64 requests. Beyond that even a synchronized
arrival will need more groups. Staggered socket delivery may prevent
grouping altogether. Existing [established profiles](frontier-established.md)
and [regional contention](frontier-tiles.md) trials still expose commit
and repeated view costs. This trial did not cover prolonged simulation
debt, increasing AI populations, registration, repeated traffic,
distant-field approximation accuracy, hardware failure or Internet
clients. The next capacity question is whether independent browser-paced
arrivals actually group enough for this saving to survive. No hosted
population, human behavior or retention is inferred here.
