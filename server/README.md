# Shared frontier on one computer

Use Node.js 24 or newer. In a source checkout, run `npm ci` and `npm start`, then open the printed loopback address. The server looks for the game in dist and falls back to Ants-of-Earth.html beside the server folder. No separate database service is needed.

Open the game menu and enter the frontier. To play two colonies, use two separate browser profiles. Tabs of one profile share a session. Keep the same browser profile and hostname for later sessions. Different ports on that hostname share cookies, so use separate profiles for separate databases too. Losing the cookie loses access to this local identity.

This is a local multiplayer experiment. Keep it on loopback. It trusts the operator and the computer's other local software. Public hosting would require transport security, account recovery, service monitoring, independent operational backups, stronger abuse controls, retention policies and a hosting review.

## Your first crossing

1. Secure a private nursery in six turns. Red takes up to two sugar on turns three and six unless two guards are ready. Try raising the guards before the first raid, gathering enough sugar and feeding three brood. Failure resets this challenge. The server keeps the sanctuary independent of solo saves.
2. Choose any wild landing. The sanctuary grants 20 starting stock and one more every 15 seconds. Founding costs eight. Inspect a neighbor's defenses and production before sending workers. A high-yield patch one link from a rival can be expensive to hold.
3. Keep at least one guard at departure. Claims and supplies cost five guards and five stock. Raids cost three of each. A repelled raid strips two guards, a repelled claim strips five. Either pauses local recruitment for 75 seconds. Supply an ally during the gap or send another wave before the defenders recover.
4. Try settling at Mill pond in Fair Oaks and Bluff in Folsom Lake with a second player. Negotiate access and trade across the border. Each trip costs three guards and three stock. A crossing between Californian regions adds 60 seconds to local travel. The exchange credits four stock at each end if the owners and permission hold at delivery. Own both endpoints to collect both credits. Offers last 90 seconds, accepted pacts five minutes. A pact suspends attacks and allows supplies and trade. Stock is paid when a trade completes.
5. At an international port, try a long-distance exchange. Travel adds 180 seconds. Each end gains eight stock plus 90 seconds of faster local recruitment. Send the trade early in a pact so it arrives while the agreement is active. Outside California, the north and south have opposite five-minute blooming seasons. Bloom adds one stock per harvest for each site in the region.
6. Leave Guard active while away for faster reinforcement, or harvest for extra stock. Your last stronghold can call two emergency teams per founding. The site must be at least two minutes old and have reached 12 guards. If an attack is repelled with fewer than five guards left, Guard spends 12 stock to restore 12 guards and lift the siege. A successful capture cannot be reversed this way. Teams also serve AI defenders. Frontier time follows the server clock. The world advances when a player makes a request, including after a restart. Each gap advances by up to one day. Losing every frontier site leaves the sanctuary and its passive income intact. Choose another landing when stock reaches eight.

## Scout a crossing

A question mark means the guard count is unknown. Your workers count guards one trail from every occupied nest, including across a border. AI chooses targets among the same immediate neighbors. A pact shares the partners’ garrisons and traffic. The server withholds distant guard counts and unrelated trips even when you request the entire map. Private stores, yard progress, detour instructions and worker orders stay with the colony. Only the two occupants of the fig patch can follow its workers.

Choose an independent neighbor or a wild junction and **Send a scout**. Spend one guard and one stock. On arrival, your scout watches passing groups and counts guards one link farther for 75 seconds. Only one scout can be away at a time. Losing the departure site breaks contact. An occupant sees the watch and can clear all rival scouts at that junction for one guard and one stock. AI with at least eight guards and two stock can do this when it next acts.

Check **Shared trails** before accepting an offer. Each colony has room for two recent hostile acts and two useful deliveries. These records name the site, time and other colony. Supplies count when they fill a vacancy and trade counts when the crossing completes. A failed attack against the intended occupant still leaves a record. The ledger highlights attacks that land within five minutes after a pact expires. It records results without awarding bonuses. No record can prove that a partner is trustworthy.

### Try to save Mill pond

Settle at Rose gate, Mill pond and Bluff with three profiles. Mill pond chooses Harvest. In a seed 42 replay with all resident AI active, Rose gate sent a scout at second 45. At second 72 it could see two groups heading from Bluff to Mill pond. The farmer sent five guards to East bank at second 120. With a new pact, Rose gate could spend five guards and five stock at second 125 to send relief. The guards arrived seven seconds before the attack.

| Rose gate's choice | Mill pond at second 143 |
| --- | --- |
| Leave the frontier alone | Bluff captures it with two guards |
| Scout, then lose contact when Mill pond clears the scout | Bluff captures it with two guards |
| Negotiate access but save the supplies | Bluff captures it with two guards |
| Negotiate and send relief | The farmer holds it with two guards |

Run `node --test tests/server-scouts.test.js tests/server.test.js` to check all four outcomes, pact expiry, restarts and visibility. After building, `python tests/frontier-scouts.py` plays three of the paths through separate Chromium profiles using an injected clock. The test omits the pact without delivery.

## Keep or forward a relief column

Three human colonies can pass five guards along two linked trails. One colony acts as the relay. Establish a pact with each neighbor under **Shared trails**. Select the relay as your departure site, then choose the neighbor in need. In **Three-colony relief**, request guards from the other neighbor. The donor and recipient keep their own relationship. They need no direct pact and receive no extra access to each other’s garrisons or stores.

1. The **relay** proposes the route without spending guards or stock. Both pacts must cover the full journey. An offer lasts at most 90 seconds and closes early to leave enough travel time.
2. The **recipient** reserves five stock inside its pantry. That stock cannot be spent or replaced while reserved. Anyone can cancel before departure, returning the full pledge. Each colony may participate in one corridor at a time. A relay waits 30 seconds after cancellation or expiry to propose again.
3. The **donor** sends five guards and spends five stock, leaving at least one guard behind. The same five travel both legs. A stop captured before arrival strands them and releases the pledge. Capturing a site behind a moving column cannot call it back.
4. The **relay** forwards automatically, even offline. Before the first arrival the relay can choose **Keep guards**. If the column reaches it, this choice breaks its pact with the recipient, refunds the pledge and adds a public diversion to the relay's recent history.
5. At delivery the defenders take only the guards who fit. Surplus guards disperse. Each guard who joins earns one stock from the pledge. The first three reimburse the donor and the next two pay the relay. Any unused stock returns to the recipient, including payments that cannot fit in a pantry.

### One second to spare at both nests

Four browser profiles played both outcomes from the same SQLite checkpoint. West hedge sent the column at second 90. It reached Rose gate at second 101, just ahead of two claims from Mill pond. The same rival launched a second pair from East bank. A forwarded column reached Honeydew stand at second 113, one second before those claims.

| Choice at Rose gate | Who holds Rose gate | Who holds Honeydew stand | Consequence |
| --- | --- | --- | --- |
| Forward | Rival with 3 guards | Recipient with 2 guards | Donor recovers 3 stock. Relay earns 2. Pact holds. |
| Keep | Relay with 2 guards | Rival with 3 guards | Recipient recovers all 5 stock. Pact ends. Diversion recorded. |

Run `python tests/frontier-corridor.py` after building. The test uses four isolated Chromium profiles, normal controls and an injected clock. `node --test tests/server-corridor.test.js tests/server.test.js` also verifies duplicate commands, partial delivery, full pantries, capture, interrupted proposals and a 94-second interregional corridor. Two overseas legs cannot fit in the current five-minute pacts.

## Feeding large garrisons

For the first two minutes of each occupation the founders bring provisions. Starting at age 120 seconds, every complete pair above five guards eats one stock at each 15-second harvest. Seven or eight guards need one, nine or ten need two, and eleven or twelve need three. An expedition costs guards now and reduces what the nest needs next harvest.

The colony pools all site yields, Bloom bonuses and the one stock from the sanctuary before feeding guards. Dry creek yields one, so a full garrison on Guard draws one from storage each harvest. Holding Fallen peach as well covers both full garrisons. Harvest doubles base yields but raises guards more slowly and disables the two emergency rallies. The forecast assumes current holdings and guards. Arrivals, sieges, orchard work and new orders can change the result.

If paying for the full garrison would put reserves under twelve, the colony protects up to twelve stored stock from feeding costs. Outside a siege, each mature nest above eight guards sends one back to forage per harvest while supplies run short. Smaller mature nests recruit up to eight. Other spending, including automatic relief, can still use the reserve.

Try defending Dry creek against a player at Fallen peach. In our scripted duel, two claims followed 75 seconds later by another pair beat a defender who spent the first 165 seconds on Harvest when the attack started at two minutes. Starting on Guard saved the nest. When the first attack came at 165 seconds, harvesting first paid for a stronger second defense.

## The orchard crossing

At Mill pond in Fair Oaks and Bluff in Folsom Lake, you can opt into a food exchange. These two public sites have separate bins for honeydew and prey. Each bin holds six. The ordinary eighty-stock limit does not apply to these local stores. Control both ends or play with a treaty partner.

* **Tend.** Every minute Mill pond gathers honeydew and Bluff gathers prey. Gathering costs one guard unless the local bin is full or only one guard remains. Mill pond starts rich, yielding three, while Bluff yields one. Every five minutes they swap. The new yield applies on the boundary.
* **Exchange.** Each bank tends unless it is under siege. A siege stops new automatic shipments in both directions. You can still order an urgent sprint or switch to Tend to keep gathering at the exposed bank. When both choose Exchange they also send one local food each way after the harvest, spending another guard per end. Both need room, food, a guard to spare and permission for the entire 83-second crossing. Renew your five-minute pact to resume after it expires.
* **Sprint.** While both sites are working, spend three guards at one end to send one local food in 20 seconds. A sprint can leave the donor exposed just as another colony attacks. You can have one sprint underway per direction.
* **Rest.** Stop tending and sending. Existing shipments continue. Losing either end breaks shipments in flight. The new owner inherits the bins and starts on Rest.

