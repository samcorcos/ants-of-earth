# Geography of the campaign atlas

The [offline atlas](earth.md) now connects a western-hemisphere globe, California relief, Fair Oaks hydrography and a live worker view. The original outlines in [earth.js](../src/earth.js) supply regional boundaries and a fallback globe. Selecting a site uses a campaign identifier. These views require no network requests, address, geolocation or downloaded tiles at runtime.

## Mapped geometry

Made with Natural Earth. The [source repository](https://github.com/nvkelso/natural-earth-vector/tree/ca96624a56bd078437bca8184e78163e5039ad19) describes the dataset as **public domain** and free to use in any type of project. Source files were checked against that revision (SHA-256 below). This section covers the simplified vector outlines. See [the raster and hydrography notes](earth.md) for the shaded relief and river layers.

| Layer in the source repository | SHA-256 |
| --- | --- |
| `geojson/ne_110m_land.geojson` | `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9` |
| `geojson/ne_50m_admin_1_states_provinces.geojson` | `69a0e06e640b2d505858ae1cb63034e4677f3000b35a98e16312932b98c426b9` |
| `geojson/ne_10m_rivers_lake_centerlines.geojson` | `bb854a900ecbd3b408df46d5e16e3e0f974ba55993f9d8b5c26e855273c0905a` |

World geometry was clipped to longitudes −180° through 0° and projected orthographically around 90° W on the equator, with a radius of 178 map units and center (310, 236). Land paths were simplified to 0.96 units. The globe marker locates California approximately.

Regional geometry uses the California administrative polygon, plus the Sacramento, San Joaquin, Feather and Colorado river lines clipped to it. In a 650 × 460 coordinate system, longitude and latitude in degrees map to x = 264 + 29 × (longitude + 121.27), y = 181 + 36.8 × (38.64 − latitude). State and river paths were simplified to 0.62 and 0.45 units, respectively. Coordinates were rounded to whole map units. These small-scale shapes are suitable for orientation only.

## Artistic interpretation

The globe's light, colors, mountains, vegetation and habitat icons are stylized. Named campaign sites represent approximate regions. Links, journey times, ownership and the single gateway through Willow Creek describe game decisions. No real ant range, migration corridor or claim to land is implied.

A June 2021 Landsat backdrop now sits behind the river and the fictional colonies. See [local source and scale](earth.md#fair-oaks-satellite-layer). See [the yard notes](place.md) for a proposed public-site recognition test. The atlas has no data about any player's home or a route connecting a solo sanctuary to a shared frontier.

The shared frontier uses the same Natural Earth 110m land source for a simplified equirectangular world map, projected to 900 × 450. Ports, adjacency, seasonal conditions and colony territories are game data. For mapped terrain affecting worker journeys see [habitat sources](site.md).
