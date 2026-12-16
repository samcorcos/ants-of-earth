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
