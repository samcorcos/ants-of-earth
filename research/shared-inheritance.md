# Does a shared colony have a reason to raise a different family?

A local shared world can now retain a climate tendency across successive daughters at a worker post. Private campaign saves never enter this calculation.

The new rear order takes to (an owned worker ground) and source (sun, shade, mixed). Qualify by a paid automatic trip here or a completed voyage from here under the same occupations. The order spends eight stock and two guards now, leaving at least one. A daughter takes over at the first harvest 60–74 seconds later. The next forager inherits her family's pace. A sister already traveling finishes at her previous pace. A taught route, colony standing order, worker performance and a trophy cannot give offspring a trait. Capturing the nest destroys the local family and pending brood. The new owner must qualify. The four most recent records are private to the owner.

In the compressed game model a family's bias averages its maternal and mate scores plus a small fixed sample. The chosen mate population has a score of +100, −100 or zero. The sample uses the world, site, occupation and generation. No timing input or save reload changes the draw. A positive tilt helps outward movement in Dry and hurts it in wet weather. Negative reverses this. The effect is capped at ±20%. Loaded returns retain their usual pace. The model represents a family tendency. The values and succession times are invented. Real ants vary in how mating and succession work. See research/descent.md for the separate campaign model.

## Reproduce

From this directory run `node --test tests/server-{generation,practice,shore}.test.js` and `node tests/frontier-generation.js`. The first contains 5 generation, 9 role and 10 shore/related cases in total; tests.log has the individual names. The second pairs 70 active-AI openings with and without two consecutive paid generations. No humans issue orders after the second investment in this comparison.

Seed 46. Settle Vancouver Verge and the rival Ridge. Bring back a seed and teach its route, start the reserve shift, then pay for Sun or Shade at t120. Reopen the world at t180, use the same mixed mating for both daughters, and let the rival practice the detour. At t240 close the SQLite server and fork it. Restart the same two authenticated sessions on each copy and race a single fresh salmonberry.

| Race | Shade then mixed | Sun then mixed | Rival |
|---|---|---|---|
| Bloom t270 | 8 s, +6 stock | 11 s, empty | 10 s detour |
| Dry t300 | 11 s, empty | 8 s, +2 stock | 10 s detour |
| Dry t300, direct | 11 s, empty | 8 s, empty | 7 s shortcut |

The ordinary founding family takes 9 seconds and could beat the slow detour in either season. In a second paired experiment a tighter line via (238,100) gives Ridge 9 seconds. With normal tie priority favoring Ridge at t270 and t320, only the locally matched granddaughter beats that line. The rival can learn the tighter path via (240,102) and win both contests in the same windows at 8 seconds. Timing matters since ordinary tie priority alternates.

Seeds 1–70. Both treatments had proof and enough resources in all 70 openings. At t350 Verge remained in the founder's hands in 56 unbred vs 51 paid, both gates in 14 vs 9. Seeds 10, 22, 31, 57 and 64 lost Verge only after investing. These figures cover only two entrances during one opening under a single policy. The scarce second gate is a reason to expose the choice after one earned field proof without requiring a second conquest.

## Desktop

Build with npm run build. Run python3 tests/frontier-generation.py --screenshots shots. Two real Chromium sessions qualify and move via normal player controls. The clock moves between orders and SQLite checkpoints restore the same starting state for both branches. No private solo save, administrative credit, or client-injected traits are needed. The player with the earned shift can open Raise a daughter beneath the field. White dots preview a sample route to fruit, using a dry turn above water as needed. The trace never orders a worker or reveals the other player's path. Every estimate assumes stable weather.

## Remaining limitations

Only four sites provide a worker field. The family disappears upon takeover and works only through one local worker post. No independent branching, geographically distributed family tree, recognition, speciation or AI mating policy is implemented.
