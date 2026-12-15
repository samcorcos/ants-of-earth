# One chunk or two portions?

AI literature and data review for the proposed pavement-ant drag. No human myrmecologist has signed off. **The most defensible lesson is that a trail an ant can follow may be impassable to the food she is moving.** The strongest experiments I could inspect used other ant species. I found no direct evidence for a pair of *Tetramorium immigrans* moving this particular prey, for its yield or for a universal rule at the nest entrance.

## A decision worth playing

A dead beetle holds several possible meals. Keep the existing option to separate two small pieces at the find. Either worker can get one home if the other is interrupted. Offer a second choice when at least three portions remain. Two workers detach one larger chunk and drag it home together. On open ground a successful drag can return more food per journey. A tight turn, a rival or a hot surface can expose both workers and delay the entire meal. The full beetle can remain visible because they took only a piece.

**Conditions.** A cohesive piece with good places to grip makes sense for a shared haul. A friable piece, a tight route, urgent hunger or a risky crossing favors separating smaller portions. These are design hypotheses. Increasing carrier numbers with load weight has direct support. I could not verify that these pavement ants compare routes and deliberately cut up beetles in response to those particular conditions. Three portions represent extra material removed from the site. The ants' effort does not create food.

**Steering.** Give the shared object a position and footprint. Attach both workers at its edges and let one pull backwards while the other lifts or steadies the load. Follow a route wide enough for the object. At a snag, a small sideways attempt or backing away before turning makes the cost of the obstacle legible. A new helper may alter direction. There is no evidence here for one permanent captain. The player can select a route as a colony management aid.

**Interruption.** A brief stop, change of grip or new direction fits the observed behavior. If a carrier has to flee, leave the one chunk at the point of interruption with the surviving worker. Allow a replacement to arrive, or let the survivor abandon it or salvage a small piece. This is a proposed recovery rule. The experiments below cannot specify a rescue deadline or whether a given pair would resume. A severed pair must never deliver two copies of the chunk. A lost load should cost the three portions already removed.

**At the nest.** Let a narrow entrance stop the chunk. Show the pair separating it at the lip and taking it inside, or use a short processing timer before the pantry credit. This is a game convention. In the obstacle experiments a small opening led **toward** the nest. It was an experimental barrier. Those experiments did not follow an edible object through an actual nest doorway, establish that prey must be cut there or measure how much food the brood received. A player can learn why object width matters without being taught an unsupported processing ritual.

## What I checked

- [Gelblum et al., eLife 2020](https://doi.org/10.7554/eLife.55195), [publisher XML](https://github.com/elifesciences/elife-article-xml/blob/master/articles/elife-55195-v3.xml). Researchers studied *Paratrechina longicornis* at two nests in Rehovot. The ants carried a food-scented ring of 1 cm radius through fields of obstacles. Figure 3 and the surrounding text describe non-carriers exploring near a delayed load. The authors discuss temporary steering by newly attached, informed workers based on previous work. A scented ring is a good probe of motion. It cannot tell us when ants choose to dismantle edible food.
- [Ron et al., PLOS Computational Biology 2018](https://doi.org/10.1371/journal.pcbi.1006068), [article text inspected](https://github.com/slab-itu/HTSS/blob/3f941a7c00c0b495b715ab90b61aaaa27408e3c4/data/Data_files/PLOS_XML/2234.txt). An ant could walk through a narrow opening that blocked the cargo. Following the route to that opening could keep the load near it. Groups also moved back and forth along the barrier. Size affected motion. The apparatus in Figure 8 prevented passage around the ends. Do not infer that the researchers saw every load find a way home.
- [Carlesso et al., Proceedings B 2024](https://doi.org/10.1098/rspb.2023.2367), [author archive](https://github.com/DanieleCarlesso-Research/WeaverAnts_CooperativeTransport/tree/9535683a25efea60ebb281ebf4f527bc92f099a5). I inspected the analysis notebook and datasets. In the authors' interpretation, weaver ants can reach directional consensus without a single leader. A corridor offered alternatives to left and right. The groups slowed and stopped more often inside the corridor. That is a useful contrast with the temporary steering described in longhorn crazy ants.
- [Driver-ant field study, master's thesis repository](https://github.com/huberseb/dorylus_prey/tree/42ee678639f7a8d9a9e44bc176d28584aba03683). The archive abstract associates cooperative carriage with larger prey in two *Dorylus* species. This is a field comparison from other taxa. I could not verify a peer-reviewed publication of the analysis.

### Rechecking the corridor cost

I paired rows of `FinalData/allAnalyses.csv` by `RepName` in the Carlesso archive. For each weight there were ten trips with a record both inside and outside the corridor. Using the authors' `speed` and `stopspersec` columns, I counted the paired directions of change and took medians across trips in each position. Stop rates account for the different amounts of time in each part of the trip.

| Load | Trips slower inside | Trips with higher stop rate inside | Median stops per second inside | Outside |
| --- | ---: | ---: | ---: | ---: |
| 0.3 g | 10/10 | 8/10 | 0.070 | 0.021 |
| 1.3 g | 9/10 | 8/10 | 0.099 | 0.063 |
| 3.5 g | 10/10 | 10/10 | 0.167 | 0.101 |

These descriptive counts are not 30 independent colonies. They support making obstacles consequential without setting the game's speed from a weaver ant measurement. [The pavement dossier](pavement.md) describes how carrier numbers varied with load weight.

Further leads cited by Gelblum et al. include Czaczkes and Ratnieks' 2013 review *Cooperative transport in ants and elsewhere* and their [2011 study of food orientation in Pheidole oxyops](https://doi.org/10.1007/s00040-010-0121-2). I checked the references, not the full papers.

## Suggested field note

> In experiments, longhorn crazy ants could walk through a gap that blocked their shared load. Weaver ant groups stopped more often inside a corridor than beyond it. Here our pavement ants can drag one big piece or take smaller portions. Check the narrowest turn before committing both workers.

## What the player sees in Pull three

15 December 2026 · AI source review of [the implementation](../src/drag.js).

**Keep the lesson about width.** [Gelblum et al.](https://doi.org/10.7554/eLife.55195) describe gaps between cubes which individual longhorn crazy ants could cross while a shared load could not. In the game two pavement workers wait for both grips and follow a path with extra clearance. The pathfinder knows the obstacles in advance. A real team can get trapped, back up and receive directional information from newcomers. [Ron et al.](https://doi.org/10.1371/journal.pcbi.1006068) explicitly model this information arriving with new carriers. Ignoring a player's marked path is a control rule. It would be misleading to teach that real teams ignore trails.

**Count what reaches the pantry.** At the gate two portions go in with their carriers. A free worker must collect the third before it spoils. Losing a grip out in the yard leaves one piece to recover. Pair size, clearance, timing and cutting at the entrance are game rules. These studies cannot establish a fixed team or processing ritual in *Tetramorium immigrans*.
