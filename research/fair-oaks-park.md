# Fair Oaks Park · the green rim

Choose **Menu → Restart → Fair Oaks & Lake Natoma → Fair Oaks Park**. The small map shows a patch of summer growth around a brighter opening. Tap the peach east of the nest. Compare **Direct** with **Green rim**, then choose **Gather**. The worker walks the selected path, and the first delivery teaches it. A passing cloud makes the short path worthwhile again. Edit the same trail in Orders.

The atlas places the nest north of the Lower American River using the position of the western pixel. The park is an optional solo start. The game needs no player coordinates, network calls or address. The shared world receives no park map or location.

## What the satellite measured

Landsat 8 measured red and near-infrared surface reflectance on June 25, 2021. Growing leaves generally absorb much of the red light and reflect near-infrared light. The normalized difference vegetation index (NDVI) compares the two bands. We use the following percent-scaled values, rounded to the nearest integer.

```
56  48  60  51  43   –
67  31  20  29  47  68
78  50  49  47  76  69
78  79  76  78  79  54
```

The nest and peach occupy opposite ends of the second row. The straight line crosses three low values. Both southern bends reach the greener bottom row. Each source pixel spans 30 meters and occupies 80 game units. This compresses 150 meters between the two centers into a walkable trail. The omitted northeast cell straddles the mapped park edge. The code interpolates only inside the other 23 cells, using the southern neighbor's value when interpolation at the cut needs a fourth value.

The game infers protection from vegetation. Grass, shrubs and trees can all yield a high index, and these values cannot resolve individual trees, structures or actual shade. The vegetation index is a single summer observation preserved in an archived crop. No separate cloud-quality mask was available. The game invents the plants, cloud timing, worker response, nest, food, obstacles and terrain outside the sampled patch.

## Test the decision

The route planner samples the same interpolated surface as the worker. Below 0.53 NDVI, full sun reduces speed to 26% of its usual value. Under complete cloud cover the penalty disappears. This two-minute light cycle is separate from the longer pavement cycle. The macro caption shows the exposure and speed while a worker crosses the opening. The normal overhead view shows the changing light.

| Start | Route | Estimated carrier circuit | Observed first delivery |
| --- | --- | ---: | ---: |
| 0 s, sun | Direct | 49 s | 38.67 s |
| 0 s, sun | Green rim | 27 s | 22.77 s |
| 60 s, cloud | Direct | 19 s | 16.30 s |
| 60 s, cloud | Green rim | 27 s | 22.77 s |

The estimate assumes constant light and an automatic carrier leaving the pantry. The first player worker starts on the surface and walks faster outbound. Weather can change mid-trip. The tests serialize and resume real walks. The southern route wins in sun by nearly 16 seconds, but costs about 6.5 seconds under a cloud.

## Attribution, provenance and boundaries

**Landsat 8 data courtesy of the U.S. Geological Survey.** The [USGS Landsat open data registry entry](https://github.com/awslabs/open-data-registry/blob/fa87959b75443f62152d11f92fc02d8ceca041ee/datasets/usgs-landsat.yaml) states that data use and redistribution are unrestricted and requests credit. Access to the official imagery servers was unavailable during development. The numeric observations came from the [archived Landsat ARD subset](https://github.com/YunzheZhu/STA_208_Final_RS_Classification/tree/585a4455a9ab4af69b7616073e7aead64f49813d/data/Data) associated with John Dinh, Collin Kennedy and Yunzhe Zhu's Sacramento-area remote-sensing project. The game distributes only our calculated index and original artwork. The project code, classification work and raw images are excluded.

The site name and public-space check come from [an archived California Protected Areas Database extract](https://github.com/jhnkllydev/cpad/tree/567fa1471a0ddbd35268126753f8a05d301949ef), unit 23939, Fair Oaks Recreation and Park District, Sacramento County. Its older, simplified park polygon is used only to check that each included cell lies wholly inside. The extract has no verified redistribution grant, so no CPAD boundaries or dataset are bundled. This is neither a current access assessment nor a property survey.

For reproducibility, the source check verifies SHA-256 hashes of both reflectance bands and the park archive, reads band 1 of each TIFF at column 3679 and row 1825, checks the alpha mask and computes `round(100 × (B5 − B4) / (B5 + B4))`. It uses the file's Albers geotransform. GDAL warns that the custom base ellipsoid differs slightly from its EPSG entry. The anchor projects to approximately 38.661476° N, 121.264777° W, giving solo seed 38661476. The nest pixel and its two adjacent pixel centers are transformed to California zone II feet (EPSG:2226), then mapped into the [same local frame as the river](earth.md). The local atlas uses the two difference vectors to account for grid rotation across the small patch.

## Reproduction

The optional source check requires the GDAL Python bindings and NumPy. It downloads source files to the chosen cache only on a cache miss. The game itself works offline. The last browser run requests software WebGL explicitly.

```sh
/usr/bin/python3 tests/place-park-data.py --cache /tmp/park-source
node --test tests/place*.test.js
npm run build
python tests/place.py
python tests/place-park.py --screenshots /tmp/park-desktop
python tests/place-park.py --phone --screenshots /tmp/park-phone
python tests/place-park.py --sun --screenshots /tmp/park-sun
```
