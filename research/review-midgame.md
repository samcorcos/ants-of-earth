# What should I do next?

This is a scripted usability review of the December 15 browser builds. It identifies plausible points of confusion. Only a first-time player can tell us where they actually got lost. The controls were exercised in Chromium with mouse and keyboard at 1366 × 768 and touch emulation at 390 × 844. A separate 1440 × 900 opening used mouse and keyboard at 4× through minute 30. Starting saves came from ordinary game commands. No game state was changed through the browser console.

## Decisions ranked by risk

1. **A refused shipment needs one obvious response.** At 228:08 a Willow Creek carrier was turned away from Mojave Wash. In the initial build the only gold View button led to the Atlas. The other desktop View button led to an already protected flood. I reached the actual decision by opening Alerts, then Compare branches. Opening the report removed the alert. The 176-word panel compared upkeep and genetics before asking for labor. After reservation it said both “One place held” and “Reserve 1 spaces”. Start with the shipment, the missing two sugar and the choice to send a permanent worker or leave the route impaired. Put the queen comparison in an expandable section. Keep independence off this decision's first screen. Test whether a player can later find the crossing and explain what unblocks it. Screenshot pair `desktop-kin-refused.png` and `phone-kin-reserved.png`.

2. **Seven nests need a legible shared clock and a short list of exceptions.** The Monterey Dunes Atlas read 04:21 at the top and 60:24 in the reports. One was the nest's age, the other the campaign clock. The same 11 sugar and 2 protein appeared four times. Two alerts demanded attention at the finale, one for a protected bank and one for a raid already won. The phone Atlas contained 247 words across 2.5 panel heights. Show regional time once, label local age, and lead with the first unprotected loss and the cost of preventing it. Move resolved events and the option to start weather early to lower-priority views. Preserve the map and direct travel. Screenshot pair `desktop-seven-atlas.png` and `phone-seven-atlas.png`.

3. **The first five minutes work best when the map and the ant agree.** The gold scent was clear and the first load returned on its own. At 00:04, opening Atlas changed the goal from “Find the first meal” to “Raise six workers” and offered Guard entrance for all four starting sugar, a 32-sugar target, Lineage and Frontier. Returning to the nursery after the second delivery exposed a feed label beside a pupa countdown. A player could reasonably think feeding speeds the pupa. At 03:06 the live handoff showed a second worker hauling food, a far better cue. Preserve the handoff. Tell us which larva can eat, leave the pupa timer separate and defer standing orders. Keep Atlas available as a preview. Screenshots `desktop-fresh-atlas.png` and the opening's pantry and delegation captures.

4. **The last sugar source was below four prey rows.** At 27:17 the nest had ten workers and one known fruit patch. A 77-second-old delay costing half a worker-second and a first-sister lesson occupied much of Orders. On the phone no food row fit. Keep active problems visible. Offer past reports and mature short shifts on request. Give the selected route and lone sugar patch priority without renumbering the map. Screenshots `phone-mature-orders.png` and `desktop-mature-orders.png`.

5. **Escape should expose session controls.** Save and Restart sat under 205 words, including steering instructions, while the first row offered archives and shared play. Put Resume, Save and Restart together above help. Use control names on touch. A phone cannot follow the instruction to press Esc. Screenshot `phone-fresh-menu.png`.

## The unexpanded nest at 30 minutes

The uninterrupted opening on build `ae86d2f3` put the first delivery at 00:30 and the first sister at 03:00. I used the scripted scout assignment and later focused fruit, leaving expansion alone so the colony could finish summer at home. At 18:04 Red launched toward Rose Garden. At 22:00 and 24:01 the colony had made the same 94 deliveries. Stores fell from 60 to 44 during that interval. Underground, the glowing Atlas button supplied very little context for what to do with those reserves.

At 28:02 a Summer survivors invitation still occupied the screen during a raid. The journal said 00:01 and the alert said 2s for the same raid. This was the last part of a longer attack. Defer celebration while an entrance is under attack and use one countdown. At 30:00 the journal showed ten workers, 118 deliveries, 36 sugar and no losses. It still advised launching “before Red”. When a rival already holds territory, say which sites remain open and how to contest the others. Check the reserve captures nearest 18, 22, 24 and 28 minutes and the final journal.

## Changes verified during the review

After the first pass the team revised the interface. These are observations from bundled clients, using the first eight characters of the HTML SHA-256 for identification.

| Same scenario | Initial `ae86d2f3` | Follow-up `f0861b37` |
| --- | --- | --- |
| Fresh desktop Atlas | 110 words, six-worker goal | 64 words, matching meal objective, standing orders folded |
| Fresh desktop menu | 205 words, save below the fold | 50 words, save and restart in view |
| Mature Orders at 27:17 | 223 words, no food rows visible on phone | 154 words, lone peach and first prey visible on phone |
| Seven-nest Atlas | Local time 04:21, 247 words | Campaign time 60:34, 225 words, repeated stock still on map |
| Scent refusal | 176 words, access via Alerts | 85 words, direct Compare branches, all actions fit on phone |

The initial three generation choices for a Rose Garden flight still require scrolling on a phone. The seasonal weather control and past alerts still compete with live problems. These are good candidates for the next round of observation. The two-minute shift and traffic history still open in Orders. A separate comparison used the same paused mature save before sending any queens in both builds (`--orders`). The controls for the last sugar source stayed in the first phone viewport in build `832dbdc5` too.

## Repeating the review

Run the commands below after building. The two optional saves exercise the finale and a refusal about 25 game seconds in the future. A regular seven-nest save will work for the Atlas inspection. The review used a previously earned qualified Trail save at Monterey Dunes and the seed 73 Willow Creek shipment from `tests/estrangement.js`. Different campaigns can have different clocks, targets and alerts.

```sh
npm run build
python tests/playthrough.py --speed 4 --screenshots /tmp/opening-review
python tests/ui-review.py --folder /tmp/review
python tests/ui-review.py --only mature --orders --folder /tmp/review-orders
python tests/ui-review.py --seven /tmp/qualified.json --kin /tmp/kin73-before.json --only seven kin --folder /tmp/review-late
```

Each review capture has a PNG and JSON record. Text counts split displayed DOM text at whitespace, including off-screen rows and excluding canvas labels. Controls include disabled actions. The in-view figure tests vertical clipping and cannot detect every visual overlap. Use the screenshots to check. No count measures fun.

## What to ask without coaching

After the first reserve runs low, ask the player to show how they will secure another meal. After a refusal, ask what was lost, what the proposed worker would change, and why they might wait. At seven nests, ask which event needs action first. Record their first click, the consequence and whether they could find the same decision again. Do this before introducing shortcuts.
