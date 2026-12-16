# Who was waiting at five minutes?

I replayed [#17](https://github.com/samcorcos/ants-of-earth/issues/17) on the v7 integration tree on 16 December 2026 UTC. Run `node tests/opening-labor.js` or add `sweet moth` for just the two Oak runs. Each starts a fresh seed 42 pavement ant colony. At 0:05 I clicked the first sweet scent or the northwest moth once, with the usual Repeat behavior requested in the [owner’s account](../PLAYTESTS.md#first-account-from-the-owner). Dig means I also ordered excavation immediately after the first sweet delivery. These were headless commands at 30 ticks per game second. They do not measure the experience of waiting in a browser.

**All four workers reporting “Reserves full” were Red.** The simulation stores both colonies in one list. The runner splits that list by allegiance, counts actual deliveries and samples both colonies at the same ticks. Each side had its own food and brood.

| At 5:00 | Our sugar / protein | Deliveries / meals | Our workers | Red sugar / protein | Red workers at full reserves |
| --- | --- | --- | --- | --- | --- |
| Oak sweet | 21 / 3 | 16 / 2 | Both foraging | 12 / 6 | 4 of 4 |
| Oak moth | 11 / 4 | 12 / 2 | One returning, one in a tunnel | 12 / 6 | 4 of 4 |
| Lean sweet | 3 / 6 | 11 / 2 | One returning, one foraging | 10 / 6 | 0 of 4 |
| Crossing sweet | 9 / 4 | 11 / 2 | One foraging, one returning | 10 / 6 | 0 of 4 |
| Oak sweet then dig | 12 / 0 | 7 / 0 | One manual, one scouting | 12 / 6 | 4 of 4 |

The early Auto targets are 12 sugar and six protein. Expected loads can cover a shortfall. Further deposits still count. In Oak, Repeat stored 11 peach loads by 3:19. Sugar stood at 15, 20, 23 and 21 at minutes two through five. Red stored 18 loads, fed three larvae and had both targets met at 5:00. Once the next expense creates demand, an idle worker can select a new job on her next check.

The first moth delivered protein at 25.97, 48.60 and 71.23 seconds. The first brood meal came at 80.87 seconds versus 210.70 on sweet. The pupa already present at the start emerged at 180 seconds in both runs. By minute five, the next larva fed in the moth run had completed 91% of pupation, versus 37% on sweet.

None of the player’s Auto workers spent two consecutive ticks idle after the first click. Dig left 01 awaiting manual orders from 32.57 seconds. Automatic work can still leave the **player** with little to decide. A human replay should test whether the first delivery gives a reason to change route, tend brood or teach a sister. Raising pantry targets cannot establish that.
