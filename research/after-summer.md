# What opens after the first summer?

The old 1× browser run on e828152 stopped at 30:00 with 10 workers and 14 sugar. At 28:00 the nest had 38 sugar. No new deliveries came in between those checks. The Journal called out a rival retreat and estimated another 1:42 of food. The old cutoff missed the first possible windfall by less than a second.

## Replaying a decision

Use a local browser build. These commands use keyboard and mouse, the normal colony clock and an isolated Chromium profile per branch. They need no player data.

```sh
npm run build
python3 tests/playthrough.py --speed 4 --after-summer /tmp/season --screenshots /tmp/season/images
python3 tests/playthrough.py --speed 4 --resume /tmp/season/1140.json --after-summer /tmp/rose --branches garden auto --until 28
python3 tests/playthrough.py --speed 4 --resume /tmp/season/1440.json --after-summer /tmp/pantry --branches house auto --until 28
```

These are examples for the current client. The reference run below predates the five-second opening dig and the new repeat action. The script now uses Shift for its two one-trip pickups. Check the Atlas before choosing a checkpoint on a new run.

The first command after building saves each minute from 16:00 through 30:00 using **Save here**. File names are target seconds. The console prints the exact saved clock because the simulation advances until the menu opens. Each comparison restores the same save separately, with the colony paused. The default comparison keeps the existing duties on Auto or opens Orders → Standing orders → Search → Fan out. Fan out affects the next search leg. It does not instantly recall workers already on a trail.

The optional `garden` and `house` branches choose the first regular **Delegate founding** button in Rose Garden or Pantry Lane, respectively. If the chosen site is unavailable the test fails with the dispatch details. The branch never substitutes another site. Use an earlier checkpoint to catch a closing opportunity.

Each branch writes a JSON Lines file with colony readings, visible fruit, Journal guidance, recent events and daughter nest counts every 15 colony seconds. The minimum sugar reported is the lowest sampled balance. The last save records the state after pausing near the end. A lost colony ends that branch early.

## The Rose Garden race

I played the desktop bundle with SHA-256 `8006d5a3d768ab1d490cb842ab4f5bd681e803630eb75c788df30a27d65eb598` on seed 42 at 4× with a 1440 × 900 viewport. I restored the actual browser saves at 346.5s, 1200.9s and 1380.4s. These restores covered a checkpoint check, a route that ran out between the HUD read and opening Orders, and an interrupted browser run. The six-worker Atlas invitation appeared at 10:09. By 12:21 I had seven workers, 21 sugar and 38 deliveries, matching the earlier 1× cooldown check.

At 19:00.9 Rose Garden was still wild. My colony had 47 sugar and seven protein. Red launched at 19:05 and landed at 19:55. A regular flight takes 35 seconds. A player waiting for Red's departure needed to launch **before 19:20**, less than four real seconds at 4× unless they paused. The balance was ample. The useful decision was whether to launch before the alert. Pantry Lane was still wild at 20:00.9. Willow Creek can only be reached via one of these two sites.

## The last departure

Red's second flight left at 23:53. The 24:01 checkpoint held ten workers, 39 sugar and seven protein. At 24:05 the in-game notice still said “Red queens heading for Pantry Lane · 50s”. That was the original flight duration. Red actually had 38 seconds left. A normal 35-second queen needed to leave **before 24:08**. At 4× the player had less than a real second to act at that point. View opened the Atlas, which pauses the clock.

Red settled at 24:43. Both approaches were closed before my workers won Summer survivors at 26:57. The first heat victory is a poor time to begin thinking about expansion. The useful warning at 24:05 would have named the deadline to leave and offered to open the paused site.

## The price of leaving on time

I restored each of the two earlier checkpoints twice. In one copy I launched a regular queen immediately for ten sugar and two protein. I left the other copy alone. From then on I gave no further orders in either copy. These controls diverge from my initial run, where I continued to check fruit priorities every 30 seconds.

The Rose Garden queen landed at 19:36. Red turned back at 19:55. The Pantry Lane queen landed at 24:36, seven seconds ahead of Red.

At 19:00.9 five workers said “Reserves full · waiting for demand”. With ten workers the default target was 36 sugar. Paying for Rose Garden reduced stores from 47 to 37 sugar and from seven to five protein. Two protein loads reached home at 19:20. By 21:00 the flight branch had brought home seven loads while the control had brought home none. Both had 31 sugar and seven protein. The number of deliveries alone can be misleading when one colony has already met its reserve.

At 25:00 the Pantry Lane flight had left 41 sugar and five protein at home, against 51 and seven on Auto. At 27:43 Red took eight sugar from Oak Hollow in the flight branch. In the control our workers drove them off. The difference at 28:00 thus included a raid as well as the ticket price. A single replay pair can't establish how often founding will cost a defense.

All four branches won the heat watch with ten home workers, seven protein and no worker losses. The table shows totals at 28:00. Compare the two rows from each checkpoint. My interventions between checkpoints mean the control groups started from different positions.

| Clock at restore | Decision | Home sugar | Home deliveries | Daughter workers | Daughter sugar | Daughter deliveries |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 19:00.9 | Auto | 15 | 100 | — | — | — |
| 19:00.9 | Rose Garden | 23 | 107 | 4 | 9 | 19 |
| 24:01 | Auto | 33 | 105 | — | — | — |
| 24:01 | Pantry Lane | 15 | 107 | 2 | 8 | 3 |

The early flight even left more sugar at home. In that pair Red took eight sugar from the control at 27:43. The Rose Garden branch had no such raid. Red still settled Pantry Lane there at 23:50, 53 seconds earlier than in the control. The rival's timetable changed with the first outcome.

## An empty yard at 30:00

The last sugar arrived at 26:51.8. At 30:00.3 all eight fruit patches were empty. The ten workers had 17 sugar, seven protein, 105 deliveries and no losses. I saved and restored that exact position.

On Auto the browser reported a fall near the oak at 30:01, a peach found at 30:02, a pickup at 30:04 and a delivery at 30:15. The gap was real and recoverable. A worker still had to find the new source and carry food home. At 30:18 the Journal showed “Red holds the approaches” and the alert card warned of an approaching raid. Opening Orders was the way to see the new fruit.

At 34:00 Auto showed 11 sugar and the Journal asked me to scout. A plum fell near the western stones at 34:01. The workers found it at 34:15. At 34:30 the Journal switched to “Focus a fruit trail with Send colony in Orders” and showed 48 seconds of food. The first new load reached home at 34:38 without an order.

I restored the same 30:00.3 save and chose Fan out. Orders showed ten workers already searching. Both branches first delivered at 30:15 and found the western plum at 34:15. The next “Peach found” event after the first windfall appeared at 32:48 with Fan out and 35:46 with Auto. At 34:00 Fan out still showed a peach with five portions.

| Search from 30:00 | New deliveries by 36:00 | Lowest sampled sugar | Sugar at 36:00 | Workers lost |
| --- | ---: | ---: | ---: | ---: |
| Auto | 28 | 7 | 17 | 0 |
| Fan out | 30 | 15 | 29 | 0 |

The extra two deliveries explain four sugar. At 33:53 Red took eight sugar from Auto, while the workers on Fan out repelled the raid. The result combines scouting and defense on a single seed. In both branches the first priority at 30:00 was to let the scouts finish and watch the entrance under threat. For a second nest after these missed flights the remaining challenge was to contest Red's territory.
