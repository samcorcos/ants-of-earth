# What players can learn from worker shape

15 December 2026 · AI source and image review against `742ff30` and a desktop rendering prototype. No human scientific signoff. The game shows four stylized examples. Identifying an unknown specimen would take more evidence.

## What to look for

Watch a sister emerge in the nursery, then follow an adult at ground level. A larva is a legless grub. The outline of a worker is already present in the folded pupa. The pale ant that unfolds her legs is an adult. Her cuticle darkens as it hardens. She does not grow into a larger adult when assigned to carry or defend.

For the strongest comparison, view workers from the side and count the raised parts of the narrow waist between the leg-bearing body and the large rear segment group (gaster).

| Worker | Trait to keep visible | Limit |
| --- | --- | --- |
| Pavement, *Tetramorium immigrans* | Two nodes, dark body, nearly square head in full-face view, enlarged antenna tips | Close relatives can look extremely similar. Color alone is unreliable. |
| Red wood, *Formica rufa* | One upright scale, rusty middle and dark gaster | A red team marker identifies allegiance. It cannot identify species. |
| Red harvester, *Pogonomyrmex barbatus* | Two nodes, rust-colored body, fine curved hairs under the head | The beard is a brush of hairs. At a distance it can disappear. |
| Leafcutter, *Atta cephalotes* | Two nodes and prominent paired spines on the middle body. Large workers have disproportionately broad heads with two rear lobes. | Larger heads belong to different workers. Two meals producing an enlarged worker is a game shortcut for development. |

Keep the natal body through job changes and transfers. Colony-level strategic choices and fictional crosses in a campaign cannot justify reshaping an already emerged worker. A worker has six legs attached to the middle body (mesosoma), two elbowed antennae and paired jaws. The simplified models omit small joints, most surface sculpture and individual facets of the eyes.

## Measurements checked

**Pavement.** I extracted the `wkr.wide` table from [Tim Szewczyk’s Swiss ant traits data](https://github.com/Sz-Tim/CH_traits/blob/cadc10125495f29b603a5dc921a740850e7d2f62/data/trts.rds). Filter `SPECIESID == "Tetr_immi"` and `unit == "mm"` and take the median of each column across the 34 workers in 10 tubes. The [author’s notebook](https://github.com/Sz-Tim/CH_traits/blob/cadc10125495f29b603a5dc921a740850e7d2f62/docs/trait_distributions.Rmd) names the traits. The [data warning](https://github.com/Sz-Tim/CH_traits/blob/cadc10125495f29b603a5dc921a740850e7d2f62/data/README.md) explains why original folder labels can misidentify *Tetramorium*. I used the processed species field. The sample represents Swiss material and gives workers equal weight regardless of colony.

| Measurement | Median in mm |
| --- | ---: |
| Head width × length | 0.861 × 0.871 |
| Mesosoma width × length | 0.551 × 1.011 |
| Scape (long first antenna segment) | 0.652 |
| Hind femur and tibia | 0.747 and 0.632 |
| Middle femur and tibia (33 observations) | 0.640 and 0.510 |

Observed head widths span 0.692 to 0.983 mm. For art, divide the medians to get head width close to head length and a scape about three quarters of head length. Walking stride and contact with the terrain take priority over matching all segment lengths. The nursery enlarges each stage separately.

**Leafcutter.** The [Colombian field project’s *A. cephalotes* head photo](https://github.com/fernandoGarcia21/Atta-Realized-Niche-Breadth/blob/e190239cd8acbcff3d9dbbd302d1de1653f57ab8/extras/Figure_1/original_images/Fig1A_Atta_cephalotes_head_original.jpeg) shows a strongly indented rear margin, reddish lobes and dark jaws. In that projection the head spans roughly 5.7 small grid intervals across and 4.4 from back to front excluding the jaws. This gives a visual reference near 1.3 for one broad head. The photograph alone does not establish caste, natural size range or the developmental effect of diet.

**Evidence limits.** I checked the [external anatomy atlas description](https://github.com/EAnathos/ant-anatomy/tree/9f518467673c9c16f84cedd78f34e82a00adb6e6) for composite worker anatomy and [Small Republics, slide 13](https://github.com/Gchism94/talks/blob/97329c3235c4b92cec05190e576a45c2046dc15c/docs/small-republics/index.html) for stage order and worker care. Both are teaching materials. The species marks above also draw on general entomological knowledge. I could not verify all four species against museum series. In particular the available [GlobalAnts extract](https://github.com/Sz-Tim/CH_traits/blob/cadc10125495f29b603a5dc921a740850e7d2f62/data/lit/GlobalAnts/GlobalAnts.csv) included *F. aquilonia* and *P. badius*. I excluded their measurements from the wood and harvester recommendations. Exact spine lengths, hair arrangement, pigmentation, cocoon frequency and cuticle hardening times remain unverified.

## Desktop image review

- The nursery sequence through Worker 04 showed a small head on the curled larva, folded limbs and darkening eyes in the pupa, then six extended legs and two antennae on the pale adult. The wood ant’s silk covering is indicated by nest art and text. Its magnified view shows the ant inside.
- In the first ground-level comparison, a front leg seemed to grow from the cheek. The revised side views of all four workers, including a larger leafcutter raised with extra food, move the visible joint back behind the head. The new antenna elbows and pointed spines read more clearly.
- In an oblique view carrying fruit, knees on the far side can look like spines. Use a side view and watch the worker walk before comparing dorsal spines. These observations cover the prototype stills and walking frames inspected, without certifying every camera angle or later render pass.

[Compare five workers in matching desktop game frames](worker-comparison.jpg). The left column uses the earlier model. The right shows the revised workers in motion on the same trails.
