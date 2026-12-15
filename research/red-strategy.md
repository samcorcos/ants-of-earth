# What Red can learn from a lost expedition

Two habits made Red easy to exploit in the regional campaign. I tested both with colonies grown from worker orders by `mature(seed)`. All times below start at the end of that opening. These are deterministic simulation comparisons and browser checks. They measure consequences, not player enjoyment.

## One rally for every raid

In Oak Hollow, set the reserve to 32. At +150s move to (1400, 1530). At +170s rally four sisters there and keep them there. With the original southeast approach the same rally scattered every attack through +2000s on three seeds, 19 of 19 parties. Tying up four workers has a cost, especially on seed 73, but there was no reason to adjust the defense.

A regional outpost now records the bearing it actually used for each neighbor. If nobody returns it rotates to another bearing on the next attempt. A returning worker confirms the route, even if a guard post cost the party one life. The memory expires after 560 seconds or loss of the originating settlement. Two Red outposts cannot share that information. No one reads the player's rally point, worker count or guard posts. Local raids that follow observed fruit carriers still follow those carriers.

The departure log and Alerts name the approach with 45 seconds left, including 25 seconds before the party enters the field. Attackers still pay four sugar, send three existing workers and follow ordinary terrain routes to the same entrance. On a changed bearing, open Alerts to see why. Keep the rally and pay for a post, move your defense, or release the rally and use Lead defense to hold the gate when they arrive.

| Seed | First flank | Replay old lane | Leave rally | Post guard | Regroup at gate |
|---|---:|---:|---:|---:|---:|
| 42 | +1011s | 21 | 13 | 17 | 21 |
| 73 | +975s | 10 | 2 | 6 | 10 |
| 1234 | +1023s | 25 | 17 | 25 | 25 |

Values are sugar remaining 46 seconds after the same departure. Only the historical control changes the trip's bearing. On seed 1234 workers scattered the party before it reached the paid post. Changing pantry levels also changes which workers are out gathering. A post costs four, but the net pantry difference can vary. Over the full +2000s run, leaving the rally in place let seven of twenty parties through across the three seeds. More survived to raid again.

## Waiting for Red to launch

With ten workers and a 32-sugar target, wait until Red leaves for Rose Garden. Wait ten more seconds, then launch a regular queen. A normal Red trip takes 50 seconds against our 35. The trick won on seeds 42, 73, 1234, 12, 13 and 15. The old timing gave the same guaranteed margin on a repeat race for Pantry Lane when ready to launch.

A queen turned away by occupied ground now gives her own originating nest a single opportunity to match the player's ordinary speed within six minutes. It costs two extra sugar and Red must keep two in reserve. This means at least seven sugar at the original rival entrance or nine at a regional outpost. No extra sugar reaches the new nest. Even a failed contest at an outpost blocks fast launches there for 120 seconds and drains up to two sugar. The earlier raid and repair pause stays in effect. A player can instead save the queen's provisions and invest in entrance defense. A warning in the log follows a lost race, and the Atlas compares arrival times while Red is airborne.

| Seed | Second departure | Red travel | Red sugar left | Our sugar after late launch | Our sugar if held |
|---|---:|---:|---:|---:|---:|
| 42 | +321s | 50s | 0 | 12 | 22 |
| 73 | +417s | 35s | 6 | 1 | 11 |
| 1234 | +465s | 50s | 1 | 25 | 31 |
| 12 | +465s | 35s | 6 | 13 | 23 |
| 13 | +483s | 50s | 0 | 27 | 29 |
| 15 | +267s | 35s | 2 | 16 | 26 |

Leaving as soon as the second queen was ready won all six races. Leaving ten seconds after Red won only the three slow races. On seed 73 the late launch consumed nearly the whole pantry. Holding instead left enough for two guard posts. Comparing late and held at +52s also includes ongoing food gathering. The player can still knowingly launch into a losing race. These rival decisions are a game abstraction, not a claim that real queens report failed races.

## Repeat

- `node --test tests/red-strategy.test.js tests/red-region*.test.js tests/incursion.test.js tests/distress.test.js`
- `node tests/red-strategy-run.js 42` and repeat with 73 and 1234.
- `node tests/red-strategy-race.js --save /tmp/red-flight.json` also exports the airborne seed 73 race.
- After building, `python tests/red-strategy.py --screenshots /tmp/flank` compares actual Chromium clicks with standing still.
