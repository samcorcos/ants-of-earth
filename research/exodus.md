# The queen crossing the slab

On Oak seed 47392 with Adapt, Red lost a full workforce of seven after the last local food failed. The original scouts kept circling the entrance while 38 peach loads sat across the slab. On 90477 with Retrace, both colonies eventually relied on that distant fruit. This suggested a second response to scarcity alongside following carriers and raiding a pantry.

## What to look for

A Red worker can now lead her queen toward a distant food supply. The queen walks behind her guide. A second worker carries brood if there is one immature nestmate. If the party enters sight, the field journal offers an interception. Open Orders → Field party, or press P outdoors. Pick the number of workers and **Intercept queen escort**. The sisters must physically reach her, remain in contact and win an ordinary encounter. A group can withdraw if it loses sight or encounters superior numbers. A worker close enough and free of cargo can shadow the escort instead.

Allowing the move gives Red entrance protection near the new food. It also frees the territory near the old gate. It can make sense to leave the party alone if another supply can sustain your nest.

## Limits on the scarcity response

At Willow Creek a [flooded nest](red-gate.md) can trigger a separate search for dry ground. It needs local reports and available escorts. A scattered party can try again after a full cycle if a scout finds a different source.

- This is a game model of emigration. A colony on the oak layout must have made at least forty deliveries. The first meal, first pair of workers and initial digging lesson get no new opponent orders.
- A scout estimates when stores will reach five sugar from the last pantry visit and estimated workforce. While searching, she can follow a sweet scent within 530 world units. She never reads food counts at a distance.
- A carrier must deposit sugar and have observed at least twenty loads at the source. Remaining sugar at home must be at most six. Even a straight round trip at normal worker speeds would have to take at least forty seconds. The proposed site must also be away from the player's gate. Stale testimony can lead to a poor choice.
- The queen travels with a real guide. A single brood requires an idle nurse. More brood prevents the move. The queen pauses egg laying and carried brood pauses development, while workers age and consume sugar. After the walk, digging takes at least 32 seconds. Residents still underground must surface at the old gate before Red can settle. A worker returning to the old site must walk to the new one. The movers leave all stored protein and all but two sugar behind.
- A scattered party keeps its original home. A successful or failed relocation ends this family's emergency search response. A new Red branch can occupy the abandoned entrance and has to earn its own experience.

## Thirty-minute comparisons

Each branch resumed an earned tournament position and used the ordinary worker orders. Times below use one-second sampling for the player's decisions. On 90477 the escort appeared at 1,568s. Without interference Red settled at 1,608.6s. Sending either two or four sisters broke up the party at 1,581.2s.

| 90477, Retrace | Our deliveries | Red deliveries | Our final sugar | Red final sugar | Seconds our pantry was empty after minute 20 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Scent response alone | 93 | 80 | 6 | 0 | 96 |
| Allow settlement | 92 | 95 | 1 | 13 | 84 |
| Intercept with two | 94 | 78 | 3 | 0 | 64 |
| Intercept with four | 94 | 79 | 7 | 0 | 86 |

Four interceptors left a larger final reserve. Two exposed the colony to less hunger during the run. All four runs held through the heat window. These particular examples have no brood in transit because Red already had a full workforce. A separate test follows a nearly emerged pupa across the move and a save.

On 47392 Adapt, nobody witnessed the convoy. Red moved south at 1,054.6s, leaving other fruit open. With the scent response alone, Red delivered 82 loads and we delivered 94, finishing with one sugar. With relocation, Red delivered 96 loads and we delivered 100, finishing with eight sugar. The scent alone kept all seven Red workers alive in this run. Moving changed where the two colonies competed.

I also replayed 1,600 seconds of an earned seven-nest network on seed 73, beginning 68,700s into the endurance trial. The Rose Garden drought drove 23 emergency scent probes, with no qualifying move. Closed trails, exhausted fruit and too much brood can still defeat a relocation. These selected comparisons establish possible outcomes, not the frequency of a successful move.

## Replay

```sh
node tests/tournament.js --from 365 --matrix pair --save /tmp/queen
node tests/tournament.js --from 650 --matrix pair --save /tmp/queen
node tests/exodus-run.js /tmp/queen-oak-90477-return-20m.json --sighting /tmp/escort.json
node tests/exodus-run.js /tmp/queen-oak-47392-adapt-16m.json --watch
node --test tests/exodus.test.js
npm run build
python3 tests/exodus.py /tmp/escort.json
```

For the scent-only comparison I used an isolated copy of the same build with the call to `proposeMove(s,a)` omitted from the deposit handler and resumed the same saves with `--watch`. Chromium on desktop and emulated portrait touch verified that the interception persisted through a reload.
