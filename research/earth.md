# Flying from Earth to one worker

Open the colony atlas with **B**. Choose a colony and click **Earth**. Use **+** or the wheel to descend from the hemisphere to California, then to Fair Oaks for a local colony. Continue down to see that colony’s current surface. **Ground · G** opens this last view directly from any scale for a nest you control. **S** toggles the supply schematic. These keys work while the map has keyboard focus.

At ground level use the wheel, **+** and **−** or the corner buttons to zoom. Drag the map to pan. Select an ant, press the left or right arrow to cycle workers or choose the nest’s indoor count to inspect workers below ground. **Enter** or **Follow Worker** visits the selected colony. The ant keeps doing her job. Press **T** to take control. Scouting information remains local to the colony. Unseen food and concealed opponents are omitted.

## What the player can recognize

From the California map look for the Fair Oaks hub near the meeting of the foothills and Central Valley. On the Fair Oaks view, follow the American River southwest from Lake Natoma. The river drops into a south-facing hairpin and bends back around the west bank. Select Willow Creek and zoom in. The same hydrographic coordinates guide the transition to the channel separating the nest from the southern food patch. Look for the driftwood on the western approach to the bend. In a flood, its dry crossing can keep a food run productive. See [the water and food mechanics](site.md). The crossing does not represent a real bridge.

The regional habitat pins are approximate. Neighborhood colonies, route links and ant-scale detail are invented. Satellite reflectance now supplies the backdrop beneath the mapped waterways. The public river and lake shape are real. A private solo place choice associates Oak Hollow with the vicinity of one of three [river bends](place-selection.md). It changes the opening scenario. It does not turn the fictional yard into a surveyed property. No geolocation, map service, addresses, building footprints, aerial photographs or private parcel data enter the game. Other than the river bend and the separate Monterey coastline, transitions show successively closer illustrations rather than georeferenced tiles at every scale.

## Offline geography sources

