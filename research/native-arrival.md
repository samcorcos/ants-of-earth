# Can an invitation change a pupa's genes?

At Rose Garden I had already paid for the queen, carried home protein, fed the larva with Worker 01 and dug two chambers. At 140 simulation seconds the fed larva was a pupa. From that exact save I tried three alternatives. I kept the colony alone, invited three sisters from Oak and invited one. In every case I delegated care, put Worker 01 on Auto and followed the same pupa to adulthood.

## What changed

Before the fix, doing nothing gave me Worker 03 with an ordinary build. Inviting three gave me a large Worker 06 who could lift a beetle alone. The three arrivals could not have fed this pupa. They reached the nest at 180.1, after her larval meal. Both adults emerged at 268.7 and named Worker 01 as their nurse.

The game sampled the simulated size genes using the next visible worker number. A move used a number too. Three adopted workers changed the maternal draw from 0011 to 1111. The father's 1110 was the same in this family. In the Canopy line that changed this worker's sugar cost from −7% to +15% relative to baseline.

## Counting local births

The next draw uses emergence order. A daughter colony already counts adults present at founding, adults raised from founding brood and adults from later eggs. At the initial Oak nest one adult and one pupa predate the first feeding task. Every completed larval feeding adds a future adult. Subtract pupae and extended-growth larvae still developing. A second portion for a large leafcutter counts as part of one completed larva.

I replayed the Canopy branch with this change. Worker 01's charge emerged at 268.7 in every case with the ordinary 0011 / 1110 build. Her local number and her nest's stores at 275 still reflected the invitation.

| Sisters invited | New worker | Adults | Sugar | Protein |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 03 | 3 | 6 | 2 |
| 1 | 04 | 4 | 7 | 3 |
| 3 | 06 | 6 | 10 | 6 |

The workers keep their displayed numbers, jobs, careers and parents. No new field goes into the save. Loading a save leaves existing adults unchanged. Subsequent draws in nests that have taken in workers can differ from an earlier version. The game still samples when an adult emerges. When actual emergence order changes, for example after extra larval growth, that can affect which sister gets which draw. The [inheritance model](first-family.md) simplifies real development.

## Replay

```sh
node tests/release-opportunity.js /tmp/rose --ready
node tests/clutch-cost.js /tmp/rose --rose
node tests/native-arrival.js /tmp/rose shade
node --test tests/native-arrival.test.js tests/natal.test.js
```

The headless replay starts from ordinary orders. It follows the pupa by identity and checks the nurse, birth time and genes before and after a save. The focused tests use constructed positions to check simultaneous births, a queen replacement, old counters and workers that left. Neither test measures how often human players notice this interaction.

## Moving in the first second

At Rose 446.03, I sent the newly emerged Worker 07 to Oak Hollow. In a second run I waited until 447 before sending her. Both Atlas offers gave the same remaining life estimate. She was Oak 10 on arrival in both cases. The immediate move had changed her simulated lifespan from 6,228 seconds to 5,882. I found the same problem with the Light sire at 445.77 versus 446.

The game samples age once per simulated second. A newborn moving before that first sample could draw a lifespan from her new nest and worker number. Now departure records the same lifespan the birth nest would assign. It preserves any existing clock and charges no extra field exposure.

I saved after 39.9 seconds of the 40-second trip, reloaded and watched either nest. All four departures retained 6,228 seconds on the original lifespan clock. Two saves from before the correction were already in transit and had no recorded lifespan. Their outcomes matched the older simulation, including 5,882 seconds assigned at Oak. A simulation second is a game unit. These values do not estimate a wild worker’s lifespan.

Run [the invitation replay](first-invitation.md#replay) through `node tests/arrival-meals.js /tmp/rose`, then run the following.

```sh
node --test tests/arrival-life.test.js
node tests/arrival-life.js /tmp/rose
```
