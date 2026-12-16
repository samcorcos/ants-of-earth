# Ants of Earth

*Start in your backyard. Conquer the world.*

## Play the campaign

Play in a desktop browser with a mouse and keyboard. From the project directory, with Node.js 24 or later, run

```sh
npm ci
npm start
```

Open the local address printed in the terminal. Use the same browser profile and address to keep your autosave. Press **Space** to continue a restored colony.

[Controls](START-HERE.txt) · [First food run](play/first-trip.mp4) · [Atlas to worker tour](play/atlas-tour.mp4) · [Cross the Pacific](play/atlas-pacific.mp4) · [Build status](STATUS.md) · [Playtest results](PLAYTESTS.md#journal)

**Talk as you play.** Click the microphone in the header or press **Alt+V**. Choose **Record voice and game** and allow microphone access. Point at what you mean while talking. The red **Recording mic** timer stays on screen until you click **Stop**, press **Alt+V** again or switch tabs. Uncheck **Include the game view** for voice alone. Review, download or delete clips from the same button. Attach the downloaded file in chat if you want to share it.

Recordings stay in browser storage, separate from your saves. No camera, desktop capture, speech service or automatic uploads. Use HTTPS or localhost in a browser with MediaRecorder support. If blocked, check the microphone permission for the site and your system. The video samples the game canvas, menus and pointer. Some browsers may show only a short caption over the canvas. Download before leaving if storage is unavailable. [Recording notes](docs/playtest.md#voice-feedback) cover limitations.

**Offline solo play.** Run `npm run build`, then `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist/web`. Visit the [local site](http://127.0.0.1:4173/) online once to cache the game in a supported browser. The site also works under an HTTPS subpath. Serve only `dist/web`. Clearing site data removes local saves. The shared frontier needs the Node server above.

**Teach a trail.** Walk around the rock with WASD and press E beside the peach. Bring one load home and choose **Teach route**. For hands-off harvesting, click the gold scent once. After the first delivery, choose **Teach route**. If you finish a second delivery while a savory scent is still fresh, **Teach & turn NW** hands off the fruit run and sends you toward protein. A sugar load in your jaws still goes home first. Worker 02 can take over the run when she emerges. If you take the last piece first, she’ll find other work.

**Build on the way back.** In the opening at Oak Hollow, choose **Dig after trip** or press **K** during Repeat. She tries the pickup, unloads, digs for one sugar and goes back to work. Press K again before she starts digging to skip the chamber. While her jaws are empty, **Return empty** trades the food run for an immediate walk back to dig. With a manual trip or Shift-click, she waits for you after digging.

**Put the next meal to work.** Click the coral scent northwest of home. A worker already carrying sugar will finish that delivery before turning. With a moth load on the way, press **N** to feed a larva, then **K** to dig the first chamber on the way back. Repeat continues. Each queued stop can be skipped with the same key before it starts. Watch the two clocks. Worker 02 was already a pupa. Feeding the larva starts Worker 03’s development.

**Swap runs.** Once 02 has the Peach job and 01 is feeding and digging, choose **Swap runs** to leave the moth for 02. More sugar now can mean a longer wait for the next meal. If 01 walked a long detour, **Compare trails** shows the walk and a possible shortcut. You can restore your walk in **Brood** before 02 emerges.

**Scout or finish the moth.** With Worker 02 set to repeat the fruit run, feed a larva and dig the first chamber. The goal offers Worker 01 a two-minute scouting shift. She leaves the moth and stops feeding. If she finds food close by, **Repeat here** puts her on that new route. Leave the goal alone to finish the moth instead.

**Call for a lift.** Wait at a beetle and press C. If your sister is bringing food home and nobody else can help, she can finish unloading and come straight back to you. Press C again before she unloads to cancel. Press T while waiting under manual control to let the colony choose your next job after delivery.

**Start small.** Worker 02 opens the worker list. Dig a chamber to reveal Orders. Six workers open the Atlas. A daughter’s first chamber reveals more sites and supply routes. To see the full solo menu early, press Esc → **Show everything**. The shared frontier still requires a home summer victory.

**Give a worker time to finish.** Click a scent at a daughter nest and visit another nest before she reaches it. She will keep making safe solo trips until the patch runs out. Shift-click to make just one trip. In Fair Oaks Park, watch a sister follow the shaded rim to the peach. Lifting Repeat in cloud cover can save a trip across the clearing. In a harvester nest, inspect the hours each sister can gather seeds before choosing who to send.

**Play a short story.** Open the menu and choose **Turning points** in a modern browser. Try **A queen on foot**, choose a party and intercept her escort, then press Play. Open the menu again to rewind or return to your own colony. The five stories run from saved games on this device. They cannot affect your real colony or connect to multiplayer. Closing the tab ends the story.

**Try a different route.** Menu → Restart → Fair Oaks & Lake Natoma → Fair Oaks Park. Click the peach and compare the green rim with the direct crossing as clouds pass. In the Atlas, select a nest and choose **Delegate care**. Your workers keep managing the nest during visits. Choose **Stop delegated care** to take over. After surviving summer at home with the Node server running, choose **Shared frontier** in the Atlas. You can review the plan before connecting. Your safe campaign pauses while the shared world keeps running.

**Pick a neighborhood.** In the same menu, choose **Choose on satellite map**. Select a gold dot or use the arrows. The first selection, Fair Oaks 1335, has a green northern edge. Click the peach and see how much a detour saves. The [June 2021 satellite layer](research/earth.md#a-yard-in-fair-oaks) informs simulated shade. The colonies are imagined and your location stays private.

**Try a field experiment.** Open Esc → Turning points → Three scouts and a queen for a 90-second move. Or try A pantry full of jam, leave the workers on their current orders, then rewind and enable Full crops. Compare the feeding time with the sugar left. These stories keep your main save intact.

**In your own colony.** With five pavement ants under the oak and no east shaft, open Orders → Move nest. Compare the remaining loads with the new travel times. A short path can run dry. Try giving a worker Scout duty after settling. See the [escort](research/field3d-escort.jpg) and [biology review](research/biology-review.md) for other predictions to test.

**Spot the species.** Press M outdoors and choose 3D. Click the ground to walk or a patch to repeat. Shift-click for one trip. Right-click with a load to bend the return trip. Scroll to zoom. Compare the [five workers](research/worker-comparison.jpg) and the [anatomy review](research/biology-anatomy.md). Check the nursery after starting a wood ant bud at Rose Garden. Can you get a first local egg without neglecting the aphids?

**Returning players** can keep an existing colony or choose Esc → Restart → Begin with an established colony. Esc → Lineage archives keeps recent runs when browser storage allows. Press **B** to launch a queen, visit daughter nests and defend routes. Try Esc → Lineage to change the future of a branch. Esc → Missions tracks victory.

**Play together locally** using the Node server. Open the printed address in two browser profiles. In each profile, survive the summer challenge in your home colony at that address to unlock Esc → Shared frontier and the Atlas flight. This experiment plays at site level. Choose a landing, trade supplies and defend nests. You can delegate the six private nursery turns and charter choice or play them yourself. The server checks each move. Your solo save stays in your browser.

Try **World → Vancouver Island**. Settle at Ridge or Verge and forage as a worker. Follow the ripening salmonberry as the flood shifts the fastest approach. A ripe berry can feed your colony or sail to an ally with only seconds of freshness to spare. The [server guide](server/README.md) covers persistent saves, PvE qualification, alliances, raids, backups and capacity.

![A worker carrying sugar in the outdoor 3D macro view](play/worker.jpg)

**What happens after the first summer?** Lead a field party, race Red to the garden or risk a busy pantry. A fast new colony needs food, workers and protection. Sending three sisters there may leave too few at home to raid. Set up relief routes that can run while you are away. A lost relay can strand cargo.

**Follow a queen.** In Atlas, select Rose Garden and pick **Follow queen** beside a founding family. Mark a patch from above. After the time skip, you control the first worker. Try bringing honeydew home, finding protein and feeding a larva before you dig. Space and food can increase the next batch from one egg to three. **Delegate founding** leaves the job to the colony. Both choices spend the same resources and can lose the race.

**Delay Red.** Watch the rival entrance for a protein cache. Take an empty worker to the marker before departure. Red needs six workers, sugar and protein just as you do. A successful raid costs time on your own trails and can give you time to launch first.

**Leave a nest running.** From six workers, Auto budgets about four and a half minutes of normal upkeep. Spare generalists scout for replacement fruit or briefly protect loaded sisters. In Atlas → Standing orders you can fix the target at 32 or 12 sugar and return to Auto. New daughters can open one chamber when the nursery fills. Choose **Leave the first chamber to me** to handle it yourself. Dig the founding nest by hand.

![The California campaign with seven living nests](play/campaign.jpg)

Select a site and choose **Trail memories** to follow a saved journey, including losses. You can see a trip made before the latest generation inherited the nest. Open **Missions** after nine objectives to choose between two endings for your species. You can try again after failure and keep playing after victory.

**Choose a colony practice.** After the second worker emerges, open Esc → Missions. Learn one of two practices for your species by doing the work in your nests. Training takes the place of chapter eight. You can switch until you finish, then all your nests share the result. Both endings remain available.

| Species | One way to play | Another way to play |
| --- | --- | --- |
| [Pavement ant](research/trail-path.md) | Put one worker on Repeat to speed up a convoy | Split a crew across two trails for faster returns |
| [Red wood ant](research/wood-path.md) | Defend a stem against two ladybirds | Help a migrant guard cover several returning carriers |
| [Red harvester](research/seed-path.md) | Staff the damp shelf to prepare meals sooner | Move a veteran carrier to another nest to gather extra grain |
| [Leafcutter](research/fungus-path.md) | Weed a deep bed with two nurses | Carry a living culture to the next garden |

**How many larvae are hungry?** In Oak Hollow, find a beetle and leave two free workers on Auto. In Orders, open **Carry a beetle together**. Cut two portions for faster meals or pull three home together. A wide load takes a slower path. If a worker lets go, send a pair for the dropped piece within 45 seconds.

**Choose a search tendency.** Before a flight, compare the offered scouting pattern with a size investment. Spending two protein on scouting keeps the ordinary size odds. Daughters can inherit a tendency to search differently. They still have to learn the local food locations. Orders can override it.

**Watch a family change.** Compare new queens in Esc → Lineage. A queen who suits the local climate may also raise large daughters that eat more but haul beetles alone. Inspect older workers after succession. If a neighboring nest has space, select it in Atlas and open **Choose which sister to send**. A migrant keeps her history under a new local number.

**After victory**, master the beach at Monterey Dunes, then open Missions → Two Shores. Follow a fictional accidental introduction across the Pacific. In Hilo, compare an inland detour with a rain-soaked shoreline. In Honolulu the same forecast can favor a different trip. The mainland keeps running. [Map, rainfall and ecological assumptions](research/globe.md)

![Shared frontier with regions and trading routes](play/world.jpg)

You start as the colony's only worker. Follow a scent. When a sister emerges, try leaving the next trip to her. Can you trust the nest to feed itself while you follow a rival home?

| What you want to do | Controls |
| --- | --- |
| Walk or harvest | Click the ground or a scent. WASD steers. E collects nearby food or uses the entrance. |
| Keep one worker on a route | Click a scent or patch. Click it again to finish this trip or press T to take over. Use Shift-click for one trip. In Orders, choose Repeat or Once under Send me. |
| Teach a detour | While carrying fruit, right-click a bend or press Shift + a direction. Once home, open Orders → Teach this detour before the next delivery. Compare travel times and check where Red is now. Only a confirmed trail survives a reload. |
| Watch another worker | Workers → Inspect changes jobs. Follow selects a worker and releases the last one to Auto. I inspects the current worker. T toggles Auto. |
| Find a route | V fits the whole yard. Scroll to zoom in, WASD to pan. V or F restores your zoom and follows your worker. M toggles macro view with 3D outdoors on WebGL 2 devices. |
| Choose food by keyboard | Y lists the food labels currently in the yard view. Tab to Repeat or Once. Enter confirms. Esc keeps the current job. |
| Visit the nest | Tab only changes the view. H sends your worker home. E leaves the nest. N feeds a larva. K digs from either view. A carrier unloads first. |
| Change plans | P rallies a field party. B opens the Atlas. O opens Orders. C calls a helper. Z cancels an order. R retreats. |
| Take your time | Space pauses. X cycles 1×, 2× and 4×, plus 8× after six workers. J opens the journal. Esc opens the guide, sound, save and restart options. |

Start **Beneath the oak**, try scarce fruit in **A lean summer**, or meet competing foragers **At the crossing**. Esc → Restart lets you replay your seed or choose another opening. Starting over replaces the active colony.

![A worker tending a larva while the older pupa develops in the nest cutaway](play/nursery.jpg)

Hover over brood in the nest to see [one worker grow up](research/worker-04.jpg). Only larvae feed. A leafcutter larva needs a fungal serving even when prey is plentiful. The game compresses weeks into minutes and many meals into one. The [biology review](research/biology-review.md) separates the field observations from the game rules and identifies claims that still need expert review.

**Try a different opening.** Choose Esc → Restart → Choose a Fair Oaks site. [Three pins](research/place-selection.md) sit on an actual American River bend. The site names, food and terrain are fictional. A lean start makes every supply count. At Upper Reach, Red can reach the peach before you do.

**Bring help or race ahead.** A wood ant bud takes two experienced sisters from home. A leafcutter queen can take a starter culture from a staffed garden. [Biology notes](research/budding.md) explain the simplifications. Compare living and lost branches in Lineage.

## Development

Use Node.js 24 or newer and npm to build from source. The local server uses the built-in SQLite API, including transaction state for rollback. Tested with Node.js 24, npm, Python 3 and Chromium on Linux x64. The browser build includes all runtime assets. The browser client and the standalone simulation share the same rules.

```sh
npm ci
npm start
```

Open the address on port 5173 printed by the local server. Alternatively, run `npm run build` followed by `python3 play.py`. Use `python3 tests/web.py` after building to check offline saves and the static site.

For browser checks, install Python Playwright with `python3 -m pip install 'playwright>=1.50,<2'` in a virtual environment. If Chromium is missing, run `python3 -m playwright install --with-deps chromium`.

| Check | Command |
| --- | --- |
| Simulation regressions | `npm test` |
| Desktop smoke tests | `npm run test:browser -- --smoke` |
| Simulation and full desktop regression suite | `npm run test:all` |

Browser checks build the game automatically. See [the test guide](tests/README.md) for individual cases, benchmarks, longer playtests and packaging checks. Read [GOAL.md](GOAL.md) and [AGENTS.md](AGENTS.md) before extending the game.

## License

The original work in Ants of Earth is licensed under [PolyForm Noncommercial 1.0.0](LICENSE). Third-party material retains its own terms. The client embeds the [Three.js MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE). See [geography sources](research/earth.md) for the maps and imagery.

## Design brief

The game begins in a [fictional yard](research/place.md) inspired by Fair Oaks. The [field dossier](research/pavement.md) flags which biology still needs verification. The design brief below describes long-term goals and questions from before the first build.

Read the [original design plan](ants-of-earth.md) for the full campaign vision. This companion brief records the decisions we made afterward and the questions we'd like Fable to challenge before implementation.

## The first story we want a player to tell

> I found a fallen peach and carried a piece home. When the second worker headed out, I followed her as far as the cracked flowerpot. She knew the way. I went back to dig.
>
> Later I looked up and saw our carriers using a shortcut through the pavement. A red ant came out of that same crack. I moved the food line back to the scraps under the oak and followed her to see where she lived.

The shortcut and the encounter should be possible consequences of the simulation. Another player might empty the peach before the rival ever finds it. **Make the first 30 minutes worth replaying before expanding the world.**

## What we've decided

### Let the player learn biology by making predictions

We want the kind of incidental learning that makes a *Civilization* player curious about history. An observation should help the player make a better decision on the next trip. Give an interested player a way to look up the science afterward. Keep play uninterrupted.

For example, consider a species that recruits along chemical trails. A worker discovers a short route. Frequent successful return trips can reinforce it, while an unused trail fades. A player who sees that happen might predict that the colony will keep searching a depleted patch for a while. Now there's a reason to watch the junction.

- If the old patch still has fruit and the shortcut looks exposed, let the established line keep working.
- If loaded carriers have stopped coming back and a scout has found fresh food, spend time redirecting the line. That means putting off the nursery excavation.

An optional field note could explain pheromone reinforcement and decay, identify the species, cite the evidence, and describe how we've compressed time. Check the biology before committing to rules. Recruitment, diet, founding, queen number and caste development vary across species. Even the opening needs care. A meal can feed a larva while an older pupa is already close to emergence. Show both stages so the player sees what the meal actually changed.

### Earn the freedom to leave

Workers use local information to explore, recruit, respond to shortages and find their way around congestion. Explicit orders need reliable execution, visible acknowledgment and an explanation when something blocks them. After the job, the worker resumes useful colony work.

A healthy colony should keep feeding itself while the player is elsewhere. Eventually several nests will need to do that at once. The player can spot an opportunity the local workers can't see, commit labor to a risky expansion, or step in when conditions change.

Construction follows the same progression. Dig a tunnel yourself, draw a plan for workers to excavate, then delegate nest layout. Keep the option to return and intervene at every stage.

### Enter a living place

Start with real geography in Fair Oaks, California. Aim for the feel of navigating a 3D map, with colony activity overlaid on the landscape. Zoom down to a recognizable feature that changes a route. A fence with one passable gap is a useful first test. Use appropriately licensed geographic data and generate plausible detail below its resolution. Choosing an exact childhood address is optional.

The terrain can be visible from above. Discover colonies, traffic and threats through exploration. A rival may already have a thriving nest when the player arrives. Give the starting colony a viable foothold and let curiosity determine how soon the player meets trouble.

Predators, rain, seasons and human activity should follow their own patterns. A spider might occupy a profitable route because prey passes there. A player who notices it can take a detour or accept the risk. Start with one readable interaction and see whether it changes anyone's plans.

## Pacing to test

These are playtest hypotheses. Let a curious player get ahead of them.

| Elapsed time | What to watch for |
| --- | --- |
| First 2 minutes | Can someone find a promising food source and choose a route without coaching? |
| Around 5 minutes | Do they recognize the second worker and notice her taking over a familiar job? |
| First 15 minutes or longer | Can they secure the nest, deliver food, inspect brood, dig and find their way home? |
| By roughly 30 minutes | Have they chosen between joining the harvest, scouting and expanding underground? Does a sign of a rival change their plan? |
| Next hour or more | Can staffing, storage, nursery space and route safety sustain interesting colony management decisions? |

Allow solo pause and experiment with acceleration. The eventual shared world should reward thousands of hours of play. Campaign length and the relationship between biological time and real time remain open.

After an uncoached session, ask what the player thought would happen when they left the nest, what surprised them when they came back, and what they'd try differently. Then watch a second attempt.

## What survives a loss

- When a worker dies, take over another living worker. Offer a quick restart if the founding colony fails.
- If a nest falls, continue through a surviving daughter colony. Total lineage extinction ends the solo campaign. Keep a historical record of its rise and losses.
- A private backyard is safe from other players. Winning against AI there earns the option to send a founder into contested territory. A complete solo campaign remains available.
- AI colonies compete in the frontier even when no other human is nearby. Other players can take frontier holdings. Defeat there leaves the private yard intact so the player can try again. Choose a public starting region independently and keep home locations private.

## Technical direction to evaluate

Prioritize the desktop browser game and a fast simulation. Advance the live 3D view while preserving responsive controls.

Rust for a standalone simulation and Bevy for rendering are candidates. Before committing, run the same colony scenario with and without graphics. Measure simulated time per wall-clock second, memory use and order latency as worker counts rise. Check that moving the camera away leaves the colony's behavior intact. Longer term, run thousands of unattended games to find starvation loops, dominant strategies and implausible outcomes.

Keep simulation decisions independent of display so an authoritative server could run them later. The first milestone is a playable solo patch of grass and an inhabited underground nest. Global coverage, production art and multiplayer infrastructure can wait.

## Questions for Fable

1. **Where might the opening drag?** If a player follows the second worker home and then feels finished, what unresolved choice would draw them back out?
2. **Which species fits Fair Oaks and this opening?** Where would its actual biology contradict our story, especially founding, trail recruitment and daughter nests?
3. **Where should local behavior yield to player intent?** What should a carrier do when an explicit order sends her down a route she has just learned is dangerous?
4. **How little real geography can prove the idea?** Which feature would a player recognize from above and then exploit at ground level?
5. **What could invalidate the technical direction?** Suggest a small benchmark or playable experiment that could change our choice of simulation architecture.

Please prioritize the two biggest risks. For each, describe what a player would experience, the smallest change you'd try, and what we'd observe if it worked. What would you cut from the first prototype to make room?
