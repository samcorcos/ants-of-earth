# Which workers inherit a projected climate?

**Top teaching risk.** Applying a 250-generation projection used to change the energy cost of a living worker while she was still carrying the same load. Even a pupa one tick from emergence could count as evidence of adaptation. A player learned to press the button just before a birth. Yet the queen succession screen already taught that an earlier egg keeps its parents. This review updates the projection findings in [the earlier frontier audit](biology-frontier.md).

## Play the choice

Start in Pantry Lane with seven workers and seven beds. In Lineage choose Dry ridge, Isolate and apply a projection. Compare the resident workers with the projected family. Keep the sugar or spend one more to plan a chamber. The queen needs space for a new egg. A sister still needs to feed the larva.

All previous workers and developing brood retain the traits they inherited. The projection sets the population profile for later eggs and flights. Repeating a projection cannot change an egg already laid. Older saves keep their stored traits, since the original climate of an already projected worker cannot always be reconstructed. The next projection records a baseline.

| Seed 42 at Pantry Lane | Resident workers | Climate adjustment to colony demand |
|---|---:|---:|
| Before projection | 7 | −0.35 worker equivalents |
| Immediately afterward | 7 | −0.35 |
| No extra room, 480 seconds later | 7 | −0.35 |
| Plan a chamber, first emergence at 341 seconds | 8 | −0.42 |

The seven adults each save 5% of baseline upkeep. Worker 08 saves 7%. Adding her still increases the total food bill. Body size and other costs are separate. Both runs reload at 30 seconds. These numbers come from a scripted save, not human playtime.

```sh
node tests/campaign-run.js trail --seed 42 --hold-creek --legacy-start --at 1450 --save /tmp/fork.json
node tests/projection-family.js /tmp/fork.json
npm run build
python3 tests/projection.py
python3 tests/projection.py /tmp/fork.json
```

Desktop Chromium at 1024×720 verified worker inspection after a reload and a direct order to plan a room. In the regular seed 42 campaign runner all eight finales remained winnable. The wet and dry branch mission completed at 1,102–1,131 simulated seconds after expansion started. The Trail controller waited ten seconds for an occupied approach before closing a bank. Both wood ant endings also passed with the crop response enabled.

## Evidence and boundaries

This is an AI review of primary study archives. No human myrmecologist reviewed these changes.

* The [acorn ant overwintering study](https://github.com/eprileson/Acorn_Ant_OvW/tree/dd00006d04ba5381889ec8a6564bc86183b1d5fc) describes common garden rearing and separate measures of heat tolerance, cold recovery, metabolic rate and survival. I counted 367 observations across 41 colony identifiers in [the heat dataset](https://github.com/eprileson/Acorn_Ant_OvW/blob/dd00006d04ba5381889ec8a6564bc86183b1d5fc/data/OvW_CTmax.csv). Individual values overlap across rural and urban samples. The observations share colonies and cannot be treated as 367 independent tests of genetic adaptation. The game uses one inherited climate score and abstracts its effect as sugar demand. The study does not establish that rule. Real workers can also change their physiology in response to conditions during their lives.
* [Helms Cahan and colleagues, Evolution 2022](https://github.com/shelmscahan/HelmsCahan_Pogonomyrmex_pop-gen/tree/f56412f3f8ff8ab382fc9472ef636da265266e53) provide a population genomics study archive for multiple origins of hybrid lineages in harvester ants. The game's seasonal overlap threshold models one possible barrier to mating. Neither that threshold, a scent mismatch, nor four worker size loci can diagnose a real species boundary. The shared four-locus model omits mutation and does not simulate this hybrid system.
* A projection is a hypothetical population applied to a living yard. It does not simulate 250 complete colony histories or the replacement of each queen. It changes climate preference, flight timing and a neutral marker. The existing size pedigree, workers’ personal memories, founding events and recorded queen changes retain their own histories.
