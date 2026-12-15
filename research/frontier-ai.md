# How to turn Rain away

Land at Vancouver Gully on a new seed 42 server. Stay on Guard. At 13:30 Rain sends a scout after losing an earlier assault. It arrives at 13:42. At 14:30 Rain reads the trail. A lone, unsupported nest gets two incoming claims. At 14:42 Rain owns the Gully. Clear the scout between arrival and the decision for one guard and one stock and you still own it at 14:42. The reprieve applies only to Rain. Cedar can still attack you.

## Why show your cards?

Rain, Mist, Cloud and Reef use their existing records of the last two hostile encounters. If their preferred target recently repelled them, they can spend a turn and one guard and one stock to send a scout. A qualifying repulse must be less than 180 seconds old, at the same site against the same occupant, and newer than their previous decision window. Ordinary travel time, loss of the departure nest and the one-scout limit apply.

On the first decision after arrival they look for a same-owner neighbor staffed with six guards, enough to dispatch five, or incoming supply or relay traffic. A missing scout or either sign of support redirects them for 120 seconds. Otherwise they prioritize that nest for 120 seconds. They still need the ordinary guards, stock and links. Routes already underway continue. A new occupant cancels the old plan at the decision. This is a short tactical memory. It can be fooled by a shipment that later fails or by defenders moving immediately after the decision.

On seed 20, land at Vancouver Bank, enable automatic outposts and switch them off just before 10:30. At 10:29 you also own Vancouver Gully. Rain has a scout at the Bank. The following ordinary orders give three outcomes.

| Gully orders before the decision | What Rain sees | Next dispatch |
| --- | --- | --- |
| Keep the garrison intact | Twelve guards | Two claims elsewhere |
| Send parties to sites 57 and 54 | Four guards after recruitment | A raid on the Bank removes two guards |
| Send one to 57 and supply the Bank | Four guards and relief on the trail | Two claims elsewhere |

Sweeping while holding the full reserve pays extra for the same diversion. Clearing the scout before emptying the reserve hides both rear strength and incoming relief. All three branches then draw the same response.

## Measured scope

Run `node --test tests/server-rival.test.js` for the three-way decision, interrupted plans, visibility, costs and serialized replay. Run `python tests/server-rival-browser.py` after building for two one-profile Chromium games with only the server clock controlled.

`node tests/server-rival-study.js 30` runs seeds 1–30 and 42 at sites 50–59. An optional second argument points to a comparison checkout's server/region.js. The baseline was the immediate pre-scouting server. Each landing stays on Guard without active orders for up to 20 minutes. The study samples every 15 seconds and forks once at the first observed watch. Both forks continue for up to four minutes, checking ownership every five seconds.

- At 20 minutes 104 of 310 idle players held their landing, compared with 108 before. These are ten nearby sites on 31 maps, so the counts describe this sample only.
- 103 landings had a sampled watch and the resources to turn it away. In 95 of those forks the sweep delayed loss. In eight there was no observed difference in ownership during the comparison. A delayed loss need not mean surviving the whole session.
- For 32 native AI on seeds 42 and 1–4, a simulated day took a median 483 ms of user CPU against 533 ms before on this shared Node 24 host. Individual runs ranged from 444 to 735 ms with scouting and 405 to 623 ms before. Timings overlap. The largest serialized array of decision records at day end was 205 bytes. These measurements exclude network, database and browser work.

One routing index per AI turn replaces repeated per-colony scans. Candidates pool origins by site in trail order. Only four existing colonies can hold one decision each. The decision stays on the server, with no changes to registration, solo profiles or the public player roster. Human participants see the warning and result through the existing private chronicle.
