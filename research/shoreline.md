# Lake Natoma · The route a daughter inherits

At Lake Natoma, what looks like the shortest line from the north peach to the pantry cuts through mud. Once the colony expanded, every sister made the same forty-second migration to Rose Garden regardless of where her family had walked. That erased a promising early choice.

## Try the crossing

Open Atlas → Ground → Mud crossing and scout the far bank. Return to Mud crossing once the worker spots peach 11. Compare Direct with East tip, confirm a trail and send the worker via Orders → Go. Watch her return with the peach. The colony records the quickest complete loaded trip under forty seconds and pins it in Trail memories. On Ground, the white dashes trace her actual walk. The two forecasts estimate full foraging round trips from the nest.

A later invitation from Rose Garden lets a sister follow that route. Try launching a queen to the garden, visiting her, choosing Protect aphids, digging a chamber and inviting one worker from Oak Hollow. Turn on Auto and watch which sister reaches the stem before the ladybird.

## Where the decision changes

I tested the same worker, discovery point, peach and obstacles twice, disabling Natoma's mud slowdown in one comparison. Times in seconds include scouting through the first deposit. Parentheses give the loaded portion alone.

| Ground | Direct | East tip |
| --- | ---: | ---: |
| Natoma mud | 62.07 (37.50) | 51.73 (24.93) |
| Dry comparison | 35.30 (17.27) | 47.33 (24.93) |

On wet ground the longer route saved over ten seconds. On dry ground it cost twelve. The dry trial is an experimental control, unavailable as a seasonal forecast.

## The first garden

Five scripted openings on the same Lake Natoma seed used normal movement, digging, Auto and a standing plan for a second chamber once stores reached ten after minute five. Each launched a Valley foragers queen as soon as eligible, visited after 36 seconds and tried to invite one sister at garden age 37. An invitation needs a free worker. The first two rows scouted north first. The next two brought home local peach and moth before heading north. The last skipped the scouting trip.

| Opening | Queen launch (world s) | Walk (s) | Stem guarded (garden s) | First renewal (garden s) | First renewed load home by age 146 | Aphids eaten |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| North, east tip | 850 | 25 | 78 | 91 | None | 2 |
| North, direct | 996 | 38 | 83 | 99 | None | 3 |
| Local meals then east tip | 803 | 25 | 69 | 80 | 113s | 1 |
| Local meals then direct | 782 | 38 | 83 | 99 | None | 3 |
| Local meals only | 616 | 40 | 85 | 101 | None | 3 |

On 16 December the faster opening dig changed when the parent could spare a worker. North first via the east tip used to launch at 755s and secure a load. On `b2df22b` the donor had **no free sister** at the first opportunity. The invitation had to wait eight seconds, until garden age 45. The sister arrived at 71, and missed the earlier defense despite her short route. Bringing home two local meals before scouting gave both routes a free donor at 37. With that common start, the east tip still saved two aphids and a first harvest. The test keeps the counterexample as well as the matched comparison.

Skipping the crossing launched the earliest queen. The east tip after local meals delayed the flight by 187 seconds but brought a second worker to the young garden fifteen seconds earlier in its life. The staffed stem renewed earlier, giving the forager time to pick up honeydew before rain at age 105. These are deterministic outcomes under one staffing policy. A player who chooses another job or arrives late may see different results.

## What the game models

A successful loaded return supplies the rounded-up duration for ordinary and named worker migrations from Natoma's Oak Hollow to Rose Garden. This compresses a regional journey into a familiar local travel time. The replay shows the actual foraging leg inside the yard. The migration itself still uses the campaign clock. Neither worker gains a special movement bonus. Age, sugar, available labor and the garden's room limits still apply. Plans alone, abandoned loads, relay pickups and incomplete routes cannot set the record. Reverse journeys, flights and other habitats keep their existing timing.

## Reproduction

- `node tests/shoreline-run.js` prints the five earned runs, sampling staffing at one-second intervals.
- `node --test tests/shoreline.test.js` checks the terrain reversal, mid-trip save, fastest trace, rejected traces, garden consequences and named migrant age.
- After building, `python3 tests/shoreline.py` loads the earned preflight position and exercises the crossing preview, replay, flight and invitation in Chromium. In the 4× client run six aphids survived at garden age 145, with one eaten and one ladybird repelled. A separate Chromium run from the Natoma restart reached the first east tip deposit at 54.4s with the recorded walk displayed as 25s.
