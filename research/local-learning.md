# When a sister finds the fruit first

These are headless forks of three playable Oak Hollow saves, using the v7 integration tree on 2026-12-16 UTC. Run `node tests/local-learning-run.js` or add `move`, `queen` or `heat` to isolate one turn. Both clocks run at 30 ticks per second. The runner changes orders only. It counts a delivery after unloading and records first pickup separately.

## Three scouts and a queen

Choose Scout reports and Adapt. Leave Worker 02 west of the nest, very close to discovering Plum #4. Five seconds after sending her out, walk 01 to (700, 1200) and switch back to 02. At 8:44.9, set the sugar target to 32. Worker 01 is 385 units from the plum. The colony has 11 sugar, 6 protein and 23 deliveries. Nobody has reported this plum at either entrance.

The two stops for 02 differ by two map units. One is 181 units east of the plum. At 179 she pins it for the player. Earlier, this discovery made 01 turn southwest even though her own senses had not changed. She picked up at +19.8 seconds and was still carrying at +36. When 02 stopped short, 01 picked up at +5.6 and stored the load at +25.9.

Adapt with Scout reports now checks a local scent even if a different worker has put the site on the player's map. An earlier visit or a report at the entrance can already make this site familiar. A closed trail still blocks the search. The added choice text warns that multiple workers may chase the same scent.

| Search | 02 pinned the plum | 01 first pickup | 01 first deposit | Colony deliveries added in 36s | Sugar at 36s |
| --- | --- | ---: | ---: | ---: | ---: |
| Adapt | No | 5.6s | 25.9s | 4 | 17 |
| Adapt | Yes | 5.6s | 25.9s | 4 | 17 |
| Retrace | Yes | None yet | None yet | 0 | 9 |

Watch 01's first reason. On Adapt she closes on a sweet scent. On Retrace she sweeps southwest. The totals also include other workers, who may use their own nearby scents.

## Three plums before the raid

At 25:00 choose Scout reports, raise the target to 32, and compare Adapt and Retrace. The known plum has three loads left. Peach #13 has 29. The workers begin with 7 sugar, 7 protein and 72 deliveries. In the third branch choose Adapt and send 01 to #13 once. Leave the rest on Auto.

| Search and intervention | 01 first pickup | Sugar at 60s | Sugar at 72s | New deliveries at 72s | Workers seen fleeing |
| --- | --- | ---: | ---: | ---: | --- |
| Adapt | #11 at 58.2s | 9 | 9 | 6 | 04 |
| Retrace | #13 at 25.8s | 13 | 11 | 7 | 04, 10 |
| Adapt and one trip | #13 at 15.3s | 11 | 11 | 7 | 04 |

Retrace reached productive ground sooner here. Taking 01 to a known patch recovered one delivery while the others explored. Her load reached storage at +44.2 seconds, compared with +54.4 on Retrace. At 72 seconds she was idle and available for another order. On Retrace she was already headed back out. All branches held 7 protein and suffered no new deaths during this interval. The two-sugar edge for Retrace over Adapt at the end could disappear on the next deposit.

## A queen on foot

At 26:08, cancel Worker 01's existing trip and hand her back to Auto with Scout reports. On Adapt she picked up Peach #13 at +6.6 seconds. Fan out turned mid-leg and picked it up at +6.8. Retrace followed an older bearing and had yet to pick up at +18. None of those three colonies made a new deposit by then. A visibly successful pickup can still leave the pantry short.

## What remains open

The original vision asks players to read an individual worker, delegate a familiar job and use the freed time on a different problem. These forks show an observable choice and a short reversal. They do not show that a new player understands it, or that a policy stays competitive across species, maps, prolonged shortages or hostile play. Colony map still uses discovered quantities. Scout reports still shares alarms, pantry needs and work commitments. Exact search radii and map pins are game conventions.

A useful follow-up is to give a player the heat save without instructions. Record whether they notice the three remaining loads, inspect a searcher, change a standing order or walk a carrier personally, and use that worker again after her first delivery. Repeat with different rival pressure and measure the next two minutes, including scouts lost, brood fed and sugar shortfalls.
