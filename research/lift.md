# Let the pair finish?

Run `node tests/policies.js --standing --lift --details`. In Lean 73 the sixth worker emerges at 645.5 seconds. At the next whole second, Worker 01 is waiting at Beetle #10 and 02 is on her way. Workers 03 and 05 already carry protein. Workers 04 and 06 are scouting.

After building, run `python3 tests/focus-pair.py` to replay the choice at 1440 and 1024 pixels wide. It uses `node tests/policies.js --standing --lift-save` to earn the same opening. The client wraps that yard in a fresh region at 10:46. Neither side accrued regional history before that point.

The colony has three sugar, three protein and no hungry larva. The only known fruit has six portions and an alarm. Orders estimates about 73 seconds for a trip from the gate if the worker follows the learned walk out and chooses her way back. Direct marks both legs for an estimated 29 seconds.

**Send colony** on Plum #18 says **Breaks #10 pair**. Try it. The two hunters and both scouts turn toward the plum. Workers 03 and 05 keep their loads. Try again, staying with 01 through pickup. The two new protein loads are on their way at +8.6 seconds. At +9 the plum still has an alarm and only four portions left. Send the colony now and the two hunters finish their deliveries.

Try taking control with **T** while 01 waits. Press **C**. The game confirms a sister is already coming, so no extra worker leaves. Look at the plum order. The button now says **Risks #10 pair**. It can recall 02 even though 01 is still waiting. In the replay 01 is alone at +12 seconds. Without the fruit order they lift at +8.6. In a separate two-worker test, focusing a second beetle sent the helper back to her original partner because nobody else could join her. Adding a third free worker split the pair.

| Choice | Orders | Loads +3 min | Sugar +3 min | Empty seconds | Total loads | Final sugar / protein | Workers lost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Auto | 0 | 24 | 23 | 0 | 101 | 7 / 7 | 0 |
| Focus Plum #18 | 1 | 13 | 6 | 21 | 104 | 16 / 6 | 0 |
| Fixed 32 | 1 | 26 | 27 | 0 | 103 | 11 / 7 | 0 |
| Focus Beetle #10 | 1 | 22 | 20 | 41 | 112 | 14 / 15 | 0 |
| Wait for pickup, then Focus Plum #18 | 1 | 17 | 10 | 20 | 107 | 19 / 7 | 0 |
| Mark Direct on Plum #18 | 1 | 24 | 23 | 0 | 99 | 3 / 7 | 0 |
| Mark Direct and Focus Plum #18 | 2 | 23 | 21 | 0 | 111 | 27 / 7 | 0 |

Every run holds through cooling with ten workers and no losses. The table follows 01 on Auto. Every branch uses the same initial trip and chamber rule, including Auto. All branches start with the same 22 deliveries. Measure the first three minutes from 646 seconds even if the player waited. Empty seconds are whole-second samples from that decision through minute 30. Loads combine sugar and protein. These are isolated yards without regional raids or queen departures.

Focusing the beetle brings in the most loads, including 15 protein left unused at the end. The pantry has no sugar for 41 seconds. By comparison, the marked plum rush delivers one fewer load, keeps sugar above zero and ends with 13 more sugar.

Waiting for pickup beats the immediate plum rush by four loads in the first three minutes and three by minute 30. Both choices empty the pantry for about 20 seconds. To change the route, use **Plan trail → Direct → Set trail**. Marking it alone lets 01 finish the beetle and unload plum sugar at +60.5 seconds. Combining it with a rush breaks the pair. Worker 02 collects a plum at +14.5 seconds. Worker 01 gets no plum and later lifts the beetle with 06 at +43.5. The combined order gives up three early deliveries against Fixed 32 but ends with 16 more sugar.

This is one known alarm and one long trail. For the broader comparison, use `node tests/policies.js --standing --all-sources --details`. It tries each food visible at six workers as a single assignment. The delayed order and the two-command route above stay separate. For the three standard policies it also reports how often another policy ends with more sugar without sacrificing survival, cooling, protein, workers, losses, deliveries, time with food, brood meals or sugar at three minutes after the order.
