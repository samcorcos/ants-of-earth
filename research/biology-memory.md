# Who knows about the peach?

15 December 2026 · AI review of the working tree based on `fc497e3`. No human myrmecologist has signed off. I checked three researcher archives, calculated descriptive counts and replayed the game. None of these experiments establishes a timing, scent lifetime or lifting threshold for Fair Oaks pavement ants.

## A prediction a player can test

**Returning empty-handed can change another worker’s first destination.** On seed 42 beneath the oak, choose Discovery under Recruitment in Orders. Keep Worker 01 under direct control. Walk to the plum west of home at the start, go home at 0:10, and walk to the peach at 2:39. Use ground movement and leave both foods intact. Return at 2:49. On a second run, wait at the peach until 2:58 before heading home. Watch Worker 02 emerge at 3:00 and check her assignment in Workers.

| Order and return time | Peach report reaches gate | First destination of Worker 02 | First food stored |
| --- | --- | --- | --- |
| Discovery, 2:49 | 2:52 | Plum | 3:32.3 |
| Discovery, 2:58 | 3:01 | Peach | 3:16.2 |
| Old trail, 2:49 | 2:52 | Peach, following a nest report | 3:16.2 |
| Old trail, 2:58 | 3:01 | Peach, checking an untested patch | 3:16.2 |
| Colony map, either | Uses live counts | Peach | 3:16.2 |

These are scripted simulation times. The experiment uses ground coordinates (315, 1173) and (1460, 1060). Clicking the fruit itself orders a pickup and changes the result. The early plum report has expired by the first emergence. At 2:59, both patches are on the map, no food has been carried, and no loaded worker has left a scent trail. Under either experimental policy Worker 01 has observed 11 sugar at the peach. Only the early return has shared that observation. Discovery favors checking the other patch, costing 16.1 seconds before food reaches the pantry. A late report cannot redirect a trip already underway.

The old reason text told the newborn she remembered a harvest. She had never visited, and nobody had harvested anything. The inspector now distinguishes “Following a nest report” from “Remembering my visit.” The distinction is covered after a save and reload in [the recruitment tests](../tests/recruit.test.js).

## Three lessons worth keeping separate

**Personal experience.** [Wystrach and colleagues, Current Biology 2020 data](https://github.com/awystrac/Rapid-aversive-and-memory-trace-learning_Current_Biol_2020/tree/91623b22b3f03dfa209e8a69b7655fa2575aaae4) tracked individual desert ants across repeated encounters with an obstacle. In `Melophorus_Individual_Data_computed.csv`, ant 53 fell on trials 1–3, detoured on trial 4, fell again on 5–6 and detoured on 7–15. The archive distinguishes crossing a provided bridge from detouring. This is one individual trajectory. It illustrates why remembering an experience need not mean perfect performance. The game’s Repeat command assigns one ant to a known location. The player can assign a new worker who has never visited, so Repeat alone provides no evidence of individual route learning.

**Public scent.** In [Krapf and colleagues’ pheromone assays](https://github.com/KraPat/PheromoneAssays_Tetramorium/tree/8b04e5796825d9010edc96a2b0f257bfafcc16de), I compared the artificial pheromone side with the direction chosen in the `Assay_AboveBelowground` sheet. Of 184 trials, 144 choices matched that side, 16 went the other way and 24 had no decision. This is a cue that many workers followed under those conditions. The data inspected do not establish the identity of the playable species or show that ants transmit exact stock counts. In the game, food odor, the pale green record of loaded traffic, and local recruitment scent serve different purposes. Old trail and Discovery keep personal observations for up to 120 seconds. Loaded traffic can add local scent with a 30-second half-life. Discovering a location updates the shared map immediately. The default Colony map also knows current amounts. A player-drawn route is an order, and an archived route is a player record.

**Helping with prey.** [Carlesso and colleagues’ weaver ant archive](https://github.com/DanieleCarlesso-Research/WeaverAnts_CooperativeTransport/tree/9535683a25efea60ebb281ebf4f527bc92f099a5) includes a corridor experiment following a shared object. In `carrier_number.csv` I averaged the number of carriers within each replicate, then gave each of ten replicates per weight equal weight. The means were 5.6, 10.8 and 15.8 ants for 0.3, 1.3 and 3.5 g. In the game, two workers meet at the beetle and each can bring back a separate portion. Interruption can cost one return. This split leaves no shared load to steer. The separate Pull three order keeps one shared piece on a wide path to the gate. See [the cooperative transport review](biology-transport.md). On seed 42, accepting the paired lift brought protein home at 3:53 and left three known patches at 8:00. Leaving the scout out and waiting brought protein at 6:45 and revealed eleven patches. The tradeoff is a fast meal versus more exploration.

## Suggested prompts

- **Scout** · “A scout can bring news home empty-handed. In Discovery, watch which patch the next worker checks.”
- **Old trail** · “A strong trail can lead to an empty patch. Check when the last report came in.”
- **Paired lift** · “Two workers can break off two portions. Call her back for food now or let her explore.”

Run `node --test tests/{paired,recruit,adaptive}.test.js` and `node tests/paired.js` for the checks and paired opening comparison. All 16 tests passed on the reviewed tree.

## What a daughter nest can inherit

15 December 2026 · AI review of the proposed scouting investment.

A useful distinction for players is **a tendency to search versus knowledge of a place**. In this model a daughter nest can start inclined to check recently successful directions. It still needs deliveries on its own ground to establish those directions. A parent's Orders preference, carrier memories and food map do not cross in the founding flight. The option changes a search default independently of the four size loci. It cannot establish a scouting gene, a male scout caste or a real queen's ability to pick her daughters' search algorithm.

A check on experience comes from [Wystrach and colleagues' individual records](https://github.com/awystrac/Rapid-aversive-and-memory-trace-learning_Current_Biol_2020/tree/91623b22b3f03dfa209e8a69b7655fa2575aaae4). In the Melophorus computed table for Figure 2, pair records by ant number for trials 1 and 4 after trap installation. Of the 13 ants recorded on both trials, 11 fell on trial 1. On trial 4, five of those 11 fell again, five crossed the bridge and one detoured. The other two crossed the bridge on both trials. These repeated observations illustrate changing behavior within one lifetime. They do not measure heritability. Bridge crossings alone cannot distinguish learning from a lucky approach. The sample shrinks on later trials.
