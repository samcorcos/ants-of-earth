# First contact after harvest

A human settling Willow bend at second 16 could wait until second 18 to
send a worker for the main fruit and still deliver three stock. A founder
already present at the second 15 harvest lost that race. Registering or
viewing the map did nothing. The controlling event was taking a gate when
no human previously shared the crop or bordered its AI owner.

A newly founded human gate now gives newly exposed AI foragers one chance
to leave immediately. They must meet the usual reserve, threat, guard,
weather and crop rules. No worker leaves in the past. If Oak knoll was
already active because someone at Dry creek could see its guard count, a
second founder gets no extra chance to draw that guard away. Arrival by
claim still uses the next regular harvest. No-human clocks and unrelated
patches are unchanged. No extra data is saved. Existing trips retain their
times and already settled sites do not receive a second founding event.

## The decision on screen

The first relief screen can show a rival on its forage button, followed by
a race cue on the first-trip banner. An empty worker headed toward a bend
is only moving. A visible leg ending at the main crop shows seconds left
on that leg as of the server snapshot. Other workers can be recalled,
redirected or beaten at a tie. A rival who is home, hidden on an adjacent
patch, blocked or carrying a load supplies no crop ETA. The warning does
not use hidden route steps, plans or guard counts.

## Counterplay

On seeds 42, 93 and 507, founding at seconds 15, 16, 17, 21, 24 and 26
and leaving two seconds later at Willow bend lost all 18 races. Prior
harvest-only activation won all 18. Leaving at once still won all 18.
At second 16 on seed 42, Cinder leaves a guard post at contact, reaches
the bend at 21 and reaches fruit at 26. Leaving Willow bend at 17 ties
and wins on rotation. Seed 44 gives the tie to Cinder. A contact at 16
still gives a later start than the always-active reference's 15. The
shorter trail and rotating tie order matter.

A second experiment used seed 42 and the first gate at second 16. The
main crop route uses each public clear-path turn, with no input latency.
The Seed control uses the near seed. Figures are returned stock by second
56. All three cases replay through a cold restore during the walk.

| Gate | Cover | Main now | Main after 3s | Seed after 3s |
| --- | --- | ---: | ---: | ---: |
| Willow bend (9) | roots | 3 | 0 | 1 |
| Cove (15) | scrub | 5 | 0 | 1 |
| Tule (38) | marsh | 0 | 0 | 1 |
| Vancouver Pool (51) | marsh | 5 | 0 | 1 |
| Valparaíso Ridge (98) | scrub | 0 | 0 | 1 |

The seed can also be contested, blocked or exhausted. These replays test
the server and the client strings built from real snapshots. They give
no guarantee that a person reading a fresh screen can react before a
one-second tie under network or browser delay.

```sh
node --test --test-concurrency=1 tests/server-landing-race.test.js tests/frontier-race.test.js
```

### Existing long-day scenario

For the seed 72 crowd scenario a synthetic local HTTP join took 29.234 s
wall and 13.585 s process CPU under contention with a full day of pending
work and SQLite checkpoints. This was a single run. Starting from that
same committed world, both policies accepted the 12 recommended landings.
The new policy launched foragers in four grounds (87, 111, 121, 123).
Both replays sent claims from 134 and 136 to 135 at +41. The taught relief
route left four guards and recorded one use. The three staged claims from
162 still won 161 at +115. The final serialized worlds differed. These
checks used the same orders as the browser scenario in a Node replay.