At the start of a siege and every 15 seconds on the harvest clock during it, a nest with seven or fewer guards consumes one honeydew and one prey to bring in three guards, even on Rest. A meal cannot undo a capture. Some AI colonies favor working orchards with abundant local food, others wait for low guard counts. Check the surrounding forces before sending a sprint.

Try two players on these sites. Both sign a pact, tend for the first minute and inspect the bins. Send a sprint from Mill pond to Bluff. Switch both to Exchange, let a shipment arrive and check the difference between food in transit and food at home. If both sites fill up, resting can keep rivals from prioritizing the harvest.

These are game abstractions. Aphid honeydew provides carbohydrates and prey can supply protein. The crossing, alternating food peaks, barter between lineages and immediate reinforcement are fictional.

Run `node --test tests/orchard.test.js` to replay two opposite outcomes from the same sprint and a comparison across seven seeds. Two colonies on Guard renewed their pact every five minutes without using detours or automatic outposts. We checked the original sites every 15 seconds. Before feeding costs, on seed 92 the first loss moved from 19m 15s on Rest to 32m 45s with Exchange. On seed 102 it moved from 28m 15s to 10m 15s. These are scripted openings under AI pressure.

## Leave a worker in charge

In Fair Oaks, settle at **Dry creek** or **Fallen peach**. Choose **Forage as a worker**. Both nests reach the same fig and seed patches. Only one worker can collect a ripe item. The fig is worth four stock and needs 40 seconds to replenish. Each seed is worth one stock and needs 30 seconds. The hollows flood for a minute every other minute. Take a turn above the pool, then click the fig. Your worker must carry it back before you can **Teach trail**.

Teaching repeats that exact route even after you leave. Each trip borrows a guard and leaves at least five behind. A worker who loses a race walks home empty. Only a delivery credits the pantry. A full pantry, a siege or too few guards keeps her home. Recall or steer her yourself to cancel automatic trips. A new occupant must teach its own routes.

Select **Follow colony policy** after teaching to give your worker a standing order. Change policy on the region screen.

- **Guard** turns an outbound worker around when a hostile raid or claim approaches. She walks her own path back and stays until danger passes. If she has already picked up food she finishes the delivery, even when that leaves the entrance exposed. A surviving colony resumes the trail when five guards can stay home.
- **Harvest** keeps the two most recently taught destinations. Teach the seed first, then guide her to the fig and teach that path too. Follow policy again. When the fig is empty she can take the seed path. She may still be away when the fig ripens or an attack lands.

An early shift to Harvest has a cost. On seed 42, a worker teaches a seed path and then a fig detour, with the other player taking the next ripe fig. Starting on Harvest leaves Dry creek with nine guards at second 60. Cinder sends two groups and takes Dry creek at second 72. Keeping Guard for the first harvest leaves ten guards, changes Cinder’s target and lets the worker deliver eleven stock by second 129, including two spare trips.

After visiting your qualified frontier, return to solo and close the menu. While the page is visible it checks the same server about every two seconds. A warning offers a jump to a threatened worker or region. Opening it pauses solo play. Frontier time continues. You can dismiss the warning or let the colony decide. Closing the page ends these alerts. Orders still run on the server clock. Bad connectivity or a short attack can leave too little time to intervene.

In the two-profile replay a Dry creek worker leaves for the fig at second 60, leaving nine guards. Two claims arrive from Fallen peach at second 71. Repeating the route alone loses the nest. A player responding to the warning, or the Guard order without an active player, gets the tenth guard home in time. The defenders hold with zero guards. With Guard active the worker brings back another fig by second 204 despite a server restart during her recall.

Run `python tests/frontier-alert.py` after building to replay both rescues. `node --test tests/server.test.js tests/shared-field.test.js` compares defeat and recovery from the same authenticated checkpoint, tests a competing worker and a spare trail and checks that a loaded worker needs time to get home.

### Get there before the fig ripens

After teaching the main crop trail, choose **Wait beside the crop**. The worker goes out early instead of taking spare trips. First arrival gets first pick at ripening. Simultaneous arrivals use the usual rotating priority. Other residents can see a waiting worker. They might take a seed instead, press the exposed nest or draw her away with a raid. Floods can still cut the route home. This works at the fig, on the salmonberry shore and on ordinary shared grounds.

Choose **Wait at the nest** to end early departures. If she is waiting beside the crop she'll walk home immediately. The taught trail continues. **Recall** cancels the trail too.

On seed 42, Dry creek starts on Harvest, switches to Guard at second 15 and teaches the first fig delivery at second 19. The worker returns to the empty fig by second 27 if sent early. Each row below begins with the same two colonies.

| Fallen peach's response | Ordinary trail | Wait beside the crop | Wait and follow Guard |
| --- | --- | --- | --- |
| Leave for the fig at second 40 | Fallen peach takes the fig | Dry creek takes it | Dry creek takes it |
| Send two claims at second 45 | Dry creek holds with no guards | Fallen peach takes the nest | Dry creek holds with no guards |
| Raid at second 31, then go for the fig at 40 | Fallen peach takes the fig | Dry creek takes it | Fallen peach takes it |

Run `node --test tests/server-wait.test.js` and, after building, `python3 tests/frontier-wait.py`. The desktop test restarts two authenticated profiles from a SQLite checkpoint with a worker already waiting. Frontier world version 4 preserves earlier trips and keeps early departure off until requested.

## Try a changing shortcut at Lake Natoma

Choose Folsom Lake → Cove → Forage as a worker. Start at the gold point, then click **Take west seed** as soon as you arrive. Try the direct trip on firm ground near the end of Dry. The same [mapped shore](../research/frontier-natoma.md) appears in the private Lake Natoma yard. Both modes invent the soil, gates and seasons. Your saved path stays in its own world.

An arriving rival can change the choice. Compare a route that brings the worker back in time to defend the gate against one that preserves enough food to recover from the [next raid](../research/frontier-raid.md). Local AI can now gather at shared borders even while the other player is away. Opening the map or turning a worker around no longer wakes a rival.

## Ship a salmonberry from Vancouver Island

Choose **World → Vancouver Island** and settle at **Vancouver Ridge** or **Vancouver Verge**. A colony in Folsom Lake can also dispatch a claim from Ridge to Vancouver Ridge or from Beach to Vancouver Verge. The two island ports share a foraging ground. They have separate military trails and different approaches to one berry. The map uses a coarse island anchor. The shoreline, seasonal runoff, worker-scale distances, cargo rules and compressed seasons are invented for the game.

After teaching the local trail, let your forager complete a run and raise a daughter. Compare their travel times and decide [who keeps this job](../research/frontier-assignment.md). Change your mind before maturity. The active worker finishes her current trip. The gate keeps its total as the job changes hands. A daughter with a slower wet route can still win the dry race.

| Island season at pickup | Which approach wins a simultaneous start? | Fruit value | Next ripe patch |
| --- | --- | ---: | ---: |
| Bloom | The eastern worker takes 9 seconds. The western worker needs 10 with a turn above the flooded channel. | 6 stock or a shipment | 60 seconds |
| Dry | The western shortcut opens and takes 7 seconds. | 2 stock locally | 120 seconds |

Choose **Pack next ripe berry** to set one Bloom harvest aside instead of feeding the local colony. Freshness lasts 240 seconds from pickup, including the return walk. You can eat the stored fruit while fresh if six pantry slots are available. Losing the port erases its worker, stored fruit and learned trails. Only the ports' occupants see this patch. Opponents see movement and carried food but never your private itinerary, packing order or stored cargo.

For a shipment, choose a friendly overseas landing. **Trade with fruit** costs the ordinary three guards and three stock plus the stored berry. A timely delivery adds up to three guards at the destination, even during a siege, alongside the normal trade proceeds. Sending becomes unavailable as soon as the berry would expire at or before arrival. Losing either port destroys the shipment, even if you regain it. Both ports need trade access at delivery. A proposal alone is insufficient.

In a three-profile replay, a Vancouver Ridge worker took the high route in Bloom. She picked the berry at second 10 and reached home at second 24. The 202-second voyage to Folsom Ridge left a 24-second freshness margin. The partners restored their sessions while the expedition was at sea. Two invading parties reached the port four seconds after the shipment.

| Decision at Vancouver Ridge | Defenders before attack | Folsom Ridge after both claims |
| --- | ---: | --- |
| Eat six stock and dispatch ordinary trade | 8 | Invader holds with 2 |
| Send the same berry overseas | 11 | Partner holds with 1 |

Run `python tests/frontier-shore.py --screenshots /tmp/shore` after building for the paired voyage. `node --test tests/server-shore.test.js` also checks competing workers, dry-season reversal, an AI detour, lost and recaptured ports, spoilage, privacy and legacy seed-bank IDs.

## Set a standing order before leaving

Choose **Allow automatic trips** to maintain a second nest. At each harvest a lone nest looks for a vacant neighbor, favoring rich patches with fewer rival neighbors and shorter crossings. With multiple nests, the colony can send supplies to a neighboring nest with seven or fewer guards facing a siege or incoming attack. A besieged or threatened nest never sends workers. Your other expeditions must finish first.

Each trip spends five stock and five guards, leaving at least twelve stock and five guards. The colony never launches an attack under this order. If somebody settles first, your founders withdraw and the cost stays spent. Turning the order off leaves trips in flight. Extra territory provides another way to survive, but puts the emergency teams for your last stronghold on standby while you hold both sites. The order waits for you to refound if all nests fall.

