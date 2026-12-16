# The last drop still leaves a trail

A Garden spider samples actual loaded workers crossing a small stretch
of ground near a nest. The colony can finish a harvest before those
workers get home. The spider used to reject a crossing when the fruit
or stem at the far end had just run out. A matching worker headed home
with the same load could therefore escape because of a distant pickup.

A laden passage now counts even when the last drop went into that
worker's jaws. This applies to Red too. The web still needs four walks
within a radius of 56 over the last 85 seconds. One worker pacing back
and forth with a single load leaves one sample, including across saves.
The active spider, limited memory and thresholds are game abstractions.
This is a way to model a predator responding to concentrated traffic.
It does not estimate a measured spider's prey detection range.

## Reproduce the return

Run these commands from the repository root after building the client.

```sh
node tests/rose-silk-return.js --save /tmp/rose-alarm.json --carrier /tmp/rose-load.json
python3 tests/rose-silk-return.py /tmp/rose-load.json --evidence /tmp/rose-client
```

The Node run starts with the established save and uses the same
queen flight, chamber, family transfer and reserve of 32 as the
[paired Garden walks](rose-spillover.md). Garden time is in seconds.
After rain a first carrier crosses at 150.4 and two more at 153.4.
The fourth at 181.4 draws a web near (912, 1222). The rose already
holds zero drops. The alarm save is at 184, with a ladybird approaching.
Worker 01 is at her entrance and can still move by hand.

Use `--alarm /tmp/rose-alarm.json --only bend` for one branch. The
carrier save stops in the direct branch as the silk comes into sight
again at 202.57. She has driven the hunter off at 194 and picked up
a new, guarded drop at 199.03. The stem is empty again. There is no
standing route to edit in Orders. The hazard now identifies **Worker 01**
and offers to follow her. Right-click a bend while paused. Her actual
walk determines whether the advice disappears. Changing the plan for
later workers leaves her current load on its original route.

## Compare choices

The safe marker is (920, 1410). The short marker is (920, 1260).
A warning reports where the path crosses visible silk. An idle web
may disappear before a worker reaches it. The message never uses a
hidden rival's last visit to promise an exact expiry.

| Choice | Pickup | Snag or delivery | Personal deliveries | What it costs |
| --- | ---: | ---: | ---: | --- |
| Direct | 199.03 | Snag at 207.80 | 0 | The load and 15% health |
| Short bend | 199.03 | Snag at 208.00 | 0 | Still crosses the active web |
| Safe bend | 199.03 | Stored at 219.83 | 1 | Takes the longer line once |
| Mark before pickup | 199.03 | Stored at 219.53 | 1 | The longer plan remains for later workers |
| Clear the web before walking to the stem | 203.03 | Stored at 221.63 | 1 | Hunter turns two seconds later |
| Wait at the stem | 208.07 | Stored at 226.67 | 1 | Leaves the worker tied up until after the web clears |

On an earlier save at the same alarm without this change, the direct
trip paid at 217.63. On that save, applying the new rule to the fifth
passage at 184.4 reproduced the snag. On a fresh run, clearing the
web first takes until 190.8 and delays the hunter’s retreat to 196.
No branch here loses an aphid. The personal cost of losing
one load is easy to miss if one reads only health after recovery.

### Why the pantry can disagree with one worker's record

With Beetle #6 in focus when Worker 01 bends, the same safe trip pays
once. On this map the workers also discover Peach #1 at 220.8. Worker 04 returns
from it at 234.5. The two additional sugar at 236 belong to her.
Without focus the nest had 18 sugar, with focus 20. The two routes
begin at the same paused load with only Honeydew and Beetle known.
That difference is specific to these paths and this clock.

The `repeat` branch starts Repeat at the rose, focuses the other food,
switches the camera to Worker 02 and back, then issues the bend sixteen
times before another step. Worker 01's warning survives the change of
selection. Repeat credits one delivery and stops on the empty patch.
The paired tests in `tests/silk-last-load.test.js` also check hidden
Red traffic, expired footsteps and a drop saved between repeated bends.
