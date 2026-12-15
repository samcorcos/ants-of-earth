# Playable geography in California

## Monterey Bay

The coast habitat uses 44 consecutive vertices from the public-domain Natural Earth coastline. In the game, north points right, west points down, and the bay opens toward the bottom of the board. Follow the wrack from the Monterey Peninsula at left, past the narrow inlet near Moss Landing, to the Santa Cruz side at right.

Fair Oaks still has a fictional yard. The [Village Park experiment](place.md) would need finer source data. Access to the USGS elevation tile and Census area water archive was denied in this environment, so I used an existing California destination with verifiable public data. No imagery, private property records or map requests are needed at runtime.

## Source and permission

Made with Natural Earth. The [dataset README](https://github.com/nvkelso/natural-earth-vector/blob/ca96624a56bd078437bca8184e78163e5039ad19/README.md) identifies the data as public domain. The coastline is from the 1:10 million map. This is a scale ratio, not ten-meter resolution.

- [Pinned coastline GeoJSON](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_10m_coastline.geojson)
- SHA-256 `6f75ae0e0de157b14946e2255eb1f5486d9a13819032e26d4610852d296788f6`

## Reproduction

Select the LineString containing longitude −121.937695°, latitude 36.639249°. Start there and traverse backwards through longitude −122.046794°, latitude 36.948157°, inclusive. Map each point in decimal degrees to game units.

```js
const x = Math.round(80 + (lat - 36.601994) * 3040 / (36.978307 - 36.601994))
const y = Math.round(1260 - (lon + 121.76) * 2330)
```

Prepend [0, 1750] and append [3200, 1975] to connect the ends to the board. I checked all 44 mapped coordinates against [locality.js](../src/locality.js). No vertices inside this segment were removed. Unequal horizontal and vertical scales compress the bay to leave room for inland colonies. The resulting board combines a regional outline with imagined ant-scale features. Nests, sugar, prey, tunnels and hazards are invented. The tide is a 150-second game cycle with a 210-unit excursion. It does not predict water levels or shoreline access.

## What the player can do

The ribbon of seaweed marks the high-water boundary at every stage. Returning carriers can follow a longer inland trail, cross the inlet early for bonus sugar, or use a shell wall for one tide. Recall diverts new autonomous foraging trips away from exposed patches as the tide starts to rise. It does not recall workers that have already departed. High tide strips loads from exposed workers once per simulated second.

The [ecology tests](../tests/ecology.test.js) check the fold at x = 1130. Moving down through y = 1250, 1300, 1360 and 1400 crosses dry sand, inlet, spit and open water. At high tide a stationary carrier loses food at (1130, 1300) while another at (1400, 1300) keeps it. The same polygon drives the warning, loss, reward, wrack and shell-wall geometry. Human recognition of this compressed landmark still needs playtesting.

## American River near Fair Oaks

Willow Creek is a fictional campaign name. Its river now follows a real bend in the Lower American River at Fair Oaks, downstream of Lake Natoma. North points up and the current runs from right to left. The mapped line covers the hairpin near 38.62° N, 121.29° W. The local nest and food board compresses several kilometers into walking distance. The player’s address and private property data have no role here.

The Bureau of Reclamation publishes the [American River Water Temperature Modeling Platform study](https://github.com/DOI-BOR/American-WTMP-Study/tree/2208e13e65096fbf122fc99e9a32fa05cf5af25f) under [CC0 1.0](https://github.com/DOI-BOR/American-WTMP-Study/blob/2208e13e65096fbf122fc99e9a32fa05cf5af25f/LICENSE.txt). The only data used are coordinates from the study's [National Hydrography Dataset flowline layer](https://github.com/DOI-BOR/American-WTMP-Study/tree/2208e13e65096fbf122fc99e9a32fa05cf5af25f/maps). No street layer, imagery, parcels or individual structures were imported.

| File | SHA-256 |
| --- | --- |
| AMR_NHD_flow.shp | `4f574344d7a0d59bec202cc1328050de9e5c42ee034c0339cd72cc0f314302aa` |
| AMR_NHD_flow.shx | `74bc777088d4652e33372695e3babe6037ed5bb8e5dbc5ded962ae6e55800c54` |
| AMR_NHD_flow.dbf | `00caefd44e0d51bdfad6af1e9509036f513661fbeb861050ebc3b65a0c073564` |
| AMR_NHD_flow.prj | `99f3b93bf120154936e539eb9e3d5b51b1a6dde960f8fc8ee3255c834e923aaa` |

### Reproduce the bend

Filter to GNIS name American River, ID 00254562, reach 18020111001391. Concatenate OBJECTID 297078, 297130, 297073, 297172, 297169 and 297075 in that order. Reverse each shape first and skip the repeated point at each join. Retain zero-based coordinates 3 through 61 inclusive. The coordinates are NAD83 California State Plane Zone II in US survey feet. Use the eastings and northings directly.

```js
const x = Math.round((easting - 6758750) * 0.195)
const y = Math.round(1368 + (1992338 - northing) * 0.195)
```

I checked the 59 stored points against this extraction. The same scale in both directions preserves the bend's shape. Off-board ends let the painted channel continue to the edge. The NHD artificial path represents the course of the river. The banks, low-water width of 62 game units, flood width of 212, log, flood duration and pantry risk are game rules. This map cannot predict floods or identify real crossings.

### Play the bend

In a newly founded creek nest, find the cricket south of the log. Draw a trail with one waypoint at each end of the wood, around (910, 1230) and (910, 1590). Compare that trip with the direct route when the river floods at 100 seconds. Autonomous workers avoid a wet route unless given a focus order. Carriers that cross north over the log during the flood earn one extra sugar when they deliver. The porter and dam separately protect existing stores.

The [ecology tests](../tests/ecology.test.js) compare the two paths, check the delivery bonus across a save and confirm the river leaves both entrances dry. Older creek saves keep their original food positions.
