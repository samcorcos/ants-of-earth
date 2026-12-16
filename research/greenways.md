# A sister's walk across Fair Oaks

Start at **Fair Oaks · 1480** on the satellite map. Raise six workers and delegate a queen to Rose Garden. Visit the new nest, protect the aphids and dig a room. Back at Oak Hollow, set a free sister to Scout and another to Carrier in Workers. Press **B**, choose **Rose Garden** and open **Walks**. If the Atlas shows supply routes, press **S** on the map to return to the landscape.

The Scout takes the short dashed trail. The Carrier takes the solid green trail, which minimizes travel time in full sun. The extra distance can cost a bloom under cloud. A named sister keeps her job when she arrives. Her career, age, climate costs and absence back home also matter. **Choose which sister to send** shows what each would cost. The move is permanent and uses one sugar.

Groups, invitations and other sisters choose by the light at departure. They can misjudge the next weather change. The player's estimate includes the forecast over the walk. Pausing midway shows the worker on her chosen trail. Try **Pantry Lane** from the same home to see both trails converge on Sunrise at the river.

## Paired first blooms

The old 40-second migration gave both roles identical arrival times even when the line between the pins ran through water. To isolate the timing effect, I replayed the earlier flat duration in a separate copy with the same workers, food, launch windows, daughter actions and current ecology. Every control took 40 seconds, the first guard reached the rose at Garden age 91, four aphids were lost and no honeydew formed before rain.

At Fair Oaks · 1480 the short route to Rose measures 2.20 km, with 26% of its length on green cells. The covered walk measures 3.16 km with 85% green. The new runs used Worker 6 in every branch from the same earned save. The first available sister changes as other workers finish their jobs. I switched her to General at the first tick of arrival to isolate the effect of travel from the effect of her job at the daughter. Each run saved and reopened halfway through the move. The five-second starter chamber moved the first opportunity to launch from 615 seconds to 612.23 seconds. Guard and first honeydew use the Garden clock. Losses are cumulative at Garden age 146.

| Launch delay | Job on the walk | Walk | First guard | First honeydew | Aphids lost |
| ---: | --- | ---: | ---: | ---: | ---: |
| 0 s | Scout | 52 s | 101 s | none | 6 |
| 0 s | Carrier | 38 s | 89 s | none | 4 |
| 40 s | Scout | 39 s | 90 s | none | 4 |
| 40 s | Carrier | 36 s | 87 s | none | 4 |
| 43 s | Scout | 37 s | 88 s | none | 4 |
| 43 s | Carrier | 34 s | 81 s | 97 s | 3 |
| 80 s | Scout | 24 s | 70 s | 81 s | 1 |
| 80 s | Carrier | 30 s | 76 s | 89 s | 2 |

The former 40-second example failed on the faster opening. The covered walk still saved three seconds, but both guards missed the drop and lost four aphids. Delaying launch by three more seconds saved an aphid and bought time for a fresh drop on the covered walk. That drop still needed carrying home. None of these eight runs secured the Garden by age 146. Earlier launches and a fresh drop do not establish a win. In the separate desktop replay two different sisters from the same earned save kept their specialist jobs. The first rendering obscured the traveling arrow under the Rose label and used the same dashes for freight and walking. I moved the label, dimmed the schematic connections and replayed both choices. A separate Pantry Lane walk from Fair Oaks · 1335 crossed the river at Sunrise.

Of 772 starting points, 338 use Sunrise to reach Rose and 434 use it to reach Pantry. At six departure times spaced 20 seconds apart, 451 Rose pairs and 152 Pantry pairs gave *each* route a lead of five seconds or more at least once. Some starts have very similar walks. The experiment establishes a tradeoff under these assumptions. Human recognition, enjoyment, the value of waiting, job choices after arrival and long campaigns remain open.

## Sources and limits

**Landsat 8 data courtesy of the U.S. Geological Survey.** The [offline scene and CC0 hydrography](earth.md), [Fair Oaks Park pin](fair-oaks-park.md) and [Sunrise inventory point and invented ledge](sunrise.md) share the same local Atlas frame. No extra data downloads or position requests are needed. The June 25, 2021 reflectance is a single historical observation. A cell spans two display pixels on each side, about 33 m after the California Zone II projection. The game uses green vegetation index values of at least 0.53 as a proxy for potential shade. It cannot resolve individual trees, ant habitat, access rights or actual walkable paths.

The American River centerline and cells with positive water index block ordinary paths. The protected ledge crosses blocked cells at the projected Sunrise pin's longitude on the field. Three selectable windows overlap the rasterized river despite dry reflectance. The game labels their inferred bank and uses the same adjacent land cell for both destinations. Rose and Pantry are fixed fictional sites. If a label would hide the nest, a leader points to the site. The Atlas measures distance along these imagined trails, including their bends.

The walk uses five seconds at each end and ten Atlas pixels per simulated second in shade. Exposure follows the game's local cloud clock. At full light an exposed stretch uses 26% of shaded speed. These are compressed campaign costs. Permanent moves between these two neighbors and a park, satellite or [river bend home](river-bends.md) use the scene in both directions. Visits, supply, queen flights and other regions keep their existing abstractions.

## Reproduce

```sh
node tests/greenways-run.js
node --test tests/greenways.test.js tests/shoreline.test.js tests/canopy.test.js tests/geography-mechanics.test.js
npm run build
python3 tests/greenways.py --screenshots /tmp/fair-oaks-walks
```
