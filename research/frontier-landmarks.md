# From a private peach to a shared river

The first shared flight used to suggest Fallen peach, Dry creek and Honeydew stand. The public map offered a separate regional choice. With seed 42 a new player selecting Folsom Lake saw Shore. American River showed Cottonwood. With seed 2654435761 the choices were Boulder and Laurel. In both worlds all four mapped approaches were open. The atlas still directed players to only Fair Oaks and Vancouver Island.

The flight now keeps the ordinary offers and adds **Explore Lake Natoma** and **Explore Sunrise crossing**. The first leads to Cove and Granite in Folsom Lake. The second leads to Ford and Heron in American River. Each pair competes for a single nearby seed. Read the yield and neighboring claims before spending 8 stock. A taken bank can still be inspected. If both are closed, look for another wild site on that map or switch regions.

From a staffed nest, open **Back to region**, then **World**. Find your last successful delivery, its turns, your current worker in white and her family. **Follow** returns to that gate. From a distant district the server may send only a post status. Follow requests the local field again before showing the trail. A changed occupation invalidates an old gate link. A conquered nest can lose both its learned route and its family.

## Which Earth persists

The [campaign atlas](earth.md) keeps a local worker's archived route, cargo, age and fate. A private start can use a June 2021 Landsat 8 vegetation window of roughly 198 × 132 m, or a preset. The shared server never chooses a gate from that location. Joining establishes a separate public colony. The explicit starter lesson sends only six actions, a charter choice, an order key and the order type. The old private route stays paused. The public worker must walk a successful delivery and teach her own trail. The game keeps the learned path at the public gate across a paid succession. A successor has her own delivery count. She does not inherit an individual's performance or genetically encode a learned path.

The initial shared map has 16 districts with 12 sites each. It can grow. Six sites share the [Sunrise ground](shared-sunrise.md) and six the [Lake Natoma ground](frontier-natoma.md). The four highlighted approaches sit on opposite sides of those fields. The public [Natural Earth](atlas.md) outlines are public domain. Both maps reuse the [Bureau of Reclamation NHD](earth.md#offline-geography-sources) centerline or shoreline under CC0. The bridge location comes from the [National Bridge Inventory](sunrise.md). The point, river course and approximate orientation provide recognizable anchors. Gate positions, rendered ledge, flood and mud behavior, timing and food are invented. This remains a jump between schematic scales. It does not provide a seamless camera or a shared copy of the solo family.

## Repeat the private and public flights

Use the Node release required by the server, Chromium and Python Playwright. Run from the project root. The yard driver uses the West Bend start, a pavement ant, normal worker and role commands, campaign ticks at 30 Hz and the first shared unlock. The browser starts two temporary profiles and a loopback server with a controlled clock. It gives the server a normal cold return through the existing SQLite database.

```sh
node --test tests/frontier-landmarks.test.js tests/frontier-flight.test.js tests/frontier-race.test.js
npm run build
folder=$(mktemp -d)
node tests/landmark-yard.js "$folder/solo.json"
python3 tests/frontier-landmarks.py "$folder/solo.json" "$folder/shots"
```

On the December 16 snapshot, West Bend seed 38628406 earned a first delivery at 19.17 s and the shared unlock at 1617.13 s. Ten workers, 45 sugar and three archived journeys remained. Solo time and public time have separate origins. The public runs use seed 42 and qualify with six normal nursery orders. Each row below starts a new world without a second human player.

| Gate | First approach at public time zero | First delivery | Taught deliveries at 120 s |
| --- | --- | ---: | ---: |
| Cove | Gold point to west seed | 12 s | 2 |
| Granite | Straight to west seed | 9 s | — |
| Ford | Gold ledge to east seed | 13 s | 2 |
| Heron | Straight to east seed | 9 s | — |

At 120 s the Cove and Ford runs each paid 8 stock and two guards for a daughter with mixed parentage. After saving, advancing to 205 s and reloading the local field, Field worker 2 had one taught delivery on the same two-point route. The owner could see the exact turns on the local world card. A stranger without a standing nest saw neither that card nor its private orders. The tests also reject stale occupation numbers. These are reproducible simulated decisions. They cannot establish what human players will recognize or enjoy.

## Reading the crossing before leaving the globe

On the upper banks, an idle worker's card pairs the current condition with the public seed's readiness. The message describes the surface now. At a distant post, in a raid, on another trail, on a ration spill or during an active trip the same advice would be misleading. The worker view evaluates actual travel and return times.

On the same paid Ford family, wait until 210 s. **High water · Seed in 6s** leaves a choice. Following Ford, leading Worker 2 to the ledge and taking the seed reaches it at 216 s. She adds a stock at 223 s. Manual steering stops her standing orders. Teaching the completed trip again restarts them. Leaving her alone keeps those orders and earns the same stock at 238 s. Sending her straight at 212 s reaches the seed at 216 s too, then loses the load to the flood. These three replays branch from the same wholly earned state. An intervening player could still take the seed.

## Same entrance, different occupants

The paid Ford run also admits a loss. A second trail colony founded at Heron after Ford's first delivery. At 211 s Ford sent claims to Laurel and the district across the border, leaving two guards. Heron sent five to Ford. Laurel fell to Ford at 222 s, then Ford fell to Heron at 223 s. The original family, worker and route disappeared. Neither side could follow that card.

At 255 s the displaced colony paid for two expeditions from Laurel to Ford and retook it at 266 s. Same name, same player, new occupation. The old card failed and **Teach** required a successful trip. A fresh walk from 270 to 283 s retraced the ledge. The new worker had one delivery, with no inherited family or taught total. This branch uses only legal orders and the regular simulation clock.
