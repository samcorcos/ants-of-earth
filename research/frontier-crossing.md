# A peach at Willow and a seed at Ford

Start in Fair Oaks Park, found a branch at Willow Creek, and carry a peach from the south bank. A delivery or a recorded flood loss can be useful on a later flight. From the private Atlas choose Shared Frontier, inspect Sunrise on the American River map and land at Ford if available. Open the worker view and choose **Compare Willow Creek** while a guard can still leave for the east seed.

Before landing, the map identifies the bend on the Willow trail only when a usable memory exists. Opening the American River district reveals which banks are free. At a vacant Ford it suggests comparing the peach trail. At an occupied Ford, a vacant Heron offers a second way to reach the seed. The landing order, sites, costs and public world are unchanged.

The two panels use the same north-up scale. The blue line follows the National Hydrography Dataset centerline in the [American River study](shared-sunrise.md#what-is-shared). One field unit covers five Willow units. The historical line comes from the latest qualifying peach return on the same ground. An orange dot marks the peach. A cross marks the last loaded position when a flood took it. The second panel shows the paths a Ford worker could take back from the east seed to her own gate.

Only the river line and the inventory location are mapped. The two panels use the same invented gold ledge. The inventory does not establish its length or bearing. The seed site lies near the south end of that ledge. The peach is farther southeast. The Willow entrance is west of the river, while Ford is northeast. Gates, food, guards and both flood schedules are simulated. Worker 1 at Ford belongs to a separate colony.

The comparison can stay open through weather changes. A loaded crossing can become safe even while the river still looks high. Recheck **Seed** when the hint appears. A first flight also has time to take **Walk to gold ledge** and then **Take east cache**. The forecast assumes the second order arrives immediately at the turn. A delay, a competitor or a different worker can change the result.

## Replay

Generate both private saves through ordinary campaign orders. Pass a new directory you control. The browser driver uses two separate local servers and synthetic profiles.

```sh
mkdir -p /tmp/sunrise-comparison
node tests/sunrise-run.js /tmp/sunrise-comparison
node --test tests/frontier-crossing.test.js
node build.js
python3 tests/frontier-crossing.py /tmp/sunrise-comparison /tmp/sunrise-comparison/shots
```

* In the first run the player started scouting at Willow age 2 and delivered by the ledge. The sampled points at both turns became (712, 203.6) and (712, 106.6) in field units. At public time 60 the new worker left Ford via the same ledge. **Take east cache** at 64 brought one stock home at 74. The one-second pause explains the difference from 13 seconds in the estimate.
* After that delivery, a second browser profile with a Willow loss found Ford occupied and chose Heron for eight stock. Heron reached the seed from the south bank, departing at 103 and storing by 112 during high water. This player could see neither Ford’s private lesson nor its recorded route.
* In the second run the player started scouting at Willow age 68. A direct return lost the peach at (1990.9, 1492.2). In a fresh shared world at 106 the comparison warned that an immediate straight trip would lose the load. It suggested checking again in eight seconds. The clock ran at one tick per real second during this choice. Two local Chromium runs dispatched at 115 and 114, both while high. The seed reached Ford at 125 and 124 respectively. This establishes a usable timing window on those clients. Long queues, network delays and slower readers remain risks.
* In a separate contest, two synthetic accounts found Ford and Heron in world 42. Heron sends a worker for the same seed at 115. Departing straight at 113 gets the seed first but loses the load. Leaving straight at 114 wins one stock. Leaving at 114 via the ledge or delaying the direct departure until 116 gives Heron the seed. The hint cannot see a future rival order.

The comparison issues no command. The first-order tests check the nursery request and the browser checks exactly which fields are sent. The flight object's serialized shape stays unchanged. Only the original flight object can retrieve the projected samples in this browser. Missing ground identity, a partial record, a heavily downsampled trail, an unverified loss and a trip from a relay cache cannot serve as examples. Losing permission to move or having no viable pickup removes the comparison. No private trace or waypoint enters the public save.

An initial layout gave the plots the 21-pixel height used for icons. The rerun measured both charts in Chromium and checked that the two action buttons remained visible with the comparison at 1366 × 768 and after scrolling at 390 × 844. These are scripted observations. They do not show whether a person recognizes the river, anticipates a rival, enjoys the decision or comes back.
