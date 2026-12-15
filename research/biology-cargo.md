# What comes home from a trip?

AI review of the first five minutes, desktop cargo and field notes. No human scientific signoff.

## Liquid cargo

[Greenwald, Baltiansky and Feinerman, eLife 2018](https://doi.org/10.7554/eLife.31730) tracked fluorescent food inside individually identified *Camponotus sanctus*. I inspected the [publisher's full text](https://github.com/elifesciences/elife-article-xml/blob/master/articles/elife-31730-v3.xml), including Figure 1, experimental setup and the results on crop loads. The **crop** is a place to hold liquid food inside a worker. The researchers could see where food moved during exchanges. Recipient loads affected unloading and the forager’s own load influenced her tendency to leave on another trip. This offers a useful game prediction. Foragers with an abundant source should still slow down when their nestmates are full. A blind order to keep repeating a trip overrides that kind of feedback.

A visible bead of honeydew or jam in the enlarged view identifies a load for the player. It does not establish that a real worker always carries that liquid externally. Images reviewed included 2D and 3D peach, a 3D plum, jam and honeydew, and leafcutter fragments. The clipping and the colored load in one leafcutter trip represent a combined reward. A kitchen spill by itself produces no leaves.

## Species boundaries

The Social Fluids Lab [compiled literature table and legend](https://github.com/Social-Fluids-Lab/Macroevolution_of_trophallaxis2025/blob/b467848433835c76dc8f056a44a303d87e372e0c/SI_File1.xlsx) distinguish consuming sugary liquids from trophallaxis, a transfer of food or fluid between individuals. I checked the observed traits table, excluding the separate predictions.

| Playable species | Sugary liquids | Trophallaxis |
| --- | --- | --- |
| *Formica rufa* | Coded present | Reported |
| *Pogonomyrmex barbatus* | Coded absent | Reported, with a note that laboratory observations suggest rare adult exchanges |
| *Atta cephalotes* | Coded absent | Unspecified |
| *Tetramorium immigrans* | No matching row | No matching row |

The table summarizes particular records. A zero cannot establish that the species never drinks sweet liquids. Avoid borrowing the *T. caespitum* row for the pavement ant. The game uses sugar as a common energy score. For red harvesters, cool trips on dry ground can add seeds to the granary. Seeds can supply protein too. Feeding larvae from an insect resource is a game economy choice. For leafcutters, a returning sugar delivery can add a clipping up to the stock limit. The resulting fungus supplies meals for larvae.

The harvester plate's locations come from [Helms Cahan and collaborators, Table S1](https://github.com/shelmscahan/HelmsCahan_Pogonomyrmex_pop-gen/blob/f56412f3f8ff8ab382fc9472ef636da265266e53/Table%20S1.xlsx), including *P. barbatus* workers sampled at Laredo, Texas and Torreón, Mexico. The [Das and Gordon archive](https://github.com/dasbillu/02_bead_data/tree/830c94c3781f1c723a5ebe35353866da692bdc3f) covers allocation to foraging and refuse removal.

## What a first-time player can check

Seed 42 under the oak with Auto enabled for Worker 01. Sampling at whole seconds, all four species have the first plate immediately, then a delivery at 87 seconds, a larval meal at 97 and a second worker at 180. The pale green dots are recent loaded traffic. A player can retain the location after dots disappear. Old trail in Orders tests whether workers favor a scented route. A pair working a beetle can return separately, one portion each if at least two remain. [Prior review and primary data](biology-memory.md) cover the distinction between this behavior and hauling one object together.

## A full pantry changes the next trip

Run `node tests/crop-run.js /tmp/before.json`. The shared opening fixture earns the first colony. Choose wood ants for the campaign, launch into Pantry Lane, teach the jam route, raise seven workers, guard all three entrances, and dig a second chamber. Red settled Rose Garden but has yet to send a queen to the Creek. At kitchen age 750, invest in heavy sires, send a queen to the Creek and fund the next flight. There are now 45 sugar, zero protein and one egg. The optional save starts here with Jam focused and Hide at breakfast active.

Open Lineage, expand Full crops and select Respond to full crops. Watch workers meet at the pantry, then watch the nursery. A local returner who meets a sister carrying sugar or recently fed can suspend her own sugar Focus for up to 90 seconds while the reserve is met. Repeat and export packing stay in effect. Other workers can keep going. This is an appetite cue recorded at delivery. No food is created or counted twice. It borrows feedback from the carpenter ant study above. Neither this timing nor these eligibility rules were established for red wood ants.

Seed 42, paired runs with a hatch at +52 seconds and a successful Creek landing in each.

| Standing orders | First protein stored | Larva fed | Sugar at +150s |
| --- | ---: | ---: | ---: |
| Balance with Hide | +40 | +73 | 52 |
| Jam with Hide | +84 | +93 | 130 |
| Jam with Hide and full crops | +40 | +62 | 76 |
| Jam without Hide | +104 | +113 | 111 |

Compared with simply keeping Jam focused through the quiet period, crop feedback gained 31 seconds on feeding but cost 54 sugar. Balance fed 11 seconds later than crop feedback and stored 24 less sugar. A player worried about a long sugar shortage can prefer the more aggressive harvest. A player preparing the next cohort can let returning workers shift to prey. The comparison covers one scripted opportunity. Other timings can reverse the traffic advantage. A 45-second pause in an earlier experiment synchronized the next wave with breakfast and the jam was wiped out.
