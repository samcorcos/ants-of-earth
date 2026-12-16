# When a scout passes the peach

At 30:00.3 on Oak 42 all ten workers were searching. The nest had 17 sugar, no visible fruit and Red on both approaches. See [After summer](after-summer.md) for the campaign. The following runs restore that exact position, including each worker's route.

## The player's choice

In Orders, when no fruit is listed, the nest is below its reserve and at least two General workers are searching, look under **Standing orders**. A raid can take precedence over the search hint.

- **Search → Fan out** sends workers to different ground on their next search leg. This delays revisits. One fresh fall near the old trail can reward **Roam** instead.
- **Recruitment → Colony map** lets carriers act on listed stock. **Scout reports** makes them rely on local scent, their own inspections, deposited trails and reports at an entrance. An item appearing on your map is insufficient to recruit a distant sister.
- Combine **Fan out** with **Scout reports** to let searching Generals turn toward sweet scents mid-trip. Under this policy a searching worker can spend time checking a nearly empty patch. Several can smell the same one. A listed patch with one load smells as promising as a rich patch at the same distance.
- Watch a General carrying news. She shares it on reaching either entrance. The first report may send a tester alone. Two different rich reports in 60 seconds can recruit up to three when there is only one rich fruit and the pantry needs sugar. A Red sighting can favor another trail. With no safer trail, consider a Guard to escort carriers. **Send colony** overrides these precautions.

A worker on a dispersed sweep smells the nearest sweet scent within 530 units, outside the 180-unit inspection radius. Only her own recent inspection suppresses a revisit for 120 seconds. A fresh fall renews that local signal. She commits to one turn per leg. Her choice uses no remote counts, map pins, other workers' targets or knowledge of a future fall. Ground coverage and the base search pattern are unchanged. A worker following a savory scent stays on it. Personal orders, repeat trips, carriers with loads and assigned specialists keep their jobs. This is a game model, without a claim that real ants use these ranges or rules.

## Why discovery differed by 178 seconds

The desktop client and matched headless replay with Colony map found the second peach at the same times. In Fan out, Worker 05 on an eastward sweep came within scent range at 1962.4 seconds. She crossed the inspection radius at 1967.6. With Roam, Worker 01 passed within 526 units at 2020.4 while searching for fresh supplies. That leg did not react to a passing scent. The peach was first inspected at 2145.6. Wider coverage accounted for 58 seconds to first contact. The rest was the difference between passing a scent and checking the site.

These outcomes span the six minutes following restore. The low is sampled every 0.2 seconds, more frequently than the browser log's 15 seconds.

| Search | Recruitment | First inspection (s) | Lowest sugar | Final sugar | Total deliveries |
| --- | --- | ---: | ---: | ---: | ---: |
| Roam | Colony map | 2145.6 | 5 | 17 | 133 |
| Fan out | Colony map | 1967.6 | 14 | 29 | 135 |
| Roam | Scout reports | 1960.8 | 14 | 21 | 131 |
| Fan out | Scout reports before this change | 1924.0 | 3 | 13 | 127 |
| Fan out | Scout reports with local turns | 1925.0 | 10 | 17 | 133 |

With Scout reports, 32.8 seconds elapsed between the new peach pin and the first news reaching an entrance in both runs. Fan out found the fruit at 1925.0 and news arrived at 1957.8. Roam found it at 1960.8 and news arrived at 1993.6. A sister near the fruit could inspect it herself during that gap.

Faster discovery did not guarantee a better stockpile. Local turns increased deliveries despite finding this peach a second later. Fan out with Colony map retained the most sugar in this replay. Its workers also repelled a raid that cost eight sugar in the Roam and Colony map branch. The four options differ in who is available to fight, how much food is delivered and when it arrives.

## Challenges to the choice

The following are artificial 120-second drills. Each starts with six workers, eight sugar, six protein, no brood, active rivals and one unpicked fruit beyond scent range. Each compares Fan out with Scout reports before and after local turns. These trials change both yard and colony, so they cannot isolate an effect of species.

| Yard and colony | First report at gate (s) | First sugar delivered (s) | Final sugar before → after |
| --- | ---: | ---: | ---: |
| Oak 42, pavement | 36 | 42 | 5 → 11 |
| Lean 77, wood | 46 | 52 | 5 → 9 |
| Crossing 73, harvester | 26 | 32 | 15 → 19 |
| Oak 159, leafcutter | 89 | 95 | 1 → 1 |

In the leafcutter drill the new rule could not rescue a long trip. A second test listed one peach near home with a full plum hidden to the west. Fan out with Colony map found the plum at 11 seconds. With Scout reports it took 27 seconds. Both retained 21 sugar. Listing twenty peach loads instead moved both discovery times to 32 seconds. The early detour can cost coverage, even when the final balance is unchanged.

Finally, a single worker searched for a western plum starting with four sugar. On Oak 42, Roam delivered at 59 seconds and Fan out at 76. On Oak 159, Roam missed the cutoff and Fan out delivered at 75. This isolates movement with the choices set directly in the simulation. The opening UI hides this menu for a lone founder.

## Reproduce

The saved client fixture is a private test colony from the earlier browser run, compressed with `gzip -n -9`. Its uncompressed SHA-256 is `c7097c4dc2aa60fd0228c10d93a4d2cf51070f7da2c0e969e577a9810963b337`. To compare an earlier simulation use the same drill script and fixture there. No login or live player data is needed.

```sh
node --test tests/fruit-sweep.test.js tests/gate-report.test.js tests/scout-agreement.test.js tests/search.test.js
node tests/fruit-sweep.js --summer
node tests/fruit-sweep.js
node tests/fruit-sweep.js --peach
node tests/fruit-sweep.js --west
npm run build
python3 tests/fruit-sweep.py --screens /tmp/sweep
```