## Lead a scout through a siege

Open one of your own sites and guide its scout along the local supply trail. You can prepare before an attack or intervene during a siege. At the stores, teach the route to the carriers. Scouting and teaching are free. A delivery spends your shared stock, so a distant garrison can consume stores you meant to use elsewhere.

| Route from the nest | Stock per delivery | Guards arriving | When it helps |
| --- | ---: | ---: | --- |
| Fern → Moss → Bark → Stores | 3 | 3 | Two guards need three more to repel a claim. A small harvest can cover this route. |
| Pebbles → Root → Stores | 6 | 5 | One remaining guard needs more help than Moss can bring. |

When fewer than five guards remain during a siege, trained carriers deliver automatically, even while you are away. They try on a repelled attack, on teaching and after each 15-second harvest. A mature last stronghold on Guard uses its larger emergency response first when eligible. Carrier relief leaves the siege in place. The site needs 75 seconds between deliveries. Recall the scout to stop spending or teach a different route. Recall preserves the cooldown. Losing the site erases that occupation's trail. A successful capture cannot be reversed by a late delivery.

The server checks each connected step, the owner and the actual payment. Your path survives a restart and remains private. Your colony history records deliveries and losses. The public map reports captures. Every site currently uses the same schematic patch. The supply paths, guard costs and immediate delivery are game abstractions.

### When a scout blocks Root

A hostile scout watching the nest keeps relief carriers off the exposed Root trail for up to 75 seconds. You can still lead a scout there, teach it for later or forget the trail and walk the covered Fern → Moss → Bark detour. An accepted pact, recovery truce or signed harvest watch between the two colonies lets their carriers pass. The observer sees traffic but cannot see your private detour.

Clearing scouts costs **one guard and one stock**. Leave at least one guard home. If the taught Root trail is ready and the nest needs relief, clearing checks immediately for a delivery costing another six stock. An expiring watch releases the trail for the next ordinary relief check. Switching paths preserves the original cooldown. If a scout and claims arrive together the server resolves them in dispatch order, so send the scout first.

Try `python3 tests/frontier-blockade.py` after building. Two players teach private workers, then contest Rose gate. One can rejoin after losing the nest and spend 20 stock on an immediate return with relief. Another option is to teach Moss while the rival watches Root, then prepare Root for the next attack. See the [paired replay](../research/frontier-blockade.md).

### Bring a supply party home

Choose **Lead a worker → Lead a supply run** at your nest. Send one guard with eight stock. The clock continues while you choose. Root is quicker and an enemy scout can intercept her. Moss takes longer under cover. Set a return before she reaches Stores, or choose there within 20 seconds. A successful trade along this nest’s active route can provide an extra guard if it is still valid at pickup. Check the warning before sending her. A claim arriving at the same instant wins the tie.

A completed run can teach a repeat trip after harvest. It needs 20 stock in reserve before launch and two to six guards at the nest. One guard will be away on every repeat. Stop repeats to use quick relief again, or drop the load to get the worker back sooner at the cost of the food. Compare [the three timing decisions](../research/frontier-carrier.md) with `python3 tests/frontier-carrier.py` after building.

If a scout intercepts a loaded return on Root, **Forage as a worker** lets either side [recover a ration](../research/frontier-spill.md) from the nearby seeds. Reach it within 36 seconds, then get home to store up to three stock. Steer around the stump. Teaching a fast recovery route can win the next race, but it keeps a worker away from defense.

## Lineage charters

Once the sanctuary is secure, choose a charter or keep playing without one. Switch freely. The server checks the active charter when an expedition arrives, including while you are away. Only events resolved in this shared world count. Progress and honors stay with your local identity across defeats, refoundings and restarts. Charters give no combat or income bonus.

| Lineage | Honor | What counts |
| --- | --- | --- |
| Pavement ant | Trading trail | Complete a trade across a regional border while holding both ends yourself. |
| Red wood ant | Lasting watch | Repel two raids or claims. Different nests and different opponents count. |
| Red harvester | Bloom harvest | Send an overseas trade that reaches its destination in Bloom. At a season change, the new season applies. |
| Leafcutter | Shared shelter | Send supplies to another player under a pact. Their nest needs room for at least one guard when the supplies arrive. |

Each honor records its site and world time once. Other players can see your earned titles. Each region remembers its eight most recent honors independently of the ordinary event log.

## World and persistence

A fresh world has sixteen public regions spanning California and twelve other locations around Earth. Their approximate coordinates are hand-entered. Each contains twelve initial sites. Long-distance links stand in for transport via ports and shipping. Site positions are schematic and do not represent observed colonies or precise habitat boundaries. The synchronized blooming seasons are a game simplification. The terrain, species behavior, trails, production and sites are fictional game abstractions. Both AI and players use the same claim, raid and income rules. Two AI founders start in each of the original sixteen regions. New territory shares their world clock.

The last wild landing is reserved for founders. When fewer than 16 wild sites remain, a human qualification or settlement can open another 12-site region if the population supports it. Each has two bidirectional shipping trails to nearby regions. New sites retain ordinary seeded yields, seasons, costs and defenses. No extra AI accounts spawn. The map can grow to 48 regions. The total land budget is the larger of 192 sites and twice the qualified colony count plus six, including AI. Earlier seed banks keep their IDs and connections.

Once the population supports another region, the server saves spare capacity toward whole groups of 12. If there is no vacancy left, the largest holder may surrender its lowest-yield outpost to open a landing. Single seed banks can still appear outside that growth phase. Recovery suggestions use only public ownership, links and yield. An adjoining wild site has first priority, followed by a possible player partner and yield. There is no reservation. Someone else may settle first.

In an expanded world, 22 of the 32 AI founders switch to raiding isolated occupied nests once they hold at least four sites. The site panel identifies these rivals. They still try to take connected holdings. The other ten stay expansionist. A second nest brings help within reach and can provoke an invasion. Ordinary colony costs apply to both behaviors.

Site ownership, yields, named colonies and recent changes of territory are public. Scouting and treaties determine what else you can see. The browser sends X-Ants-Region with a numeric region ID or the word home. Regional snapshots include the selected province, personal sites, neighboring gateways, relevant parties and partners, plus summary counts for the other regions. An unscoped request retains the complete public snapshot for compatibility. Scope is a bandwidth optimization. The server computes the same outcomes regardless of which region a client observes. Private yard state, credentials and solo locations are excluded from other players' snapshots.

Environment variables are optional.

| Variable | Default | Purpose |
| --- | --- | --- |
| PORT | 5173 | Local HTTP port on 127.0.0.1 |
| ANTS_DB | ~/.ants-of-earth/region.db | SQLite file outside the served files. Choose a separate path for an independent world. |
| ANTS_SEED | Random | Integer seed for a new world or the expansion of a version-one save. Existing expanded worlds retain their seed. |

Use one server process per database. SQLite commits the clock, simulation, successful orders and hashed session identifiers together. A world admits 256 human sessions. Heavy repeated requests are rate-limited.

### Returning to a dormant world

The first request can advance up to a day. Keep one connection open while the progress counter moves. With other requests pending, this percentage is the server’s current replay, before your individual order. A separate read never executes an order. Encrypted transport, external hosting and public access are outside this local experiment.

Long replays write optional checkpoints beside the database. Protect these temporary files along with the world. After a crash, use the same path, browser profile and port. For measurements and recovery limits see [cooperative recovery](../research/frontier-recovery.md).

### Retrying an order

Use the private `me.orderKey` from your latest authenticated snapshot as `key` on exactly one order. Send commands in sequence. Retry a dropped reply with the identical payload and key. The last 32 successful orders per player have durable receipts. Repeating one returns the current state without spending again, even after a restart. A rejected game action leaves its key available. Other players' public records never include this key.

On an untouched nursery, choosing to delegate all six turns and a charter sends one `lesson` order. Its `actions` array contains six explicit yard actions. Its `species` is the chosen charter. The server plays all six turns at the same world second, including both raids. A failed plan spends nothing. Success gives the ordinary 20 stock and consumes one receipt. The landing still needs a separate choice. Manual turns and partially completed nurseries use individual commands.

Two tabs may see the same next key. Identical orders count once. If they differ, the first accepted command wins. An older request outside the window, a conflicting payload or an unknown key from a previous server process gets HTTP 409 and `stale_order`. The browser refreshes the state and leaves the next decision to the player. Reload any tabs running a build from before the upgrade.

Each next key depends on a private process secret, player ID and last successful key. A restart or external SQLite write changes the secret. This keeps an unrecorded order from executing silently after a restore. A vanished response from outside the receipt window cannot tell you if that order was applied. Check your holdings before issuing another.

Frontier world v8 keeps one proven trail in the former owner's private history after a loss. An older world upgrades without assigning any trail to past losses. The first post-upgrade takeover can record a route taught under v7. While the site is held by someone else, the former owner can see the delivery count and number of turns. Reclaiming the site unlocks the drawing. It doesn't send a worker or teach the new nest. See [the contested route replay](../research/frontier-memory.md).

Frontier world v9 records a sponsor’s paid first-fig bond. All earlier offers and journeys remain unsecured. The pre-upgrade SQLite backup retains the old world and all its live orders. Only a fresh offer can set stock aside. Private solo saves are independent.

