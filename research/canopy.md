# Following the rim across a change of light

Start in **Fair Oaks Park**. In the solo menu, **Show everything** exposes the Atlas before worker six. Press **B**, select Oak Hollow and focus the map. **G** opens the ground view and **R** compares the peach routes. The dashed line cuts across the clearing. The solid line goes around the edge. Press **1** or **2** to review the chosen path, then **Set trail**. Collect a peach. Follow the worker with **M → 3D** to see the edge of the clearing. The Atlas and the lens use the same world positions.

A fixed order wins over weather. Once a load is in the pantry, reopen the trail from the Atlas or Orders and select **Let ants choose**. With a fresh rim scent, try either approach.

- **Auto** takes the shortcut in cloud and follows the scented rim in sun. She decides again at pickup. She can get caught in a change of light.
- **Repeat** commits one carrier to fresh rim scent even under clouds. Shift-click **Send me** in Orders. A loaded return renews the markers, leaving the route available to other workers. This costs time when the shortcut is cool.

Watch both countdowns in the Atlas. The scent at the peach can fade before the scent at the nest because a returning carrier passes the peach first. A worker may set off on one route and come back on another. To restore a lost rim, mark it and bring another load back. To overrule a bad cue on a greener yard, mark **Direct**. If an east entrance is open, free workers prefer it.

## Experiments

These are scripted desktop and simulation observations on Linux. Times are elapsed game seconds, including the walk inside the nest to the pantry. Each comparison starts after a real first trip with no edited food, worker or weather state. The button estimates assume fixed illumination. Actual light changes during the walk.

| Start of first rim trip | Release after delivery | Auto | Repeat | Fixed direct |
| --- | ---: | ---: | ---: | ---: |
| Park, 20 s | 42.8 s | 19.2 s | 26.4 s | 19.2 s |
| Park, 55 s | 77.8 s | 24.0 s | 26.4 s | 33.5 s |
| Park, 60 s | 82.8 s | 29.6 s | 26.4 s | 42.2 s |
| Fair Oaks 1335, 70 s | 89.2 s | 27.2 s | 27.1 s | 55.3 s |
| Fair Oaks 1480, 70 s | 89.3 s | 49.2 s | 49.1 s | 19.2 s |

In the middle two park runs the automatic carrier crossed the clearing on the way out and followed the rim home. A five-second difference in when the first trip began reversed the best second assignment. In 1480, the direct line has better cover than the detour. A strong trail there can preserve a poor choice.

In Chromium, the first test went through the satellite-derived yard, Atlas preview, rim walk, 3D lens and a real save under cloud. Reopening the same save and using the two Orders controls gave 19.2 s on Auto versus 26.4 s on Repeat. Before the change the park had no ground route comparison in the Atlas and vegetation in the 3D lens grew independently of the measured opening. Now the reduced grass across the open center, leafy margin and light on the worker distinguish the edge. Recognition without labels, fun, long-term worker attachment and hardware performance still need human or device testing.

## What the model assumes

[The park](fair-oaks-park.md) and [the other 771 choices](earth.md#a-yard-in-fair-oaks) use USGS Landsat 8 data from June 25, 2021. A vegetation measurement helps locate a plausible green edge. The plants, shadow, cloud, speed and insect behavior are game interpretations. The view cannot identify a particular plant, colony or actual route.

The model uses the existing dots left by returning carriers. Each fades over one game minute. At each end, a worker checks for marks in two nearby parts of the approach up to 86 game units away. They identify the direction of a known rim. No weather forecast or remote scent reading guides the worker. Other traffic can cross a trail. These generic dots have no chemical identity. The model assumes familiarity with the preset bends of the original opening after delivery. The automatic comparison is limited to that peach, with no moved nest, replacement patch or competing east entrance. It does not model biological navigation across arbitrary terrain. The [memory notes](biology-memory.md) describe wider evidence and limitations.

## Reproduce

```sh
node --test tests/canopy.test.js tests/place-park.test.js tests/satellite-start.test.js
npm run build
python3 tests/canopy.py --screenshots /tmp/canopy
```

The desktop run uses a mouse and keyboard in Chromium with software WebGL. The opening uses **Show everything** and speed controls. Both branches reuse the same browser save. The simulation tests also compare a mid-trip JSON round trip and a fading trail with a refreshed one.
