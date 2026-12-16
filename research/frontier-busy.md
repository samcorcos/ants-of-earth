# A thousand worker directions across sixteen contested gates

Can the defender's last click still clear the scout while neighboring players change course? This builds on [the earlier deadline trial](frontier-crowded.md). All worlds and accounts are private synthetic fixtures. Real loopback HTTP, a SQLite file, independently scheduled clients and a separate listener event loop share one CPU. No drawing, public traffic or human reaction time.

The playable server keeps its immediate grouping rule. The four-order trial reduced CPU but slowed many replies. Neither variation solved a late command. The [next-turn experiment](frontier-next-turn.md) instead lets the player commit a visible choice ahead of the turn.

## Reproduction

Use Node 24. For the baseline, use the same two driver files against the server directory at `1ceb848`. The candidate changes only how the listener groups fully received commands. Pin the entire process to one available CPU. Each invocation creates and removes its own temporary world.

Create three isolated copies from the exact baseline using the current drivers. The [experimental change](experiments/frontier-busy.patch) is for these tests only. Run the commands below from the repository root, then run the three schedules in each directory. Leave the main checkout alone.

```sh
trial=$(mktemp -d)
for arm in Previous Four Eight
do
  mkdir "$trial/$arm"
  git archive 1ceb848 | tar -xC "$trial/$arm"
  cp tests/load-crowded.js tests/crowded-listener.js "$trial/$arm/tests/"
done
for arm in Four Eight
do
  git -C "$trial/$arm" apply < research/experiments/frontier-busy.patch
done
sed -i 's/recent.length===4/recent.length===8/;s/recent.length>4/recent.length>8/;s/recent\[0\]<125/recent[0]<100/' "$trial/Eight/server/index.js"
printf '%s\n' "$trial"
```

```sh
node tests/load-crowded.js 16 20 --split --timers --refresh --quiet=3600 --window --near --pressure=1000
node tests/load-crowded.js 16 20 --split --timers --refresh --quiet=3600 --window --near --pressure=250
node tests/load-crowded.js 16 20 --split --timers --refresh --quiet=3600 --pressure=250
```

* There are 32 resident AI colonies and 256 synthetic player seats. Of these, 64 qualify and establish real footholds. Another 16 regularly inspect regions and 16 check in every eight seconds. The other 160 hold idle accounts. The driver also sends eight separate signed-out probes, each requiring a 401 with no state.
* At each gate two attackers repeatedly tap toward crops at the specified interval in milliseconds. These are synthetic taps, with ordinary redirects, pickups and real return locks. A third neighbor leaves six seconds between choices. The defender has an attempted sweep at world second 90.600 before a claim lands at 91. On half the gates the watch has just expired. The driver checks the difference between a refusal and a missed last chance. Each client waits behind its own outstanding request and updates after a return lock.
* The two near arms put attacker inputs in the first half of each click interval. At four taps per second that leaves at least 125 ms before a tick boundary. The stress arm spreads the taps across the full interval and adds 80 ms each way for both attackers. Each arm compares the same schedule on both servers. Differences between arms cannot isolate the network or timing effect.
* Close the listener and open its checked backup with another hour of debt. A dormant observer requests state first. After 20 ms a signed-out read must fail. Then the active player requests state, tries a stale key, retries a paid order and sends a new valid one. The clock continues. Recovery includes the backup, restart, catch-up and fresh acknowledgment. These costs are outside the active interval.
* Reproduce every reply in service order from initial conditions. Check every successful private snapshot excluding its rotating order key, every gameplay rejection, the complete restored world, the synthetic account digests and each retained receipt key and command signature in order. A second replay uses intended click times and compares outcomes at a common horizon. This second replay cannot reconstruct an action someone would choose upon seeing a different screen.

## Budgets