After five minutes of activity, the next successful request writes a consistent sibling backup with suffix .bak. The server also takes a copy before expanding a version-one or version-two world or upgrading the original receipt schema. This schema migration indexes receipts and retains the newest 32 per player. Allow room for the backup, rollback journal and new index. Freed pages in an existing database are reused by SQLite. Backups contain a compact copy. A later backup replaces this copy. Preserve an independent copy before upgrading. To restore, stop the server, keep the current database and any SQLite sidecars together in a safe location, copy the backup to a fresh path, set ANTS_DB to that path and restart. Restoration rolls progress and order receipts back to the backup. Keep the database and backups private.

## Reproduce validation

From a source checkout run `node --test tests/server*.test.js tests/load*.test.js tests/shared-field.test.js tests/orchard.test.js` for command, recovery, replay, migration and time checks. Run `python tests/frontier.py` after building, with Python Playwright and Chromium installed, for two browser profiles. Run `node server/bench.js` for the synthetic load test. Temporary benchmark databases and credentials are isolated from regular play.

Before batching requests, a Linux x64 cloud run used Node 24.22.3 on an AMD EPYC 9V74. Each row represents twelve synchronized bursts, alternating snapshot polls and persistent policy changes. Each client joined and qualified separately. The clock advances 15 simulated seconds per burst. Clients and server shared one process, so RSS includes both and earlier runs. Restart time includes one hour of elapsed-world recovery and the first request.

| HTTP clients | AI | Sites | Max sites in scoped response | Requests/s | p95 ms | Peak RSS MiB | Backup ms | Restart ms |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 32 | 192 | 16 | 412 | 7.5 | 64 | 1.9 | 52.9 |
| 32 | 32 | 192 | 16 | 657 | 78.4 | 118 | 2.3 | 35.4 |
| 128 | 32 | 192 | 18 | 618 | 501.1 | 235 | 4.1 | 45.8 |
| 256 | 32 | 289 | 24 | 346 | 2215.2 | 314 | 11.1 | 196.1 |

At the 256-client limit this first run exceeded the client's two-second polling interval at p95. The server now groups up to 64 requests ready in the same event loop turn. It advances the clock once per group, applies orders in sequence and serializes each player's reply before the next order. One SQLite commit persists the world, sessions and receipts before any successful reply. A rejected order rolls the group back. The server replays the successful prefix together and then checks the failed order against committed state. Many rejections can therefore slow a burst. A storage failure fails the whole group. Clients can safely retry with the same keys.

We repeated `node server/bench.js 256` three times per version on the same machine, alternating which version ran first. Each run measured 3,072 requests after setup with 32 AI and 289 sites.

| Version | Requests/s, median | p95 ms, median | p95 ms, range | Peak RSS MiB, range |
| --- | ---: | ---: | ---: | ---: |
| One transaction per request | 402 | 1296.3 | 1175.4–1766.5 | 286–313 |
| Batched transactions | 1267 | 258.4 | 168.5–635.7 | 270–282 |

These synchronized bursts favor grouping. Sparse traffic will see fewer opportunities to share a commit. The single SQLite writer still rewrites the saved world once per group with updates. The benchmark above predates the bounded order history.

A separate simulation-only test delegated 256 colonies to AI and reached 518 sites in one simulated hour, computed in 284.42 ms. It excludes rendering, HTTP and persistence.

Run `node server/soak.js` for a longer simulation. In seven simulated days, 256 scripted hostile participants and 32 AI colonies issued or faced 12,562 scripted dispatches. The script counted 8,814 player refoundings. This high loss rate is a balance risk for players who spend all their guards then go offline. The soak verified 168 hourly JSON reloads, daily comparisons of second-by-second outcomes with batched updates and a 582-site upper bound. It reached 429 KiB of serialized world state, 224 MiB process RSS and 16.53 seconds of elapsed compute time. This test does not exercise SQLite or real clients. None of these local tests establishes Internet performance or MMO capacity.

## What happens while you are away?

The table predates feeding costs. Run `node server/absence.js` to compare the same 42 openings before and after giving the founding player two relief teams. Every player settles a single site on Guard and takes no further actions. Both groups face identical AI rules. The baseline starts with its two teams already spent. We used seven seeds per location, 42 through 102 in increments of ten. The simulation checks ownership at the end of each minute for one hour.

| Landing | Median loss minute without relief | With relief | Still held after 30 min without relief | With relief |
| --- | ---: | ---: | ---: | ---: |
| Fallen peach | 5 | 7 | 0/7 | 0/7 |
| Honeydew stand | 7 | 8 | 0/7 | 0/7 |
| Mill pond | 20 | 53 | 2/7 | 5/7 |
| Bluff | 18 | 20 | 0/7 | 0/7 |
| Vine | 15 | 50 | 3/7 | 4/7 |
| Cairns Trail | 5 | 6 | 0/7 | 0/7 |

At Mill pond, the reserve often bought time for rival pressure to move elsewhere. At the two contested food sites in Fair Oaks, every unattended nest still fell within ten minutes. For a longer absence, choose a less contested site and leave stores unspent. These are seeded AI matchups with no human opponents. They do not imply a safe duration against another player.

## Repeat after introducing charters

One additional Linux loopback run of `node server/bench.js 2 32 128 256` on the charter build. The restart measurement includes advancing an hour after loading. These are simulated sessions using the HTTP API. Browser tests use two profiles.

| Clients | Sites | Requests/s | p95 ms | Peak RSS MiB | SQLite KiB | Backup ms | Restart + hour ms |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 192 | 214 | 17.3 | 65 | 120 | 5.6 | 67.6 |
| 32 | 192 | 701 | 77.0 | 118 | 188 | 5.0 | 59.3 |
| 128 | 192 | 1,025 | 269.3 | 235 | 440 | 7.1 | 82.4 |
| 256 | 289 | 1,460 | 505.4 | 299 | 748 | 7.6 | 89.6 |

With all colonies scripted and no database or HTTP traffic, an hour of regional simulation took 46, 58, 101 and 188 milliseconds for 32, 64, 128 and 256 AI respectively. Each regional nest uses aggregate rules. This measures a different simulation from the individual ants in a solo habitat.


### Comparing policies across ten landings

The table predates feeding costs. Run `node tests/frontier-balance.js` for matched 30-minute simulations across ten sites and the same seven seeds. A run ends at the first observed loss of all territory, sampled every 15 seconds. Results include the first five minutes without incoming attacks as a measure of early pressure. No human participants were involved.

| Orders | Quiet first five minutes | Surviving at ten minutes | Surviving at thirty minutes | Original nest held at thirty minutes |
| --- | ---: | ---: | ---: | ---: |
| Guard | 54/70 | 36/70 | 13/70 | 13/70 |
| Guard and Root detour | 54/70 | 45/70 | 20/70 | 20/70 |
| Automatic outpost | 45/70 | 66/70 | 41/70 | 19/70 |
| Automatic outpost and Root | 45/70 | 66/70 | 41/70 | 25/70 |
| Full rival AI | 4/70 | 61/70 | 51/70 | 22/70 |

The passive Guard lost every Fallen peach and Honeydew stand opening within ten minutes. The automatic outpost kept territory in twelve of those fourteen openings. Its main benefit was somewhere else to live after the first site fell. The rival AI drew incoming threats much sooner. Two test-only conservative policies scored 29/70 and 31/70 at thirty minutes when ranking choices without and with predicted Bloom income. Those results give little reason to add separate seasonal controls.

## Two-hour frontier tournament before feeding costs

The following figures are the baseline before large garrisons consumed food. Run `node tests/frontier-season.js` for the current simulation or add `1` for a smoke test. It writes one JSON line per completed world under the system temporary directory and prints the path. The full run took 57 seconds on one pinned CPU here. It samples every 15 seconds. These are server simulations with scripted orders. They exclude human decision time, HTTP, disk persistence and rendering.

Each of 50 seeds gets four pairs of landing sites and five strategies. Both entrants in each world follow the same strategy against 32 ordinary AI colonies. The table counts entrants who continuously held some territory. The last column includes only first recoveries with five more minutes observed.

| Strategy | Held 30 min | Held 2 h | Original site held 2 h | Recovery held 5 min |
| --- | ---: | ---: | ---: | ---: |
| Guard | 122/400 | 52/400 | 52/400 | 247/346 |
| Guard plus Root | 158/400 | 73/400 | 73/400 | 299/326 |
| Root plus automatic outpost | 255/400 | 123/400 | 96/400 | 245/274 |
| Same with renewed pact and available orchard exchange | 247/400 | 108/400 | 80/400 | 259/286 |
| Attempt one profitable conquest per minute | 290/400 | 196/400 | 79/400 | 114/202 |

The aggressive strategy led for continuous territory in every landing pair, but lost more original homes than automatic outposts. Only 2/500 entrants retained their original nest for two hours at Fallen peach and Honeydew, compared with 272/500 at Mill pond and Bluff. Of 1,448 first defeats, six expeditions already in flight restored territory, 1,440 colonies refounded at the scripted 60-second retry and two ran out of observation time. In 880 retries there was no vacant landing in the original region.

All entrants had two affordable claim destinations by the first 15-second check. Among observed first attacks the median warning appeared 150 seconds into aggressive openings and 540 seconds into Guard openings. Stock reached capacity before defeat in 1,800/2,000 openings. Median time among those that filled was 210 to 255 seconds by strategy. Stock stayed full for 88–93% of occupied samples, limiting the value of trade income.

Five additional worlds had 32 scripted players each alongside 32 AI, with departures from all 16 regions simultaneously and peaks of 65–73 routes in flight. In 25 worlds, a serialized 15-minute absence matched stepwise advances while moving the camera across all regions. Repeating the same 1,005 worlds after ending passive pact income preserved the survival counts. A landless colony with twelve pacts now has 25 stock after 75 seconds, the same as a lone colony. It previously had 80.

## Two-hour tournament with feeding costs

