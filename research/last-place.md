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

## When would I keep the large sister at Rose?

**If Rose needs the first load.** While one sister walked, I sent the other to Beetle 03 at Rose and then worked the same beetle trail at Oak as before. Keeping 09 gave Rose its protein at 517.3. Keeping 07 gave Rose its protein at 519.7, with help from Rose 06. Worker 09 started underground and 07 was already scouting farther away. The result includes that difference in position. By 640 the two nests held 16 protein between them either way. Keeping 09 put eight in each pantry. Sending 09 put nine at Oak and seven at Rose.

**If Oak needs sugar.** When I had Oak 08 dig, sending 07 instead of 09 gave Oak two more sugar at 640. Each team had made 75 lifetime deliveries and fed 11 larvae. Worker 07 paired with Oak 01 and stored at 578.2. Oak ended with 25 sugar and seven protein, compared with 23 and eight after sending 09. The change in the mix of loads matters. A larger worker’s individual upkeep alone cannot explain that difference.

**If Oak needs a fruit route.** With no dig I chose **Repeat** beside Oak Plum 09. Each sister stored her first load at 580.1, delivered twice and spent 89 seconds in the field by 640. Oak finished with 24 sugar and six protein either way. Working this trail did not use 09’s special strength.

## Replay

Follow [the invitation replay](first-invitation.md#replay) through `node tests/arrival-growth.js /tmp/rose shade`. Then run the following.

```sh
node --test tests/migration-egg.test.js
node tests/arrival-place.js /tmp/rose
node tests/arrival-place.js /tmp/rose 7-rose,9-rose,7-plum,9-plum,7-dig,9-dig
```

Times are simulation seconds on the Rose clock. At arrival, Oak’s local clock read 1205.1. Each branch uses ordinary commands and saves its result for inspection. The script checks the Atlas, worker and Orders text against actual departures, arrivals and deliveries. This is one seed. A faster beetle return does not establish that the same worker is best on every trail.
