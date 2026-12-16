# Who feeds the larva while you follow a worker?

Run `node tests/policies.js --standing --rotation --pantry --until=90 --choices=ahead,crop` with a flag below. Each branch reads the same Brood clock. **Ahead** counts the visible egg and immediately sends the colony to Moth 16. **Full crops** lets returning workers react to pantry encounters. The interval limits when the player checks orders. The simulation continues normally between checks. At 8× speed a 64s gap would take eight seconds of playing time. Opening a panel pauses time. Stores below are measured at +90s.

| Check orders every | First meal, Ahead / Full crops | Ahead sugar / protein | Full crops sugar / protein |
| --- | --- | --- | --- |
| `--look=16` | 58 / 58 | 73 / 5 | 64 / 6 |
| `--look=48` | 58 / 58 | 58 / 5 | 67 / 6 |
| `--look=64` | 68 / 62 | 58 / 7 | 67 / 6 |

A real round trip can take the player's attention for this long. After choosing the food policy, use Atlas to visit Oak Hollow. Worker 01 is headed to Plum 9. Orders estimates 100s for the learned circuit and 41s for Direct. Her actual remaining walk out is 3,707 units.

* `--trip=watch` follows her until a retreat at +11s, outnumbered two to one. Return to Pantry then and both branches serve at +58s.
* `--trip=once` selects **Send me → Once** on the plum instead. In the Ahead branch, 01 takes a 1,019-unit outward path, picks up at +11s and delivers at +36s. The meal stays at +58s.
* `--trip=retry` follows the first retreat with **Field party → Regroup for Plum #9**. Workers 05 and 04 join 01. They leave at +24s, reach the plum at +36s and return a load by +60s, spending 98 escort worker-seconds. Stay with them. Both finish Oak Hollow on 28 sugar. Back in Pantry, Full crops serves six seconds earlier. Meals and stores match the 64s row.

Two ways to get the earlier meal and the escorted plum in **Ahead** cost different amounts of work.

* `--trip=retry --prepare` makes Pantry Worker 03 a Nurse before leaving. She serves at +58s. That uses 60 Nurse-seconds and leaves 55 sugar and five protein.
* `--trip=send` visits Pantry immediately after calling the escorts at +11s. Worker 01 still delivers at +60s and returns to Auto. Put Pantry Worker 03 on Nurse duty at +24s. She serves at +58s. That uses 34 Nurse-seconds and leaves 91 sugar but no protein.

Previously, a visit during recovery canceled the regroup in one tick. A visit now preserves the named order through recovery and dispatch. A new personal order, a failed crossing or a depleted patch can still end it. See `tests/clash.test.js` for a second hit that kills the leader and releases her escort.

Frequent changes can also be costly. Repeat [Three plums before the raid](rotation.md) with `--raid --choices=forecast,watch` and `--look=8` or `--look=16`. Forecast holds with 25 and 23 sugar, beating its own 13 at one-second checks. The early watch holds 31 at all three rates. These examples compare decisions and simulated costs. Whether players notice the cues and enjoy the switch needs human play.
