# Sunrise crossing

Choose **Fair Oaks Park** in Restart. In the Atlas, select **Fair Oaks → Sunrise crossing → Look south**. The camera flies roughly three kilometres toward the American River. Until a daughter colony has founded Willow Creek, **Find Willow** reveals that site's requirements. Only a newly founded Willow Creek in a park campaign has the playable crossing. Existing saves retain their food positions.

At Willow Creek, follow a worker or choose **See trail**. Use **Scout south** to find the far-bank peach. Reopen the crossing to give the same worker a standing trail and send her to gather. The dashed line is short. The solid line uses the protected edge of a bridge. At peak flood, a load carried in exposed water on the eastern reach washes away. The worker survives. A final sample of the water level accompanies her saved journey in Trail memories.

The western log still earns extra sugar. Here the benefit of a longer path is keeping the original load. Check the countdown. A short trip starting near the end of a flood can reach the water after it recedes. The time estimates describe a carrier circuit from the pantry. A manually directed scout can start elsewhere and rejoin the line at the nest.

With the Atlas focused, **U** opens the crossing. **+** or **Enter** moves south, then down to the field. **−** reverses the trip. **1** scouts an unknown source or sends the worker directly. **2** sends her over the ledge. **U** returns to the previous map. The camera does not move workers between nests. A daughter still needs a normal founding flight.

## Playtest

The park campaign below used ordinary orders from the first peach through the first heat, two expansion flights and the founding of Willow Creek. A scout left the nest at three different times. At the first sighting of the peach, both choices began from the identical saved worker position. Times are elapsed local seconds since Willow Creek was founded.

| Scout left | First sighting | Direct | Ledge |
|---:|---:|---|---|
| 2 | 14.8 | Delivered at 72.5 | Delivered at 88.7 |
| 68 | 80.8 | Load lost at 117.0 | Delivered at 154.7 |
| 127 | 139.8 | Delivered at 197.5 | Delivered at 213.7 |

The loaded return reached the water during the first flood only in the middle trial. Browser tests used the same earned checkpoints. They check that the flight leaves the world unchanged, that the chosen worker receives the trail and that her recorded outcome matches the field simulation.

## Cartography, attribution and limits

**Landsat 8 data courtesy of the U.S. Geological Survey.** The USGS [open data registry entry](https://github.com/awslabs/open-data-registry/blob/fa87959b75443f62152d11f92fc02d8ceca041ee/datasets/usgs-landsat.yaml) allows unrestricted use and redistribution. See [the park extraction](fair-oaks-park.md) for the June 25, 2021 scene, [archived Sacramento project](https://github.com/YunzheZhu/STA_208_Final_RS_Classification/tree/585a4455a9ab4af69b7616073e7aead64f49813d/data/Data) by John Dinh, Collin Kennedy and Yunzhe Zhu, and limitations of the reflectance indices. We used the same two bands. Each coarse cell samples a three-by-three block of 30 m pixels near its centre. We average their vegetation indices, multiply by 20, round and clamp to 0–15. The offline game includes only those 4,640 derived numbers and original procedural art. The overview depicts relative summer greenness. Individual trees, buildings, roads and current flood conditions cannot be inferred from it.

The [National Bridge Inventory](https://www.fhwa.dot.gov/bridge/nbi.cfm) lists Sunrise Blvd over the American River as Sacramento County structure 24C0074 in the [archived 2019 California file](https://github.com/EthanHolleman/pyBridgeInv/blob/4124a658fe26a5504158947f3c0007741e05fce0/tests/test_data/CA19.txt). The official service was unavailable here. The game uses the crossing name and one factual position from that record. No inventory file, third-party code, engineering drawings or road network is distributed. Fields LAT_016 and LONG_017 give 38°37′55.96″ N, 121°16′05.03″ W. After projection to California zone II US survey feet, the point maps to (2339, 1258) on the Willow field. It sits south of the [mapped river centreline](earth.md). The game runs the shelter north–south at x = 2339 across the river, which intersects it near (2339, 1114). Its geometry, dimensions, shade, flood cycle, ant-scale hazards and berry are inventions.

The public park pin, vegetation mosaic, inventory point and hydrography share a projection. The link between sites is schematic and private homes are absent. The single-player map requires no location permission, live tile service or user address.

## Reproduce

The optional data check needs Python GDAL bindings and NumPy and caches the original downloads. It verifies file hashes before reading the records. Add `--write` to regenerate `src/sunrise-data.js`. Gameplay and browser tests run offline after installing dependencies.

```sh
/usr/bin/python3 tests/sunrise-data.py --cache /tmp/sunrise-source
npm run build
node --test tests/sunrise.test.js tests/earth-river.test.js tests/tracememory.test.js tests/field3d-motion.test.js
mkdir -p /tmp/sunrise-run
node tests/sunrise-run.js /tmp/sunrise-run
python tests/sunrise.py --saves /tmp/sunrise-run --screenshots /tmp/sunrise-view
```
