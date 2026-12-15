# A sandhopper in the wrack

At Monterey Bay the stranded beetle usually takes two workers. A founding
worker can approach the rustling kelp alone. Tap its label or press **L**.
A sandhopper jumps away from her approach. Tap Catch or press **L** again to
pursue it. She must reach the landing in person. If it escapes, try next low
tide. The first catch creates a finite two-load prey source. One worker brings
back the first load and Auto can return for the rest.

The open question is where to aim it. From home, the jump lands on the beach.
Both deliveries can earn sugar and complete the beach harvest. Circling around
and approaching from the sea drives it inland. That avoids rising water at the
cost of the beach bonus. A shell breakwater costs three sugar and protects
beach work for the tide. While a captured body remains on the ground, the
moving waterline can still sweep away the second portion. Ordinary high-tide
rules apply to workers already carrying a load.

Sandhoppers are amphipod crustaceans associated with stranded seaweed.
Jumping and burrowing inform the animation. The predictable direction,
seven-second pursuit window, food yield, one catch per settlement and
species-neutral predation are game assumptions. This encounter doesn't model
a documented local predator–prey pair or abundance.

## Trial

```sh
node tests/campaign-run.js guard --seed 42 --legacy-start --at 1800 --save /tmp/coast.json
node tests/hopper-run.js /tmp/coast.json /tmp/wrack.json
node --test tests/hopper.test.js
python3 tests/hopper.py /tmp/wrack.json /tmp
```

The last command uses the built single-file client and Playwright. It follows
the rendered labels by touch at 390 × 844 and uses the keyboard at 1280 × 720.

A single earned campaign replayed from the same coastal arrival gave these
results at local age 116 seconds. The clock column is local age at launch.
Manual trials held the unladen first worker at home or on the seaward side,
then released her to Auto on capture without prioritizing a food source.
Watch let the animal burrow and left the worker idle. Auto had no intervention.

| Approach | Clock | Sugar | Protein | Beach deliveries |
| --- | ---: | ---: | ---: | ---: |
| Auto | — | 13 | 0 | 1 |
| Watch | 35 | 10 | 0 | 0 |
| From home | 35 | 12 | 2 | 2 |
| From home | 70 | 10 | 0 | 0 |
| From sea | 35 or 70 | 10 | 2 | 0 |
| From home with breakwater | 35 or 70 | 9 | 2 | 2 |

The late home approach failed because the landing was underwater. From sea,
the same worker still recovered protein without spending sugar. Auto ended
with the most sugar. These trials establish a terrain and timing choice on
this start. Other rosters, distractions and foods may alter what Auto does
after a catch.