We replayed all 1,005 worlds with the same seeds, openings and scripted actions. Each percentage describes samples taken while an entrant owned territory. A lasting foothold means the entrant never lost all territory during the two-hour run. The extra stock thresholds help distinguish a pantry just shy of full from a genuine shortage.

| Strategy | Full before | Full now | At least 70 stock now | Below 12 now | Lasting foothold now |
| --- | ---: | ---: | ---: | ---: | ---: |
| Guard | 88% | 16% | 21% | 2% | 41/400 |
| Guard plus Root | 89% | 18% | 24% | 2% | 62/400 |
| Root plus automatic outpost | 93% | 27% | 38% | 1% | 110/400 |
| Same with renewed pact and available orchard exchange | 92% | 27% | 38% | 2% | 91/400 |
| Attempt one profitable conquest per minute | 93% | 39% | 56% | 5% | 136/400 |

Early prototypes that charged both recruitment and guard duty left aggressive colonies empty in 63–96% of occupied samples across four seeds. With the founding provisions and automatic foraging, less than 0.1% of samples were empty for each strategy. All 25 offline comparisons passed.

The tradeoff is lower long-term survival, especially for constant expansion. Only 21 aggressive entrants retained their original nest for two hours, compared with 72 using Root and an automatic outpost. With one recovery allowed, both approaches ended with 221 entrants holding territory. The scripts do not adapt their policies to the food forecast, so this measures the cost of an unattended strategy.


## Authenticated load with the shared worker patch

These commands create temporary worlds, synthetic identities and loopback traffic. The browser check needs a fresh build, Python Playwright and Chromium. The HTTP checks need only Node.js 24.

```sh
python tests/load-browser.py --seconds 30
node tests/load-frontier.js 2 32 128 256 --ai
node tests/load-frontier.js 256 --hours=2 --live=30
```

The extracted ZIP passed a 30-second race with two independent Chromium profiles using the ordinary server clock and the packaged Node command. The two workers competed for one fig. One delivered four stock, the other came back empty. Both profiles rejoined after a server restart. The 104 API requests during the check had p95 42.5 ms and maximum 64.5 ms.

In the synthetic HTTP tests each client joins, earns sanctuary access, founds a nest and keeps its own cookie. Two clients race for one fig and the winner teaches her route. The server is a separate process. Peak RSS excludes the HTTP driver. The synchronized phases measure wall time through response parsing, with six bursts of regional polls, six bursts of policy writes, and four mixed bursts including stale yard commands from already qualified players. Every eighth client in the mixed phase submits a stale request, including the first. Shared Linux x64 machine, Node 24.22.3, AMD EPYC 9V74.

| Clients | Polls/s | Poll p95 ms | Writes/s | Write p95 ms | Mixed p95 ms | Server peak MiB | DB KiB |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 71 | 51 | 49 | 71 | 26 | 49 | 112 |
| 32 | 507 | 73 | 340 | 170 | 151 | 66 | 180 |
| 128 | 724 | 426 | 773 | 204 | 305 | 97 | 404 |
| 256 | 652 | 411 | 719 | 375 | 1,060 | 148 | 696 |

A cold restart exposed an expensive case. Eight clients reconnected after two simulated hours with obsolete yard orders. Each rejection could force another replay of the same absence. The server now keeps one serialized copy of elapsed simulation before applying any orders when a gap reaches a minute. It drops that copy on commit, storage failure, a clock correction behind the checkpoint or an external SQLite change. A rejected command still earns no receipt and leaves persisted state untouched.

With 256 identities, restart through the first valid state after those eight rejections took 5.45 seconds in the original run, 1.94 seconds with the replay copy alone and 1.09 seconds after isolating failures by position in the batch. These are individual observations on a machine with varying load. Ordinary request latency varied too. The mixed burst still exceeded the worker view's 750 ms polling delay at p95.

Three additional matched sessions with 32 identities alternated run order. Median restart through the first valid state fell from 1,794 to 825 ms. Median CPU time in the new server process through all 32 reconnects fell from 1,145 to 524 ms. Mixed-burst p95 fell from 155 to 99 ms by median, with one pair slower after the change.

In a simulation-only check, 32, 128 and 256 computer-controlled colonies simulated one day in 1.62, 3.69 and 8.09 seconds respectively. The last world had 518 sites and 226 trips still underway. This worst case would use an entire eight-second browser request timeout before transport and disk costs. The live server runs 32 regional AI founders. Treat all these figures as local test results.

Before receipt limits, the longer 256-client run wrote one policy change per minute per client for two simulated hours. The 30,720 additional accepted orders took SQLite from 700 to 3,796 KiB, including regular clock-driven backup activity. The driver then used a real 30-second observation window with staggered browser-style delays. Two clients waited 750 ms between responses and subsequent requests, the rest waited two seconds, and every fifth request changed policy. This produced 3,812 requests, median 9 ms, p95 210 ms and maximum 534 ms. The server peaked at 215 MiB RSS.

The final database had 35,053 order receipts and occupied 3,856 KiB, with 207 KiB of serialized world state. A 3,608 KiB backup took 72 ms. This original driver used short numeric keys.

### Bounded order history

A schema migration test runs a 256-player save with 32,768 legacy receipts through startup. The backup retains all 32,768 rows. The active database keeps 8,192 and a returning client can replay the oldest retained command. The next valid action retires that receipt. The browser test also races different orders from two tabs after restart and checks that a rejected order stays rejected after refresh.

Run `node tests/load-frontier.js 256 --hours=2 --live=30` to measure disk use through 30,720 policy orders, followed by 30 seconds of staggered live traffic. For a comparison on the same machine we padded the original driver's numeric keys to the old browser width of 32 characters. Current keys use a private 24-character signature with a three-character version prefix.

| Local measurements | Unbounded | Latest 32 |
| --- | ---: | ---: |
| SQLite KiB immediately before policy run | 908 | 912 |
| SQLite KiB after 30,720 orders | 5,788 | 1,748 |
| Latest automatic backup KiB at that point | 5,224 | 1,500 |
| Policy orders per second | 367 | 369 |
| Policy p95 ms | 893 | 1,105 |
| Receipts after live traffic | 34,871 | 8,192 |
| Final explicit backup ms | 67 | 33 |
| Peak server RSS MiB | 218 | 222 |

These two runs overlapped on a busy machine. Storage fell by about 70% after the same number of policy orders. Timing is noisier. The new path reads the last receipt and computes an HMAC per snapshot. Each successful order also checks for an eviction. The tail of a synchronized burst still exceeds a worker view's 750 ms poll delay. Both runs resumed the same 256 identities after two simulated hours offline. This checks one local database, with no public hosting or cross-server guarantees.


## Later arrivals in a crowded world

Run `node tests/load-landings.js`. An optional argument points at another checkout's server/region.js for comparison. Each world first settles 128 scripted human colonies with automatic outposts and runs for one hour. A JSON reload precedes the next 128 arrivals in waves of eight. The interval between waves is zero, 60 or 300 seconds. The simulation continues for an hour after the last arrival. Colonies check for total loss once a minute and try to resettle while they can afford it. Both versions rank public sites the same way. The new server's actual suggestions are checked for agreement.

The following counts cover the 1,152 later entrants across nine worlds on seeds 42, 1 and 2. The comparison used the preceding scouting build.

| Outcome | Previous | Connected growth |
| --- | ---: | ---: |
| Wild neighbor available at founding | 0 | 1,035 |
| Adjacent player available to approach | 443 | 1,119 |
| Chose a site yielding just one stock | 1,152 | 137 |
| Never lost all holdings at a check | 858 | 1,046 |
| Lost all holdings more than once | 51 | 16 |
| Ended with at least two sites | 0 | 533 |
| Ended without a site | 0 | 0 |

Simultaneous arrivals still compete for the same second nests. On seed 1 with no interval, 114 entrants began beside a vacant site but only 21 ended with two sites. The stress test uses cooperative expansion orders and AI opposition. It cannot predict hostile human behavior.

After building, `python tests/server-landings-browser.py` fills 254 profiles via the local HTTP API. Profiles 255 and 256 use separate Chromium contexts to inspect the recommendation, navigate the atlas, settle neighboring Kerala sites, sign a pact and deliver reinforcements.

A separate Node 24 Linux loopback run of `node tests/load-frontier.js 256 --live=4` measured p95 latencies of 495 ms for synchronized scoped polls, 306 ms for policy orders and 24 ms across 517 staggered requests over four seconds. The server peaked at 157 MiB. The first eight stale returns after two hours offline had a 430 ms p95. The following 256 valid reentries had a 375 ms p95. This is a short local load check on a shared host.

## Leaving and returning

Under **Standing orders**, mobilize nurses at one mature Guard nest for 12 stock. The shift lasts eight world hours. Every harvest during a siege with fewer than nine guards, the colony spends five more stock for two guards if it has at least 17 after meals. This action preserves twelve stores. A normal emergency rally can still spend those reserves. The forecast includes the expected nurse cost. Nurses cannot lift the siege or prevent capture between harvests.

The entire colony pauses new claims, raids, automatic founding trips and Harvest during the shift. Existing trips continue, and supply, trade and scouting remain available. Standing down releases these restrictions. The next call is available 24 world hours after mobilization, even after cancellation or loss. The same mechanics run while a player stays connected.

**Private record** keeps a dated latest event per category, including pact status, diverted relief, sent and received help, nurse costs, founding, rallies, captures, outpost loss and defeat. A noisy border cannot bury all the other events. Select a remembered location to see who holds it now. Only the owner receives these records. The separate public evidence and title rules still apply. The times refer to world days. Each single server catch-up is limited to 24 hours. A world visited by another player can advance for many days between your visits.

