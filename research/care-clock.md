# Backing a branch cannot buy an earlier review

In the [queen handoff](release-queen.md), Oak could appoint a different queen after one second away. I checked the other end of that choice at Pantry Lane. I used the same Oak order to favor lower sugar demand in both histories. In the second run I backed Pantry Lane and immediately switched back to Oak while paused. No time passed. At Oak I asked for one more chamber after the first full second.

## What failed

At 2200, Pantry Lane had 33 sugar. Worker 05 had set out to scout at 2152. The next local check was due at 2206, with no second scouting order before 2227.

Even the paused detour used to clear Pantry's last report and allow another scout. The keeper checked at 2201 instead of 2206, then every nine seconds from that earlier start. At 2525 it saw kitchen exposure at 77%, paid two sugar and masked the scent. In the untouched history a sweep took the jam before the 2530 check. At 3000 Pantry held 31 sugar in the original history and 30 after the detour. Preventing one sweep did not guarantee a richer pantry.

## What to look for

Open **Atlas → Pantry Lane**. The local care heading gives the time until the next review. If the same policy returns within that review, the countdown continues. A first delegation or a change from managed care to an independent keeper can still trigger a check at the next whole game second. These reviews are separate from succession. A colony can choose a new queen before its next pantry check.

Stopping care releases a temporary 32-sugar target. A quick reversal restores it unless you choose your own target. The previous report continues only if the counters for loads, meals, rooms and deaths still match. After a longer interruption the first check can happen immediately, but a new scout must still wait for the previous 75-second interval. The interval limits orders from the keeper. You can still direct a free worker yourself.

The two paused histories now have identical complete Pantry simulations at 3000. Both reached the sweep and both paid for a later scent mask at 2980. Switching stewardship can still have consequences for standing orders, supply routes and which workers are under direct control. This timing check does not establish that all reversals are free.

## Reproduce

Use the Heavy sire route in the [queen handoff](release-queen.md) through the generation of `queen-choice.json`. These commands use one generated file and the ordinary simulation.

```sh
node tests/care-clock.js /tmp/rose
node --test tests/care-clock.test.js tests/caretaker.test.js tests/delegate.test.js tests/grain-kin.test.js
```

The focused tests include saving in the middle of the handoff, a previous away-only delegation, explicit sugar targets, overlapping scout requests and a dry seed that must be milled before returning control to kin. The timing and sugar costs are game rules.
