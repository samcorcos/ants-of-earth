# Monterey Bay in the playable terrain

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