If your last site falls, the qualified nursery stays safe. Settle a wild site for the usual eight stock and five guards, or choose **Land with relief** under Guard. The latter spends 20 total, including the usual 12 for one of your two relief teams. You start with twelve guards and one team left. Maturity and food costs begin immediately. A regular founding keeps its first two minutes of provisions and both teams. The team count also identifies returning founders from older saves.

### Absence measurements

- `node tests/load-away.js` pairs arrivals on seed 42, sends help where sites are linked, and enables automatic outposts for half the participants. Among 256 players with 96 successful deliveries, 166 had no site after eight hours, 187 after 24 and 217 after 72. At 72 hours the rolling reports still mentioned a pact for 161 players and a founding for 153. The private record preserved both events and nursery qualification for all 256. Only the 96 actual recipients had an aid entry.
- `node tests/load-departure.js` compares ordinary Guard with calling nurses at two minutes on seeds 42, 1 and 2. Every eligible human uses the same policy in each fork. The counts below measure players holding a site. Shifts are finite and the later map changes with earlier losses. The 24-hour results show the risk of relying on a single shift.
- `node tests/load-return.js` compares ordinary and advance relief at 600 simulated login times across five seeds. Each starts at Mill pond and returns after one day, with offsets every 30 seconds for an hour. Using the same suggested site, advance relief delayed loss in 249 cases, accelerated it in 113 and produced a tie in 238. Observations were 15 seconds apart and ended after ten minutes. A founding flight can change which rival attacks next.

| Profiles per world | Eligible across three seeds | Guard at 8 h | Nurses at 8 h | Guard at 24 h | Nurses at 24 h |
| --- | ---: | ---: | ---: | ---: | ---: |
| 32 | 87 | 22 | 62 | 20 | 19 |
| 128 | 354 | 7 | 188 | 1 | 0 |
| 256 | 729 | 341 | 704 | 261 | 182 |

Run `node --test tests/server-return.test.js` for costs, unavailable actions, deadlines, a distant outpost loss and private records. After building, run `python tests/server-return-browser.py` for two Chromium timelines with independent players and a SQLite restart. Grove 2 sends aid from Rose gate. Mill pond falls to Coral after its nurses raise 28 guards. Grove 2 keeps the world moving until the first player's return on day four. At Rift Trail, the ordinary founder loses the nest within a minute. Advance relief holds through that first minute.

## A worker can change an alliance

A player can keep their Grove number alone or choose a permanent colony mark in the charter book. The optional mark appears in diplomacy and beside fig offers. Grove numbers remain fixed, so changing territory cannot erase a reputation. Marks are shared symbols and need not be unique. For five minutes after a pact ends, former partners remain in your public contact list even after losing all territory. The list grants no extra sight of guards, stores or routes.

1. Hold Dry creek or Fallen peach. Sign five-minute pacts with two neighbors. Ask each partner to select your nest from a connected site and choose **Back** in **Fig for relief**. A sponsor commits to at most two journeys before the pact expires. It needs at least ten guards and five stock when making the offer and again at each fruit delivery. Either partner may cancel an unsigned offer.
2. Lead a worker, choose **Reserve next fig** and win the race. Bring it home within the ordinary field rules. A taught trail can collect a later load after another explicit reservation. The reserve uses the four food that would otherwise enter your pantry. The fig lasts 90 seconds at home. Eat it with four empty stock slots or return to the region to select a sponsor.
3. Shipping permanently spends one guard and one stock. Both journeys must fit inside the pact. Your first shipment commits you to one sponsor. Picking another ends the previous pact and publicly records your switch. Different active offers do not let you dispatch the same fig twice. Scouts see the physical journey under normal sight rules. The packed inventory and the sponsor's intentions stay private.
4. Delivery sends five actual guards back along the trail at the ordinary five-stock price. Four food enters the sponsor's pantry after payment. If the sponsor cannot leave five guards at home or cannot pay, the fruit spoils and the offer ends. This does not prove betrayal. The sponsor can instead choose to keep the fig before it arrives. If delivered, it feeds up to four stock, breaks the pact and records public evidence. Losing either stop first cancels the agreement. A previously dispatched relief team still follows ordinary supply rules.

This is a specific exclusive provisioning agreement with competing offers. It does not establish general federations, neutral arbitration or permanent military access. A completed delivery can still waste guards if the receiving garrison fills before arrival.

### Replay the same second decision

**Bond first fig** commits the sponsor’s five stock when offering. The bond keeps five pantry spaces occupied, even alongside a corridor pledge. At first delivery it pays the ordinary escort. If the sponsor keeps that fig or lacks ten guards, up to five stock goes to the picker instead. Any excess is lost. The second fruit is unsecured. Declining, withdrawing, losing either stop or ending the pact before delivery destroys the bond without paying anyone. The bond does not insure the return journey. The picker sees a paid commitment, never the sponsor’s balance or secret orders. These insurance and treaty rules are invented for play.

Run `node --test tests/server-bond.test.js` for the migration, backup and strategic reversals. These are scripted colonies with the AI running.

- The keeper diverts the first fig at second 56. The picker has four stock at second 57 without a bond and nine with one. Spending five on a supply column immediately leaves West hedge under friendly control with a single guard after two claims at second 71. Waiting for the next harvest loses the site.
- In another opening the sponsor has eight stock at second 50. Paying on delivery leaves enough to beat a rival to Mill pond by one second, then use the harvest to dispatch relief. A bond leaves only three stock, delaying the claim. The payer still needs the worker’s fig to recoup four food. Sending direct aid is possible at the same guard cost but forgoes this income.

Run `node --test tests/server-compact.test.js`. At West hedge, honoring an offer costs the sponsor the nest to Cinder. Keeping the fig saves West hedge and leaves a record. Other cases check spoilage, taught routes, delivery limits, interrupted commitments, privacy and identity.

After building, run `python tests/frontier-compact.py`. Add `--bond` to have Root bridge secure its first shipment. Four profiles use seed 42, each at a 1220 × 844 viewport. Two replays restore the same SQLite checkpoint after a cold restart. At second 155, three parties approach the first sponsor. The outcome of that incoming attack has yet to be decided.

| Choice | Evidence | Fallen peach at second 181 |
| --- | --- | --- |
| Stay with Honeydew stand | Sable leaves too few guards to send aid. There is no proof of diversion. | Grove 4 takes the nest |
| Change to Root bridge | The switch is public. Five guards arrive at second 179. | Grove 2 keeps two guards |
| Change to Root bridge and the sponsor keeps the fig | The switch and the delivered diversion are public. | Grove 4 takes the nest |

### Contended orders and larger recovery fixtures

An expired order key or a conflicting use of one receipt returns HTTP 409. The server checks each key in request order before applying its command. This lets other players in the same SQLite transaction continue without replaying the world. A batch containing only these refusals cannot advance the saved clock. If a later write fails, every dependent reply fails with it. Ordinary rule errors still trigger rollback and ordered retry of the valid requests.

Run `node --test tests/server-batch.test.js tests/load-replay.test.js` for competing tabs, rejected reconnects, clock correction and failed commits. Run `node tests/load-crowd.js 512 1024` for the loopback stress fixture. The normal admission limit remains **256 human sessions**. The fixture creates a temporary populated database directly, with synthetic sessions and 32 receipts per player. Its colonies qualify, settle, sign pacts, run outpost orders for two of every three players and simulate an hour before HTTP measurement. It then renews pacts, sends 64 requests at a time, checks a backup and compares every part of a two-hour restart against direct simulation.

Four of every five requests observe Fair Oaks. The mixed phase sends a quarter policy changes, one eighth expired orders and the rest ordinary reads. The table shows one before-and-after comparison on a busy Linux machine with Node 24, pinned to one logical CPU. CPU includes the local HTTP driver. Scheduling and warm-up varied, with 512 first before the change and 1,024 first afterward.

| Profiles | Sites | DB MiB | Mixed CPU ms before → after | Mixed p95 ms before → after | Read p95 ms before → after |
|---|---|---|---|---|---|
| 512 | 564 | 3.8 | 2,117 → 578 | 3,020 → 886 | 2,314 → 938 |
| 1,024 | 1,059 | 7.2 | 5,664 → 1,722 | 8,618 → 1,482 | 1,828 → 1,967 |

Both versions produced identical world hashes after recovery at each size. The 1,024-profile restart took 5.8 seconds after the change. Warm reads alone could approach the two-second polling interval. The benchmark models concentrated returns, with capped concurrency and synthetic histories. It does not establish sustained capacity for 1,024 concurrent browsers. Dense settlement also squeezes room for expansion once the last named region opens.

### A crop can outlive its owners

Inspect a site on the regional map. A first hostile takeover disturbs the seed bank for 12 hours. A second within that window puts the next crop at risk. The standing crop feeds the colony for 30 minutes after the second takeover, rounded to a harvest boundary. If nobody restores the bank, yield falls by one, to a minimum of one. Later takeovers on depleted ground remove another layer immediately, down to the same floor. Invaders have to feed their guards from the start.

One layer recovers naturally every 12 hours. Fallen peach can take 36 hours to recover from four yield down to one. The same clock follows the site across takeovers and restarts. The server still advances at most one day on a single return after downtime. On a full map, the colony displaced to make room for a founder takes a layer of forage when it evacuates. This gives a new arrival poorer feeding ground and can make it less attractive to established rivals. No landing is immune to attack.

There are two ways to accelerate recovery.

