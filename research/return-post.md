# Send the Carrier home?

I went back to the moment [Oak 01 died](field-turnover.md). Rose Garden had sent Worker 03 to Oak earlier in the campaign. Oak now knew her as Worker 11. She was still covering the Carrier post. In **Workers**, the next pupa was 105 seconds from emergence. Worker 05 had 63–103 seconds left and 31 deliveries. I wanted to send help to Rose without losing the post.

Rose was independent and full. At campaign second 3910 I paid 12 Oak sugar for reunion. At 3935 I visited Rose and took control of Worker 06 to dig. At 3973.9 the chamber had opened for one Rose sugar and the queen had already claimed a place for an egg. Two places were free. Back at Oak I opened **Atlas → Rose Garden → Choose which sister to send**.

* **Send 05 immediately.** She had 0–1 seconds left. In another run I made her a Nurse at 3910. That left her 15–25 seconds at the same decision. Either way, I could spend one sugar to start the 40-second walk. She settled at Rose as 12 at 4013.9 and died at its next age check, 4014.0. She did no work there.
* **Wait for 11 to unload.** At 3989.5 the Carrier had 17 career deliveries. Her button showed 25–41 minutes left on arrival and +17% sugar use at Rose. I sent her for one sugar. Workers now showed an open Carrier post at Oak. At 4014.2 Oak 17, a large daughter fed by 02, emerged as Carrier. At 4029.5 Rose welcomed 11 back as 12. Her inspector retained Rose 03's birth number, maternal 0011, paternal 1110 and 17 deliveries.
* **Keep them at Oak.** Worker 05 died at 3974 and the same Oak daughter emerged as General. The Carrier job was already covered.

Here are the stores, including the work of everyone else. Each entry is workers / sugar / protein / brood.

| Order | Oak at 4060 | Rose at 4060 | Oak at 4210 | Rose at 4210 |
| --- | --- | --- | --- | --- |
| Keep both | 14 / 42 / 6 / 2 | 10 / 30 / 5 / 1 | 12 / 34 / 6 / 3 | 10 / 32 / 6 / 3 |
| Send 05 | 14 / 37 / 6 / 2 | 10 / 30 / 5 / 1 | — | — |
| Nurse then send 05 | 14 / 35 / 6 / 2 | 10 / 30 / 5 / 1 | — | — |
| Wait then send 11 | 13 / 38 / 6 / 2 | 11 / 31 / 5 / 1 | 11 / 35 / 5 / 3 | 11 / 27 / 6 / 2 |

The early gain of one sugar at Rose turned into a deficit of five and one fewer brood. Oak had fed one more larva and held one more sugar. In both longer runs Oak 17 stored her first load at 4085.9. By 4210 she had spent 83 seconds in the field and made one delivery as Carrier, compared with 148 seconds and two deliveries as General. A role alone cannot predict the field time a worker will actually spend.

The game charges travel at the sheltered rate, then surface work at 1.6×. Both rates are design choices. Each nest holds a place for the traveler during the walk. A worker can spend her last fraction of a second starting a trip. On arrival she may have no time left before the next age check. In that interval I used to be able to pay again and send 12 straight back to Oak. The second move now fails without charging sugar. A positive balance of any size still allows departure. The Atlas and **Invite sisters** show which members of the actual traveling party may die on arrival. In Fair Oaks a named specialist's walk can differ from a group's walk.

I also paused on arrival and assigned 12 to Guard. She used to join a contest for Pantry Lane with 10 and 07. She survived the 44-second round trip on paper and died at 4058.0. Now the same order takes 10, 07 and 01, even after a reload. Worker 12 dies at 4014.0. Both parties cost five sugar and left two defense at Pantry. The second party had to pull a working scout from the field.

## Replay

Prepare the archived seed 42 saves from [the cohort trial](cohort-field.md#replay) in the same folder. The simulation controls branch from the same synthetic save, with a new restore for each order. The desktop run loads the moment the chamber opened. It checks the short clock and vacancy at 1024 × 768 and follows the returning Carrier at 1280 × 800. Neither trial measures human understanding.

```sh
node tests/field-turnover.js /tmp/creek early 100 carrier
node tests/return-post.js /tmp/creek
node tests/return-post.js /tmp/creek keep,11 300
node --test tests/arrival-clock.test.js tests/last-party.test.js
node build.js
python3 tests/return-post.py /tmp/creek --screenshots /tmp/creek/returned
```
