# A drop worth defending

AI review of a game mechanic. No myrmecologist signoff.

Aphids feed from plants and release honeydew. Ants that collect this sugar may also deter predators. An unattended stem can still have a drop. Defending a stem pays off in the game by keeping aphids alive and providing a dependable supply. A white ring marks a drop accumulated during attendance. The ring tracks the origin of a load and says nothing about sugar quality.

I checked the project description in [Gaber and colleagues' Berlin field study archive](https://github.com/HannahG96/Re-Analysis-AphidAntMutualism-Berlin/tree/3aa210f0d1d845f6f7512999135459a6747606dc). The authors distinguish tending and responses to simulated attacks on pink tansy aphids attended by black garden ants. The manuscript was described as in preparation. The study concerns different species. [Small Republics](https://github.com/Gchism94/talks/blob/97329c3235c4b92cec05190e576a45c2046dc15c/docs/small-republics/index.html) provides a visual teaching example. Neither reference supports measured rates for the four playable species. Access to tending by all four, slower guarded collection for two, the number of drops and the ladybird clock are game assumptions.

## Testable consequence

Seed 42 with two adults, 12 sugar and 1 protein. Use the guarding policy in the Garden. Walk a carrier to the stem at 18 or 41 seconds and collect on discovery. Repeat for all four species.

| Departure | Pickup | Bank | Prior achievement | Revised achievement |
| --- | --- | --- | --- | --- |
| 18 s | 26.9 s | 47.2 s | 48 s | Still open at 100 s |
| 41 s | 49.9 s | 70.2 s | 71 s | 71 s |

The first pickup preceded protected renewal. Even if the drop was carried during renewal it could never have come from it. That load still feeds the colony. Sending another worker for a ringed drop can finish the task, as can four peach deliveries before rain. A relay transfers the marker with the actual load. Losing the load breaks the chain. Previous achievements remain earned. The regression fixture lives in tests/rose-drop.test.js.

All eight branch runs in tests/{trail,wood,seed,fungus}-mastery.js completed. The two garden sire trials in tests/mate-choice-run.js retained completion times of +72 and +32 seconds. The desktop test tests/rose.py shows ringed drops alongside ordinary drops while the carrier can still choose between them by timing the visit. Pickups use ringed drops first.
