# One worker, two sweet scents

The first peach is close to Oak Hollow. The border plum offers a longer trail toward Pantry Lane. On the original camera, once someone clicked the peach, there were only 0.1 to 3.5 seconds to notice the second sweet scent and change course before pickup across twelve sampled layouts. The worker then had her mandibles full.

The plum now sends a faint plume to the entrance on the first outing. Choose either gold scent directly on the ground. The labels reveal no fruit count, rival position or report. The worker still has to smell the source up close, harvest, survive the return and deposit. There is no special economic bonus. The game already gives taught patches extra weight in autonomous foraging. A single successful delivery can determine which source a sister tries. Collecting the closer peach and then the plum teaches both, so workers may still favor the peach.

## A route you can watch

On seed 42 in Chromium, I clicked the far scent at about one second. Worker 01 collected the plum at 8.4s and stored it at 25.5s. I exited, clicked the northwest savory scent and dug after the moth arrived. The room opened at 82.7s. I handed control to Auto at 125s. At 190s the live sister view showed Worker 02 carrying another plum. A third mark arrived home at 224.7s. Opening the shortcut still requires a queen, four workers and enough stored food.

## Two ways to reverse the result

These are scripted 30-minute comparisons on Oak 42. The flight runs begin with a sugar trip, collect the moth at a fixed time, dig at 75s and 300s and release the worker at 125s and 360s. Each launches toward Pantry Lane at the first legal opportunity. Escort posts Worker 02 as Guard from 185 to 420s. Stockpile selects 32 sugar at 180s.

| Flight plan | First meal | Three marks reported | Queen sent | Sugar left | Seconds at zero sugar | Heat challenge |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Generalists | Near | — | 620 | 1 | 81 | Miss |
| Generalists | Far | 225 | 410 | 1 | 33 | Miss |
| Escort | Near | 581 | 581 | 2 | 70 | Miss |
| Escort | Far | 254 | 455 | 1 | 111 | Held |
| Stockpile | Near | 410 | 410 | 11 | 0 | Held |
| Stockpile | Far | 225 | 449 | 21 | 0 | Held |

All six had five workers and two rooms at nine minutes. The far opening with generalists gained 210 seconds. Under Stockpile, the near route sent a queen 39 seconds earlier but kept ten less sugar. The extra guard on the far route delayed the flight and increased hunger across the full run, even though the colony held through the measured heat window.

The nursing runs collect protein immediately after sugar, manually feed the larva, dig and release to Auto, then plan a second chamber at 220s. These runs hold the queen at home and measure when she *could* have flown. With Stockpile set on release, Near had fed four brood by 402s and Far three. At nine minutes Near had five workers and 26 sugar, Far four workers and 31 sugar. Far had returned three marks at 155s but still needed workers and protein. Near qualified for the shortcut at 474s, Far at 514s.

On Oak 15, ordinary nursing without Stockpile sent both colonies into a difficult half hour. Near spent 82 sampled seconds without sugar and finished with nine sugar and no deaths. Far spent 248 seconds empty and finished with three losses and no sugar. Both missed the heat challenge.

## Red behavior and limits

An exploratory comparison in a separate build made Red treat observed lone workers and foreign marks like a guarded source and disabled paired returns. Red still had to carry reports home. On seed 12 the far escort opening could take Pantry Lane against the ordinary Red response. The cautious rival flew at 608s and beat the same player's 616s departure. On seed 73 the far escort still won against both. This was a sensitivity check. The released Red strategy is unchanged.

These samples demonstrate possible reversals. Movement timing, contested pickups and the order of autonomous jobs matter. They cannot establish a winning percentage or predict human preference.

## Replay

- `node tests/fork-run.js 42 15` emits the opening choices and 30-minute outcomes, checking food and readiness once per simulated second.
- `node --test tests/fork.test.js` checks unseen sources and the first sister's actual load.
- `python3 tests/fork.py` after a build exercises visible touch and mouse targets in Chromium.
