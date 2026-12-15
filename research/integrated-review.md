# A trip to the Atlas cost me my first order

**Review of e828152, 15 December 2026.** This is a scripted desktop review of the [original pitch](../ants-of-earth.md), [current brief](../MMO_GOAL.md) and [issue 13](https://github.com/samcorcos/ants-of-earth/issues/13). I used headless Chromium, a mouse and keyboard through Playwright, clean profiles and synthetic saves. I read state for measurement. No people participated. I also worked on a separate opening hint change after this snapshot, so another reviewer should challenge the integrated result.

**Priority.** I would stop managing multiple colonies if I had to babysit a fresh order until pickup. I can visit a different nest, immediately return without advancing the clock and find my worker on a different plan when I resume. The game accepted my order. There was no threat, new information, cancellation or elapsed time. This is exactly where working as an ant should buy freedom to lead elsewhere.

## How to break the handoff

The historical artifact was the HTML extracted from `play/Ants-of-Earth.zip` at e828152. It matched the independently rebuilt baseline HTML byte for byte. The HTML SHA-256 was `69e0dc483d8b52816e32b7c40ca90b6dccd4085ab2812e6272c024269ed27051`. Subsequent releases target desktop web. Run `npm run build` and `python3 tests/away-scent.py` to challenge the source build. The test serves the built HTML to Chromium using a local route. Offline caching and multiplayer require separate trials.

1. In a 1440×900 desktop profile, start from [two-nests.json](../tests/fixtures/saves/two-nests.json), an earned seed 42 pavement ant campaign 42 seconds into expansion. Oak has already spent food on relief. Six sugar are in transit to Pantry Lane.
2. Press B, choose Pantry Lane, visit and press E. Resume until Worker 01 surfaces. Pause. Click the northwest **Savory scent** label at (368, 210). The worker accepts the unknown target at (740, 920). Save here from Esc. Keep this save before the first pickup.
3. Open identical copies. Stay in one. In another visit Oak Hollow, then Pantry Lane, still paused. In a third stay at Oak. Resume at 4× in each. Compare Pantry Lane, including the worker's load, the patch and the pantry. A shipment or a food item in transit must never count as her delivery.

I ran the comparison below with Chromium 156 and Playwright 1.62. Each branch reloaded the same input at Pantry Lane tick 362, about 12 seconds into the daughter's life. It began with 5 sugar, 1 protein, six portions of moth and no local deliveries. All three branches started with Worker 01 walking to the marker.

| View after the click | Near 21 s | Near 40 s | Near 60 s |
| --- | --- | --- | --- |
| Stay in Pantry Lane | Carrying protein home | 1 delivery, 5 moth left, 2 protein | Idle with the food stored |
| Visit Oak and return while paused | Returning empty to feed | 0 deliveries, 6 moth left, 0 protein | Carrying protein inside, still 0 deliveries |
| Visit and stay at Oak | Returning empty to feed | 0 deliveries, 6 moth left, 0 protein | Carrying protein inside, still 0 deliveries |

All three pantries reached 11 sugar around 40 seconds. The shipment explains the entire apparent recovery. In both visit branches the same worker used the original protein to feed first and eventually sought the moth again. Feeding first might be worthwhile. I want to make that choice deliberately. A second pair of runs without a reload showed the same divergence at 40 seconds.

At 4× the three runs from resume to 60 simulated seconds on the local clock took 14.5, 13.2 and 16.5 wall seconds respectively, excluding the paused tours and setup. The test uses 1× for the walk out of the nest before saving. I used 4× for that walk in the three recorded branches.

**Cause at e828152.** In `src/game.js`, `selectFood` issues a move and remembers the pending pickup in client state. The active game converts that move to a food order after discovery. `inhabit` clears the pending pickup, and `visit` in `src/campaign.js` puts the departing player on Auto. The older `tests/delegation-diff.js` compares already autonomous workers and has no pending client order. It cannot detect this case.

**Smallest repair.** Let the selected worker own the accepted scent until discovery and through the first delivery. Return her to the colony's priorities afterward if the player left. Honor cancellation, forced flight, depletion and a later explicit command. Retest the same save while away and after returning, then try a second worker targeting that patch and a failed pickup. Check how long the brood waits. A second confirmation dialog would add work to every visit and still leave the original order fragile.

## The opening through ordinary controls

Starting fresh in Oak Hollow on seed 42, I tried protein before sugar at 1366×768. At normal speed I clicked the southern savory scent at (788, 629), hit the two-worker limit, pressed C to backtrack, then clicked the northwest label at (372, 171) and queued feeding with N while carrying the moth. The wait for help was visible after 5.8 wall seconds, the worker returned to the entrance at 12.3, and the second trail put protein in her jaws at 19.1. The first larva was fed by 42.9 seconds with all four starting sugar still stored. I pressed K to dig. The first chamber opened by 77.7 wall seconds (tick 2267). Esc → Save here and a reload restored the chamber, one delivery, one feeding and two sugar at tick 2326, paused at 83.1 wall seconds. These readings include screenshot time.

**A second misleading signal.** The chamber advertised one sugar. The pantry went from four at the start of digging (tick 1367) to two at completion. Normal upkeep consumed one sugar at 75 seconds and digging charged one about half a second later. The chamber receipt showed the new space without accounting for those two expenses. In a separate seed 42 simulation I sent Worker 01 to the beetle, back to the entrance, then to the moth, ordered feeding while laden and issued Dig at second 43 or 53. Both runs charged upkeep at tick 2251. The chamber cost landed at tick 2274 or 2574 respectively. I would explain coincident expenses in the pantry before adding another warning. The 30-second dig is a useful window for choosing a sister's first trip if the Brood shortcut stays available.

## Breaking the first repair

The [v5 save with the accepted order](../tests/fixtures/saves/scent-v5.json.gz) preserves the exact input to the three-branch comparison. The [browser regression](../tests/away-scent.py) failed on the historical HTML after the instant visit. The first private repair, HTML SHA-256 `61f18fe19a37a09981c3c66e6ab06606e64fdd8b6ca33170f7d7ca3c1e77e771`, stored the scent on its worker. All three runs now showed one delivery at about 31 seconds, two protein and five moth portions left. Staying let me direct my worker again. The other two branches returned her to colony work.

Three further attempts exposed what happens **after** a successful trip. These were simulation probes against the intermediate fix. Reproduce the corrected cases with `node --test tests/away-scent.test.js tests/chamber-order.test.js`.

| Attempt from the v5 input | Weakness in the first fix | Observed after the follow-up repair |
| --- | --- | --- |
| Queue Feed or Dig when carrying at 17.4 s, then visit Oak. | After the queued job the only worker sat idle through 110 s. | By 110 s Auto had made three deliveries with Feed and two with Dig. |
| After delivery start feeding, queue Dig at 34.8 s, then visit Oak. | Leaving skipped excavation. Staying gave a chamber by 80 s. | Leaving also gave a chamber and two deliveries by 110 s. |
| Add one sister for this stress case and force the carrier to die of age at 14 s while away. | Her successor lost Auto and stayed idle. | Her replacement remained on Auto and made three deliveries by 110 s. This artificial lifespan only tests control transfer. |

### Offline web replay

I served a private build of `dist/web` on loopback with service worker version `7e077fc4e739f395010f`. In Chromium at 1440×900 I loaded the v5 scent fixture, waited for offline readiness, switched to 4× and resumed. I pressed N while carrying protein (18.7 s), paused while feeding (35.1 s), pressed K, visited Oak and saved. I disabled network access in the browser context, closed the tab and reopened the site. The service worker supplied the response. The game still showed Oak, and Pantry Lane was still feeding with a dig queued. I resumed at 4× and left the camera at Oak. At 110.27 s in Pantry Lane, Worker 01 was foraging on Auto with two deliveries, a fed larva, one completed chamber and no losses. There were no page errors. This resolved my specific handoff objection on that build. I have yet to see the same chain survive a contested pickup, a lost convoy and succession together.

## What would change my verdict

These are challenges for the integrated game. The opening and scent trials above are my browser observations. The other evidence comes from repository records and code. Each experiment needs an earned preceding save in addition to any isolated shortcut.

| Promise | Evidence or strongest objection | Next attempt to disprove it |
| --- | --- | --- |
| Grass, handoff and first rival | [Field review](field-review.md) documents deliveries and a second worker. Repeated labor can still mask the lack of a reason to leave. | Teach a bend, identify the sister retracing it and follow Red instead. Lose the scout. Have a successor find the route without a new order. Compare with keeping both workers hauling. |
| Backyard, collective behavior and contested expansion | [Campaign run](../tests/campaign.py) checks founding costs, a convoy, rain and a manual recovery. It cannot show that I could predict Red's choice. | From the same alert, withhold the queen, launch, or defend the bend. Vary only rival traffic. Record who saw the threat, recruited help and changed the outcome. Repeat with the second gate shut and one fewer nurse. |
| Garden and house | The kitchen goal asked me for three jam loads while my worker accepted the moth. The incoming sugar obscured the cost of the lost order. | Compare a crowded trail, split routes and restraint before cleaning. Change only brood demand. At Rose remove the ladybird threat and replay peach versus defense. Require a visible warning and a reversal in survival, spare labor or access to new land. |
| Neighborhood and recovery | The paused visit changed the first job on the baseline. Remote and active colonies sharing a clock is insufficient. | Trace a washed-out pledge to the marker on the ground. Intervene, then switch fronts. Lose the sender, restore a backup, resettle and compare the dependent nest with a run left alone. Test total extinction and archived continuation separately. |
| Inheritance, species and science | [Mission review](mission-review.md) found eight common qualifying goals out of nine in earlier victories. [Crosses](cross-review.md) can change offspring outcomes. [Biology review](biology-review.md) is an AI source review. | Play opposite endings for each economy. Remove the species-specific choice and check if the same plan wins. Compare connected and isolated daughters, then swap climates. Show which eggs inherited each trait, what changed by chance and which branch survived. A recognition failure alone cannot establish speciation. Seek expert review of timing, caste, diet and founding claims. |
| Regions, place and memory | [Earth](earth.md) derives exposure from coarse Landsat measurements. A single tree or fence cannot be identified from that source. `src/tracememory.js` samples paths and evicts older journeys. | At Fair Oaks 1335 predict the route from above, time it in sun and cloud, and repeat at 1480. After succession and victory locate that original bend from the globe and explain a descendant's dependence on it. Audit map and asset rights separately. |
| Presentation and accessibility | The text distinguished the savory scent. I still needed the state trace to explain why my worker changed jobs. | Repeat the dispute in 3D and tactical views with audio off and colors masked. Can movement and labels distinguish a command, interruption, retreat and actual delivery? Check keyboard recovery, overlay obstruction, lighting, foot contact, spatial sound and slow-frame response during a crowded haul. |
| Shared world, authority and fairness | The [server guide](../server/README.md) documents a separate qualification, private sanctuary, local clock and simulated losses. Some worker patches are schematic. | Take two independent profiles from qualification through a conflict. Compare delegated relief against a personally taught detour, then disconnect, restart and restore. Verify movement, scarcity, access, betrayal, recovery, private home isolation and continued public history. Repeat with AI in each role. |
| Persistence and scale | The recorded 1,024-profile read sweep already exceeded one poll interval. Historical absence tests left 217 of 256 players landless after 72 simulated hours. | Increase active sessions and AI under hotspot contention. Identify the first missed deadline, report latency percentiles, time debt, memory, disk growth and recovery, then compare nearby and distant simulation outcomes. These local records do not establish public capacity or sustainable alliances. |

## Evidence still missing

The [historical horizon table](../docs/history.md#evidence-by-time-horizon) separates shorter trials from simulations. In five minutes can someone explain why they need help? At thirty, do they leave a productive trail voluntarily and return to protect it? After two hours, can two players explain opposite plans from the same opening? At ten, can they trace an unattended loss through the empire? After fifty, which inherited change altered a habitat? At two hundred, what consequence surprised them? At a thousand, which other inhabitants changed their plans enough to return? These remain open human questions. Record elapsed play, interruptions, acceleration, absence, actual return opportunities and dropouts separately when authorized.

The opening and daughter save are different starts. This review does not demonstrate a continuous campaign, competitive balance, longitudinal motivation, independent biological validation or public operations. No human data, deployment or spending was involved. Repeat the strongest objection after each integration and keep the original failure visible.
