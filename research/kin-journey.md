# What keeps moving after independence?

In a late seven-nest campaign a player could grant independence to both ends of a migration. Both nests were alive, yet a worker already on the trail disappeared. At Oak Hollow, giving up control three seconds before a raid ended could erase either the cost of a breach or the victory earned by defending workers. In both cases the branch kept simulating. The trip judged ownership separately.

## The guard post is worth buying when Oak has sent its workers away

Start with the wood-ant pantry story. Let the queen already in flight settle Willow Creek. At 2,540 simulated seconds, 116 seconds after the snapshot, Rose Garden sends Red workers 1, 2 and 4 against Oak Hollow. At 2,565.03 their party enters from the southeast. Compare two policies.

- Leave Oak alone. All three local visitors are fleeing at 65% health at 2,582s.
- At 2,540s visit Oak, focus the colony on food 14, then visit Pantry Lane 42 seconds later. Two visitors reach the gate unhurt. One flees.

At 2,582s compare holding, posting a guard, or releasing Oak and immediately backing it from Pantry Lane. Repeat the last choice but wait four seconds between release and taking back control. Each swap leaves Pantry independent, with Oak and Willow under direct control. The table shows Oak sugar at 2,586s.

| Policy | Hold | Post guard | Swap immediately | Wait four seconds |
| --- | ---: | ---: | ---: | ---: |
| Leave workers alone | 30 | 26, post remains | 30 | 30 |
| Focus food 14 | 22 | 26, post used | 22 | 22 |

In the focused fork Red receives eight sugar unless stopped. A post spends four to prevent eight from leaving, costs Red one worker and teaches it that the southeast approach paid poorly. In the other fork the local workers scatter all three and Red records the missing party regardless of who is in charge. Before this change the delayed swap left 30 sugar in the focused fork, revived the scattered party in the other fork, and erased Red's memory of both encounters. The player could decide whether a raid counted after watching the fight.

The change follows committed raids across transfers of the same living colony. New raid targets are still selected among managed sites. Defeating a raider's base can still prevent theft. Old orders cannot take food from a replacement colony.

## The one worker worth waiting for

In **The last two sisters**, send three protein from Oak and lead the dig in Rose Garden. There are still no pupae when the second chamber opens at tick 2,416,091. Workers 108 and 109 have about 149–240 seconds left. Alerts offers Pantry Lane worker 101 with at least 71 minutes after crossing. Send her, visit Oak and pause four ticks before her 40-second crossing resolves.

| Release before arrival | Where to look for worker 101 |
| --- | --- |
| Neither nest | Rose Garden 110 |
| Only Pantry Lane | Rose Garden 110 |
| Only Rose Garden | Pantry Lane 102 |
| Both | Pantry Lane 102 |

The local roster number changes. The same origin, age, life budget, role and health follow her. Keeping the garden under direct control through arrival and then releasing it gives independent kin a worker who can guide convoys for Pantry Lane. Releasing it too early returns her to her previous nest. The return uses the same end-of-crossing resolution as existing refusals, with no refund and no second timed walk. If the original nest has also fallen, a new colony in its place cannot take her in.

## Reproduce

Run these commands from a packaged checkout. The synthetic saves are generated from the playable stories at 30 ticks per simulated second. The desktop script uses a fresh local browser context for each fork and reloads between granting independence and resolving the trip.

```sh
npm run build
folder=$(mktemp -d)
ANTS_KIN_SAVES="$folder" node --test tests/kin-journey.test.js
python3 tests/kin-journey.py "$folder"
```

The short replays challenge two points in existing campaigns. They do not measure the frequency of such conflicts in unassisted play, validate a second physical return walk or establish long-term retention.
