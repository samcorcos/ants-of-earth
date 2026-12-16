# When is it worth sending everyone?

## At six workers after the shorter first dig

Run `node tests/policies.js --standing --details` for a single order and `node tests/policies.js --standing --renew --details` for a player who always chooses another fruit. The results below use the five-second first chamber and a 30-minute isolated yard. No one mounts a regional raid or launches a queen. The Pantry Lane race later in this note tests those consequences separately.

Each opening follows the first nearby sweet scent, delivers a load and digs up to two chambers. At the first whole second with six adults and known fruit, fork the same position. Auto keeps its scaled reserve. Focus calls free foragers to the nearest known fruit until it runs dry. Fixed 32 changes the reserve without choosing a patch. Renew always chooses the nearest known fruit again as soon as the old order expires.

All policies survived and held a complete hot spell on seeds 42, 73, 1234, 12, 20 and 77 in Oak, Lean and Crossing. Sugar and loads are means over 18 openings. Losses count individual deaths across the 18. See [all single-order pairs](../PLAYTESTS.md#does-one-standing-order-win).

| Policy | Sugar 3 minutes after orders | Sugar at minute 30 | Loads | Workers lost |
| --- | ---: | ---: | ---: | ---: |
| Auto | 22.9 | 17.6 | 104.2 | 1 |
| Focus once | 28.8 | 16.1 | 103.2 | 4 |
| Fixed 32 | 28.1 | 15.2 | 102.9 | 3 |
| Renew Focus | 42.5 | 58.2 | 124.3 | 2 |

Auto finished with less sugar than another single order in 9 openings, Focus in 10 and Fixed 32 in 14. Default deliveries stayed within 2.9% of the best single order on each seed. In Oak 12 the early lead of Focus and Fixed 32 (42 and 30 sugar to Auto’s 24) reversed at minute 30 (18 and 20 to Auto’s 27). In Lean 12 they still finished ahead (13 and 12 to Auto’s 10). On Crossing 1234 all three had 23 after three minutes. Only Auto still had double digits at 30 minutes (13, 5, 0).

**Renewing Focus won on sugar in every isolated yard.** It took four to seven orders, averaging five. On Oak 1234, five orders yielded 71 sugar and 131 deliveries against 23 sugar and 107 deliveries on Auto. Auto’s lowest delivery ratio against renewals was 79.0% in Crossing 20. Renew cut total time spent scouting from an average 3,954 worker-seconds per opening to 2,016. This saved effort when the only test was a stocked pantry. The regional and survival consequences need separate challenges. The Pantry Lane race below starts earlier, while a single nursery meal still changes the launch window.

## An immediate reason to keep a worker back

Run `node tests/heat-story.js` with the archived position in Three plums before the raid. Red enters the yard after 16 seconds and can steal sugar at 36 seconds. Sending the colony to the distant peach leaves the gate open and loses six sugar. Auto, a single personal peach trip and sending everyone to the nearby plum each hold through cooling. The Orders panel now counts redirectable workers and warns of the approaching raid before a rush. Specialized jobs, repeat hauls and workers already carrying food are excluded from the count. This answers one tactical question in one historical position. It leaves the advantage of repeated Focus in ordinary yards unresolved.

## The last free forager at Rose

Run `node --test tests/rose-labor.test.js`. Launch from the earned seed 42 colony, enter Rose after 36 seconds and wait another 180 seconds. Give #01 Nurse duty, enable aphid protection, and wait 25 seconds for #02 to take the stem. Fork the next minute. A third worker emerges late in the window.

| Choice | New deliveries | Sugar left | Aphids lost since landing |
| --- | ---: | ---: | ---: |
| Leave the nurse and tender in place | 0 | 8 | 6 |
| Release the tender | 2 | 12 | 7 |
| Send #01 for one load from patch 4 | 1 | 10 | 6 |
| Change #01 to General | 1 | 10 | 6 |

A tender used to count as both a potential gatherer and a potential nurse while committed to the stem. The Habitat panel now warns before that last assignment. The worker roster, inspector and Orders panel acknowledge the commitment. The player can retain the tender and change who feeds the colony, or take an extra harvest at the risk of another aphid.

## One daughter with three kinds of care

The full `node tests/delegation-diff.js` comparison failed on 2026-12-15 at the old assertion that leaving a daughter alone would produce zero chambers. The default now gives newly founded daughters a single starter order. Creating a starting fixture with `--fixture` exits before this comparison. The old no-construction case is still available through Leave the first chamber to me.

Repeat from an earned seed 42 colony after a normal Pantry Lane landing with a supply convoy in flight. Run each choice for 30 minutes, loading saved state at +5, +240 and +905 seconds. Compare the world observed from Oak with the world observed from Pantry. For continuous care also visit and return every minute. Exclude the camera selection and localized alert log from the comparison.

| First instruction | Workers | Chambers | Deliveries | Last 5 min | Seconds at zero sugar | Held heat |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Leave the first chamber to me | 4 | 0 | 52 | 11 | 0 | No |
| Default starter chamber | 7 | 1 | 75 | 12 | 0 | No |
| Delegate care | 10 | 2 | 102 | 18 | 0 | Yes |

All seven runs agreed within each policy. The last five minutes show fresh deliveries in every case. Zero sugar was sampled once per second. This failure was a stale expectation about construction. It supplied no evidence of a broken foraging loop. One pantry site and one opening say little about repeated raids, scarce prey or extreme weather elsewhere.

## Start competing for Pantry Lane at 03:00

Run `node tests/policies.js --standing --race --details`. This is a campaign with a real Red colony, brood, launch requirements and a region. Each Oak seed follows the same opening until the two-worker decision at 180 seconds. Then run each branch to 27:30. Check for a flight every ten seconds unless specified. Use the first founder at the normal price. Reading across a row, the times are elapsed simulation seconds, rounded to the nearest whole second. Sugar and workers count the home nest only.

| Seed | Choice | Rushes | First meal | Six workers | Launch | First to settle | Home workers | Sugar | Held heat |
| --- | --- | ---: | ---: | ---: | ---: | --- | ---: | ---: | --- |
| 42 | Auto | 0 | 170 | 606 | 610 | Us 645 | 10 | 26 | Yes |
| 42 | Once | 1 | 170 | 606 | 610 | Us 645 | 10 | 25 | Yes |
| 42 | Renew | 6 | 170 | 795 | — | Red 966 | 10 | 89 | No |
| 42 | Renew and one moth | 6 | 170 | 779 | 850 | Us 885 | 10 | 83 | Yes |
| 12 | Auto | 0 | 208 | 606 | 610 | Us 645 | 10 | 24 | Yes |
| 12 | Once | 1 | 244 | 607 | 610 | Us 645 | 9 | 23 | Yes |
| 12 | Renew | 5 | 582 | 855 | 860 | Us 895 | 9 | 85 | Yes |
| 12 | Renew and fly immediately | 6 | 582 | 855 | 855 | Us 890 | 10 | 81 | Yes |
| 1234 | Auto | 0 | 154 | 628 | 630 | Us 665 | 10 | 15 | Yes |
| 1234 | Once | 1 | 154 | 631 | 640 | Us 675 | 10 | 11 | Yes |
| 1234 | Renew | 6 | 154 | 619 | 620 | Us 655 | 10 | 70 | Yes |

The seed 42 fork is **after** the first meal. At 03:00 one larva still needs protein and the pantry holds none. Send the colony to the peach. In the fourth branch, also use **Send me → Once** on Moth #2, then let the worker return to Auto at the next idle check. Both branches pick new fruit for the colony six times. Spending one worker’s time on a moth costs six final sugar and changes both territorial control and heat survival. The quickest settlement came from Auto.

Renew is strong on the other two seeds. In seed 12 it delays the first meal by 374 seconds but still wins the site. On 1234 it settles ten seconds before Auto and ends with 55 more sugar. These were deliberately selected challenges, not a frequency estimate. The earlier opening's one-second loss on seed 12 and very late first meal on 1234 **did not reproduce** after the digging and brood changes. Use the current results when comparing strategies.

The UI position is reproducible with `node tests/policies.js --standing --race --fixture`. The earlier desktop replay expected two hungry larvae and Moth #16. It failed on this opening. Run `python3 tests/desktop-orders.py` after building to check the actual lead and both orders before following the raid warning.