- At the shared worker grounds in Fair Oaks and Vancouver Island, turn on **Scatter seeds** and collect a seed. The next successful seed delivery to a damaged margin forgoes one stock. Return it before the next loss to protect the standing crop, or plant on depleted ground to restore one layer. The seed sprouts with the next flood or wet season. Teach the route to repeat it when needed. Full stores alone will not stop a planting run. Rival food collection, guards, danger and travel still matter.
- From an undamaged neighboring site, choose **Send seed party**. This uses the same five guards and five stock as ordinary supply. The guards work on the margin and never join the garrison. The recipient must still own the site and remain friendly on arrival. If another party has planted first or the ground has fully recovered, the trip is lost. A lean site with a natural yield of one regains the ability to send seeds after recovery.

Seeds can benefit a new owner. A further takeover on already depleted ground can also destroy a pending planting if another layer is lost. Your latest planting appears in the private colony record. The map shows crop condition. It does not reveal a rival’s standing orders. These compressed cycles model seed dispersal by ants that take the food attached to a seed while leaving it intact. The growth rates, damage and occupation rules are game assumptions.

A damaged AI network can switch to Harvest to cover its own food demand. Some AI send real planting parties. Multi-site rivals with depleted land avoid adding occupied sites below three yield, the cost of feeding a full garrison. Raising yield can attract them again.

Run `node --test tests/server-seeds.test.js` and, after building, `python tests/server-seeds-browser.py`. In a controlled replay, planting prevents a later shortage. After a raid and two incoming attacks at the same nest, diverting that worker at second 1,920 costs the last guard needed to hold. In Chromium, three profiles contest Fallen peach. A worker scatters a real seed, a SQLite restart preserves it and Sable takes the nest before the restored crop arrives.

The following are scripted seed-42 experiments. All ownership and stock counts sample once per simulated minute and can miss short occupations.

- `node tests/load-habitat.js --shift` admits twelve founders after one day of autonomous competition. They enable automatic outposts. Alternate arrivals try an eight-hour nurse shift at maturity. Eight held territory for at least 480 sampled minutes and six held a full day. In the same scenario before treating crowded evacuations as resource losses, none held eight hours. A few founders still lose within minutes. This is a sensitivity check on one world, not a general survival estimate.
- `node tests/load-habitat.js --return` adds a new arrival daily and resettles every displaced player once each morning. On day three the latest newcomer survived, two returning players held through day six, and all seven had lost their land by the end of day seven. That last day their combined occupied time reached 7,646 minutes, with only four occupied minutes at stock capacity. At that point 49 of 192 sites yielded less than at the opening. Defeated players can still reach maximum stores in the sanctuary.
- `node tests/load-habitat.js` follows one founder at Fallen peach, with a taught seed trail and an automatic outpost. This colony loses the site early and does not return. Over seven simulated days Peach changed owners in 105 successive one-minute samples, compared with 4,618 before the changes. At the final check 53 of 192 sites had lower yields. The run counted 3,769 sampled rises in site yield. Four of 32 AI colonies had a full pantry and four had 12 stock or less.

### Entering a crowded world

When the last wild site is reserved for new founders, automatic outposts cannot expand. At a quiet single nest, **Inspect** points to a neighboring AI colony with visible guards, favoring yield and then a smaller garrison. A higher harvest can fund recovery elsewhere. Each claim also strips five guards from home and costs five stock. A second nest ends the last-nest rally. Inspection spends nothing. Recheck defenders, arrivals and the siege clock before ordering each wave.

If two claims arrive together, **Lead a worker** opens the relief trail. Guide the scout through Pebbles, Root and Stores, then teach before arrival. Root can bring five guards for six stock. The longer Fern, Moss, Bark and Stores path brings three for three. Neither saves a nest taken outright. A repelled wave must leave fewer than five guards under siege, with enough stock and relief ready.

To reproduce the comparison, run `node tests/frontier-crowd.js`. In each world 12 founders take suggested landings after 24 hours of AI competition and enable automatic outposts. In the first branch every other founder starts nurse duty at two minutes if eligible. In the second they inspect and contest a visible AI site at 45 seconds, then try again at 90 seconds if it has fewer than five guards. Both branches then run unattended. Holdings are sampled each minute.

| Seed | Ever expanded, nurses / contest | Held at 8 h | Held at 24 h |
| --- | --- | --- | --- |
| 52 | 0 / 11 | 8 / 8 | 3 / 5 |
| 62 | 0 / 11 | 9 / 6 | 3 / 0 |
| 72 | 0 / 8 | 9 / 9 | 3 / 6 |
| 82 | 0 / 9 | 7 / 8 | 2 / 5 |

These are matched opening strategies in four fixed worlds. Seed 62 shows why an attractive target is an option, never an automatic attack. The script separately replays two openings lost after 41 seconds. Teaching Moss extended ownership to 521 and 941 seconds, Root to 1,001 and 2,201 seconds. Both still fell without follow-up.

After `npm run build`, run `python tests/frontier-crowd.py` with Chromium and Playwright. Twelve independent HTTP sessions enter seed 72. The first player teaches Root before the paired attack and keeps Rift Pool with four guards. A second player inspects Okinawa Verge, leaves one guard at home to send two waves, then captures it with a third.

### Cooperation on trampled ground

Two newcomers on depleted sites can protect their food supply without taking a richer nest. Ordinary seed parties require healthy ground at departure, and ordinary trade needs a border. If a connected neighbor in the same region also has trampled soil, look for **Share aphids** at your nest.

1. Offer access under **Shared trails**. After the other player accepts, choose **Lead a worker** at your nest.
2. Reach Stores by way of Fern, Moss and Bark to gather shelter, or cross Pebbles and Root to find sap. A taught route also works. Sending the first worker costs one guard and five stock. It spends nothing from your neighbor.
3. Check the incoming request. The second player can take the complementary route and pay the same cost or simply let the offer lapse. Both trips must finish before the pact ends. Losing either site cuts the project. There are no refunds.
4. Once both workers arrive, the patch lasts 12 hours even if the pact expires. When your colony has fewer than 24 stock before a harvest, honeydew feeds one guard pair at that nest, saving up to one stock from the meal. Your partner's pantry is evaluated separately. If either nest falls, both lose the patch. You can still turn on a former partner after the pact ends.

Ants often collect honeydew from sap-feeding aphids and may protect them in exchange. The two routes, cooperation across colonies, costs and timing are game abstractions.

Run `node --test tests/server-honeydew.test.js` for matched outcomes. On seed 52, Buckeye and Cottonwood guide scouts along complementary routes after a day of AI play. Sycamore sends two claims at 600 seconds after settlement, then one each at 645, 675 and 720 seconds. All three nests begin on trampled ground.

| Opening | Cottonwood stock at 600 s | After fourth claim at 687 s | After fifth at 732 s |
| --- | --- | --- | --- |
| Taught trails alone | 12 | Lost | Already lost |
| Both workers sent | 21 | Held with 4 guards | Lost |
| Both workers sent, then renew the pact and send supply at 687 s | 21 | Held with 4 guards | Held with 9 guards |

After building, `python tests/server-honeydew.py` plays the middle row in three desktop Chromium sessions and restarts the SQLite server while the second worker is still traveling. `node tests/honeydew-pairs.js` compares four strategies on seeds 52, 62, 72 and 82. It pairs eligible late arrivals by visible links, checks the pantry after five minutes and counts intact pairs at eight and 24 hours. Treat this as a small set of openings. Better reserves give the players time to intervene, with no guarantee of overnight survival.

### From solo practice to a shared shift

A completed pavement-ant campaign can suggest a shift in **Shared frontier**. The living road favors a worker staying home when food is plentiful. The last crossing highlights a border landing and a repeat trade. Both are available to every qualified player. The solo ending stays on the desktop and only affects advice. The server learns routes from actual shared deliveries. A charter or a saved game cannot unlock a shift.

After a successful demonstration, look under **Standing orders** or below the worker field. Only one shift can run at a time. Choosing another replaces it. Stopping a shift cannot cancel a dispatched group.

- **Hold worker at 24 stock.** Lead a worker to food, let her bring it home and teach her route. One autonomous delivery must add food to the pantry. For five minutes she can then skip departures at 24 or more stock and stay on guard. Rivals may take the food. Current trips finish and explicit planting and cargo orders take priority. Steering manually or recalling her ends this arrangement.
- **Repeat once.** Deliver a trade across a regional boundary. The latest successful route becomes available for one more ordinary shipment. It stays dormant until you explicitly request the repeat. Access must last through arrival. The sender waits up to five minutes for 12 guards, at least 15 stock, no other expedition and no attack on the origin. Shipping costs three guards and three stock, leaving nine guards at departure. If the pact ends or either endpoint changes hands in transit, renewing access or retaking the site cannot recover that shipment.

To replay the decision, run `node --test tests/server-practice.test.js`. On seed 2 with resident AI active, a worker at Vancouver Ridge learned a seed route and a trade reached Folsom Ridge at 202 seconds. Both parties renewed access at 300 and chose Harvest. Each row starts from the same restored checkpoint.

| What happened next | Neither | Hold worker | Repeat trade |
| --- | --- | --- | --- |
| Vancouver Ridge raids at 310 seconds. Two claims reach it at 321. | Lost | Held with 0 guards | Lost |
| Quiet home. Folsom Ridge expands at 518 seconds and receives two claims. | Lost | Lost | Held with 1 guard |

In the first case the reserve shift kept a tenth guard home. In the second the repeat arrived at 517, giving the receiving port the ordinary trade recruitment boost. These are deliberately timed examples. A busy or besieged port may never launch.

After building, run `python tests/frontier-practice.py /tmp/relay.json /tmp/roads.json` with completed saves from `node tests/campaign-run.js trail --save /tmp/relay.json` and `node tests/campaign-run.js trail --alternate --save /tmp/roads.json`. This uses two actual campaign saves, four independent local HTTP sessions and a SQLite restart before each attack.

