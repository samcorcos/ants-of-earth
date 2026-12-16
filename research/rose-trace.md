# Who followed the honeydew home?

Observed December 16, 2026, 01:14–01:23 UTC in a private build based on e38f732 with the Garden labor correction. These are repeatable simulation and client observations. Human reactions and natural frequencies of the encounter remain open.

## Reproduce the encounter

Run `node tests/rose-trace.js` for five branches from `tests/fixtures/saves/established.json`. The same queen flies to Rose Garden, digs, receives three workers and a sugar shipment, then waits at the rose. Worker 02 tends. Workers 03 and 04 take nurse duty. Worker 01 picks up once with E at 1:37. Both colony clocks keep moving. All times below are Garden seconds.

| Return order | Observed consequence |
| --- | --- |
| Direct | The patch stayed unknown through 150. |
| Right-click a marker at 1840, 1080 | The scout and carrier met at about 126. Both scattered, the carrier lost her load and the scout missed the stem. |
| Move the marker east to 1940, 1080 | Red began tracing at 123.8. The carrier passed safely. At 144 the lone tender could no longer tend, and a tie at 144.2 scattered both workers. |
| East and send Worker 03 at 126 | One of two workers remained free to tend at 144. Only the Red scout fled. The tender retained full health and both workers could tend again at 145. |
| Order 03 to Guard before the east trip | The escort ran within 36 units of 01 at 126. Red made contact without taking the trail. The drop reached storage at 145.8. The stem stayed unknown. |

The escort ties up a worker before the alarm. Sending relief after the alarm preserves the tender but gives Red a chance to learn where the patch is. Switching workers also releases 01 to colony work, which can change later collection. A direct walk was safer here. A long detour is deliberate exposure, not a representative result for ordinary harvests. In an earlier 1,800-second repeat and tending run, the nearest Red worker stayed about 1,050 units from this stem.

## Verify what the scout knew

In the two east trips without an escort, the scout was out of sight by 138.4 and the Atlas hint disappeared. At 142.2 she was 184 units from the stem without a report. At 142.4 she was 170 units away and knew about four drops. At 145 her nest still lacked that report. At 180 the Red board showed either a lone tender or a guarded patch. This is evidence for information transfer. Seeing the stem does not guarantee that Red will choose to harvest it.

In a built client run `python3 tests/rose-trace.py` to start from the same flight during the alarm. Read the warning in the Atlas. Open Orders and Workers, take control of 03, use Tab and the mini-map, and click beside the rose. The journal records how many workers can still tend. `node --test tests/rose-balance.test.js tests/rose-trace.test.js` checks both the contest and the information boundary. The browser test uses only the earned save and client controls.

## When following a trail broke a chase

In a separate seed 64 replay the new scout logic lost a real collision. At 71.2s the moving scout near (2057, 972) turned back from her patrol to follow an older mark behind her. That let both an immediate pickup and a delayed one through. Checking only the direction to progressively older marks gave a scout no reason to keep walking forward.

The scout now checks the mark against her current heading. The 76.4s encounter and seed 63/64 timing reversal returned in `node --test tests/away-loss.test.js tests/red-silk.test.js tests/rose-trace.test.js`. Running `node tests/rose-trace.js` still produced the 123.8s trace on both exposed returns. The direct and escorted trips gave no trace warning. This is a movement rule for an individual scout. It does not grant Red a copy of the player’s path.

## Limits of the model

The Garden uses one existing stem. A nearby Red scout sees a moving sugar carrier and checks a chain of fresh marks. Following progressively weaker marks costs travel time. A crossing can lead to a different carrier's route and a missing link ends the search. The marks contain positions and strength. They do not identify cargo, a source patch, or a destination. The Red worker still has to approach a patch to see it and return to the entrance to share a report.

The [pavement ant assay workbook](https://github.com/KraPat/PheromoneAssays_Tetramorium/blob/8b04e5796825d9010edc96a2b0f257bfafcc16de/Dataset.xlsx) includes 144 choices matching the artificial pheromone side, 16 opposite and 24 undecided in `Assay_AboveBelowground`. This is a fork choice in *Tetramorium*. The game extrapolates a scout tracing another colony's trail backwards, detection ranges, the escort response and one defender per competitor. The assay does not measure any of these. See also [the biology review of honeydew](biology-rose.md).
