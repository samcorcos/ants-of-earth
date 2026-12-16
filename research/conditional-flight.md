# A queen Rose couldn’t afford

I gave [the first Rose Garden colony](first-release.md) independence when its first chamber opened on Auto. I kept Oak Hollow and let Rose choose a destination, a mate and a departure. This was the seed 42 transport campaign. All times are elapsed simulation seconds.

At 1483 seconds Rose announced a Canopy flight to Willow Creek in 45 seconds. It had six workers, 22 sugar and 5 protein. The queen would take 10 sugar and 2 protein. Rose also wanted to retain 12 sugar and 2 protein. Its plan set nothing aside.

At 1490 seconds, Rose had only 21 sugar. The queen stayed home. The original warning disappeared without explanation. The Atlas now gives the current stores and the cancellation thresholds. Field reports record a withdrawal when an available destination becomes unaffordable. They stay available even if you release your only daughter before the chamber lesson appears. The launch rule still checks once each second. These numbers are game rules.

## Two chances to intervene

At 1503, with the first flight already cancelled, I could still **Back this branch instead**. I handed Oak to its own workers for free, launched from Rose at the original departure time of 1528, and controlled Willow Creek at 1578.1. I had 24 sugar left at Rose. Waiting instead left 32 there and Willow still unoccupied. In that history Rose announced a second try at 1541 with 23 sugar and 7 protein.

For that second flight, a reunion from Oak took 25 seconds and cost 12 sugar. I tried three responses to the same notice. The table shows control and stores at 1636.1.

| Decision | Oak Hollow | Rose Garden | Willow Creek |
| --- | --- | --- | --- |
| Let Rose fly | Mine, 25 sugar | Independent, 30 | Independent, 5 |
| Reunite at 1561 and launch Canopy from Rose at 1586 | Mine, 13 | Mine, 26 | Mine, 5 |
| Reunite one tick later | Mine, 13 | Mine, 26 | Independent, 5 |

A reunion arriving on the departure tick took precedence. One tick later the queen had already left, even though the Atlas still rounded the remaining time to 25 seconds. The advice changed from **Reunite now** to **Reunion cannot stop her**. All three Canopy queens produced the same local climate cost of −13% against −15% expected. Here the choice changed control and reserves without changing the worker’s inheritance. I used a headless replay for the one-tick boundary. It does not establish that players can judge that deadline in real time.

## Replay

```sh
node tests/release-opportunity.js /tmp/rose
node tests/kin-supplies-run.js /tmp/rose
node --test tests/kin-supplies.test.js
```

Use `--prepare` on the second command to stop after the four snapshots for the warning, withdrawal and two decisions. Use `--prepared` to replay just the five responses from those saves.
