# Wait until she leaves the gate

Use West hedge with Dry creek as a partner. Watch Oak knoll on the field and compare the number of defenders on the regional map. Attack while the worker is away. Sending a raid before she leaves can warn her to stay home.

Run `node --test tests/server-rival-field.test.js`. Both players qualify in the yard. Synthetic seconds on a seed 42 server, with the ordinary AI population. The test uses scoped player views to check what the attacker can see and serializes and reopens the world with both the worker and the invasion in transit.

| West hedge | At second 17 | Dry creek claims at 21 | At 90 |
| --- | --- | --- | --- |
| Raid at 6 | Cinder stayed home. Five guards remain after the raid. | Five stop the claim at 33 | Cinder still holds Oak knoll |
| Watch, then raid at 17 | Six guards. The seventh is on the fruit trail. | The raid leaves four at 28. The claim succeeds at 33. | Dry creek holds Oak knoll |

When no one attacks, Cinder leaves at 15, has fruit in her jaws at 30 and has received three stock by 45. She heads out again at 90. A player need never send a worker or even open the field. At 150 this particular opening has no more AI labor on the patch.

## What failed

Previously, a ten-pixel walk immediately cancelled at the gate triggered Cinder's departure, even with a raid already on its way. With a raid at 6 and a claim at 15, simply issuing those two orders at second zero made Oak knoll fall at 27. Watching without moving left it intact. Both plays had identical player spending. The server was reading a private command timestamp to decide whether to send an AI worker. Neither timing now depends on whether West hedge watches, cancels or does nothing.

The first replacement activated unrelated AI-only patches. A saved v5 comparison exposed an unexpected five-stock harvest in another region. The revised rule leaves unshared AI borders on the existing regional economy. Local AI can seek the common crop when a player holds a neighboring gate in the same field, even offline. The fig and salmonberry fields each have two opposing gates. AI workers check for incoming attacks before departure, leave five guards, and stop new foraging runs once their colony has three rallies' worth of stock (36). A launched trip already puts a defender at risk. These are game rules. No private orders, route memory or viewing state are required to activate a field.

The replay does not demonstrate human reaction times, unattended balance over months, or capacity under load. The AI-only approximation removes local harvests and is not evidence of matching a fully simulated field.
