# How late can a sister leave for the peach?

A worker who has just found the peach at [Sunrise](sunrise.md) can teach a crossing by carrying sugar over the ledge. Open **Orders** and edit the far-bank peach's trail. Leave the marked route in place to use both ramps in either direction. **Let ants choose** frees sisters to take a shorter way out. At pickup, an automatic worker checks the water. In rising or high water she follows fresh marks toward the ramp. She can miss a shortcut just before the river falls or reach the peach too late to smell the turn.

The planner shows how long the scent at the fruit should last. A loaded return can renew it. A drawn route alone leaves no scent. A caller at the nest has to decide whether there is time to feed a larva first. The choice also has an economic cost for a pavement ant colony. An unmarked delivery breaks the chain that earns extra food under Trunk line or Branching trails.

## A real shortage

I continued the Fair Oaks Park [Willow Creek campaign](flood-walk.md). The queen landed at 39 min 38 s. In one branch Worker 1 discovered the far peach and delivered a marked load at Willow age 88.7 s. I released the route and sent her over the ledge again at age 199 s to avoid a Red encounter on the outward leg. A second worker had emerged and was guarding the high bank. At each departure below I relieved her as porter, set her duty and focused the colony on the peach. I left Worker 1's trip running. In a second branch the initial scout headed out later, at age 127 s. That branch supplies the first two rows.

| Willow age | Order for Worker 2 | Scent at release | Time to pickup | First outcome from departure | Larvae fed in 95 s | Sugar after 95 s |
| ---: | --- | ---: | ---: | --- | ---: | ---: |
| 195 s | Carrier, choose | 38 s | 22.4 s | Ledge delivery in 63.0 s | 0 | 2 |
| 195 s | Carrier, direct | 38 s | 23.8 s | Direct delivery in 54.1 s | 0 | 3 |
| 230 s | Carrier, choose | 51 s | 22.6 s | Ledge delivery in 64.3 s | 0 | 4 |
| 230 s | Carrier, keep ledge | 51 s | 31.8 s | Ledge delivery in 73.9 s | 0 | 5 |
| 230 s | Carrier, direct | 51 s | 24.0 s | Flood loss in 33.0 s | 0 | 2 |
| 230 s | General, choose | 51 s | 40.4 s | Ledge delivery in 82.8 s | 1 | 4 |
| 245 s | Carrier, choose | 36 s | 23.0 s | Ledge delivery in 65.3 s | 0 | 3 |
| 245 s | General, choose | 36 s | 40.8 s | Flood loss in 50.0 s | 1 | 1 |
| 260 s | Carrier, choose | 21 s | 25.6 s | Flood loss in 35.0 s | 0 | 1 |
| 260 s | General, choose | 21 s | 31.0 s | Direct delivery in 63.4 s | 1 | 3 |
| 260 s | Carrier, keep ledge | 21 s | 33.5 s | Ledge delivery in 77.1 s | 0 | 4 |

At age 245, feeding the larva took just long enough for the marks at the peach to fade. Fifteen seconds later that same delay put the loaded worker at the river after the water dropped. Both would have missed the scent, yet a General saved the load and served a meal. At age 230 an independent Carrier arrived 9.6 s before one on the fixed ledge. I checked the pantry receipts. The slower colony earned one extra sugar through Trunk line.

The first Chromium attempt reached the automatic crossing but the test tried to click the worker roster behind the Orders panel. I scoped the click to the visible panel. I also recentered the full route after the top ramp appeared under the planner. On replay the visible inspector showed Worker 2 following the Sunrise ledge scent. With General duties she delivered at 82.8 s. From the same age 230 save she lost her load at 50.0 s when I insisted on the direct path. She served one meal in both runs.

## Failure cases

Before floodwater also displaced Red carriers, clearing the drawn path sent Worker 2 straight home despite the recent ledge return. She lost her load in all nine tested Carrier releases at ages 222, 225, 228, 230, 235, 240, 245, 250 and 255. The new rule led to deliveries in those nine cases under the same conditions. With both colonies exposed to the river, I advanced the leader’s second departure by one second and repeated the measurements in the table. At age 219 I counted marks beside the fruit and initially mistook them for a viable ledge trail. Clearing the route before Worker 1 picked up her load changed the marks she laid. They pointed into the flood. Both versions lost the second load. At age 222 the first worker was already on her way back. Her trail was incomplete at release and strong by pickup.

The second worker samples three short sections of the first 152 board units from the peach toward the south ramp. The shortcut bends the other way. The worker needs a taught fruit, an ordinary automatic pickup near that fruit, a matching crossing and no standing route. The rule uses the water visible at pickup. It has no access to the future clock or another worker's recorded returns. Scent duration, ramp geometry and the bonus food are gameplay assumptions. These runs use one campaign and a limited set of launch times. They cannot establish a general ranking of duties or demonstrate human enjoyment.

A [second attempted delivery](red-gate.md) starts after the failed departure at age 200. Worker 1 left no new scent. Compare the flood loss, the clash on the dry bank and a release of Focus from the recorded journey.

## Reproduce

```sh
mkdir -p /tmp/willow
node tests/sunrise-run.js /tmp/willow
node tests/flood-walk-run.js /tmp/willow
node tests/sunrise-scent-run.js /tmp/willow
node --test tests/sunrise-scent.test.js tests/geography-mechanics.test.js tests/canopy.test.js
npm run build
python3 tests/sunrise-scent.py --saves /tmp/willow --screenshots /tmp/willow/auto
python3 tests/sunrise-scent.py --saves /tmp/willow --challenge --screenshots /tmp/willow/direct
```
