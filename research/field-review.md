# Can I follow the consequence of one trip?

Independent review of the [pitch](../ants-of-earth.md), [Fable’s critique](https://github.com/samcorcos/ants-of-earth/issues/1) and the solo game through `c74092c`. These are scripted Chromium sessions, command-driven simulations and code inspection. They cannot establish that people feel attached to a nest or want another attempt.

**Spend the next cycle on one contested route.** A worker should find it, another should profit from it, Red should learn about it and a player should see a reason to change plans. Preserve the evidence at every scale. The campaign already rewards a good decision about where to send scarce workers. The opening and the regional opponent have weaker connections to each other.

## What survived real-time play

- **The first trip works.** In the baseline build `7d0729fd` with `python tests/playthrough.py --speed 1`, the two loads reached home by 37.5 seconds. A sister emerged at 180 and a beetle required a pair at 239. The player can see why another ant matters.
- **The job after delegation is less clear.** From 556 to 940 seconds this script gave no further orders. The workforce grew from five to nine, deliveries from 24 to 43. Red was spotted at 649.4 and its home recorded at 649.8. That particular discovery gave little time to choose between tracking a carrier and abandoning the line. Over 1,818.8 wall seconds the colony survived with ten workers, 38 sugar, 119 deliveries, eight feedings and zero losses. Test what an uncoached player predicts at the first encounter before adding more explanation.
- **Reinforcing a daughter can change the whole campaign.** Two 1× browser runs on `35d9c1fe` began at the same earned Willow Creek save. Both sent a field party against the first theft. One kept six workers at Pantry Lane and had three and no sugar at the creek at age 220 seconds. The other sent two more workers and shared surplus. At the same age it had four at Pantry and five with eleven sugar at the creek. Its second raid targeted Rose Garden instead. Mojave was settled at creek age 362 versus 675 seconds. The slower script polled launch readiness at intervals and timed out on a final return visit after the fourth defense. The settlement times are observations, not minimums.
- **The best relief order depends on the donor.** Run `node tests/review-creek.js --relief`. With 31 sugar available, sharing surplus kept Creek stocked throughout. Packing jam left it empty for 19 seconds. With the reserve target reduced, three guard posts bought and two other convoys sent, Pantry had seven sugar. Automatic aid then left Creek empty for 61 seconds. Pledging jam cut that to 28 seconds, reached Mojave 57 seconds earlier and left three fewer sugar and one fewer worker at Pantry. Show both the surplus trigger and what the next returning load would contribute when picking a route.

## Four changes in order

### 1. Give Red a real cost for leaving home

Local rival ants gather supplies. A Red regional settlement in [campaign.js](../src/campaign.js) receives stores and defense with no resident workforce. In a seed 42 established campaign, launch founder zero to Pantry Lane immediately, then leave it running for 1,200 simulated seconds. Red settled Rose Garden at +131 and spent five stores on a queen at +267. Rose then sent raids at +453, +639, +825, +1,011 and +1,197. Neither stores nor defense fell at any departure. The first raid failed, the next three took eight sugar each. Current target selection directly compares neighboring stocks.

Try one Red settlement with a small autonomous workforce. Give its scouts a last sighting of a **loaded trail**, with location and age. Deploy a finite team and reserve its beds as for the player's field party. Returning survivors can bring supplies or information. Let evidence go stale when the player moves a trail. Compare the same settlement with an exposed rich crossing and a quiet detour. A skilled player should be able to follow a scout, predict a raid, and exploit the temporary weakness at its origin. Count lost local deliveries while away. Hiding the camera or loading a save mid-flight should leave both nests’ outcomes unchanged.

### 2. Keep the ground stable when comparing choices

[Launch](../src/campaign.js) uses the current tick in the seed for both the new yard and inheritance. From the established seed 42 save, a one-tick delay before the same first flight changed Pantry Lane's seed from 80817 to 80818 and recognition from 90 to 100. Even the fourth patch shifted. This confounds timing experiments after the flight.

Give each site durable terrain keyed to the region and place. Let seasons change food independently. Draw heritable variation per prospective founder, preserving it until she leaves or is replaced. Keep the actual nest and its new occupants distinct from the place. Compare a launch now, one tick later and after winter. A landmark should persist across all three. The same founder should retain her traits. Winter should change conditions the player could foresee. Reclaim a lost site and replay the old trail over its original ground.

### 3. Preserve the cause of a shortage through worker turnover

[Route memories](../src/tracememory.js) retain a few actual journeys. [Pledges](../src/pledge.js) retain the last packer. [Migration](../src/migration.js) copies careers to locally numbered workers. The campaign log stores 80 messages. A rendered sentence or a local worker number alone cannot reliably connect all those events after a move or refounding.

Start with one export. Link a remembered load to the individual, site occupancy, trail, packing event and recipient. Preserve the explanation of the last missed shipment and first recovery even after ordinary log entries expire. Have a carrier move to a daughter, let her trail run dry, save and reopen. Can a player find who last packed the shipment, why it stopped, then inhabit a living replacement to demonstrate a detour? Measure time and clicks to diagnose. Record bytes added per site and avoid retaining every step.

### 4. Connect a real landmark before expanding coverage

The [site picker](place-selection.md) uses documented public river points. [place.js](../src/place.js) selects a mode and seed. [terrain.js](../src/terrain.js) begins from a common obstacle list. Pick one public bend and use its geometry to determine a crossing, shade boundary or bank that visibly affects pathfinding. Show the same bend in the atlas, on the approach and in a worker’s remembered route. Label inferred ground detail. Ask someone unfamiliar with the seed to point at a likely bottleneck from above, then check their prediction from ground level.

The [local frontier](../server/README.md) has its own six-turn sanctuary and economy. Keep its privacy boundary. Before scaling servers, try carrying one earned **choice** into a public region, such as selecting the founding strategy learned at home, while the server independently verifies eligibility and assigns public resources. Send no private seed, location, trail or save. Test two people who picked the same private starting place, a lost public settlement and a fresh attempt with both homes intact.

## Next playtest

Save just before the second worker's first independent return. Compare scouting, hauling and leaving her on general duties while the player digs. Change only one visible condition, such as remaining fruit. Record the next shortage, time to another usable patch, missed feedings and first independent return. At five minutes ask what the new worker made possible. At first contact ask where Red lives and how the player knows. At thirty minutes ask which route they would change on a second attempt. Preserve the unprompted answers separately from the scripted measurements.

## Follow-up experiments

The measurements above describe the earlier builds. Two later changes let a player intervene in the gap between first contact and a raid.

**A rival now spends real labor.** In the later seed 42 Pantry opening, Rose Garden sent a party against Oak at +639 seconds. Six workers became three at home and nine sugar became five. The expedition failed and all three travelers were lost. At +825, Rose targeted Pantry instead. With one worker left at Rose, a player could decide whether to exploit that absence. `python tests/review-alerts.py --earned` replays the regional attack. The default version controls two observed crossings to make a local raid coincide with a flood and a worker arrival.

**A sighting can lead to the food instead of the nest.** When a loaded rival passes within view, one nearby automatic worker can give up her current trip, trace the scent in reverse and attempt a single pickup. The ring stays at the sighting. Only a sister close to a stretch of trail can follow it. Red can scatter her. A successful deposit teaches the ordinary route.

This is a game model. The visible load, a worker-laid trail and food odor are different cues. The 65-second lifetime, precise backtracking and ability to read a rival's trail are design assumptions. See the [pavement ant research](pavement.md) for evidence on recruitment and its limits. Avoid a species-specific claim about following rival trails without a relevant observation.

Run `node tests/contact.js` to compare pass, immediate tracking and delayed tracking. In the December 15 experiment, Crossing seed 77 gained two deliveries and two sugar over passing during the next 90 seconds. Oak 1234 lost one delivery and two sugar despite a successful pickup. On Crossing 69, tracking immediately taught a peach route. Waiting 16 seconds led to retreat. The worker resumed her ordinary job afterward. `python tests/contact.py` checks the actual decision in desktop and touch layouts, including saving during the trip. In the next uncoached test, watch whether the player notices which job will stop and whether the new route stays worth using once Red responds.
