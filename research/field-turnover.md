# Rose 03 through three queens at Oak Hollow

Rose Garden Worker 03 arrived at Oak as Worker 11. She kept carrying food after I put another branch in charge. I followed her from a [paired plum harvest](branch-harvest.md) through [two departures](corridor.md) and [the drought](cohort-field.md). The seven restored saves all have the same worker's original nest, identity, birth time, inherited family and 5,528-second lifetime.

| Campaign second | Oak queen generation | Oak locals by generation 0 / 1 / 2 | Age losses at Oak | Rose 03's deliveries | Her field seconds | Life left |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2063 | 0 | 10 / 0 / 0 | 0 | 1 | 93 | 5333 |
| 2770 | 0 | 15 / 0 / 0 | 0 | 5 | 774 | 4218 |
| 3843 | 1 | 14 / 0 / 0 | 0 | 15 | 1517 | 2699 |
| 4248 | 1 | 9 / 2 / 0 | 5 | 18 | 1701 | 2183 |
| 4860 | 1 | 7 / 7 / 0 | 7 | 24 | 1862 | 1475 |
| 5400 | 2 | 4 / 9 / 0 | 10 | 28 | 2070 | 810 |
| 5508 | 2 | 4 / 10 / 0 | 10 | 29 | 2108 | 679 |

The generation counts leave out the immigrant. In the third save she was the only worker in Oak with generation 1 traits. That could look like evidence of a daughter from the new queen, but her birth record points back to Rose. Oak's first replacement queen had taken over at 2806. Most of her predecessor's workforce still occupied the nest.

The next succession was at 5168. At 5400 I could see two pupae. One already belonged to the older family and had been fed by Oak 15. At 5508 she was Worker 26, still generation 1. Worker 20 had fed the other pupa. A replacement queen changes future eggs. Neither the attending nurse nor the adult roster tells me which family laid an egg.

The times are simulation seconds. On the game's aging clock one second spent working on the surface uses 1.6 seconds of life. The last column is the time that would remain if the worker stayed sheltered, rounded to whole seconds. The carrier's 2,108 field seconds by the last sample had used an extra 1,264.8 seconds. The multiplier is a game design choice. It cannot be used to estimate a wild ant's lifetime.

## Could a job change buy another generation?

I rewound to 3843. In **Atlas → Oak Hollow → Back this branch instead** I left Willow Creek independent. I opened **Lineage → Delegate · best climate fit** so the workers could continue managing their queen. In Workers, Oak 01 was a Carrier with 31 deliveries and four meals served. Her record showed 46 minutes on field duty and one to two minutes of life left. A new worker was due in 172 seconds. I tried leaving her as Carrier, switching her to Nurse, and leaving her as Carrier while I went to Mojave Wash.

| Oak 01's order | Further seconds alive | Of those, field seconds | Additional deliveries | Oak 17's job | Oak sugar at 4043 | Colony deliveries at 4043 |
| --- | ---: | ---: | ---: | --- | ---: | ---: |
| Carrier | 67 | 58 | 1 | General | 45 | 351 |
| Nurse | 94 | 13 | 0 | Nurse | 40 | 349 |
| Carrier, watching Mojave | 67 | 58 | 1 | General | 45 | 351 |

Shelter bought 27 seconds. She still died before the replacement emerged and served no extra meals. Both orders left Oak with 14 workers, six protein, 15 larvae fed and two age losses at 4043. The change in sugar is the result of the whole colony's work. It cannot all be credited to the last load from 01.

The same large daughter from generation 1 emerged at 4014.2 in each trial, fed by Worker 02. Under **Replace specialists** her job depended on which post the colony had lost. In the Carrier trial, Rose 03 was still on Auto as Oak 11. She already held the job, so Oak 17 became General and brought in her first load at 4041.3. She spent 22 seconds on field duty. In the Nurse trial the post was open. Oak 17 became a Nurse and spent no time in the field.

The Workers panel used to report an open Carrier post after 01 died. The arrival from Rose still held that assignment. The panel now names 11 and predicts General if the jobs stay the same. If you take control of 11, Carrier opens again. The game checks the crew at emergence, so the forecast can change. **All General** clears the waiting posts.

## Replay

The samples use the version 7 saves from [the cohort trial](cohort-field.md#replay). These are archived outcomes. Later changes to adoption or worker growth can change a fresh campaign. Use the same directory for the following commands.

```sh
node tests/field-turnover.js /tmp/creek samples
node tests/field-turnover.js /tmp/creek early 200 carrier,nurse,away
node --test tests/covered-posts.test.js tests/cohorts.test.js
```

The `post-carrier.json` and `post-nurse.json` saves preserve the moment the older worker died. The `field-early-*.json` saves show the younger worker at 4043. The experiment uses synthetic game data from seed 42. It does not measure human understanding of a worker's age or ability to anticipate a shortage.
