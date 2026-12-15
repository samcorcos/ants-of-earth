# When a good trail runs dry

Use **Orders → Search → Adapt** once four workers are present. Choose it before releasing the branch as independent kin. The branch keeps its local order. Follow queen restores the inherited tendency. A daughter starts without the mother's orders, visits or reports.

A carrier remembers the quantity left immediately after pickup. Only a completed deposit updates the nest. Observations are ordered by pickup time, so a late straggler cannot undo a newer report. Reports for sugar and prey are separate, with one observation per compass direction. A scout choosing a destination near an entrance takes a snapshot and keeps it in the field. She can smell nearby food and remembers her own visits. She cannot read distant scouts' assignments or receive updates halfway through a sweep.

A positive report attracts scouts in that direction. An empty report discourages searching the same sector. Both biases fade to zero in three minutes. This is a game heuristic for decentralized information exchange. The timings, quantities and compass sectors are design choices.

Search decides where to explore when free. Recruitment decides which known patch to visit. Colony map still knows current stocks at discovered patches. Old trail and Discovery use local recruitment signals and stale observations. A focused patch or a manual order can still take priority.

## Counterexample

Run `node --test tests/adaptive.test.js tests/search.test.js tests/recruit.test.js`. One worker delivers three loads from the east. In one trial she takes the last load. In another she sees seven remaining and that fruit disappears after delivery. Both trials then have only one new fruit beyond scent range. The three static policies see identical conditions. Values are simulated seconds to the next deposit, with a 300 second cutoff.

| New fruit | Roam | Fan out | Retrace | Adapt after last load | Adapt after unseen loss |
| --- | ---: | ---: | ---: | ---: | ---: |
| West | 277 | 117 | 209 | 41 | 184 |
| East | >300 | 259 | 74 | 287 | 70 |

One exhausted patch is poor evidence about every other patch to its east. Retrace wins decisively if fruit falls again in that direction. When fruit moves west, the old harvest is misleading. A misleadingly positive report makes Adapt slower by 143 seconds there.

## Independent branches

Run `node tests/adaptive-run.js save.json creek 600 discovery` with a campaign save that owns both the target and a second branch. Replace the final argument with `classic` or `old` for the other recruitment settings. The runner visits the branch, places both orders, switches sites and declares the branch independent. Each trial restores the original save before issuing any orders.

An earned trail campaign, seed 73 at tick 150330 in drought (save SHA-256 prefix 5eae823b), gave these completed loads in ten minutes.

| Creek recruitment | Roam | Fan out | Retrace | Adapt |
| --- | ---: | ---: | ---: | ---: |
| Colony map | 41 | 43 | 44 | 43 |
| Old trail | 37 | 44 | 42 | 41 |
| Discovery | 42 | 39 | 37 | 36 |

All Creek branches survived. Discovery with Fan out spent 34 seconds without sugar. Discovery with Retrace lost a worker. Adapt had no hunger or losses in these runs, though it gathered fewer loads than other combinations. The same experiment at the desert site failed across all twelve combinations. Independence cut its supply line during severe drought with seven sugar, no fruit and renewal shut down. All seven workers died. Keep that branch connected through the dry spell.

These are automated examples from one campaign, before the evacuation system. They test decisions under particular pressures. Do not infer a generally superior setting. Headless Chromium also verified changing the order at desktop and mobile widths, restoring it across reload, and seeing a worker's northeast harvest report in Orders after a delivery.
