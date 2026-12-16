# A short visit to the rose changed which loads the spider caught

> This comparison uses the earlier Garden family. See [the 16 December replay](rose-traffic.md) for the new worker pairing, a later web and the rescue window.

One worker protected an aphid colony. Another worker picked up a fresh droplet on her next trip. More than two minutes later, a web across the Plum trail caught different loads. The spider never checked which worker tended the rose.

## Replay

Run these from the repository root with an unused save path. The tables below describe the earlier run, reproduced at `2d7bb26`. The same commands on current code run the new flight. The runner is a full campaign experiment at 30 ticks per second and runs both the home and Garden clocks. The regular unit suite does not run this long case.

```sh
node tests/rose-spillover.js --save /tmp/garden-silk.json
node tests/rose-spillover.js --rain
node tests/rose-spillover.js --late
node tests/rose-spillover.js --ordinary
```

I used Node 24.22.3 and the historical Trail colony in `tests/fixtures/saves/established.json`, SHA-256 `a2351080d745e89a4456f59407cf64199b7326f627b8e8793ab1332771845874`. I chose the existing rose flight before comparing markers. Home seed 42 gave Garden seed 3571893427 on ground 31598. This is one layout. Nearby marker checks share the same seed.

After the queen arrived, the colony excavated a room and the mother nest sent three workers and sugar. The runner continued from `flight()` at Garden age 96. It stopped automatic tending, returned the nurses to General, requested a reserve of 32 sugar and brought Worker 01 home. A ladybird appeared at Garden age 184, campaign tick 55,711. Five workers knew only Honeydew #4 and Beetle #6. The pantry held 16 sugar and no protein.

## A matched walk

I chose points on the known side of the rose using walking distance and the ground cells crossed. One point was 87.3 map units from the stem, the other 92.3. In this model a worker must be within 90 units to count as a defender. A player would normally stand on the stem. The small displacement isolates the rule.

| Marker | Distance walked | At marker | Home | Released on Auto |
| --- | ---: | ---: | ---: | ---: |
| Inside (435, 1349) | 1460.72 | +7.8s | +27.8s | +44s |
| Outside (436, 1354) | 1460.84 | +7.8s | +27.8s | +44s |

Both branches turned home at +20s. Worker 01 was healthy and empty at handoff. There were no further orders for 300s. All times below count from the ladybird alarm. The runner samples stocks and ground survey once per second, and pickups and losses on individual ticks. Stock comparisons use internal measurements only after orders were chosen.

| Event | Inside | Outside |
| --- | --- | --- |
| +8 to +20s | 13 guarded samples, predator repelled at +10s | No guard |
| +15s | Fresh droplet | No droplet |
| +33s | Worker 04 chose Honeydew | Worker 04 chose Beetle |
| +36s | First difference in surveyed cells | First difference in surveyed cells |
| +44s | 6 aphids, 4 loads delivered | 1 aphid, 4 loads delivered |
| Worker 04's next pickup | Fresh honeydew at +44.9s | Helped Worker 01 lift a beetle at +57.6s |
| First different stocks away from the rose | Beetle at +58s, Plum at +89s, Peach at +142s | Same measurement times |
| Four returns drew a web across Plum #18 | +123.6s | +125.0s |
| Loads snagged there | Four Plum | One Plum and two Peach |
| +344s | 4 aphids, 12 Beetle, 7 Plum | 4 aphids, 11 Beetle, 8 Plum |

The inside branch logged 14 guarded seconds through handoff because Worker 04 had reached the stem by +44s. The two Peach losses outside came from Worker 04 at +168.8s and +189.8s. The numbered sources record where each load originated. Both peach carriers crossed the same web as the earlier Plum carrier. The optional save stops at +133s, with the web visible and eight seconds before it can catch a load.

Protecting the rose bought fresh honeydew but did not win the harvest. At +344s both colonies had seven workers, 31 sugar and four aphids. The inside branch had delivered 31 loads since the alarm, the outside branch 32. Red delivered 11 in both, with matching sources after handoff. A lasting difference in food distribution does not prove a lasting difference in survival or Red strategy.

## What failed to generalize

* Two wider pairs reproduced the delivery and loss totals. The pairs at (421, 1338) and (429, 1375), then (422, 1345) and (427, 1367), changed surveyed timestamps at +3s. I rejected them as primary controls because a searcher could have seen different ground history before the aphids mattered.
* Waiting 29 ticks to the next whole campaign second preserved the first aphid difference and changed surveyed timestamps at +4s. Both branches lost three loads to silk. At +344s the protected branch had one **more** Plum remaining. This replay fails the exact-timing control and rules out a claim that protection always causes more losses.
* Walking during rain at age 105 produced 17 versus four guarded seconds, but no observed split in the measured food stocks, deliveries, web losses, aphids or team trajectories. Rain prevented both feeding by the ladybird and fresh droplet production. This example changes the season and starting stocks together.
* Keeping the ordinary Auto reserve changed the map the team had explored by the same alarm. They knew Moth #2, Honeydew #4 and Moth #16. With that common starting point, tending the rose moved the **next web to a different food route**. A fresh droplet appeared at +16s. Other workers first diverged at +21s, surveyed cells at +26s and Peach #11 stocks at +37s. Inside, a Plum #18 web appeared at +161.6s and caught two loads from Peach #1. Outside, the first web appeared at +182.2s on Peach #11 and caught two of its own loads. By +344s both had 27 deliveries, two snags, 25 sugar and seven workers. Plum #18 still held 10 versus 19 loads. The same timing comparison changed where the colony foraged even when loss and delivery totals matched.

See [the aphid model](biology-rose.md) and [silk and Red](red-silk.md) for biological context. The distances, clocks, traffic threshold and reset interval are authored game rules. This experiment measures a mechanism in one campaign. Whether a player noticed it, found a satisfying response or came back remains unmeasured.