Active input p95 and p99 targets are 375 and 750 ms. Read targets are 750 and 2,000 ms. Count any observation or active request beyond 750 ms as a miss. Require p99 displayed age at most one world second, no unserved traffic, and a drain within 750 ms. Require the restored read within two seconds and complete recovery within five. The pressure trial also fails if any issued command crosses a whole-second boundary relative to its intended time, changes acceptance, or changes gate ownership, guards, resident stock or measured worker status. The final result includes all checks. The intermediate timing result only covers the active players.

## Why collect neighboring orders?

A profile of 64 separately submitted orders on a populated seed 42 world found approximately 93 ms of thread CPU inside SQLite commits, 30 ms packing the world and 3 ms attempting orders. The saved world was about 147 KB. This diagnostic included setup reads and a recovery check. The measurements vary with contention. Changing journal modes gave inconsistent benefits and would complicate restore. The trial retains the existing journal, durability and saved format.

The Four prototype lets a stream of four or more orders in 125 ms share the cost of a world write. When the listener already has a committed world at the current server second, a group with an order can wait one eight-millisecond timer for more requests. The scheduler can make that timer late. There is no open transaction during the wait. The first group retains its service time. Each fully decoded neighbor can join only while the server reports that same second, with no pending earlier request and fewer than 64 group members. Every reply still reads the state at its own point in command order. The companion collector tests exercise clock crossings, rollback, admission and receipt order.

**Four** uses the rule above. **Eight** was a private comparison changing only the two history lengths in `server/index.js` from four to eight and 125 ms to 100 ms. All worlds begin with the same initial SHA-256 prefix `7770cc9c77b4f99d`. During a run, the previous response can disable a tap. Compare the two arms' accepted counts and skipped clicks before interpreting throughput.

## One quieter window

16 December 2026, 11:26:00–11:30:24 UTC. Node 24.22.3 on Linux. Each arm ran for 20 wall seconds plus setup, backup and verification. The driver and listener were pinned to CPU 4 at nice 10. There were four CPU equivalents shared by five schedulable cores. The CPU quota reported no additional throttle periods over this window. The runs were sequential. Other scheduling and storage contention remain possible.

The first pair ran previous then Four at one tap per second. The second ran Four then previous at four taps per second. A delayed pair followed at the same tap rate and then a reverse-order rapid repeat. Eight ran all four schedules afterward. Groups count server cohorts containing at least one accepted order. The listener CPU column excludes client CPU, backup, startup and verification. Peak RSS includes the synthetic client process and setup. All latency and CPU times are milliseconds.

| Taps | Arm | Accepted / groups | Refused | All inputs p95 / p99 | Accepted p50 / p95 | Refused p50 / p95 | Read p95 | Observer p95 | Accepted/s | Listener CPU | Peak MiB | Pass |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| 1/s | Previous | 393 / 388 | 32 | 18.1/36.6 | 5.9/16 | 2.1/36.6 | 11.1 | 10.4 | 19.6 | 2281 | 138.6 | yes |
| 1/s | Four | 392 / 286 | 32 | 30.1/53 | 13.1/32.5 | 6.6/22.2 | 13.8 | 18.2 | 19.6 | 2143 | 132.2 | yes |
| 1/s | Eight | 392 / 330 | 32 | 221.7/309 | 6.3/228.8 | 2.2/22.7 | 12.4 | 202 | 19.6 | 2270 | 132.0 | yes |
| 4/s | Previous | 1337 / 1139 | 52 | 30.4/82.8 | 6.2/30.3 | 3.9/43 | 18.8 | 20 | 66.8 | 3594 | 157.6 | yes |
| 4/s | Four | 1337 / 569 | 52 | 37/104.2 | 14.2/40.5 | 12.2/22.7 | 23 | 23.1 | 66.9 | 2986 | 145.9 | yes |
| 4/s | Eight | 1322 / 684 | 52 | 58.9/356 | 12.7/53.7 | 12.7/119.9 | 573.7 | 72.1 | 66 | 3048 | 145.9 | no |
| Repeat | Previous | 1337 / 1020 | 52 | 54/151.8 | 8.1/55.7 | 4.4/36.9 | 27.9 | 15.9 | 66.9 | 3915 | 147.2 | yes |
| Repeat | Four | 1337 / 508 | 52 | 117.2/291.8 | 16.7/118.4 | 13.7/36.5 | 41.8 | 67.6 | 66.8 | 3557 | 147.8 | yes |
| Repeat | Eight | 1337 / 731 | 52 | 22.5/36.3 | 11.1/22.8 | 8.6/20 | 17 | 14.4 | 66.8 | 2880 | 147.4 | yes |
| Delayed | Previous | 1284 / 1182 | 122 | 232.6/260.5 | 166.4/205 | 169.3/251.7 | 167.6 | 20 | 63.7 | 3921 | 143.0 | no |
| Delayed | Four | 1287 / 772 | 163 | 242.8/285.3 | 175.3/208.9 | 187.8/306.4 | 175.7 | 45.1 | 63.8 | 3709 | 148.6 | no |
| Delayed | Eight | 1287 / 826 | 145 | 269.2/330.2 | 173.8/265 | 185/281.5 | 180.2 | 102.7 | 63.8 | 3597 | 144.0 | no |

