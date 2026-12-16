# Whose guard is waiting for the fig?

**Dry creek’s field worker** can now learn where to wait when her player teaches the first successful fig trail. The choice appears beside Teach trail after a real main crop delivery and before automatic departure. A seed trail still uses plain teaching. Selecting a plan spends nothing until the player confirms it. Teach trail, or T outside the selector, sends one order. H calls her home. Wait, Follow colony policy and steering remain available afterward.

A completed solo summer can offer one reminder. An active gate watch suggests Crop + recall. Two or more loads on the current or last repeat suggest waiting by the crop. The hint is local to that flight. It selects nothing. Every qualified player who walks the same route has the same choices. Only the public nest and chosen order go to the server, with the existing order key and ground ID where required. The server checks site ownership, the actual delivered trail and policy. It derives the route from its own worker. A forged summer can influence the tip. It cannot earn a route, move a guard, unlock a plan or pay out food.

## Same two players, three bets

Run `node --test tests/server-first-route.test.js`. In a fresh seed 42 world with resident colonies, two players independently qualify and settle 5 and 6. The western player switches to Harvest, walks straight to the fig, switches back to Guard at second 15 and teaches at 19. Restart at 27. Compare the same players at second 59. Figures are stock earned on this field by west and east, excluding passive production.

| Teach | East sends forager at 40 | East sends two claims at 45 instead | East raids at 31, then forages at 40 |
| --- | --- | --- | --- |
| Wait at home | 4 / 4 | West holds, 0 guards | 4 / 4 |
| Wait at crop | 8 / 0 | East captures, 1 guard | 8 / 0 |
| Crop + recall | 8 / 0 | West holds, 0 guards | 4 / 4 |

Leaving early commits one guard while the fruit grows. Five must remain at departure. Under Guard, the worker retraces her trail before pickup for a hostile raid, claim or siege here. In the double claim she returns at 53. In the feint she gives up the fig. A loaded worker finishes her return. An existing threat can keep her home altogether. The opponent sees the wait and turn, but cannot read her standing instructions. A later switch to Harvest ends automatic recall.

The combined order buys time, without a speed bonus. Teach and Wait together at 39 win the same fruit as the old pair of orders both received at 39. Delay the second order to 40 and west splits the harvest. Even the combined order at 40 is too late. This is one reproducible timing boundary, not a win rate or a human usability study.

To reproduce a genuine recommendation, run `node tests/first-route-save.js`. This extends the earned summer-v6 save at 1800.33 seconds. Worker 02 repeats the known cricket patch, completing load two at 1871.23. The local hint changes from generic to waiting at the crop. The client test gives the second profile the original save and deliberately chooses recall for the first, against that suggestion.

After building, run `python3 tests/frontier-first-route.py --screenshots /tmp/first-route` for the two local profiles, live HTTP order, keyboard selection, compact panel and raid diversion. Only the test clock is stepped. Existing `tests/frontier-wait.py` exercises the separate controls.
