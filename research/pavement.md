# Field dossier — pavement ants

**Working candidate** · *Tetramorium immigrans*, an introduced pavement ant. Two rival nests of this species could share one set of rules. Distinguish colonies with map symbols and trail markings. A rival's red overlay conveys allegiance, not body color.

The [design review](https://github.com/samcorcos/ants-of-earth/issues/1) is the source of these leads. Direct access to AntWiki and PubMed Central returned HTTP 403 during preparation. The species identification, locality and transfer of behaviors across taxa remain open. Treat the following as design hypotheses pending primary-source review. The table describes intended tests, not a list of implemented features.

## Predictions to play with

| What a player might notice | Biological basis and limits | What to test in the game |
| --- | --- | --- |
| The next worker emerges even if I miss my first delivery. | Ants undergo complete metamorphosis. Feeding occurs in the larval stage. A pupa has already finished eating. The opening starts after the queen has raised her first cohort. | Separate the timer for an existing pupa from feeding the next larvae. Show larvae and pupae separately. Repeat the opening with and without food. |
| Fruit can sustain foraging while brood growth stalls. | A general [nutrition review](https://arxiv.org/abs/2005.03432) is a starting point for investigating colony demand. Adult activity draws on carbohydrate energy and growing larvae need protein. Insects and fruit are mixtures. | Keeping two counters simplifies nutrient balance. Compare spending a second worker on fruit with diverting her to prey while reserves last. Never imply that real larvae require only protein. |
| A recruit takes my detour. After a patch runs dry, the traffic lingers and then thins. | [Collignon and Detrain](https://pmc.ncbi.nlm.nih.gov/articles/PMC2842817/) studied recruitment under the name *T. caespitum*. Verify the population and taxonomy before attributing the findings to *T. immigrans*. [Beekman and colleagues](https://pmc.ncbi.nlm.nih.gov/articles/PMC55516/) studied colony size and trail use in Pharaoh's ants, a different genus. | Try leading one recruit, then reinforcing a route through repeated traffic. Following an exact recorded path, the trail's lifetime and any traffic threshold are game choices. Separate a food odor from a worker-laid trail. |
| The same species competes at a crossing. | [AntWiki's species account](https://antwiki.org/wiki/Tetramorium_immigrans) is a lead for nesting sites, diet, territoriality and founding. Worker jobs can change without any change in anatomy. | Let players observe a rival carrying food home. Avoid turning every encounter into an automatic fight. A worker assigned to defense remains a worker. |
| An outpost keeps moving supplies but cannot replace a lost queen. | Check queen numbers and colony founding at the species level. A satellite chamber may depend on the parent nest. A queen that founds after a mating flight can start an independent colony. | Keep ownership, shared food routes and ancestry distinct. Reserve budding with workers for species with supporting evidence. |

## Verified comparison • why call a second worker?

Carlesso and colleagues studied **weaver ants** transporting loads in a corridor experiment. They report that heavier loads attracted more carriers. The [authors’ research archive](https://github.com/DanieleCarlesso-Research/WeaverAnts_CooperativeTransport/tree/9535683a25efea60ebb281ebf4f527bc92f099a5) contains their analysis and data for *Leaderless consensus decision-making determines cooperative transport direction in weaver ants* ([dataset DOI](https://doi.org/10.5281/zenodo.12738277)).

We checked the corridor section of `FinalData/CooperativeTransport_code.Rmd` against `FinalData/carrier_number.csv` in the linked archive. For each trial (`RepName`), average the recorded carrier counts (`NAnts`) across observations. Then take the median of the ten trial means at each load weight. This descriptive check gives about **6.0, 10.4 and 16.1 carriers** for loads of **0.3, 1.3 and 3.5 grams**, respectively. Repeated counts from one trial contribute only one mean.

In [the game](../src/sim.js), a worker at a beetle waits for a partner. They can then carry separate portions home. The two-worker threshold and split loads are design choices. These weaver ant observations provide a comparison for the cost of committing more foragers to large prey. They do not establish how *T. immigrans* recruits or transports beetles. Try leaving a worker on fruit when sugar is low and diverting her to the beetle when stores can cover the trip.

## Before claiming a Fair Oaks population

1. Search [AntWeb](https://www.antweb.org/) and [iNaturalist](https://www.inaturalist.org/) for *T. immigrans* near Fair Oaks in Sacramento County. Record the taxon, date, public record URL, identification confidence and broad locality. Respect obscured locations. Check older records labeled *T. caespitum* for later redetermination.
2. Verify a local identification with a curated specimen or a specialist. Regional presence alone cannot establish occupancy of a particular yard. Until then, describe the setting as a plausible scenario.
3. Check founding, adult maturation and food recruitment against primary studies from identified populations. Preserve study temperature, colony size and life stage when recording measured rates. Compressed development, walking speed and time of day have separate game clocks.
4. Validate temperature and substrate claims before assigning a thermal limit. A shaded crack offers a route choice even without a numeric heat threshold.

The cues in [the audio module](../src/sound.js) are original synthesized player feedback. They make no claims about ant vocalizations or human audibility at this scale.
