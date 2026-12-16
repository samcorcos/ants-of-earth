# Worker turns under sustained regional traffic

A scoped visitor can inspect a distant district while residents steer through the same patch. Each eligible turn used to discard the server's index of regions, ownership and deals. In a new 32-player diagnostic, 92 successful turns in six waves caused 100 index builds, including setup and restore. With temporary CPU timers around index construction, the calls used 466 of 1,271 milliseconds of transaction CPU. Simulation took 18 milliseconds and view serialization took 143. This was an instrumented pilot under contention, with simpler turns and no estimate of production speed.

## Change

Reuse only the same-tick membership index across local forage commands. A field action can spend a guard, turn a worker, teach a route or change a reserve, but it cannot change the ownership lists, pact membership, AI resettlement offers, map or season. The index points to live sites. The server still builds and serializes a new view for every request before executing the next command. All time advances, joins, changes from another process and orders other than policy and foraging invalidate the index. No changes to admission, world time, receipts, save format or visibility rules.

The HTTP test in `tests/server-index.test.js` compares each response with a new snapshot of the committed row. An adjacent competitor and a treaty partner see the moving guard count, a traveler sees no private worker, and a resident looking abroad can see the status of her own worker. The worker's taught route remains private. The test also covers a change of access in the same second, pact expiry and replacement of the database row by another connection.

## Reproduction

Use a trusted local copy of the immediately preceding server directory on the same world version, including the same harvest watch rules. Node 24 on Linux, one CPU for both the in-process client and the service.

```sh
node --test --test-concurrency=1 tests/server-index.test.js tests/server-batch.test.js
nice -n 10 taskset -c 4 node tests/load-tiles.js /tmp/previous/server 64 8 750 2
nice -n 10 taskset -c 4 node tests/load-tiles.js /tmp/previous/server 128 8 75 2
```

The arguments are profiles, waves, target interval in ms and pairs. Runs alternate implementation order between pairs. Each temporary world starts with 32 resident AI and seed 42. Profiles qualify through yard actions, found on ordinary terrain across 15 regions and send a worker to the near seed. Successful workers in the viewing cohorts teach the trip. The setup uses generated sessions and no prior receipts. Each profile makes one request per wave starting at tick 28.

* Half play workers. Some allow pickup, repeat the original accepted order with its receipt, then try a steering change while returning. Other workers turn around obstacles and aim for a seed. One quarter poll their home region. The rest switch the requested region every wave.
* Submit a complete wave to the HTTP listener in one turn without a socket. GETs can enter the queue before POST body readers finish. Rotate submission order each wave. Measure the ordinary 64-request commit groups, including attempts, simulation, view construction and SQLite. Do not change scheduling or priority.
* Give each wave one virtual second. End that second only when its replies are parsed and checked. The next due time stays fixed even if the preceding wave missed its deadline. This permits exact comparison of contested outcomes under backlog. It also limits outstanding requests to one wave and does not reproduce a free-running public server.
* Halfway through, stop the server and replace the SQLite file with its backup. Check integrity, compare the world, repeat a committed order with its original cookie and key, check receipt counts per player, and reauthenticate the views. Start the second half with a new pacing epoch. Backup and recovery time are measured separately.
* The paired oracle hashes every response body in submission order after removing only the fresh next key. It also hashes complete committed world rows around restore, replay and final settlement. Different submission rotations can produce different valid views, so compare within each pair.

## How to read a failure

Turn latency runs from the scheduled wave time to a successful steering response. Service time starts at actual wave submission. Lag runs to the request group's clock sample at the beginning of service, including inherited scheduling debt. The timing arrays are pooled p50, p95, p99 and maximum in milliseconds. Requests in one group are correlated. The eight-second count includes time waiting for a wave's turn. No successful turn took eight seconds from wave submission to response. Refusals still consume measured time. No failed or slow request is removed or replayed to make the run look faster. CPU includes the local client, parsing and checks. Wall time includes pacing and excludes initialization and checkpoint recovery.

## Private measurements

Node 24.22.3, shared four-CPU allocation, pinned to CPU 4 with nice 10. Approximate one-minute host loads during these runs were 16–26. Two runs per implementation for each workload. Intervals of 750 ms match the active field refresh delay, with synchronized arrivals and much more frequent steering than an idle game. The 75 ms pressure interval is deliberately unrealistic. Varying the interval and population together prevents reading these as a scaling curve.

| Profiles, interval | Membership | CPU ms by run | Wall ms by run | Successful turn p50 / p95 / p99 ms | Service p95 / p99 ms | Lag p95 ms | Waves late | Turns over 8 s from schedule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 64, 750 ms | Rebuild | 5540, 1578 | 19422, 6840 | 1623 / 10781 / 10782 | 4817 / 4817 | 10183 | 11/16 | 48/354 |
| 64, 750 ms | Reuse | 4617, 1918 | 15131, 15529 | 3970 / 5763 / 5763 | 5278 / 5278 | 5174 | 16/16 | 0/354 |
| 128, 75 ms | Rebuild | 4569, 4699 | 21463, 11516 | 3500 / 14322 / 14323 | 4367 / 4367 | 13297 | 16/16 | 87/638 |
| 128, 75 ms | Reuse | 1768, 1483 | 4494, 4774 | 673 / 2069 / 2590 | 879 / 1588 | 1917 | 16/16 | 0/638 |

At 64 profiles, every run included 30 taught workers. Per implementation there were 1,024 requests over two runs, including 62 rule refusals and 16 retries. Visitor p99 fell from 10,781 to 5,763 ms but median active latency and elapsed time worsened. The CPU result reversed between runs. Backup, reopen, duplicate verification and refresh took 585 and 178 ms before, 1,002 and 1,072 ms after.

At 128 profiles, every run included 32 taught workers. Per implementation there were 2,048 requests, including 194 rule refusals and 32 retries. The two service groups expose waiting behind other visitors. Home p95 was 8,674 ms before and 1,917 after. Visitor p95 was 13,297 ms before and 1,917 after. Recovery took 3,865 and 819 ms before, 1,468 and 1,320 after. Both versions missed every scheduled wave. Keeping the index removed repeated work but could not sustain this offered load.

The 64-profile paired oracle prefixes matched at 979fa9b59621de52 and a090b842b463660f. At 128 they matched at 6c563b7b32337bf3 and 96a265d4d7666262. Each pair included unchanged ownership, contested pickups, expired movement opportunities, reauthentication and the same accepted receipt counts.

## Remaining evidence needed

This pilot demonstrates matching outcomes and a reproducible overload. The synchronized waves, short windows, shared CPU interference and absence of transport prevent a reliable service limit. To estimate sustainable active population, hold one workload and hardware allocation constant, drive independently staggered real clients for minutes, and raise offered traffic until sustained scheduling debt, a response deadline or a fairness budget fails. Repeat under ordinary and crowded regional distributions. Include real transport, client rendering, backup and interruption, loss of a reply, reauthentication, repeated AI settlement and later receipt eviction. Compare per-player wait and action results as well as aggregate work. This local experiment changes no admission limit and supplies no public-hosting evidence.
