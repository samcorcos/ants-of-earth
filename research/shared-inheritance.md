# Does a shared colony have a reason to raise a different family?

A local shared world can now retain a climate tendency across successive daughters at a worker post. Private campaign saves never enter this calculation.

The new rear order takes to (an owned worker ground) and source (sun, shade, mixed). Qualify by a paid automatic trip here or a completed voyage from here under the same occupations. The order spends eight stock and two guards now, leaving at least one. A daughter takes over at the first harvest 60–74 seconds later. The next forager inherits her family's pace. A sister already traveling finishes at her previous pace. A taught route, colony standing order, worker performance and a trophy cannot give offspring a trait. Capturing the nest destroys the local family and pending brood. The new owner must qualify. The four most recent records are private to the owner.

In the compressed game model a family's bias averages its maternal and mate scores plus a small fixed sample. The chosen mate population has a score of +100, −100 or zero. The sample uses the world, site, occupation and generation. No timing input or save reload changes the draw. A positive tilt helps outward movement in Dry and hurts it in wet weather. Negative reverses this. The effect is capped at ±20% on the original fig and salmonberry grounds. Other district grounds use a gradual change capped at ±31%. Loaded returns retain their usual pace. The model represents a family tendency. The values and succession times are invented. Real ants vary in how mating and succession work. See research/descent.md for the separate campaign model.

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

## Should a daughter specialize again?

Run `node tests/district-race.js` and, after building, `python3 tests/frontier-district.py`. At Folsom Lake on seed 42 two profiles settle sites 18 and 13. At 18, collect a seed and teach the worker. At 120 and 180 seconds choose whether to invest eight stock and two guards on another Sun generation. Recall the seed worker at 180. Enter six direct races for the same seed head beginning at 240 seconds and repeating every two minutes. Resident AI continues to play. Each cell shows races won and total stock at 866 seconds, including food and spending outside the worker field.

| Rival lead | Founder, 9 s | One Sun, 8 s | Two Sun, 7 s |
| --- | --- | --- | --- |
| Simultaneous | 3 / 43 | 6 / 51 | 6 / 44 |
| 1 second | 0 / 28 | 3 / 36 | 6 / 44 |
| 3 seconds | 0 / 28 | 0 / 21 | 0 / 14 |

The desktop test uses the one-second lead and restores the same SQLite checkpoint with the first daughter still developing. The next generation changed six races from 15 to 30 stock brought home. An opponent who leaves early enough can still take every crop. Arriving first in a race also has less value if the pantry is full.

Add a wet-weather race 75 seconds after every dry start, with simultaneous departures. Sun followed by Mixed kept the dry trip at eight seconds and cut the wet trip from ten to nine. It earned 36 stock over twelve races, compared with 30 for one Sun. Total stock ended at 49 against 50. The extra harvests alone did not recover the investment.

Previously a single Sun or Shade reached the speed cap. The new speed adjustment is the signed climate score multiplied by 0.0009 plus 0.000025 times its absolute value, with the sum of the two coefficients evaluated before multiplication. This is a game tuning curve. The runner compares it with the previous curve, a lower linear coefficient and a quadratic curve on 288 clear paths from 16 layouts, six gates and three vegetation types. Repeated Sun selection improved the dry time on 183, 159, 147 and 36 paths in generations one to four respectively with a zero random draw. The earlier cap improved zero paths beyond the first generation. Each count treats all paths equally. Actual layout, competing arrivals, sampling variation and weather determine the payoff.

## Remaining limitations

Each occupied district has a shared field. The family disappears upon takeover and works only through one local worker post. No independent branching, geographically distributed family tree, recognition, speciation or AI mating policy is implemented.
