# A crossing the server can replay

From **Shared frontier** choose **Connect and choose orders myself**, then **Lead a worker through Red’s raid**. The existing local summer victory opens the menu. A separate colony on the loopback server still needs its own nursery.

Choose Fern or Root, visit the fruit and walk back along the path. Teach your sister. She repeats the four steps while you choose where to meet Red. A guard at the nest can prevent theft. A worker who holds a junction for a step gathers a drop. Crossing the other trail at the right moment can replace stolen food. The nursery needs seven sugar plus one reserve drop to feed three brood and post two guards. Your sister must deliver some of it.

## What the server verifies

The browser submits a string of nine clicks only when the player chooses to send a completed run. The reducer reconstructs the practice map from the server's colony ID, checks every adjacent step, separates the sister's fruit from the player's second trip, resolves Red on the second step and counts food delivered at the gate. The successful order earns exactly 20 stock once. A rejected order cannot qualify the player, consume its order key or spend resources. The trial writes the existing qualified nursery shape. No solo save, location or private route is uploaded. Only the private practice path goes to the server, and the ordinary receipt stores a digest. Closing an unfinished practice discards it.

## Rival decisions

Two isolated Chromium profiles began with a simulated summer victory. From the frontier menu they joined through normal controls, with no server world or order injection. On the first profile, defending the nest after teaching the fig route protected all eight sugar. The second profile repeated that plan and lost the sister's load at Fern. On a retry the second player taught the plum route, stopped Red at Root, gathered a drop and came home with seven. Both received 20 starting stock. The first founded at Dry creek. After a SQLite restart, both profiles saw the same ownership and the second founded at Fallen peach with 12 stock remaining.

Run `python3 tests/frontier-trial.py` after building. `node --test tests/server-yard-run.test.js` exhaustively enumerates the practice maps. Every layout has winning runs from either fruit. No single sequence succeeds on every layout. This is a bounded puzzle with four predictable variants. A script can solve it. This exercise provides no evidence of human skill, a solo victory or player retention.

## The existing way around the trial

A fresh profile may still complete the original six server-side nursery orders. The existing delegation button sends a known successful sequence and chooses the local species' suggested charter. The server checks resources on each move but cannot verify the claimed history of the solo save. The local menu and the new alternative by themselves do not make the worker trial compulsory.

To require a crossing for fresh entrants, enforce the rule when processing the first ordinary yard order on the server. Leave qualified identities and their existing receipts intact. One transition option is to let partly completed nurseries finish their current six turns, requiring a crossing after a failed attempt resets turn zero. This also affects unqualified legacy profiles with zero turns. Distinguishing those from brand-new profiles would require a versioned enrollment boundary. The client would have to send new entrants to the crossing before dispatching any mentor actions, resume old identities directly and offer charter selection after victory. Older clients would need an explicit upgrade message. Update the shared browser qualification helper, six-turn command fixtures, load drivers and flight tests together. Keep first-order rejection, reconnects, duplicate receipts and saved sanctuary recovery in that rollout. No such enforcement change was applied here.
