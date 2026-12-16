# A different family changes the spider crossing

## Replay on 16 December 2026

I replayed the [rose walk](rose-spillover.md) from the same established colony on `2d7bb26` and `3de86dc`. The corrected inheritance rule in `87aaaec` uses birth order within the family. A migrant no longer advances the draw for the next local worker.

At the outside marker, Worker 05 used to inherit the large build with values 11 and 14. She could carry Beetle #6 alone. Her successor inherited 3 and 14 and an ordinary build. At +60.4 seconds the new worker waited at the beetle. Worker 03 joined her at +60.8. That changed which workers were free and where loaded sisters crossed the entrance. The web draws on actual passages. No predator checks an ant’s ancestry.

## A fresh walk with both markers

The first difference remains a hunter repelled at +10 seconds. Droplets diverge at +15, other workers’ movements at +33, Beetle stock at +58 and Plum at +84. At +44 the two colonies have six versus one live aphids and four deliveries each. The inside branch gets fresh honeydew. The outside branch still needs a beetle lift. Here are the new results at +344.

| Outcome | Stand inside the defense radius | Stand just outside |
| --- | ---: | ---: |
| First new web across Plum #18 | +123.6 s | +149.8 s |
| Snagged Plum / Peach loads | 4 / 0 | 1 / 1 |
| Aphids alive | 4 | 4 |
| Plum left | 0 | 1 |
| Deliveries / sugar left | 29 / 29 | 28 / 27 |
| Red deliveries | 10 | 10 |

Red’s totals hide different sources. After handoff at +44, Red brought home a load from patch 5 in the inside branch and patch 14 in the outside branch. The seven other returns by Red came from the same set of patches. This measures a difference in traffic. It gives the player no knowledge of unseen rival trips.

Changing the reserve to Auto moved the second web to patch 9 versus 11. Each colony finished with 26 deliveries and 24 sugar despite zero versus three snags. Leaving 29 ticks later gave four snags and 29 deliveries on each side. During rain the two measured histories matched despite 17 versus four guarded samples. The direction and size of the outcome depend on the opening.

## The moment to act

On the outside walk there was no web across Plum at +133 seconds. The first whole-second sample with a witnessed web, a crew available and **Web at cache** in Orders was +150, campaign tick 60,211. The picker and porter were both idle. Worker 02 could pick and Worker 06 could haul. The spider needed 15.8 seconds to finish spinning. The rest of these times start from that paused save.

I tried the entrance side of the web with no detour, then marked a turn at (1240, 1020). Marking before the order changes both walks. A later mark only changes future ordinary foraging. The counts below cover 85 seconds. A porter delivery counts only when the fruit reaches the pantry.

| Orders | Distance from web to cache | Loads lost to silk | Delivered by porter | Total deliveries | Sugar left |
| --- | ---: | ---: | ---: | ---: | ---: |
| Direct relay | 49 | 3 | 1 | 9 | 31 |
| Relay then mark | 49 | 3 | 1 | 9 | 33 |
| Mark then Auto cache | 169.76 | 0 | 5 | 11 | 39 |
| Mark then Turn 1 | 198.13 | 0 | 4 | 10 | 36 |

A 1024 × 768 Chromium replay chose Turn 1, reloaded, watched two handoffs and verified a pantry delivery by Worker 06 with no loss. The warning concerns the route. How much time is left depends on the worker’s location.

### Rescue after a late mark

On the direct walk Worker 02 picked up at +9.40, entered the silk at +14.27 and was still inside at +15.80, when the spider took her load. Stopping the relay at pickup also lost the load. Moving the marker after launch did not help her.

Worker 01 was already bringing a different load home at the opening. She emerged empty at +7.03. Worker 06 was over the west strand, so I clicked the open east side with Worker 01 and let her stand there. A worker on the silk protects passing carriers immediately. Sustained disturbance for five simulated seconds breaks the web. Those distances and times are model rules.

| Request sent | Worker 01 arrives | Time before strike | Silk breaks | Worker 02’s first load |
| --- | ---: | ---: | ---: | --- |
| First free moment, +7.03 | +9.00 | 6.80 s | +13.80 | Saved |
| Picker warning, +9.40 | +13.00 | 2.80 s | +17.80 | Saved |
| Tick 330, +11.00 | +15.80 | Same tick | +20.60 | Saved |
| Tick 331, +11.03 | +15.83 | 0.03 s late | +20.80 | Lost |

In Chromium at normal speed, I paused on the loaded warning at +9.4, clicked the east strand and resumed. By +20.33 the silk was gone, the porter had collected one load and nobody had lost food. The one-tick boundary is a simulation check. These automated runs say little about whether people can notice the opportunity in time.

## Repeat the comparison

Use unused paths for the saves. The scripts make ordinary orders and inspect both colony clocks.

```sh
node tests/rose-spillover.js --save /tmp/garden-now.json
node tests/relay-silk.js /tmp/garden-now.json
node tests/relay-silk.js /tmp/garden-now.json --only stop --duration 35
for t in 0 9.4 11 11.03 12
do
  node tests/relay-silk.js /tmp/garden-now.json --only clear --clear-at "$t" --duration 35
done
node tests/relay-road.js /tmp/garden-now.json
npm run build
python3 tests/relay-cache.py /tmp/garden-now.json /tmp/garden-shots
```

The [earlier Repeat](silk-repeat.md) and [returning Peach](silk-crossing.md) comparisons depend on different cargo and duties. In the fresh walk, Worker 01 is already loaded when the offer appears. Her later Peach pickup at +69.6 reaches the pantry after rain removes the fruit. No current source remains to teach at delivery. The older comparisons therefore use a separate v10 save. Its raw SHA-256 is `169c73338f05a860980cd191db9eb5e52696502f40d3616067c53bf0017275e4`.

To recreate that archive on revision `2d7bb26`, run `node tests/rose-spillover.js --save /tmp/crossing.json`. That run pauses the outside walk at +133 with a witnessed web and eight seconds of warning. The following commands restore and replay it on the current simulation. Later workers still inherit under the new rule, so individual arrivals can differ from the older reports.

```sh
gzip -dc tests/fixtures/saves/rose-traffic-v10.json.gz > /tmp/crossing.json
node tests/silk-repeat.js /tmp/crossing.json
node tests/silk-crossing.js /tmp/crossing.json leave once
node tests/relay-road.js /tmp/crossing.json
node tests/relay-silk.js /tmp/crossing.json
```
