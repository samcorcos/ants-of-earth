# When another watch member gets there first

A Harvest watch prohibits attacks among three signatories for a day, including at newly acquired sites. Previously the server checked this on departure alone. An arriving party could capture a partner's new site and erase the worker walking home there, while still receiving that same partner's emergency relief. Asking to make that attack directly was refused. Waiting for an earlier claimant became a way to break faith without losing the watch.

The server now checks the actual owner's watch again at arrival. If a non-allied signatory settled first, an attack withdraws. It spends the original guards and stock, awards no loot or defenders, and causes no siege or site loss. A separate active access pact still converts a claim to reinforcements. An invitation alone grants no protection. The usual effects apply if the watch has already closed.

The watch panel shows both parties the pending collision and countdown once ownership changes. If a scout can see a member's earlier claim, the departure card warns about the risk. An approaching party remains visible because a member can still disband the watch. A Guard worker can still prepare for that possibility.

## Which home do you want to keep?

Run `node --test tests/server-watch-arrival.test.js`. These are simulated seconds on seed 42, five new player profiles plus resident AI, ordinary earned orders and no world edits. The tests compare single advances with split advances through JSON reload and migration. No new persisted fields.

Dry creek, Fallen peach and Root bridge teach three seed paths and sign at 12. Their automatic deliveries fund six real reserves. A scout from Root reaches Willow bend in time to see Dry's claim, while Willow's three raids are on the way to Root. Root sends its own claim at 70. Dry captures Willow at 72 and sends out a seed worker. At 76 Root can see its own claim due at 81 and relief due at 83. In the pressure branch, Fern hollow sent one additional claim at 73, visibly due at 84.

| Root's choice | Quiet after the raids | With Fern's claim |
| --- | --- | --- |
| Keep the watch | Root keeps its taught worker. Dry holds Willow. | Root holds with four guards and keeps its worker. |
| Stand down at 76 | Root takes Willow and keeps both nests. | Root takes Willow but loses its original worker and home. Fern keeps two guards. |
| Stand down just after 81 | Dry holds Willow. Relief disperses. | Root loses both opportunities and returns to its nursery. |

The other replay reverses the wings. At 77 Dry can see a claim or raid arriving in one second. Root's loaded worker is still outside Willow. Honoring the watch lets her deliver, and six reserves save Root bridge with five guards. Breaking it can instead take Willow or steal five stock, but Fern captures Root bridge. If Root keeps its worker home, a real hostile raid meets four defenders and starts a siege. The watch alone never starts one.

These cases establish that the outcome depends on the cost of abandoning the alliance and on visible incoming competition. They do not test human response time or recognition under network delay.
