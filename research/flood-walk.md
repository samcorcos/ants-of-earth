# Which trail can still feed Willow Creek?

In a Fair Oaks Park campaign, found Willow Creek and scout the far-bank peach at [Sunrise](sunrise.md). Bring a load back over the ledge. When less than a minute of sugar remains, open the Atlas and choose **Earth**. **Trace Worker 1** opens a recorded return journey. The worker number depends on who brought the peach. The saved trip selector also reaches the same record.

Descend through California and Fair Oaks to the worker. The gold path follows her actual return. The dashed path shows a direct trip from the current nest. An exclamation point marks the first forecast flood contact on a loaded return. The scene shows the old trip's water level. The clocks below show today's conditions. Zoom back out with **−**, or press **G** to leave the recording.

At ground level choose **Replay**. A free worker under manual control at Willow's nest can make another trip. Choose **Plan a trip**, keep the recovered bend or try **Direct** and read the updated forecast. **Gather** sets the trail both ways and sends the worker. Reviewing a recording alone leaves the clock, worker and route untouched. A failed trip marks where the load was lost. Reviewing that failure opens the current plan only while the original settlement has the same observed fruit.

## One earlier walk, two shortages

The run starts at Fair Oaks Park, survives the first summer, founds Pantry Lane and Rose Garden, and reaches Willow Creek at campaign time 39 min 38 s. Worker 1 discovers the peach and delivers via the ledge at Willow age 88.7 s. I released her marked trail and kept her by the pantry. A second worker emerged and acted on Auto. I forked the same campaign at two moments of dwindling stores. Rows at each moment differ only in Worker 1's route. Each observation lasts 85 seconds after departure.

| Willow age | Sugar left at present use | Forecast for Worker 1 | Observed return | Time empty | Sugar at end |
| ---: | ---: | --- | --- | ---: | ---: |
| 199 s | 49 s | Ledge 63 s | Delivered in 62.5 s | 14 s | 3 |
| 199 s | 49 s | Direct 46 s | Delivered in 46.3 s | 0 s | 3 |
| 235 s | 13 s | Ledge 64 s | Delivered in 63.8 s | 39 s | 5 |
| 235 s | 13 s | Direct flood risk in 25 s | Lost load in 25.0 s | 39 s | 3 |

The short route prevented a gap at the earlier departure. At the later departure it cost a load. Neither late choice prevented the shortage. The other worker arrived first and rescued the pantry. These are measurements from the simulation. The two selected launch times cannot establish that waiting, shipping sugar or taking a different food source is worse.

## A flood can shift a rival onto the dry trail

We first compared departures at Willow ages 200 s and 235 s. Once the river also swept exposed Red loads away, the earlier test failed. At 200 s the ledge estimate still said 63 s. Red intercepted Worker 1 on the way out at 211.4 s, before she could collect a peach. She tied with the opposing worker and never recorded a loaded return. At 285 s the pantry had been empty for 37 s. Worker 2 collected closer fruit at 275.3 s and was still carrying it home. The direct route delivered in 46.3 s, avoided the gap and left three sugar in storage.

The route itself remained passable. Departures at 196, 197, 198 and 199 s reached the ledge. Departures at 199.5, 200, 200.5 and 201 s met Red. Departures at 202, 203 and 204 s reached the ledge again. Suppressing just the loss of exposed Red loads reproduced the old result at 200 s. The table uses 199 s for the unobstructed crossing. The warning about competing workers matters even over this narrow interval.

## What changed

The earlier replay marked a single source on the local satellite scene. Its static carrier estimate favored the exposed channel at both departure times. The Atlas now follows the recorded turns in the [same projection as the American River](earth.md) and keeps the current direct route separate. This comparison requires a known source on matching ground. It never reveals hidden food in a replacement colony. The ledge geometry, flood, pantry and fruit are fictional. The camera transition is a visual scale change. Each saved return starts at the actual pickup.

The preview samples the loaded worker once per second on the habitat clock. It accounts for departure from the nest, projected pavement heat, body size and the walk into the pantry. The estimate for a worker under manual control uses her faster outbound pace. Without one it describes a normal automatic carrier leaving the pantry. Encounters, traffic, other haulers, brood and orders can change the outcome. A test also saves on the tick of flood contact and reopens it before the next stride.

The first desktop run clipped the shortage in a narrow selector and partly covered the worker's body. I shortened the label, added the Earth callout and reframed the ground view. Chromium reproduced the 46.3 s and 63.8 s deliveries through real Atlas, replay, draft and Gather controls. I also took the warned shortcut. Chromium reproduced the loss at 25.0 s and retained its exact shore location. The old review initially reopened with an ordinary 53 s estimate despite the flood. Current-plan review now shows the crossing risk for an ordinary carrier. Whether a new player can recognize the crossing and resolve the shortage unaided still needs human observation.

## Reproduce

```sh
mkdir -p /tmp/willow
node tests/sunrise-run.js /tmp/willow
node tests/flood-walk-run.js /tmp/willow
node --test tests/flood-walk.test.js tests/away-loss.test.js tests/sunrise.test.js
npm run build
python3 tests/flood-walk.py --saves /tmp/willow --screenshots /tmp/willow/trips
python3 tests/flood-walk.py --saves /tmp/willow --challenge --screenshots /tmp/willow/loss
```
