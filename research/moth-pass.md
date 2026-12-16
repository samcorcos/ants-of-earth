# Who gets the last Moth?

I played Oak Hollow 42 with fresh Chromium profiles at 1366 × 768. The first two minutes ran at 1×. I used 4× after that to watch the sister’s return. These are automated playthroughs. A player seeing the opening for the first time might miss the opportunity.

## Two ways to teach Worker 02

Click the **northwest savory scent**. While 01 carries protein, press **N**, then **K**. She stores the load, feeds Larva 03 and digs one chamber. Worker 02 is already a pupa and emerges at three minutes in both runs.

* On build `0552029518d0b3b10a4d`, Brood offered **Give her the moth run** at 41.53s. I chose **Repeat Moth** at 45.77s. 01 kept harvesting. A warning at 56.67s gave me a chance to leave the last portion for 02. I ignored it. At 79.33s the trail was empty. At two minutes I had two sugar and two protein. 01 served the next meal at 165.23s. 02 brought home Peach.
* On build `496c52d6451380c028cf`, I chose **Leave Moth for 02?** at 44.40s, after 01 served the first meal at 33.80s and finished the room at 41.60s. I accepted **Teach stop** at 54.53s. 01 kept Peach and left two Moth portions. At two minutes I had ten sugar and no protein. 02 brought home protein and fed a larva at 210.90s. Her sister had served the previous meal.

The new choice costs time on the next meal. It reserves no food. To replay the first choice on a newer build, click **Brood → Repeat Moth** instead of accepting the turn.

## A second decision before emergence

The Scout button lasted from 65.57s to 155.23s on the fruit run. I tried a separate action in build `0629819deb7a23d32c60`. When 01 picked up her second Peach, I paused at 73.67s. A gold **Sweet scent** was visible to her right. Clicking it changed the goal to **Next · sweet scent**. She kept the Peach and followed the scent after unloading. It turned out to be the border plum.

For a faster fourth worker, use **O → Moth → Send me** once while carrying the first Plum. When 01 carries that Moth, use **V** and click the known Plum to repeat it after delivery. Press **N** when the next larva appears. 01 can feed from stores while bringing home another Plum. The one remaining Moth still lets 02 follow her original lesson. With no hungry larva on that return she skips the stop.

I followed this route in Chromium on the same build. At 94.47s Orders said to unload before using **Send me**. The button took the order immediately. At 118.47s I had the Moth and chose Plum from Survey. I pressed **N** at 155.50s and switched to 4×. Both brood records named 01 as nurse. 02 delivered Moth. At 410.60s, with four workers and 19 sugar and three protein, I chose **Orders → Review flight**. The Atlas credited Worker 01 with the three marks. Sending the queen left nine sugar and one protein. Pantry Lane was settled by 437.20s.

## Ten-minute comparisons

The command replay uses ordinary simulation, history and campaign steps at 30 ticks per game second. Each row starts afresh. 01 takes the Moth at the northwest scent and queues N and K. The default handoff at 43.37s leaves two portions for 02. She learns the nursery stop at 54.80s. I send a queen at the first available Pantry Lane shortcut in each run. A dash means no qualifying event by 600s.

| Decision | Sugar / protein at 180s | Second meal | Three marks home | Flight | Stores before payment |
|---|---:|---:|---:|---:|---:|
| Brood, keep Moth on Repeat | 3 / 2 | 165.00 | 572.50 | 572.50 | 12 / 6 |
| Leave Moth, keep Peach | 15 / 0 | 210.80 | 585.73 | 585.73 | 12 / 6 |
| Skip teaching the nursery stop | 15 / 0 | 233.47 | 589.17 | 589.17 | 12 / 6 |
| Mark a direct trail to Peach | 21 / 0 | 210.80 | — | — | — |
| Scout at 67.90s | 3 / 0 | 210.80 | 583.63 | 583.63 | 12 / 6 |
| Scout, then bring Plum at 80.60s | 9 / 0 | 210.80 | 167.60 | 450.77 | 16 / 7 |
| Queue the east scent at 74.57s | 11 / 0 | 210.80 | 169.60 | 450.77 | 20 / 5 |
| Also mark a direct trail to Plum | 13 / 0 | 210.80 | 169.57 | 450.77 | 26 / 5 |
| East, then one extra Moth for 01 to serve | 9 / 0 | 171.23 | 203.30 | 411.20 | 19 / 4 |

In the last run the third mark came home 33.70s later. The queen left 39.57s earlier. Raising the fourth worker controlled the departure. The flight spent ten sugar and two protein, and settled Pantry Lane at 437.20s. To mark either fruit, use **Orders → map icon → Direct → Set trail**.

The last-load warning offers another way through. Choose **Brood → Repeat Moth**, then click the near sweet scent at 61s during the second Moth return. Teach the nursery stop and choose east while carrying the second Peach. Taking **N** at 156s advances the second meal from 210.80s to 172.17s and the flight from 450.77s to 412.13s. 02 brings Moth at 201.20s either way.

## When another turn costs the shortcut

Mark direct paths to Moth, Peach and the newly found Plum as each becomes available. Turn east on the third Peach at 92.10s. Letting 01 repeat Plum brought three marks home at 187.13s and sent the queen at 450.57s with 30 sugar and five protein. Alternating the two fruits on each load until 02 emerged added one sugar at three minutes. It left 01 repeating Peach. At ten minutes only two marks had come home. Starting the alternation one Peach earlier left her repeating Plum and still paid for a flight at 450.57s.

## Replay

Run from the repository root with Node 24, Chromium and Python Playwright installed. The browser script follows visible buttons and painted scent labels. Space pauses the short scent choice for a screenshot. Browser timings vary with input and rendering. Use the command script for the exact comparisons.

```sh
node --test tests/moth-pass.test.js
node tests/moth-pass.js
node tests/moth-pass.js keep swap swap2 wait waitFeed
npm run build
python3 tests/moth-pass.py /tmp/moth brood
python3 tests/moth-pass.py /tmp/moth fruit
python3 tests/moth-pass.py /tmp/moth east
python3 tests/moth-pass.py /tmp/moth ration
```
