# Whose pantry gets the next load?

Restore the [seed 73 seven-site pledge start](empire.md) at campaign second 5011. The trail from Willow Creek to Mojave Wash is on its last fruit and desert foraging has closed. The donor's workers have to eat too.

Open the Atlas at Pantry Lane and select **Share with the most urgent nest**. This replaces a single dedicated relief order. Pledges remain separate. With at least 16 sugar, Pantry Lane sends six if a receiver's stock will last at most the travel time plus 35 seconds. It ignores pantries already expecting sugar, counts worker size and climate costs, and cannot predict a local discovery or raid. When several volunteers can help, we prioritize the earliest empty pantry and then the shortest route. A distant volunteer can still act first as it must plan further ahead.

In the paired automated browser run from this checkpoint, one reload and 549 game seconds at 8× took about 70 real seconds after opening the game. Pantry Lane spent 90 sugar on emergency convoys. All seven workers survived at Mojave Wash. A later dispatch departed with just 52 seconds of stores and 50 seconds of travel. See tests/relief.py. Compare the [earlier real-time controls](../PLAYTESTS.md#two-donors-in-a-drought).

## Does every donor need this order?

Paired deterministic runs for 1,800 game seconds each, without later player orders. The seed 17 trial begins at campaign second 4499 while the 73 trial begins deeper into drought. Each row sums time with an empty pantry across all seven sites. Losses include old age. Sent counts six units per sugar convoy, including existing pledges, before social losses.

| Seed | Order | Empty nest-seconds | Total deaths | Sugar sent | Workers at end |
| --- | --- | ---: | ---: | ---: | ---: |
| 73 | Existing pledges | 524 | 19 | 30 | 49 |
| 73 | Pantry Lane dedicated to Mojave | 270 | 14 | 78 | 50 |
| 73 | Pantry Lane on emergencies | 72 | 15 | 108 | 48 |
| 73 | All volunteer | 38 | 14 | 108 | 50 |
| 17 | Existing pledges | 34 | 10 | 78 | 51 |
| 17 | Pantry Lane dedicated to Mojave | 10 | 11 | 84 | 50 |
| 17 | Pantry Lane on emergencies | 2 | 10 | 84 | 51 |
| 17 | All volunteer | 39 | 11 | 78 | 50 |

The first implementation gave Atlas list order priority. The distant home nest could occupy the route before a closer donor even had a turn. That version of all-volunteer relief produced 211 and 101 empty nest-seconds. The matching fix helped on both seeds. On 17, sharing from Pantry Lane alone still beats opening every route. More volunteers can put a slow convoy on an important bridge too soon.

Reproduce with the earned saves in the linked study. Use tests/relief-run.js with the same file for all strategies on each seed.

```
node tests/relief-run.js /tmp/shortfall-73.json 1800 house fixed hold all home
node tests/relief-run.js /tmp/empire/results/17-pledge.json 1800 house fixed hold all home
python3 tests/relief.py /tmp/shortfall-73.json --evidence /tmp/relief
```