## What the players could feel

**Throughput stayed roughly flat.** On both rapid near runs Four and Previous each accepted 1,337 inputs and refused 52. Four halved the groups with paid orders and reduced listener CPU by 17% then 9%. The cost was visible in latency. At one tap per second p95 rose from 18 to 30 ms. On the second rapid trial it rose from 54 to 117 ms. The heaviest observer delay with Four was 389 ms. No active or observer request missed 750 ms in these two arms. One ordinary input differed between arms because the previous screen disabled another tap. In all runs each gate held, with eight valid sweeps and eight refusals for expired scouts. These are short measured rates at a fixed population and offer schedule. The evidence supports fewer durable world writes at the same offered load. It does not establish a larger playable population.

Four and Previous matched the complete post-recovery world hash at second 3,700 for each near schedule. The one-tap hash began `f02cb63f322bbc04` and both four-tap repeats began `404f9cfc81f430bf`. Hammering the direction controls also held up actual food. Near clients completed **32 trips at one tap per second and only 16 at four**. For the rapid pair, 1,251 scheduled clicks were skipped because the last visible state disabled the move. The accepted rate includes clicks that cost a worker time without gaining food.

**No slack defeated every arm.** With artificial round-trip delay, Previous and Four each serviced 112 orders later than their intended second. Earlier legal turns changed later opportunities. The punctual replay disagreed on acceptance 198 times for Previous and 211 for Four. At a common horizon the differences totaled six guards, three stock and five workers for Previous versus six guards, five stock and seven workers for Four. Eight had 116 late and 208 changed decisions. All three met the transport timing budget in this arm. A quick reply can still report that the worker has picked up food and cannot turn.

Eight also failed the first rapid near run. There were 33 active and eight observer misses. One site 43 click left the client at 9,839.9 ms. The listener saw it at 10,597.8 ms and replied at 10,621 ms. The order was accepted. A later action the punctual worker could no longer take remained legal. Two late orders propagated to eight changed decisions. The long pause began before the listener saw that input. The reverse repeat passed. Even with no extra quota throttling, one shared host cannot attribute that pause to the threshold or establish a tail guarantee.

Across the twelve runs, every actual receipt sequence, private state comparison and restoration check passed. From starting the restored listener, the signed-out probe received its refusal in 127–169 ms including startup and the initial 20 ms wait. The observer returned by 544 ms and the active player by 546 ms. Total recovery was 424–571 ms. These tests exercise one hour away. A longer absence, heavy real settlements for the dormant seats, slower storage and actual browsing or rendering could change those costs. The first player-visible limit here is the interval between a decision and the worker's next committed tick.
