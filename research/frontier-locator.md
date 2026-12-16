# Two bends on the American River

The solo map follows the American River past Sunrise to Lake Natoma. In the shared game those places used to be choices in different menus. **Choose your first trail** and the three local district views now show the same north-up aerial, the river between them and two numbered markers. Marker 2 opens Folsom Lake at the Lake Natoma shore. Marker 3 opens American River at the Sunrise crossing. The labels show how long the current footing will last. Select a district to see its actual open sites, costs and approaches. Opening a marker spends nothing.

The legend covers just these two public features. The adjacent regional map is a schematic of territory and travel. No dot identifies a nest, a private yard, another player's position or a surveyed food source. The shared daughter starts her own public family. A solo worker, route and personal history stay in that save. Seeing the same river on both maps does not establish continuity of the same colony.

## Can the choice reverse before the first walk?

Run `node --test tests/frontier-locator.test.js`. Each walk starts a fresh local simulation at seed 42, advances to the stated second, registers one trail colony, submits its nursery orders and spends eight stock at an open gate. Walk to the near seed directly or through the gold turn. Wait for the return, teach a successful path and request a mixed daughter 120 seconds after founding. The table uses absolute world seconds. The stock column covers only the first trip.

| Found | Gate | Route | Pick up | Home | Stock | Daughter |
| ---: | --- | --- | ---: | ---: | ---: | --- |
| 0 | Cove | Direct | 6 | 20 | 1 | Paid |
| 0 | Cove | Point | 5 | 12 | 1 | Paid |
| 0 | Ford | Direct | 4 | 10 | 1 | Paid |
| 0 | Ford | Ledge | 6 | 13 | 1 | Paid |
| 51 | Cove | Direct | 55 | 61 | 1 | Paid |
| 51 | Cove | Point | 56 | 63 | 1 | Paid |
| 51 | Ford | Direct | 55 | 61 | 0 | Refused |
| 51 | Ford | Ledge | 57 | 64 | 1 | Paid |

At zero the lake has 30 seconds of soft mud and the river has 60 seconds of low water. Skirting the mud saves eight seconds. Crossing straight saves three. At 51 both labels give nine seconds until the next change. Cove can start the direct loaded leg on firm ground. The pace holds for that leg. At Ford the river rises during the return and takes the load. No successful trip means no path to teach, so this colony still lacks the required automatic delivery or trade when it tries to rear. Another attempt, a rival or a trade could change that result.

These are ordinary server orders on a controlled clock. Players can take time considering, arrive in another phase or find an occupied site. Neither the warning nor this comparison predicts an uncontested landing. This is evidence for a material geographic choice. Recognition, enjoyment and retention still require human play.

## How the two points were checked

The [atlas source record](earth.md) identifies the Bureau of Reclamation American River Water Temperature Modeling Platform study's NHD flow and waterbody layers, released under CC0, and the June 25, 2021 Landsat 8 extract courtesy of the U.S. Geological Survey. The locator reuses the shipped WebP, paths and solo projections. It fetches no tiles. The inverse transform in `scripts/landsat.py` matches the California zone II US survey feet transform in `tests/earth_data.py`. One kilometre spans about 60.8 atlas units. The scene is 650 by 460 pixels and the visible strip runs from row 70 to 350.

* **Lake Natoma** uses the eastern tip of the [cropped solo shoreline](natoma.md), at local (1600, 775). It projects to (563, 158.5), a vertex of the stored waterbody polygon. This is a point on that bend, with no claim about the easternmost point of the whole lake.
* **Sunrise** uses the solo intersection at (2339, 1114). Its horizontal position comes from [the 2019 National Bridge Inventory record for Sacramento County structure 24C0074](sunrise.md). The actual inventory point is south of the centerline at (2339, 1258). The map marker at (274.205, 219.83) follows the river. At that x the shipped NHD segment interpolates to y about 219.816. This checks registration between two stored game layers. It cannot establish ground accuracy to that precision.

Mud, flood, timing, food, the ledge and all gates are simulated. The tests check phase boundaries against the actual shared habitat clocks, verify the two marker positions and ensure the locator reads no household or colony data. No migration is required.
