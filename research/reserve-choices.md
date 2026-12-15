# When is it worth sending everyone?

## At six workers

Run `node tests/policies.js --standing --details` for one instruction or `node tests/policies.js --standing --renew --details` for a player who keeps choosing the next fruit. The latter is a deliberate attempt to break the result of the former.

Each opening follows the first nearby sweet scent, delivers a load and digs up to two chambers. At the first whole second with six adults and known fruit, branch the same position. Keep the same building rules through minute 30. Auto makes no foraging change. Focus selects the nearest known sweet patch once. Fixed 32 sets a reserve once. Renew checks once a second, picking the nearest known fruit whenever Focus ends. The first selection counts toward its orders. None of these runs uses the Atlas, a daughter's pantry or a regional raid. The local rival remains active.

The six seeds were 42, 73, 1234, 12, 20 and 77 on each of Oak, Lean and Crossing. Each policy survived and held a complete hot spell in all 18 runs. Sugar and loads are means. The last column counts individual deaths across the 18 runs. Loads include the common opening.

| Policy | Sugar after 3 min | Sugar at minute 30 | Loads | Workers lost |
| --- | ---: | ---: | ---: | ---: |
| Auto | 22.8 | 17.2 | 102.7 | 5 |
| Focus once | 26.3 | 17.3 | 102.7 | 4 |
| Fixed 32 | 26.9 | 16.1 | 102.0 | 4 |
| Renew Focus | 41.4 | 62.9 | 125.4 | 3 |

Within the first three policies, Auto finished behind an equally viable opponent on sugar in 9 openings, Focus in 11 and Fixed 32 in 13. Auto delivered at least 91.6% of the best single order in every pairing. Reproduce the reversal on Crossing. On seed 42, Auto, Focus and Fixed 32 had 23, 27 and 29 sugar after three minutes, then 12, 6 and 0 at minute 30. On seed 12 they ended with 6, 24 and 16. Both a rush and an early reserve can pay, and both can leave too little for later.

**Repeating the order exposed a failure.** Renew finished richer than Auto on every seed in every yard. It took 4 to 6 orders, averaging 5.1. On Oak 1234, Auto delivered 99 loads and ended with 8 sugar. Five Focus orders delivered 149 loads and left 108 sugar. That is only 66.4% as many deposits on Auto. Mean scouting fell from 3,926 to 2,059 worker-seconds, but so did time outside, from 8,098 to 7,458. Less scouting did not produce a measurable penalty on survival or heat in this sample. A good result for single orders cannot justify calling the repeated strategy balanced.

## An immediate reason to keep a worker back

Run `node tests/heat-story.js` with the archived position in Three plums before the raid. A raid is 36 seconds out. Sending the colony to the distant peach leaves the gate open and loses six sugar. Auto, a single personal peach trip and sending everyone to the nearby plum each hold through cooling. The Orders panel now counts redirectable workers and warns of the approaching raid before a rush. Specialized jobs, repeat hauls and workers already carrying food are excluded from the count. This answers one tactical question in one historical position. It leaves the advantage of repeated Focus in ordinary yards unresolved.

## The last free forager at Rose

Run `node --test tests/rose-labor.test.js`. Launch from the earned seed 42 colony, enter Rose after 36 seconds and wait another 180 seconds. Give #01 Nurse duty, enable aphid protection, and wait 25 seconds for #02 to take the stem. Fork the next minute. A third worker emerges late in the window.

| Choice | New deliveries | Sugar left | Aphids lost since landing |
| --- | ---: | ---: | ---: |
| Leave the nurse and tender in place | 0 | 8 | 6 |
| Release the tender | 2 | 12 | 7 |
| Send #01 for one load from patch 4 | 1 | 10 | 6 |
| Change #01 to General | 1 | 10 | 6 |

A tender used to count as both a potential gatherer and a potential nurse while committed to the stem. The Habitat panel now warns before that last assignment. The worker roster, inspector and Orders panel acknowledge the commitment. The player can retain the tender and change who feeds the colony, or take an extra harvest at the risk of another aphid.
