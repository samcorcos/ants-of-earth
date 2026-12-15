# Scout now or dig first?

The [first summer tournament](tournament.md) found five workers at minute nine in every Oak start. The opening orders had already decided much of the growth schedule. The player can trade an earlier survey for later recruits.

## Try the fork

Take the peach east of home and the moth to the northwest. Feed the larva at 1:15. At 1:30, dig a chamber or put Worker 01 on Scout in her inspector. Compare Brood and the map at 3:00. The first sister emerges in both games. She was already a pupa when play began.

At 4:10 the scout's queen has been waiting about 49 seconds. Switch Worker 01 to General and tell her to dig. Her travel time adds to the delay. If she has a load, the order waits until after delivery. Watch the counter at the queen and the time left at the dig site. On the other branch, the first chamber opened at 2:03 and the queen is already preparing her next egg.

## Paired observations

Run `node tests/egg-choice.js 8` for eight Oak pairs. Each pair shares its state through 1:30. The dig branch returns to Auto at 2:05. Both use Auto at 5:10, Dig at 5:40 and Auto at 6:55. Times are the first whole-second observations after the event. The count of discovered food patches includes exhausted patches. Finding one does not establish a supply line.

| Observation | Dig at 1:30 | Scout until 4:10 |
| --- | ---: | ---: |
| Patches seen at 3:00 | 2 | 7–11 |
| First chamber | 2:03 | 4:55–5:01 |
| Fifth worker | 8:36–8:49 | 10:07–10:11 |
| Workers at 9:00 | 5 | 4 |
| Patches seen at 9:00 | 4–7 | 9–14 |
| Eighth worker | 13:25–13:39 | 15:01–15:06 |

The eighth worker came 83–101 seconds later in the scout branch of each pair. Delaying excavation while continuing ordinary foraging in a separate check also yielded four workers at minute nine. The delay follows from space. Scouting itself carries no growth penalty. For another approach, dig first and send the new sister to scout after 3:00. Her shift can recover much of the lost information when two workers can maintain the food supply.

## Where the time goes

Workers and brood share space. Three of the first four places start occupied, so the first egg fills the nursery at about 1:40. The next egg needs space at about 3:20. Emptying a larval slot by pupating or emerging moves its occupant into another stage and leaves occupancy unchanged. The queen can wait on one egg. Once she lays it, another cycle takes about 100 seconds. With uninterrupted laying, the egg destined for Worker 08 needs a second chamber by about 8:20.

An ordinary egg hatches in 55 game seconds. A worker carries protein to a larva and serves a six-second meal. Pupation takes 240 seconds without another meal. That gives an estimate of about five minutes per worker from egg to adult with prompt feeding. A pupa has a reliable emergence time. Egg and larval timing depends on space, food and labor. Opening estimates assume no transfers, special feeding orders or deaths.

The stages reflect complete metamorphosis. The clock, capacity, single pending egg and meal costs are game rules. See the [biology notes](pavement.md) for limits on claims about real ants. The [regression tests](../tests/egg-window.test.js) compare the displayed clock with actual laying, queued work, travel, the final second of digging, held places and sugar shortages.