**Made with Natural Earth.** The [Natural Earth project README](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/README.md) describes its public-domain vector and raster dataset and links to the [raster repository](https://github.com/nvkelso/natural-earth-raster/tree/f04832c819e7a203d159dffe93cd9245332d6b33). These are shaded relief illustrations at 1:50 million and 1:10 million. Neither product is meter-scale imagery. The [vector outline notes](atlas.md) still apply to state lines, named rivers and the globe fallback.

The generator reads RGB samples from two uncompressed TIFFs. To avoid retrieving an entire high-resolution world when only California is needed, hashes below cover the **source byte ranges** used, with endpoints inclusive.

| Pinned source path | Start | End | SHA-256 |
|---|---:|---:|---|
| 50m_rasters/NE1_50M_LC_SR_W/NE1_50M_LC_SR_W.tif | 21714 | 174981713 | b04b37cb753ff44821088720e36ec0b41a020ca85f3f72e34a752846b77286ba |
| 10m_rasters/NE1_HR_LC_SR_W/NE1_HR_LC_SR_W.tif | 174981690 | 233301689 | 1fb3d4005250bf7f016b7c80270688db78e7a306cae08f7bef2db9f780a9ba93 |

The hemisphere raster uses inverse orthographic sampling around 90° W and the equator. Longitude and latitude map to the same California frame as the older vectors. The build enhances color, adds lighting and a graticule, and compresses both crops as embedded WebP. Water, land, weather, political control and real ant habitat should not be inferred from map color alone.

The **American River** centerline and **Lake Natoma** polygons come from the Bureau of Reclamation’s [American River Water Temperature Modeling Platform study](https://github.com/DOI-BOR/American-WTMP-Study/tree/2208e13e65096fbf122fc99e9a32fa05cf5af25f/maps), [CC0 1.0](https://github.com/DOI-BOR/American-WTMP-Study/blob/2208e13e65096fbf122fc99e9a32fa05cf5af25f/LICENSE.txt). The [Willow Creek source record](site.md) covers the AMR_NHD_flow shapefile and the game’s transformation from State Plane Zone II in US survey feet. The local atlas applies that same transform and then a uniform factor of 0.095 plus an offset of (52, 114). It includes adjacent named river segments and uses the reservoir file below. Coordinates within half a drawing unit of an accepted point are simplified.

| File | SHA-256 |
|---|---|
| AMR_NHD_waterbody.shp | b5c60dc484ca3840bdd0c533d7e8e36914f729ebc8b3d61ecda7661d76328d34 |
| AMR_NHD_waterbody.shx | beaeffc523cc381c5a8ced9df37a28d02be8a89ec7e62d9bf9b3a4d27baa0d2f |
| AMR_NHD_waterbody.dbf | 5e79561c34430412dcae02598dc298755b74e3d51ca7c8e212855bb5277dd9e5 |
| AMR_NHD_waterbody.prj | 99f3b93bf120154936e539eb9e3d5b51b1a6dde960f8fc8ee3255c834e923aaa |

## Reproduction

The normal build only reads the checked-in [geography module](../src/geography.js). No graphics or network dependency is added to play.

To regenerate the data, use Python with NumPy 2.3.5, Pillow 13.0.0, libwebp 1.6.0 and pyshp 3.2.0. Run `python tests/earth_data.py --cache /tmp/earth-source`. A fresh cache fetches about 234 MB from the pinned public sources. Source checksums are validated before conversion. The same cache supports fully offline regeneration. For a non-destructive comparison pass `--output /tmp/geography.js` and compare with `cmp src/geography.js /tmp/geography.js`. The reference module’s SHA-256 is `09695633b2c7d81412b84074943a87e6a6735b77f7af9f88a1f24fb0d1f11152`. Different encoders may change compressed output.

After `npm run build`, run `python tests/earth.py --screenshots /tmp/atlas` for the Chromium test. It uses a controlled campaign fixture to check opposing loads, the shortage timer, click and keyboard selection, region switching, preservation of simulation state during inspection, then visiting a distant colony and following its cargo carrier. This test does not measure unaided local recognition. A useful human test is to hide labels and ask a resident to find Lake Natoma, identify the bend downstream and choose a route in the flood.

## Making the river matter

In Willow Creek, open **B**, select the nest, use **G** for ground, then **R** for River crossing. The blue band shows the maximum flood footprint over the actual river centerline. Only the centerline comes from the National Hydrography Dataset. The log, bank width and food are game features. The original Oak Hollow opening is untouched.

Pick an unloaded surface worker with left or right. **Scout far bank** sends that worker on a real walk to the southern approach. The map does not reveal unseen food. Once the worker spots the cricket, revisit the crossing to compare paths. **1** previews a short direct line and **2** previews a dry detour across both ends of the log. Both choices open the editable, paused trail planner. **Enter** sets the trail for future trips. **Escape** leaves previous orders intact. The displayed times include nest service and approximate a full circuit.

In a controlled seed 42 trip the direct carrier delivered at 25.90 seconds and the log carrier at 30.23. The direct path saved over four seconds with equal returns in low water. When starting at 100 seconds, during flood, each brought in one protein. The direct path triggered a recruitment warning. The dry path earned one extra sugar and kept the patch open for recruitment. Delivery is required to earn that sugar. The measured trip begins at the nest entrance and ends at first deposit, earlier than the full circuit.

Run `node --test tests/earth-river.test.js` to compare these strategies, verify placement on five seeds and check that all 59 centerline coordinates align within a quarter of an atlas pixel throughout descent. The browser test in `tests/earth.py` also scouts from the atlas, visits the draft editor, cancels a direct trail and confirms a log trail.

## Fair Oaks satellite layer

**Landsat 8 data courtesy of the U.S. Geological Survey.** The June 25, 2021 scene comes from [this pinned mirror of the USGS Analysis Ready Data extract](https://github.com/YunzheZhu/STA_208_Final_RS_Classification/tree/585a4455a9ab4af69b7616073e7aead64f49813d/data/Data). See [the public domain attribution record](fair-oaks-park.md#attribution-provenance-and-boundaries). The [offline generator](../scripts/landsat.py) checks each original band against its SHA-256 before reading it.

Run `/usr/bin/python3 scripts/landsat.py --cache /tmp/park-source` in a development environment with GDAL, NumPy and Pillow. The four surface reflectance bands are blue, green, red and near infrared. GDAL resamples the scene to the same California zone II feet used by the river. The output spans about 10.7 by 7.6 km. A 30-meter Landsat pixel spans about 1.8 atlas units. Bilinear interpolation makes it smoother without revealing smaller objects. The color stretch highlights growing vegetation with the near infrared and red difference. Water gets a blue tint. No inference of an actual ant population, exact building, private boundary or individual tree is possible.

The browser decodes an embedded WebP tile. Players never contact a tile service. The map uses one public area for everyone, and invented colonies and trails are overlaid. The test in tests/earth.py checks desktop supply views, both directions of courier traffic, selection, scale changes and following a worker onto the ground. It cannot establish that a resident recognizes a particular place.

### A yard in Fair Oaks

From Menu → Restart → Fair Oaks & Lake Natoma, choose **Choose on satellite map**. Each dot represents one repeatable opening. Use the mouse or arrow keys. The seed stores only a grid index. The nearby scenario pins for Rose and Pantry move aside when necessary. The real river, map coordinates and selected ground stay fixed.

The same scripts/landsat.py averages NIR, green and red reflectance over 2 × 2 display pixels (~33 m per side), quantizes NDVI into classes and excludes cells with green above NIR as possible water. The 6 × 4 windows represent approximately 198 × 132 m compressed into the nest-to-peach play area. We limit selection to 771 windows to leave space for controls, the creek and the scale. The image dates from one day and the coarse water screen can be wrong. The image cannot locate an ant colony, an individual tree, ground shade, a fruit or a parcel boundary. No geolocation is requested.

The game assumes cells with an interpolated index below .53 are exposed and other cells provide cover. It applies the same cloud cycle as Fair Oaks Park. Near the river, a [simulated breeze](hazel.md) can cool exposed ground. In sustained sun, one of the two detours now beats the straight route in 121 windows. Without the breeze, 110 windows favored a detour. Try the two sides of Hazel Avenue and the canal, then 1335 and 1480. The selector compares full pantry circuits at fixed light. With a free worker at the entrance, the first-load preview follows the changing light over her trip. The player can mark another path.
