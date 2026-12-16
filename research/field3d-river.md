# Aiming for dry ground at Sunrise

At [Willow Creek](sunrise.md), press **M** during a loaded return. Choose **3D** if the view is overhead. Watch the water rise over the gravel on either side of the striped ledge. Hover over the ground to compare the remaining trip with a one-off bend. A right-click replaces the rest of this worker’s route for this load. Her sisters keep the standing trail.

These Chromium frames show Worker 1 in Trail cam at the same instant, 122.93 seconds after landing. She is carrying sugar north through the flood.

| Earlier surface | Moving current and raised ledge |
| --- | --- |
| ![The blurred stripe and crests on the earlier flat channel](field3d-river-before.jpg) | ![The same carrier straddling the stripe between bolts above the current](field3d-river-after.jpg) |

The earlier current froze at full width. Gravel showed through the middle of the channel, and the carrier’s shadow almost disappeared. The first raised version still had a flat overlay cutting across the foot of each ramp. The camera now uses the overhead joins and stripe on a mesh with four bevels. Each claw and the mouse ray use the same slopes. Separate patterns of ripples advance downstream with the simulation clock.

## One bend changes the trip

I continued the [Fair Oaks campaign](flood-walk.md) from the same choices at the peach. In the low-water branch I also tried holding the worker for 25 seconds. All three ledge walks reached the same midpoint at x 2339, y 1113.2. The test uses a 1280 × 800 window with north locked. Both clicks land **on the ledge**. The near click starts the westward turn too early to protect the next leg.

| Water at midpoint | Keep walking | Right-click (500, 365) | Right-click (640, 120) |
| --- | --- | --- | --- |
| Low, age 56.93 s | Delivered in 31.8 s | Delivered in 27.1 s | Delivered in 30.4 s |
| Rising, age 81.93 s | Delivered in 31.8 s | Delivered in 27.1 s | Delivered in 30.4 s |
| Flood, age 122.93 s | Delivered in 31.8 s | Lost load in 1.1 s | Delivered in 30.4 s |

The table gives simulated time remaining from the midpoint. In controlled trials I also varied the moment of the turn, worker size and entrance. With the near marker at age 96.7 s the usual worker cleared the river before it flooded. A smaller, slower worker lost her sugar. At age 148.1 s the usual worker lost her load, but the smaller worker left the ledge after the last flood check. All 30 tested choices agreed with the projections to within 0.6 s. Another worker or a fight can still change a trip. The estimate uses the visible route and river clock, without forecasting traffic or encounters.

Chromium reached storage on the full ledge and recorded a flood loss on a trip that left the peach by the exposed shortcut. For the near click from the midpoint, the warning read “Keep ~32s · Right-click flood risk ~1s” in the flood. I tried it anyway. Chromium reproduced the loss at 1.1 s and both 27.1 s deliveries in lower water. The far click gave a 30 s estimate and a 30.4 s delivery in flood. Pausing, hovering and switching views preserved the saved campaign state. The clicks changed the current route and left the sisters’ marked trail intact. The crossing tests also compare the displayed bevels against independent ray casts.

The river centerline and [Sunrise inventory point](sunrise.md) come from public map data. The stone, ramps, water width, current speed, flood timing and ripples are imagined. The surface widens in steps. This view does not simulate fluid dynamics or establish whether someone can spot the dangerous turn unaided.

## Reproduce

```sh
mkdir -p /tmp/willow
node tests/sunrise-run.js /tmp/willow
node tests/field3d-river-run.js /tmp/willow
node --test tests/field3d-river.test.js tests/bend-preview.test.js tests/flood-walk.test.js
npm run build
python3 tests/field3d-river.py --saves /tmp/willow --finish --screenshots /tmp/willow/river
python3 tests/field3d-river.py --saves /tmp/willow --bend near --screenshots /tmp/willow/near
python3 tests/field3d-river.py --saves /tmp/willow --bend far --cases flood --screenshots /tmp/willow/far
```
