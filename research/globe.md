# Two Shores · Pacific watch

After winning a species finale, open **B → Missions → Two Shores**. The campaign pauses while you explore. Spin the globe, choose the Hawaiian Islands, then select Hilo Bay or Honolulu. You can also roll a random shore and season. Only a living, controlled, mastered Monterey beach can spend the 8 sugar and 1 protein for the watch. This is a one-time fictional accident with a queen already in cargo. The player funds monitoring. There is no claim that a particular ant species occurs on either island or belongs there.

The game uses bundled images and station tables without a network connection. It requests no location and sends no island choice to the multiplayer frontier. The island shares time and a saved lineage with the campaign. Its state lives separately in `realm.pacific` so it adds no new mainland travel links. **Back** returns to the mainland while the island keeps running, unless paused.

## What the geography changes

A worker must deliver twice from fallen fruit before a simulated tide. The strand follows the mapped shore. Inland adds 560 units but avoids most of the wet ground. **1** or **2** orders one survey. **3** delegates. At the first drop, the same worker repeats the learned route on Auto. During the survey an order applies to the next window. Orders during the 45-second voyage still set the first route. The colony remembers the successful path by month and switches after a miss. Every 150 seconds another window opens, alternating June and November. Subsequent windows allow four more seconds for leaving the nursery.

| Place | Month | Monthly normal | Loaded speed in blue strip | Strand, seconds | Inland, seconds | First cutoff |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Hilo | June | 185.4 mm | 59% | **83.6** | 98.4 | 90 |
| Hilo | November | 365.5 mm | 42% | 110.0 | **104.8** | 107 |
| Honolulu | June | 12.6 mm | 96% | **56.1** | 90.5 | 78 |
| Honolulu | November | 57.1 mm | 83% | **62.3** | 93.6 | 78 |

Times cover both deliveries in the first window. The simulation samples each worker within 130 units of the selected coast segments. The speed multiplier there is `1 / (1 + monthly_mm / K)`, with K of 270 when loaded or 420 when empty. This is an invented game curve. The normals describe multi-year station averages. They cannot predict a specific storm, ant gait, beach inundation or ecological harm. The wet band, fruit, vegetation, soil, refuges, cargo event and deadlines are fictional. The tests hold Hilo's geometry and November fixed and substitute the Honolulu rain value alone. The short path then wins.

A late return depletes one of three local invertebrate food refuges, costs two local sugar and incurs a three-sugar recovery bill at Monterey. Collection at tide boundaries leaves at least two sugar at the port. The first timely run pays for cover during one Monterey tide. If the original mainland colony falls, a replacement receives neither its credit nor its debt. The watch is an optional, bounded field challenge. The species inherit their mainland lineage but the measured first runs currently have the same times across species.

## Sources and reuse

**Made with Natural Earth.** [Natural Earth identifies its vector and raster maps as public domain](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/README.md). The globe uses the [same 1:50 million shaded relief source and cache](earth.md) as the mainland. The build resizes the global RGB image to 1440 × 720 and crops pixels (540, 1980) to (810, 2190) from the original for the islands. The in-game globe projects this bundled raster orthographically.

The [1:10 million coastline](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_coastline.geojson) supplies both island outlines and trail bends. Zero-based feature 1672 supplies Hawaiʻi Island vertices 8, 7, 6 and feature 1690 supplies Oʻahu vertices 127 through 130. For each route, the first vertex gives the reference longitude and latitude. Use 11,000 game units per degree north-up, scale longitude by cosine of reference latitude, and put the first point 55 units seaward of the nest. Strand points lie 55 units landward along the vertical axis and the ridge 335 units inland. Kilometers are compressed into a worker trail. This generalized coast cannot locate a specific property or exact nest.

