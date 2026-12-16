# A daughter or a sister from Rose?

I continued the [late Canopy invitation](first-invitation.md) to Rose Garden second 500. The main beetle at Oak Hollow was gone. Two more were known farther out. Oak had room for one worker or one egg. The Atlas showed 40 seconds of travel and the next Oak egg due in 18 seconds.

**Wait.** Oak laid at 517.4. Trying to send a sister at that moment failed without spending sugar. A pupa then became Oak 10. She kept the place she had occupied as brood. At 640, Rose had ten adults and Oak had eight.

**Send a sister.** In Atlas → Oak Hollow → Choose which sister to send, I selected either Rose 07 or Rose 09. Both belonged to the same three-egg batch and were healthy automatic General workers. Each cost one Rose sugar to send. The Atlas forecast +4% local sugar use for 07 and +26% for 09. The large worker could lift a beetle alone.

The move held a place at both ends immediately. Oak could not lay. The receiving nest was identical across the two moves down to each existing worker at arrival. At 540.1 Rose laid into the space the traveler had left. I visited Oak, inspected the new Worker 11 and took control of her. Both workers retained their original number in their record. **Orders** estimated 37 seconds to work Beetle 06.

| Who became Oak 11? | Beetle lifted | Partner | Stored at | Field seconds at Oak by 640 | Oak sugar / protein | Rose sugar / protein |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| 07 | 554.9 | Oak 05 | 577.2 | 32 | 24 / 8 | 30 / 7 |
| 07, call at departure | 553.8 | Oak 05 | 576.2 | 31 | 24 / 8 | 30 / 7 |
| 09 | 550.1 | Alone | 572.4 | 27 | 24 / 9 | 31 / 7 |
| 09, call at departure | 550.1 | Alone | 572.4 | 27 | 24 / 9 | 31 / 7 |

In all four cases each nest had nine workers by 640. Oak paid 15 worker meals in each run. The larger arrival brought the last charge forward from 639.6 to 637.2. Rose paid one fewer meal when 09 left. With no transfer and no beetle order, Rose had 34 sugar and six protein, Oak 22 and six.

**Dig as she walks.** I sent 09 and immediately visited Oak. Idle Worker 08 was already underground. I pressed K and returned her to Auto after the chamber opened. The pantry recorded one sugar for digging. Oak laid at 536.6, 19.2 seconds later than if I had waited. The beetle still reached storage at 572.4. By 640 Oak had three brood, 23 sugar and eight protein, compared with one brood, 24 sugar and nine protein without digging. It had fed one extra larva.

## Replay

Follow [the invitation replay](first-invitation.md#replay) through `node tests/arrival-growth.js /tmp/rose shade`. Then run the following.

```sh
node --test tests/migration-egg.test.js
node tests/arrival-place.js /tmp/rose
```

Times are simulation seconds on the Rose clock. At arrival, Oak’s local clock read 1205.1. Each branch uses ordinary commands and saves its result for inspection. The script checks the Atlas, worker and Orders text against actual departures, arrivals and deliveries. This is one seed. A faster beetle return does not establish that the same worker is best on every trail.
