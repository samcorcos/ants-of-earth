# Two orders while the world wakes

Run `node tests/load-close-return.js /trusted/prior/server 86400` on Node 24. The smaller smoke interval is 720 seconds. The optional third argument allows up to three successive day advances, with worker pressure on the last day. A single request still has a one-day cap.

The driver uses one process, real loopback HTTP and temporary SQLite files. Eight synthetic sessions qualify, take Guard charters and settle four sites in Fair Oaks and four in Auckland. Each comparison starts from a separate copy of this paid opening. Two clients inspect their home districts and keep the keys from their last visits. Grove 2 reconnects at Mill pond after the gap. While that request settles, the other two clients click toward their first crop at sites 3 and 183 using their earlier views. Each has its own progress ticket. A returned percentage is the portion of the current shared replay completed, without a private view of its uncommitted draft.

The simulation clock stays fixed during a burst. The timer for each worker starts when it sends its order and ends after JSON decoding. The client and server share a process. Scheduling noise, competing CPU users and JIT compilation can change these measurements. The checks cover every response except private order keys, the complete serialized world, receipt count and a separate backup. They do not establish browser responsiveness, sustained capacity, a guaranteed deadline or outcomes for independent human players.

## A near order and a distant one

The first 720-second trial accepted both worker orders. Seven of eight sites remained occupied by the original profiles. The two accepted orders brought the receipt count to 18. The world digest prefix was `bb8867e75315ea1b`. A candidate that rebuilt a contact list each advance increased worker waits from about 0.24 seconds to over 2.5 seconds under contention and was set aside.

A second candidate precomputed a reverse index from each site to every AI gate it could observe through a shared crop or an adjacent trail. It rebuilt the candidate list each long advance and rechecked current ownership before sending any worker. It fell back to a full search during pending player claims, delegation, standing orders and map expansion. At 720 seconds both moves succeeded again, with identical world and views. At 7,200 seconds a headless check of every 120-second slice matched on the entire world. Thread CPU at this point was 2.117 seconds before and 2.126 seconds with the candidate.

In the 24-hour loopback pair on 16 December 2026, the return and both orders overlapped. All 32 AI colonies stayed eligible to fight, no matter which region the visitor opened. The simulation left Grove 1 in control of site 3 but removed the distant owner from site 183. Both implementations accepted the Fair Oaks movement, refused the Auckland order with “Choose a nest you own.” and recorded 17 receipts. The full matching SHA-256 was `2888558b8bb051d27c3d29dfb9b22e20a1a69d1b572313cad6b8113418ba5b03`.

| Implementation | Fair Oaks wait | Auckland wait | Thread CPU | One-minute host load |
| --- | ---: | ---: | ---: | ---: |
| Prior | 62.68 s | 62.69 s | 9.26 s | 12.58 |
| Reverse index experiment | 37.87 s | 37.88 s | 10.98 s | 15.81 |

The same clock governs both commands. A distant order could be invalidated by territorial changes while its client was away. Returning it ahead of those changes would risk spending a rival's guard. The apparent wall improvement did not survive the thread CPU comparison. The reverse index stayed experimental.

## Skipping impossible starts

Another candidate records a failed search for residents at a gate only for the duration of one advance, normally 120 seconds in a replay. A player can disappear during that slice. A new player gate could invalidate the observation, so incoming player claims, standing outpost orders, delegated founders and map growth disable reuse. A worker already outside still walks home. The second shortcut avoids recruitment at a full garrison only after checking live capacity and food shortages. A missing worker, a relief carrier or a shortage can still reduce the cap. Both shortcuts keep the ordered income, arrival, AI and field phases.

I counted function entries in separate diagnostic copies of these rules. Using the same eight sites and lesson as the driver, five advances of 120 seconds at seed 42 gave 270 → 111 searches for residents and 4,750 → 2,238 checks for nurses. Both ran 40 harvests, 437 regional arrivals, 320 AI turns and 4,623 guard-limit checks. The entire serialized world matched. In a second uninstrumented check alternating which version ran first every 120 seconds, the first 7,200 seconds matched after every slice. Thread CPU inside advance was 2.169 → 1.827 seconds.

The 720-second HTTP pair used 631 → 620 ms of thread CPU. Player wait went the other way, from about 3.0 seconds to 4.1 seconds on a machine with one-minute load above 20. Both orders again succeeded.

| 24-hour pair | Fair Oaks wait | Auckland wait | Thread CPU | One-minute host load |
| --- | ---: | ---: | ---: | ---: |
| Prior | 82.38 s | 82.38 s | 14.61 s | 16.81 |
| Gate shortcuts | 44.06 s | 43.85 s | 10.04 s | 17.16 |

The replay preserved the same 17 receipts, the full world digest above, accepted and rejected moves, and backup. Both orders reached the server during the return. All three tickets reported monotone progress. Progress polling stops at 24 samples or completion, whichever comes first. The earlier baseline took only 9.26 thread seconds, less than either measurement in this pair. The reliable reduction here is in repeated work. A guaranteed latency reduction would need further runs under stable load. Neither worker can bypass the shared replay.

