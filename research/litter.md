# Pulling wet litter in Sierra Grove

## One worker on the forest floor

At nest age 50–105 seconds, a wet leaf covers the vent near the mushrooms northwest of the entrance. Tap **Pull leaf** or press **L** on the surface with an empty worker. She walks over and pulls the leaf away. The ring measures work at the vent. **Stop** drops the stem where she reached. A worker can resume there before the bloom ends. An assigned helper contributes her own labor. Ten worker-seconds in all clear the opening. A worker still walking to the site contributes nothing.

At 105 seconds, a cleared and open vent protects protein and uncovers one unit of prey, or two for fungus growers. Otherwise mold spoils half the protein, rounded up. Another option is to feed two larvae and empty the stores before the bloom ends. The clock, spoilage and protein yields are game abstractions. They make ventilation a labor decision.

Completing a pull offers **Teach + Auto**. The handoff opens a standing shift, releases the worker to her usual job and lets future helpers head toward the mushrooms during the last ten seconds of dew. They still need ten seconds of labor during the bloom. A lone worker may now take a shift if at least five sugar remain. Ordinary vent orders require two workers. The Atlas can seal or reopen the vent.

## The cost of taking control

The Guard opening on seed 42 settled Sierra Grove at expansion second 1,635. All branches began with one worker and vent orders already on. The active attempts began at local age 55. The player either released the worker to Auto or taught the shift at 74. The late branch started at 90 and stayed in manual control after missing the deadline.

| Decision | Protein at age 106 | Work on second bloom at 210 | Sugar / protein at 306 | Meals by 306 |
| --- | ---: | ---: | ---: | ---: |
| Auto | 0 | 0.2 s | 9 / 1 | 3 |
| Pull once | 2 | 0 s | 5 / 5 | 2 |
| Pull and teach | 2 | 7.1 s | 5 / 6 | 2 |
| Pull late | 0 | 0 s | 7 / 0 | 2 |

The first two protein came from the existing vent yield and a moth gathered on the changed route. The late worker managed only 3.1 seconds of work. All branches had three workers at 306 seconds. More protein left fewer sugar stores and did not guarantee earlier nursing.

## Why the vent mattered to a distant branch

The long kin run on checkpoint 18 lost four Sierra Grove settlements. A replay of the first loss started at elapsed 7,200 seconds with four workers, 31 sugar, no protein and 74 protein already spoiled. On that build an independent keeper had no response to spoilage. At 8,435, after exposed fruit disappeared in heavy rain, the last worker died.

| Replay from the same state | Cleared blooms | Seconds with zero sugar | Worker losses | Workers at 8,520 |
| --- | ---: | ---: | ---: | ---: |
| Old keeper | 0 | 420 | 10 | 0 |
| Existing vent policy enabled | 9 | 189 | 2 | 8 |
| Keeper learns from prior spoilage | 9 | 189 | 2 | 8 |

The vent supplied enough protein for the keeper to pay for shelter over the plum. Red still competed for fruit. Two workers died in encounters even with shelter. This comparison covers the first loss only. Survivors may face another shortage in a later storm.

An independent branch can now open a shift after observing spoilage when at least three workers and six sugar remain. This never changes a delegated player colony. An explicit seal persists. Old saves made before the game recorded explicit vent choices cannot distinguish a deliberate seal from the original default.

## Reproduce

```sh
node --test tests/litter.test.js tests/ecology.test.js tests/caretaker.test.js tests/kitchen.test.js
node tests/campaign-run.js guard --seed 42 --legacy-start --at 1662 --save /tmp/arrival.json
node tests/litter-run.js /tmp/arrival.json /tmp/bloom.json
npm run build
python3 tests/litter.py /tmp/bloom.json --screenshots /tmp/litter
```

For the longer comparison, pass the preserved +7,200 second campaign from the original kin horizon run. The controlled sealed and vent runs set policy directly before stepping. Players influence independent kin through the stewardship exchange.

```sh
node tests/litter-kin.js /tmp/kin-growth18-7200.json ordinary
node tests/litter-kin.js /tmp/kin-growth18-7200.json sealed
node tests/litter-kin.js /tmp/kin-growth18-7200.json vent
```
