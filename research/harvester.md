# When waiting saves food

**Red harvester → Lineage → Pace departures** lets the colony regulate departures through contact with returners. One pioneer may go. Each completed delivery allows another forager outside until the encounter fades. A long fruit trail can therefore slow recruitment even when the destination still holds food. A heavy load still admits its partner and the two-sugar emergency threshold releases the crew. Scouts, guards, direct control and nursing remain available.

Foraging by red harvesters (Pogonomyrmex barbatus) is sensitive to encounters and dry conditions. See [Davidson and colleagues' analysis code](https://github.com/jacobdavidson/ants-spatial) and [the task allocation study repository](https://github.com/dasbillu/02_bead_data). The repositories were accessible. The publisher blocked direct retrieval of the [related study on foraging regulation](https://doi.org/10.1371/journal.pcbi.1002670). No measured parameters are inferred from those repositories. This model substitutes recent completed deposits for direct contacts and represents reduced water loss as lower energy expenditure for an idle worker at home. The 12 and 25 second windows and 45% reduction are game rules.

## Same openings through heat

Use an established seed colony, set a 32 sugar target and observe it from second 2130 for 460 simulated seconds. Five seeds were tested with and without pacing. These are small samples. No starvation occurred. The first run used a frozen working tree during the harvester integration.

| Seed | Minimum sugar, ordinary / paced | Loads, ordinary / paced | Estimated sugar saved resting |
| --- | --- | --- | --- |
| 42 | 17 / 11 | 28 / 22 | 12.6 |
| 73 | 6 / 12 | 30 / 25 | 12.7 |
| 12 | 20 / 12 | 31 / 23 | 13.6 |
| 17 | 20 / 9 | 30 / 23 | 11.4 |
| 1234 | 26 / 26 | 29 / 26 | 7.2 |

Waiting saved metabolic energy everywhere but often cost more in missed food. On seed 42, focusing the fourth patch reversed the minimum from 13 without pacing to 19 with it, though the latter ended with seven fewer sugar. Inspect traffic, distance and what else needs the same labor. Browser verification exercised activation, reload, resting through one sugar of savings and releasing the workers.

```
node tests/harvester-run.js /tmp/warm 42 73 12 17 1234
python3 tests/harvester.py /tmp/warm-73.json --evidence /tmp/pace
```
