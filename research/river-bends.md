# From the three river pins to a daughter nest

In **Menu → Restart → Fair Oaks & Lake Natoma**, choose **South Hook**. The initial western peach has two loads. Find protein and dig the first chamber. After six workers, compare **Rose Garden** and **Pantry Lane** in the Atlas before paying for a flight. On the landscape map, the dashed line is the shortest walk and the green line favors cover. A queen flies over the river. Her sisters carry provisions on foot.

At Rose, choose **Protect aphids**, dig the first chamber and visit Oak Hollow. Set a free sister’s job in **Workers**. Select Rose in the Atlas, compare **Walks** and open **Choose which sister to send**. A Scout always takes Short. A Carrier always follows Cover. Other sisters and groups choose according to the light at departure. Compare their actual arrival estimates before committing one sugar and a permanent member of the nest. Her job continues after she arrives. To gather honeydew, she needs a foraging role such as General.

## What identifies the bank

The three original [picker labels and seeds](place-selection.md) point to vertices 8, 25 and 44 on the river itself. Their locations stay fixed. For a worker journey, project that point into the local Atlas and choose the nearest open or green cell center in a five by five search around the pin. The routine rejects cells blocked by water, the channel or the crossing. West Bend uses (117, 259), South Hook (187, 315) and Upper Reach (273, 225) on the 650 by 460 map. These landing points lie within 41 m of their river vertices. They are model choices. The data cannot establish which bank supports any real colony.

Both [walks](greenways.md) use the same starting cell. At West Bend a worker must cross at Sunrise to reach Pantry Lane. At South Hook and Upper Reach she must cross to reach Rose Garden instead. The field’s fictional ledge at Sunrise is the only passage through the water mask in this model. Other bridges exist in reality. Short from South Hook covers about 4.2 km to Rose, against 2.3 km to Pantry. The reverse walk traverses the same cells in reverse order, charging for sun over the portions actually exposed on that leg. The home cloud clock continues while the player is away. This also applies when sisters return to Fair Oaks Park and other selectable satellite starts. Flights, freight, visits and other neighbors keep their earlier rules. There is no timed return ticket. The destination must have a free place and the sender has to pay again.

The [Bureau of Reclamation study](https://github.com/DOI-BOR/American-WTMP-Study/tree/2208e13e65096fbf122fc99e9a32fa05cf5af25f/maps) supplies the NHD channel under [CC0 1.0](https://github.com/DOI-BOR/American-WTMP-Study/blob/2208e13e65096fbf122fc99e9a32fa05cf5af25f/LICENSE.txt). **Landsat 8 data courtesy of the U.S. Geological Survey.** The [public domain source](fair-oaks-park.md#attribution-provenance-and-boundaries) and [processing steps](earth.md) document a single June 25, 2021 scene. The approximately 33 m tiles use quantized NDVI at least 0.53 as potential cover. The [FHWA inventory record](sunrise.md) identifies Sunrise Boulevard over the American River. Only the name and position are used. Its protected span, yard and daughter locations, travel speeds and weather are game assumptions. No local roads, current vegetation, actual nest locations or addresses can be read from these paths. No location permission or additional download is used.

## Replaying the decision

The driver uses the trail lineage. It gathers the first two sources, digs, enables Auto and requests a second chamber when needed. Wait for the first ordinary Rose flight, then delay its launch by the stated amount. Each branch pays ten sugar and two protein. Dig at Rose under Protect aphids and send a named worker from home. The reload is halfway through her walk. Times after landing use Garden age. The first bloom ends with rain at 105 seconds. Record outcomes at age 146.

At **South Hook** wait 50 seconds before the queen flight. Worker 3 leaves Oak Hollow at 758.57 seconds. The 36-second Scout arrives as Rose Worker 2. Rose’s founder guards the stem at 86 and fresh honeydew forms at 102. Assign the migrant General five seconds after she arrives and she carries the fresh drop home by 142. Three aphids are lost. The covered path takes 43 seconds. Four aphids are lost and there is no fresh drop in this bloom. Leaving the fast worker a Scout also fails to bank the drop. A 60-second delay before flight and ten seconds before reassignment still allow the Scout choice to work.

Order another home chamber at Garden age 146. At 904.77 on the world clock Rose has three workers and the migrant is free. She can take Short back over the same cells in 51 seconds. Her career identifier `38620524/6` survives both journeys and both reloads. At home she is now Worker 10. Without expansion she could not come back in the next 540 seconds because Oak Hollow stayed full.

At **West Bend** a 40-second delay favors cover for Worker 6. Changing both workers back to General after two seconds, the covered walk takes 42 seconds and the short walk takes 53. Only Cover produces fresh dew. With an 80-second delay her 34-second Short beats 38-second Cover to the stem and banks the drop earlier. At **Upper Reach** after a 90-second delay, a 24-second Short protects more aphids and produces an earlier drop than 29-second Cover, yet only Cover banks one by age 146. First arrival, surviving aphids and sugar available to the colony can favor different choices.

To compare against the earlier game, put just the two current drivers, `tests/greenways-run.js` and `tests/river-bends-run.js`, in a clean copy of `ad47f8d`. Run the same `--compare` command in both copies. It uses the game's actual migration orders and observes first-tick and five-second role changes. At South Hook the old 40-second walk with immediate reassignment let either job bank a drop by 143. Waiting five seconds caused both to miss. At West Bend the same five-second delay used to let the Scout deliver at 139 in both launch windows. Now she misses with a 40-second launch delay and delivers at 133 with an 80-second launch delay. In that latter case Cover delivers at 131 despite reaching the stem later. The worker’s next job matters alongside the route cost.

The existing nine South Hook reserve experiments were rerun with the same reserve rules before and after changing walks. Their JSON lines were byte-identical. They do not contain this migration decision. These are deterministic counterexamples to simple policies. They leave human recognition, long-term enjoyment, other family traits, return logistics in later seasons and multiplayer geography open.

```sh
node --test --test-concurrency=1 tests/river-bends.test.js tests/greenways.test.js tests/place.test.js
node tests/policies.js --reserve-region --place=hook
node tests/river-bends-run.js --compare
node tests/river-bends-run.js /tmp/river-bends
npm run build
python3 tests/river-bends.py /tmp/river-bends --screenshots /tmp/river-bends/shots
```
