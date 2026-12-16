# Keeping a foothold through a turn

At the peach, click left, then right, then left in the ground-level view at 1×. On straight sections the supporting feet hold still while the body passes them. On the old sharp turns the whole supporting tripod slid. The body could rotate 34° in a single 30 Hz frame while the steps still pointed straight ahead.

These are the second frames after clicking right. The gold target and the position of Worker 01 match. The revised worker has started pushing across the turn and still has a little way to face the target. From the preceding frame to this one the three supporting claws moved **7.20, 17.18 and 16.78 units** before the change. The revised gait used the opposite tripod and held all three claws still.

| Before | With turning steps |
| --- | --- |
| ![Worker halfway around the old turn](field3d-turn-before.jpg) | ![Worker pushing into the turn](field3d-turn-after.jpg) |

## Measuring support

Chromium at 1366 × 768, seed 42, normal speed, mouse clicks at (300,375), (1130,375) and (239,375). The automated replay controls the presentation clock at 30 Hz for comparable frames. It samples the final 3D poses in a private build. The 29 observed positions, simulation times and tasks matched across the two runs.

Count a claw when the body turns at least 0.08 radians and the claw stays in the same support phase between adjacent frames. Allow 0.05 world units of horizontal drift. The cadence changes with turning, so the number of overlapping contacts also changes.

| Through three changes of direction | Before | With turning steps |
| --- | ---: | ---: |
| Contacts holding still | 3 / 36 | 29 / 30 |
| Largest slip or replacement | 18.94 | 11.14 |
| Total movement during support | 451.41 | 11.14 |

The feet now account for the arc each sweeps as the worker rotates. The front and back step in opposite directions across the turn. A half-turn takes about 0.29 seconds at full turning speed, up from 0.17 seconds. The destination takes effect immediately. The one replacement was at the initial turn, where holding the previous contact would have folded a leg inward. At low frame rates, an entire step can occur between samples. This measures movement during observed contact and makes no claim about client frame rate.

Run `python3 tests/field3d-turn.py --screens /tmp/turn` after installing dependencies. Add `--source /path/to/previous/field3d.js` to measure an older renderer with compatible imports. Run `node --test tests/field3d-turn.test.js` for turns in both directions across three worker sizes at 30, 60 and 120 Hz.
