# Choose a Lower American River starting site

In the solo game, open **Menu → Restart → Fair Oaks & Lake Natoma**. Selecting a pin changes the preview. Starting a colony or choosing **Random site** replaces the active save. The selected lineage applies as it does to other new seasons. Random selection draws uniformly from five openings including [Lake Natoma](natoma.md) and [Fair Oaks Park](fair-oaks-park.md). Retry keeps the same seed.

## Which geography is real?

The picker draws the same 59 vertices of the Lower American River as the creek habitat. [Data source, CC0 terms, extraction order, hashes and local projection](site.md#american-river-near-fair-oaks) are shared. The source is the Bureau of Reclamation American River study's NHD flowline layer. Neither the selector nor the simulation needs a network request, player location or street address.

The WGS84 bounding box of those 59 points, rounded outward to six decimal places, spans longitude **−121.306284 to −121.250012** and latitude **38.617201 to 38.638655**. This is the extent of the chosen data, including short off-screen ends. To reproduce the geographic coordinates, use GDAL to project the original shapefile with `ogr2ogr -f GeoJSON -t_srs EPSG:4326 amr.geojson AMR_NHD_flow.shp`. Follow the same object order and slicing as the local projection. Index the joined points from zero. The drawing retains its original state-plane aspect ratio. Its scale bar covers 640 game units, approximately one kilometer at 0.195 units per US survey foot.

| Game label | Vertex | Approximate longitude, latitude | Seed | Opening |
| --- | ---: | --- | ---: | --- |
| West Bend | 8 | −121.297687, 38.628406 | 38628406 | Beneath the oak |
| South Hook | 25 | −121.284763, 38.620524 | 38620524 | A lean summer |
| Upper Reach | 44 | −121.268544, 38.633778 | 38633778 | At the crossing |

The pins mark river bends, not structures or actual colonies. The three river labels, contour-like illustrations, bank widths, vegetation and close-up river yards are fictional. The park inset uses a separate Landsat observation. The map locates the setting. It does not establish habitat quality, real hazards or safe access.

## Gameplay consequences

Each pin chooses an opening and a repeatable seed equal to the rounded latitude in millionths of a degree. The seed lets the solo menu recover the place name across saves without adding fields to the save format. Pin choice leaves the shared frontier unchanged.

At West Bend a peach east of home supplies twelve loads. At South Hook the pantry begins with two sugar, and the western peach has only two loads. At Upper Reach the rival nest is closer to the crossing and a peach beside the slab supplies 38 loads. These ecological differences are design choices. Nothing about latitude alone predicts ant abundance, prey, or fruit.

After the first six workers, the same pin gives sisters a [modeled landing](river-bends.md) on one bank. Compare Rose Garden and Pantry Lane before a queen flight. The direction requiring a river crossing changes with the site.

Run `node --test tests/place.test.js` for geometry, seed and first delivery checks. After `npm run build`, run `python tests/place.py` for Chromium coverage of all five previews, starts, reloads and random selection.
