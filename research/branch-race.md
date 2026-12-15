# A queen at Willow Creek

An independent branch can spend its own reserves on a neighbor. It needs six workers and five more meals fed to the brood since its previous independent flight. It keeps twelve sugar and two protein after paying the usual price. It compares the climate cost expected from each available mating choice, with no access to the offspring draw. The 45-second notice gives the player time to compare a flight from their own nest. A lost surplus, an earlier departure to that site, a closure or a change of stewardship can cancel the plan. An independent queen already flying keeps her own branch even if her mother subsequently rejoins you.

## Play the decision

These commands start at an earned mature colony and leave Willow Creek open. Use 42, 73 or 17. The last command uses a real browser with a mobile viewport to check both choices across a reload.

```sh
npm run build
node tests/campaign-run.js trail --seed 42 --hold-creek --at 1450 --save /tmp/fork.json
node tests/kin-flight.js /tmp/fork.json /tmp/creek 2400 pair
python3 tests/kin-race.py /tmp/creek-before.json
```

For an unassisted round, release Rose Garden once it has six workers and at least 22 sugar and four protein. Keep Pantry Lane supplied and ready. Open Alerts when you see the independent flight plan. Try to claim Willow Creek before Rose Garden, then try leaving it alone. Observe how many nests you control, how many you can still support directly, and which direction the branch expands.

## Why the difference matters

Probe on the initial flight build. The table shows workers and deliveries at Willow Creek after 40 minutes **from settlement**. Each matched pair used the same draw for the actual queen and the same ground. The two families differed in draw, starting time, home policies and costs. Row comparisons across families cannot isolate climate alone.

| Seed | Founder | Climate upkeep | Independent care | Player ownership with ordinary Auto |
| --- | --- | ---: | --- | --- |
| 42 | Rose Garden | −15% | 10 / 147 | 4 / 69 |
| 42 | Pantry Lane | −4% | 10 / 148 | 4 / 72 |
| 73 | Rose Garden | −18% | 10 / 110 | 4 / 50 |
| 73 | Pantry Lane | −6% | 10 / 137 | 4 / 71 |
| 17 | Rose Garden | −15% | 10 / 134 | 4 / 60 |
| 17 | Pantry Lane | −9% | 10 / 147 | 4 / 67 |

For a Rose Garden founding, either let the branch run or immediately back the new nest and return to the oak. For a Pantry Lane founding, race with a canopy queen and either keep the creek or release it. No subsequent orders. Both independent families settled Sierra Grove on all three seeds. The comparison includes autonomous reproduction, flood preparation, chamber construction and ownership of the other sites. It identified lack of independent chamber construction as a problem for the player. It did not demonstrate genetic superiority.
