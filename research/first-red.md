# Did a routine opening reveal Red?

This was a headless check of Worker 01's first three minutes in the v7 integration tree on 2026-12-16 UTC. I used seed 42, the trail species and six orders in each of Oak, Lean and Crossing. Each run stopped when the second worker emerged. There was no foreknowledge of Red in the orders. No scout was placed at a chosen intercept point.

To replay, click the starting sweet scent for Repeat or Shift-click for one delivery. “East” means the nearest **other** sweet scent east of home. I selected it using the visible type and distance alone. That was #7 in Crossing. For two-step starts I issued the second order on the tick when the first finished, then left Worker 01 alone. Both campaign and yard advanced at 30 ticks per second.

| Orders before the second worker | Closest Red in Oak | Closest Red in Lean | Closest Red in Crossing | First sight in Crossing |
| --- | ---: | ---: | ---: | ---: |
| Repeat starting sweet | 681 | 983 | 412 | None |
| Dig, then repeat starting sweet | 553 | 962 | 398 | None |
| One sweet delivery, dig, then repeat starting sweet | 729 | 916 | 34 | 113.8 s |
| One moth, feed, then repeat starting sweet | 734 | 1011 | 523 | None |
| One sweet delivery, then repeat east | 500 | 654 | 33 | 26.0 s |
| Repeat east immediately | 486 | 803 | 182 | 6.4 s |

Distances are yard units between workers outside. Personal sight is under 380. There were three contacts in 18 openings, all in Crossing. No worker saw through a tunnel while digging. After digging between the first two trips, 01 finished her Repeat and spotted a Red scout while searching on Auto. Shadowing at 115.5 seconds discovered a beetle at 116.6. Leaving her on Auto found a different fruit at 122.4, followed by a tie at 124.2. The default Oak and Lean openings gave a busy player time to work. These results establish no general contact rate across seeds or players.

## The carrier that Repeat could hide

With Repeat east immediately, the first visible worker picked up sugar. At 8.0 seconds she was 227 units away. The field card said “No free worker near this trail.” Clicking the carrier directly still worked. The game now offers to **End Repeat & shadow** or **Keep hauling** while the carrier is personally visible and 01 is still empty-handed. Leaving the route alone deposited sugar at 29.5 seconds and started another trip. Shadowing at 8.0 or 10.5 showed a new moth, revealed Red's entrance at 15.2 and enabled [Watch exits](gate-review.md) at 17.1. Remaining there cost 35% strength at 23.8.

This decision depends on when the trails meet. Starting east after the first sweet delivery gave 01 less than a second before pickup. At 31.0 seconds both carriers had sugar. An attempted shadow order left both 01’s cargo and her Repeat in place. On the next pass at 54.5 seconds she had empty jaws and could shadow a carrier again. Shadowing led into a fight at 57.8. Continuing the route led into a fight at 58.4, followed by a new pickup on Auto at 68.6.

I held back three short Crossing pairs for a check on the route. Red wood ant 69, Red harvester 77 and Leafcutter 314159 all produced the same opening. Continuing the eastern Repeat yielded six sugar and one delivery at 31 seconds. Shadowing at 8.1 seconds made the same 15.2 second gate discovery and cost a wound at 23.8 if the worker stayed there. The pantry still held four sugar. Crossing uses fixed food positions, so these pairs check the controls across species without demonstrating different strategies for them.

[The earned replay](../tests/first-carrier.test.js) checks both choices, saving before the decision and stale clicks after a redirect or pickup. [The distance check](../tests/shadow-distance.test.js) covers a later case in which only a sister could see Red. Neither test answers whether an unfamiliar player notices a decision that can close in under three seconds. Test at 1× and ask what retaining the route would have changed.