**Climate attribution.** WMO Member Nations (2023). [WMO Climatological Standard Normals for 1991–2020](https://doi.org/10.25921/800j-vn07). NOAA National Centers for Environmental Information, accession 0253808, version 5.5. Precipitation observations with at least 24 years. The official server was inaccessible during development. The build reads a [pinned archival copy](https://github.com/datasets/world-precipitation-normals/blob/4a1835aab963f2409369083eeae885bc2da7775a/archive/wmo_normals_9120_PRCP_min24.csv) from datasets/world-precipitation-normals. Its [package metadata](https://github.com/datasets/world-precipitation-normals/blob/4a1835aab963f2409369083eeae885bc2da7775a/datapackage.json) licenses the packaging under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) and requests the original WMO citation. We extracted two rows, converted station coordinates and rainfall columns to numbers and bundled the resulting arrays. No endorsement is implied.

| Station | Longitude | Latitude | Annual normal |
| --- | ---: | ---: | ---: |
| Hilo International Airport 00091285 | −155.053 | 19.719 | 3058.0 mm |
| Honolulu International Airport 00091182 | −157.929 | 21.324 | 416.4 mm |

## Reproduction and checks

The generated module is already included. Only source refreshes need network access. The two extractors verify SHA-256 digests before sampling. The image encoder may differ across Pillow and libwebp versions.

```sh
python tests/earth_data.py --cache /tmp/earth-source --output /tmp/atlas.js
python tests/pacific-data.py --cache /tmp/earth-source --out /tmp/pacific-check.js
cmp /tmp/pacific-check.js src/pacific-data.js
node --test tests/pacific.test.js
npm run build
for species in guard seed fungus trail
do
  node tests/campaign-run.js "$species" --save "/tmp/winner-$species.json"
done
node tests/pacific-earned.js /tmp/winner-*.json
python tests/pacific.py /tmp/winner-guard.json --phone --screenshots /tmp/watch-phone
python tests/pacific.py /tmp/winner-seed.json --honolulu
```

The earned-save test advances both the mainland and island for 365 seconds per case. Twelve cases across the four completed species campaigns preserved the original port and seven-node mainland. November Hilo with no intervention lost a refuge and paid three sugar, then succeeded in June. Starting inland saved all three refuges. A separate unattended island-only hour from a seed lineage succeeded 23 of 24 times at Hilo and 24 of 24 at Honolulu. The phone check uses touch emulation at 390 × 844, reloads mid-survey and leaves the second leg running in the background. It does not measure performance on physical phone hardware.

## From a mainland trail to an island worker

After victory the existing Earth atlas also shows **Hawaiʻi · P** on the western edge of the Americas. The original worker remains selected while you inspect the Pacific. Press **+** or **−** to cross each scale. Click the mainland worker's name or press **G** to return. Inspecting the atlas pauses both colonies and uses the physical island worker, her cargo and the current route. During the rest period it shows the route and rainfall of the last run. Before funding you can inspect either shore and both paths, with no island worker yet. **Enter** or **Open watch** deliberately switches to the monitoring controls. The watch can then run while the mainland remains autonomous.

The Earth pin is an orthographic projection of the same geographic feature used on the trail. Island group and individual island zooms anchor to the worker's inverse-projected position when she is on the surface, and to the nest when underground. The renderer shares the same offline shoreline and terrain board with the watch. It decodes the island crop separately, so looking up a worker inside Earth never needs a second rotating globe.

```sh
python tests/pacific-atlas.py /tmp/winner-guard.json --place hilo --screenshots /tmp/earth-hilo
python tests/pacific-atlas.py /tmp/winner-guard.json --place honolulu
python tests/pacific-atlas.py /tmp/winner-guard.json --place preview
```

The boundary test funds the watch from an earned finale and advances 66 seconds. It follows the island worker carrying sugar and checks each reverse zoom. It then repeats the trip with reduced motion, returns to the original mainland carrier by name, verifies the serialized world has stayed identical and enters play with that individual's ID. The preview test opens Honolulu without funding and checks that the same place is selected in the controls. In the guard playthrough, Monterey Worker 3 was carrying sugar and her returning ground view matched her initial view pixel for pixel.