### A harvest watch for three colonies

Try three desktop profiles on Folsom Lake sites 17, 18 and 19. Lead one worker from each nest to its near seed, let it return, then teach that route. At Boulder (18), offer both neighbors access. Once they accept, invite them to a **Harvest watch**. The offer lasts 180 seconds and both pacts must still be active when the last member signs. A recalled trail must resume first. Unsigned offers never spend food or guards.

Each member authorizes up to three teams over the next 24 world hours. When safe, a taught worker commits one unit of a delivered crop and two local guards, leaving at least five at home. The worker can run this errand with a full pantry. Packed fruit, planted seeds, an active reserve shift that holds the entrance and an incoming enemy can all delay the contribution. Losing the trail race can delay the whole watch. The two outer teams travel to the center. Six assembled guards respond automatically to a siege with seven or fewer defenders, taking the normal travel time. Overcrowded guards disperse. A partner whose guards actually join can earn Shared shelter. Rearming takes at least five minutes and three fresh deliveries. Rivals can bait this response with an early attack.

The watch survives the five-minute pacts. It prohibits attacks among members without extending trading or scouting rights. Leaving, losing any stop or reaching the deadline disperses all committed teams, including those en route. The center can instead seize all six assembled guards if it has space. This breaks its remaining access pacts with the wings. One signed watch uses the entire day's eligibility even after a loss. No automatic renewal. Check Lineage charters for active watches and the last eight outcomes at centers in this region. A colony's most recent seizure remains visible after ordinary encounter history turns over.

Run `node --test tests/server-harvest.test.js` with seed 42 to reproduce a defense after a center sortie at 142 seconds.

| Where rivals strike | Share the reserve | Seize for the center |
| --- | --- | --- |
| Two claims reach the east wing, then a third 15 seconds later | Relief reaches it at 165 seconds. Three guards hold. | Lost |
| Two claims reach Boulder together | Lost before help arrives | One guard holds |

The same test fills the 160 original open sites beside 32 AI colonies. Teach the Moss detour at Ridge before leaving a watch at 21–22–23 unattended. Shale takes Ridge in the second wave at 1,901 seconds without it. With the extra route the watch assembles, responds to AI pressure and reassembles without another player order. It expires after one world day. This is one surviving example. Loss of any member's pledged site can end a watch much earlier. After building, run `python3 tests/frontier-harvest.py` for three independent Chromium profiles, two server restarts, a seizure and the public record.

If two members send a claim to the same destination, check the [arriving parties](../research/frontier-watch-arrival.md). Standing down frees your march to attack and disbands the relief teams. While the watch holds, a hostile party withdraws from another member’s newly settled gate. Its cost is still spent. A separate access pact can instead make a claim reinforce the gate.

After losing your last site, compare the [landing sites a neighbor can reach](../research/frontier-aid.md) while your pact lasts. She must decide whether to send help. Spending more on your own landing can leave too little stock to rebuild or return the favor.

### A way back after all the wild sites fill

A recovering player can still found at the last wild site for eight stock. **Recovery offers** also lists colonies willing to relinquish one damaged nest. Inspect a site to see its sponsor and how many neighboring trails open to third parties. A low count today can change tomorrow. The host must be an AI with at least five sites, including an adjacent foothold. It offers one unsown site with yield at most two and at least five minutes before natural recovery. The offer may disappear as borders move. No human holdings are sold.

Founding costs eight stock plus twelve paid to the host, subject to its pantry limit. The old garrison disperses. You get five guards, the usual two emergency teams and a five-minute mutual truce. Once signed, both parties have spent their one transfer for the next 24 world hours. The truce grants neither scouting rights nor trade access.

Switch on scattering and bring home a side seed before five minutes elapse. A real worker must scatter the seed here. The site's ordinary regrowth applies. The truce now lasts 24 hours from founding. An adjacent sponsor can send up to three five-guard relief parties to a besieged site. Each costs the sponsor five guards and five stock. It must have ten guards at a safe departure and seventeen stock. Other rivals can attack throughout. Loss ends the truce and the sponsor cannot recover the site for you. Skip the seed and the sponsor will try ordinary claims to retake the site for 15 minutes after the deadline. Both sides may attack once the truce ends.

Reproduce the choice with `node --test tests/server-rebuild.test.js` and, after building, `python3 tests/frontier-rebuild.py`. Two profiles begin at West hedge and Bluff on seed 42. An hour later the same displaced player has several options.

| Return from the same loss | Result |
| --- | --- |
| Choose the last wild site | Held at one hour, lost by four hours |
| Pay Rain for Vancouver Pool and feed the seed to the nest | Retaken by Rain within ten minutes |
| Pay Rain and scatter the same seed | Held at four hours |
| Pay for exposed Alder and scatter | Lost to Silt within an hour |

**Two weeks of daily visits.** Run `node tests/frontier-weeks.js 42 8 14 ordinary`, then replace `ordinary` with `passive` and `plant`. Eight clients share a local SQLite world with 32 AI. Each new day begins with a server restart. The count is occupied player footholds at daily check-in across 112 observations, including the first night before any return. Ordinary founding retained 25. Taking the first eligible sponsorship without planting retained zero. Trying one seed trip after accepting retained 18. The automated strategies fall back to ordinary founding if no offer is available. These are divergent histories from one seed. A sponsored landing gives a choice of geography and a short-term purpose. It does not reliably improve overnight survival. The AI-only offers model a territorial bargain, not ant behavior in the wild.

### Reusing map data between polls

The loopback server shares one in-memory index across reads of the current world. It groups sites by owner and region, counts occupied territory and indexes deals by participant. A player’s sight, visible routes, pantry projection, logs and roster are assembled separately for each request. Policy toggles can reuse the same layout. The next time step, registration or other accepted command rebuilds it. Discarding a failed transaction or detecting an external SQLite restore also drops the index. It never enters the save or backup. This changes no admission limits.

In one run of `node tests/load-frontier.js 256` on Node 24, synthetic clients joined, qualified and founded through the ordinary HTTP API. Driver and server shared one CPU on a busy host. Six simultaneous waves of scoped reads (1,536 requests) improved from 136 to 317 responses/s, with p95 from 2,052 to 785 ms. Policy write p95 fell from 2,319 to 1,009 ms. Mixed p95 still missed the normal two-second cadence at 3,046 ms, previously 3,586 ms. Restart after two simulated hours took 3.09 s versus 2.87 s. Peak server RSS was 174 versus 197 MiB. CPU scheduling varied during the test, so these wall times are observations, not service targets.

For a paired comparison, keep a trusted local copy of the previous server directory and run `node tests/load-crowd.js --views /path/to/previous/server 256 512 1024`. The command imports that directory's region module. It compares each serialized profile view byte for byte, then alternates three timed passes per implementation in one process. Timings include JSON serialization and one new index per pass, without HTTP or SQLite. The fixture directs four fifths of clients to Fair Oaks and the rest home. The larger fixtures are synthetic recovery saves, beyond the 256-profile cap.

| Profiles | Sites | Median CPU ms for one poll each, previous | Indexed |
| --- | --- | --- | --- |
| 256 | 312 | 154 | 94 |
| 512 | 564 | 200 | 69 |
| 1,024 | 1,059 | 496 | 202 |

The separate HTTP fixture `node tests/load-crowd.js 256 512 1024` runs bursts of up to 64 at a time. With the driver and server sharing one core, total CPU ms for a read sweep fell from 885 to 814, 976 to 712 and 1,788 to 902 respectively. The largest mixed sweep fell from 1,357 to 1,065 CPU ms. All three saved-world digests matched after backup and two hours of replay. At 1,024 profiles even the faster HTTP read sweep took 2.26 seconds of wall time, longer than a poll interval. These fixtures do not establish support for 1,024 simultaneous players. Use `node --test tests/server-index.test.js` for same-tick privacy, expired access, switching regions and restoring a world.

### Mixed reads, orders and rejected moves

The order planner checks eligibility against the world left by earlier actions in the same transaction. This includes sanctuary actions, occupation races, departure ownership, diplomacy and trip costs. A failed read-only check can return 409 without replaying the rest of the batch. It consumes no key or resources. Success and rejection replies wait for the durable commit. An entirely rejected batch advances no saved time. Exceptions once an action starts still trigger rollback, including errors inside worker commands and nested orders. New checks belong in the planning step only when they cannot mutate the world.

Run `node --test tests/server-batch.test.js tests/load-replay.test.js tests/load-retention.test.js` to check competing founders, partial failures, receipt replay, clock correction, external restores and SQLite write failure. For timing, run `node tests/load-frontier.js 256 --mixed` on Node 24. This admits all 256 profiles through the normal local API, qualifies and settles them, then runs four synchronized waves at 15-second intervals of simulated time. One in eight requests has a valid key but asks to nurse an already-qualified sanctuary. Other requests read the region or change policy. The script backs up the world, restarts two simulated hours later, retries rejected orders and brings everyone back.

| Pair | Server CPU ms for 1,024 requests, prior → updated | p95 ms, prior → updated | Responses/s, prior → updated |
| --- | --- | --- | --- |
| Prior build first | 1,776 → 398 | 1,983 → 623 | 171 → 605 |
| Updated build first | 1,624 → 423 | 2,380 → 1,163 | 136 → 300 |

Both builds used the same regional index, fixture and one shared CPU for the server and driver. Each run retained 2,095 receipts. Timing depends on contention. These measurements cover active play at the current admission limit. A burst of failures deep inside worker or diplomacy actions can still require repeated rollback and replay.