Run `node --test --test-isolation=none tests/server-{contact-gates,contact-gap,field-distance,return,settlement}.test.js`. All 15 cases passed. A claim sent from Fallen peach at second 35 lands at Honeydew stand at second 46. The unoccupied patch at 45 cannot suppress the rival's departure from Old stump at 60. One restored advance through both harvests matched the split steps. The eight-profile check also compared every home view after five long steps versus forty individual harvests.

## First useful feedback and the later decision

Run `node tests/load-close-return.js /trusted/server-before-early-feedback 86400 1 feedback` on Node 24. The control includes the gate shortcuts above. After the returning founder's HTTP request arrives, two other seats wait at least 100 ms before sending their worker orders, independently of when that founder gets a progress response. All three clients and the server share one Node event loop, so busy work can delay the sends themselves. The driver records send and receive times to expose this. The 720-second command can instead finish before a client needs progress.

The server already yields between 120-second replay slices and checks the durable source again before committing. I tried replacing the first slice with four 30-second steps. The 720-second pair still matched the complete world and all replies. Both workers' moves and a return each made one unnecessary progress request after 400 ms but had no valid sample before completion. In the 24-hour pair the returning client's first percentage arrived after 2.06 seconds instead of 8.04. The workers' first positive samples arrived at 3.56 seconds, slightly later than the earlier 3.29 and 3.45. Worker waits rose from about 11.43 to 18.89 seconds. The cost and timing evidence did not justify a second server schedule. The shorter slices stayed experimental.

The final test runs the same server in both arms. The only information on a progress ticket is the percentage of the ongoing shared replay. Zero confirms that replay is underway. A positive value confirms at least one percent completion. Neither reserves a guard, exposes an uncommitted gate, or acknowledges an order. The two workers still wait for their own results.

The feedback mode mirrors the opening and old-view schedules. The control waits eight and three seconds respectively before its first read. The candidate probes after 400 ms for openings, reconnects and clients whose last successful view is at least ten minutes old. The simulated gap supplies this age in the driver. Recent views, including ordinary worker commands, keep their existing three-second delay. Missing or idle tickets fall back to the usual pause. An advancing percentage renews the 30-second allowance up to an absolute three minutes. This mode follows up to 120 progress reads per request and estimates deadline coverage from arrival times. It leaves the HTTP request intact even if the modeled client would have disconnected, because a command already in flight can commit. Both clients retry with the original key after settlement. A conflicting use of any consumed key must receive a stale-order rejection and the saved world and receipt counts must stay unchanged.

The day comparison finished with 17 receipts and the same world digest, backup and decision outcomes shown earlier. Both worker requests reached the operator during replay. The first confirmed percentages were all positive. Each pair of times below is in seconds from that client's send to its first positive sample and then to its final HTTP result.

| 24-hour schedule | Return | Fair Oaks movement | Auckland refusal | Thread CPU | Host load |
| --- | ---: | ---: | ---: | ---: | ---: |
| Control first | 8.095 / 12.203 | 3.411 / 11.173 | 3.408 / 11.176 | 3.99 s | 11.65 |
| Earlier probe second | 0.683 / 32.286 | 2.527 / 32.266 | 2.562 / 32.269 | 6.90 s | 13.84 |
| Earlier probe first, profiled | 6.639 / 154.012 | 6.564 / 154.601 | 6.564 / 154.609 | 9.89 s | 16.67 |
| Control second, profiled | 8.129 / 99.129 | 6.350 / 98.624 | 6.398 / 98.471 | 11.13 s | 31.24 |

For the profiled comparison use a separate trusted copy of the same `server` directory and replace `feedback` with `reverse`. This runs the earlier probe first. In this pair the first confirmed percentages, including zero, reached the three clients after 1.843, 1.717 and 1.828 seconds. With the control schedule they arrived after 8.129, 3.748 and 3.895 seconds. Both pairs finished inside the modeled deadlines. The earlier probe confirmed that the request was pending sooner. Worker samples above zero took slightly longer in the second pair, and completed orders took longer in both. The comparison supports earlier confirmation but cannot establish a latency improvement for settlement.

The first reverse attempt failed on an unclassified HTTP connection reset after the earlier schedule had finished. The driver now identifies failed requests and tolerates only connection resets or closed sockets on the independent progress read. Each missed probe consumes an attempt, without granting more time. Loss of the main response still fails the experiment. On the completed reverse pair, the earlier schedule had two progress resets across 155 attempts. The control had three across 87 attempts. No main response was lost in this pair.

The diagnostic times synchronous work starting with the injected clock read through the end of the operator's turn, and separately times the progress handler between two request listeners. Both schedules ran 722 timed turns, consistent with 720 replay slices and two request batches. With earlier probes, these turns used 7.283 seconds of thread CPU and progress handlers used 214 ms. The control used 8.655 seconds and 179 ms respectively. The remaining 2.398 and 2.292 seconds include socket work, client fetches and other callbacks. V8 reported 194 garbage collections spanning 10.29 seconds of wall time in the first arm and 172 spanning 4.10 seconds in the second. These observed durations overlap the other measurements and can include scheduling delay. The progress handler accounted for a small part of thread CPU. Host contention, varying connection counts and one process serving both sides limit causal interpretation.
