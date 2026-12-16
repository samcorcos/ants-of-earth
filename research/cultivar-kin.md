# Let the daughter choose or send a sister?

At Mojave Wash, one worker can tend moisture for a Wet starter. She cannot grow that crop alone. You can let the nest govern itself, change her job by hand or dig a chamber and transfer a worker from Willow Creek. Transferring Creek's only Nurse gives up production at the parent.

## Replay

```sh
node --test tests/cultivar-kin.test.js tests/garden-care.test.js
node tests/cultivar-run.js /tmp/cuttings
node tests/cultivar-kin-run.js /tmp/cuttings
```

The last command reopens the [two earned starter flights](cultivar.md) 46 seconds after landing. It saves each release decision, reloads five seconds later to check the roster and care report, and follows both nests for 210 seconds from the initial choice.

For a manual comparison, start from `desert-wet-keep-report.json`. Visit Willow Creek. Select Mojave Wash in the Atlas and look for *Grant independence*. Compare that with digging the first chamber in Mojave before leaving. After the dig, send Creek Nurse 3 or a General. While a sister is walking, check the warning beside the release button. If you wait until she settles, the nest keeps her.

## Results after the correction

All rows start with the same Wet garden at 75% and no protein. The sister already developing at Mojave emerges 135 seconds after the decision. The sugar, protein, delivery and parent harvest columns use the same 145-second cutoff in each row. Times count from the decision, including the dig and migration.

| Action | First delivery | First crop | Deliveries | Sugar | Protein | Parent harvests to date |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Release immediately | 47s | None | 4 | 6 | 1 | 14 |
| Switch to General by hand, then release | 45s | None | 4 | 6 | 1 | 14 |
| Keep control and retain the Nurse | 151s | None | 0 | 2 | 0 | 14 |
| Send Nurse 3, then release while she walks | 109s | None | 2 | 2 | 0 | 13 |
| Wait for Nurse 3 to settle, then release | 124s | 96s | 1 | 2 | 1 | 11 |
| Wait for a General to settle, then release | 93s | None | 3 | 6 | 0 | 14 |

The dig took 33 seconds and cost one sugar. The walk took 40 seconds and cost the sender one sugar. The player checked again after 41 seconds. Granting independence during the crossing returned Nurse 3 to the parent as Worker 8. Waiting for her let the daughter grow a crop and use a fungal serving for another brood meal. When the leaf ran out, Worker 1 switched to General at 102 seconds. Waiting for a General gave the daughter more sugar while leaving its crop stalled.

Before the correction, a released Nurse remained at the stalled bed. After 145 seconds the daughter had no deliveries and only two sugar. In the branch that accepted a second Nurse, both stayed after the leaves ran out and the nest reached zero sugar. A separate replay used the Dry starter that had already harvested. That independent worker also changed jobs once the garden ran out of leaves, delivering her first load after 47 seconds.

The independent keeper now considers a change only when all resident workers are Nurses, the ordinary bed cannot grow and a free Nurse is available. An assigned route, active job, deep bed or viable crop keeps priority. A lone independent worker avoids returning immediately to emergency moisture duty when nobody can grow food. A player-controlled colony retains its chosen jobs, including during delegated care. A change of job preserves the worker's body and ancestry. These are game rules. The single seed and short window cannot establish a general survival advantage.
