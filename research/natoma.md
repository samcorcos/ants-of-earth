# Lake Natoma at low water

Under **Menu → Restart → Fair Oaks & Lake Natoma**, choose the small map of Lake Natoma upstream. The game descends from the river map to a nest on the dry finger between two mudflats. Press any key or tap to skip. The descent honors reduced motion. Ordinary starts, old saves and the shared frontier keep their existing terrain.

The peach east of home supplies just three loads. The plum to the southwest offers more but stands in mud. Another peach stands on dry soil to the north. To try the crossing, open **Atlas**, choose **Ground** and **Mud crossing**, then **Scout far bank**. Once the peach comes into view, reopen that crossing. Compare the dashed shortcut with the green route around the point. Either opens a draft you can edit or cancel. Press Enter to commit. With the atlas focused, the shortcuts are **G R 1** to scout and **G R 2** for the detour.

## Why the point matters

The illustrated shoreline, the atlas and the simulation share the same bends. In this imagined drawdown, mud cuts an empty worker's speed to 42% and a loaded worker's to 12%. The game estimates 52 seconds per round trip directly across the upper mudflat and 42 seconds around the point. Starting with a scout, then issuing the same food order after discovery, a worker deposited the first load at 62.07 seconds directly and 51.73 seconds via the east tip. On otherwise identical dry ground the shortcut wins.

Harvesters still carry the plum home but gain no extra grain from a wet patch. The northern patch gives grain even if the ant crosses mud on the return. Leafcutters grow an ordinary crop in 40 nurse-seconds here versus 60 at the oak. With a single nurse, a three-leaf deep bed produces only one crop before mold takes it at the lake versus two at the oak. These are game models of moisture, contamination and foraging costs. They do not establish the presence of any species at this spot, the actual response of local ants to mud, or a measured humidity gradient.

## Geographic source and limits

The geographic layer is the Bureau of Reclamation American River study's NHD waterbody polygon under CC0. [Pinned revision, checksums, license, conversion and offline build](earth.md) apply here too. The small inset is separate from the downstream river map. The shore follows vertices 420 through 434 inclusive, indexed from zero in the embedded lake path. Atlas coordinates are (556.6 + 0.004x, 155.4 + 0.004y), with x and y in yard units. The crop spans roughly 210 × 145 m, compressed for play. The world is north up. The nest projects near 38.642723° N, 121.213719° W. Its rounded latitude in microdegrees supplies seed 38642723. These rounded coordinates identify a map crop, with no household, device location or address lookup.

The waterbody boundary comes from the map. Water level, exposed mud, vegetation, food, paving, obstructions and the nest are invented. No imagery or remote tile service is used.

Run `node --test tests/place-lake.test.js` to check the vertices, wet and dry travel, completed harvests and fungus tradeoff. After building, `python tests/place.py` selects all four sites and uses the atlas to discover and plan the north trail.
