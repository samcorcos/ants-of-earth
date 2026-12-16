# What happens after the last gate falls?

The test uses two synthetic clients in player seats and the game's normal rivals. It tests rules and persistence. It says nothing about what human players prefer.

## Rehearsal at seed 45

Run `python3 tests/server-return-browser.py` after building. The second player supplies the first at Mill pond. Their pact expires at second 300. Sable takes the last nest at second 4,002 after the nurses send 48 guards. Twelve stock mobilized the shift and 24 calls cost five each. The first profile can still read the charge of 132 stock after the second advances two days and the operator restarts for the third. The second profile cannot read this private shift history.

Older expected outcomes predate changes to contesting food near settled patches. I ran the opening through second 4,320 with normal AI and again with just the new expedition search disabled. The first difference in 120-second samples of the Mill pond guard, stock, siege and nurse state arrived at second 2,760. With contests, stock was 33 and the last siege ended at 2,726. Without contests, stock was 27 and the last siege ended at 1,227. The latter shift was still active at 4,320. The longer historical absence no longer predicts a fall to Cinder. The former single-seat test also lost its strategic contrast. At second 259,500, both regular and reinforced landings held Cape Pool with 12 guards after one minute. The same was true of ownership when delaying the landing in 15-second increments from 259,320 through 261,120.

The new paired test takes one closed local save after Grove 2 settles at Cape Pool. Each branch restores a separate copy, including the two sessions. Grove 1 settles Cape Trail and sends two claims to Cape Clearing as soon as possible. Grove 2 sends one claim after 15 seconds. Starting with relief lets Grove 1 send both waves immediately, stripping the defenders for Grove 2. A regular settlement delays Grove 1's waves to seconds 15 and 45. Grove 1 takes Clearing on its second arrival. Both keep their original landing after 60 seconds. This demonstrates the cost of sending early when a former partner can follow. It does not establish a dominant policy.

## Exact replay

Run `node tests/load-dormant.js /path/to/prior/server 45 72 1 nurse` against a trusted copy of the rules before the optimization. Each side earns the same opening. The test compares SHA-256 hashes of every serialized world after each 120-second replay slice and checks both private home views, the restored report and both final ownership decisions. The implementation going first alternates hourly. Timings cover replay calls, including final serialization, excluding hashing, browser rendering, HTTP, disk checkpoints and SQLite. The browser test exercises the storage and control path separately.

A gate cannot start an AI forage trip without a non-AI owner sharing its crop or an adjacent link. When all such owners are absent and no player claim is in flight, one pass per replay slice can rule out every new expedition search for the slice. Regional income, territory, supply, crop expiry, workers already away and notification order continue unchanged. Delegated simulations that can found a player nest keep the search.

Run `node --test tests/server-contact-gap.test.js`. Losing Fern hollow at second 26 leaves a loaded Sable worker on the way home. An orphaned claim at second 29 can reopen competition at Honeydew stand. At second 90 two Sable workers leave, bringing guards at sites 11 and 12 to six and eleven. Deliberately omitting the pending-claim exception left seven and twelve. The companion raid case keeps no resident. Sable still finishes the existing trip.

## One paired run on 16 December 2026

Node v24.22.3 ran one process pinned to core 4 at nice 12 on a busy shared host. Values are milliseconds, in prior / candidate order. The candidate's only change is the contact guard. Each world digest is a SHA-256 prefix.

| Day | Replay thread | Whole process | Wall | Matching world |
| --- | ---: | ---: | ---: | --- |
| 1 | 7,796 / 7,157 | 13,129 / 11,052 | 48,960 / 39,521 | 371ab273957a1e67 |
| 2 | 7,070 / 4,492 | 9,442 / 6,839 | 41,360 / 24,261 | a2feeb6825384305 |
| 3 | 3,198 / 2,689 | 4,409 / 3,908 | 14,215 / 23,062 | 24747fffcceee5d1 |
| Total | 18,064 / 14,338 | 26,980 / 21,799 | 104,535 / 86,844 | 2,160 matched slices |

Thread CPU fell by 20.6% overall and was lower in 44 of the 72 paired hours. Day 3 took longer on the wall despite consuming less CPU. Scheduling, JIT compilation and other host workloads matter. A single run of this specific lost-colony case cannot establish latency under load, active-world throughput or a player limit.

At the three day boundaries all 32 AI colonies held territory. There were 15, 11 and 8 expeditions in flight. Both restored home views matched. Regular landing ended with owner 33 and world prefix `6602b17b7a9a2e1a`. The advance relief branch ended with owner 34 and prefix `eab5f5faeef00db1`. Each branch matched on both final private views as well.
