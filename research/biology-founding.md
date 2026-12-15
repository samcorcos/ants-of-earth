# The first egg at Rose Garden

15 December 2026 · AI review of the working tree based on `fc497e3`. No human scientific review. This is a reproducible game comparison and a design recommendation. No new rules were added.

## Try the slower departure

Choose **Red wood ant** and **Begin with an established colony**. In Atlas, compare **Valley foragers** with the fourth option, **Colony budding**, to Rose Garden. Visit the daughter nest on arrival and select **Protect aphids**. When the garden first succeeds, tell the selected worker to **Dig**. Return her to **Auto** as soon as the chamber opens.

The slower trip won the race to a working honeydew supply. The queen arrived with enough workers to leave a tender on the stem while another provisioned the nest. The price was two adults from home and a full nursery. Without digging, the apparent boom at Rose Garden came entirely from brood already there.

### Seed 42 results

Both trips used the same Valley mating pool. Oak Hollow began with ten workers, 50 sugar and seven protein. Each departure cost ten sugar and two protein. Timings after landing use local nest age in simulated seconds. The final two columns were sampled six minutes after launch, so the slower trip had 15 seconds less time on site.

| Departure and decision | Travel | Garden success | Chamber ready | First new egg | Aphids lost | Local sugar |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary, dig after success | 35 | 223 | 269 | 100 | 6 | 11 |
| Bud, leave the nursery alone | 50 | 46 | — | — | 0 | 9 |
| Bud, dig immediately | 50 | 75 | 38 | 100 | 0 | 10 |
| Bud, dig after success | 50 | 46 | 83 | 100 | 0 | 12 |

The no-dig bud started with two workers, a larva and a pupa in four places. It ended with four workers and no new egg. **Count eggs laid since landing** before concluding that this nest is replacing adults. The ordinary flight can still be preferable if Red will arrive between 35 and 50 seconds or the parent cannot spare workers. The seed and orders matter. These outcomes have no claim to represent natural time scales or a universal optimal strategy.

To reproduce, use `campaign(mature(42).s,'guard')`, matching the game's established start. Clone before launch, call `launch(w,'garden',2)` or index 3, then step the active simulation, record history and call `advance(w,1/30)` each tick. Visit the first tick ownership becomes ours. Toggle `ecologyOrder(s,'policy')` once, issue `dig` according to the table, then `auto` on the first tick with a new room. Record `s.ecology.success`, the first egg in `s.brood` and `s.ecology.rose.lost`. No added workers, forced predator encounters or injected stocks. The seven checks in `tests/budding.test.js` also passed.

## What to teach through that choice

**Make dependence visible at departure.** A bud moves actual workers whose careers predate the new queen’s first local brood. The three ordinary wood ant flights currently materialize one worker automatically. Label the shortcut as a compressed start after obtaining worker help. For the bud, show “Two workers leave home. One can protect aphids right away. Dig before the first egg.” At the stem, the player can see exactly why two workers matter.

**A later alternative worth testing** is a dependent founder at a site with an existing compatible host workforce. A queen entering a host nest can depend initially on workers of another species. Model that as one temporary, visibly distinct host worker caring for the queen’s brood. Her labor ends as the new workforce replaces her. She contributes no inherited size or climate variants to the queen’s offspring. Offer a bud at neighboring sites when the parent can spare workers. A founding decision would then trade a scarce destination opportunity against immediate labor at home. Keep an attainable first destination and show its conditions before spending provisions. Requiring two completely idle workers for every flight could stall expansion.

**Keep the other lineages distinct.** A leafcutter’s ordinary start assumes the living fungal starter arrived. The extra investment buys crop progress. Additional larval food affects development in this model, leaving inherited alleles unchanged. Honeydew carries a sugar tag, so `src/lineage.js` currently grants a leaf on these returns too. Label such clippings as incidental plant matter or make the source matter. For pavement and harvester ants the first worker and two immature stages represent an already established nest. The shared egg timer, stocked sugar requirement and six-worker launch threshold are game costs. Avoid interpreting them as species-specific reproductive maturity.

**Keep scout initiative separate from the player's orders.** In `src/opening.js`, observing a beetle can make the paired lift available before the scout returns to the nest. The other worker learns the location through the shared map. An instant response to the button represents player coordination. To test actual local recruitment, compare a partner already within reach with one at the gate who must wait for an encounter or a returning scout. Keep the direct player command available and compare the cost of waiting. See [the empty-handed scout experiment](biology-memory.md).

## What the sources establish

- I inspected the University of York team's [2019 wood ant workbook](https://github.com/DanFranksYork/wood-ant-analysis/blob/353a2f617303c01acc51cf2deb066baf8d5b680f/data/wood_ant_data.xlsx), especially the Information and trails sheets. In colony 2a, N2 links to N3, N4 and N8. N3 and N8 have recorded foraging trails to T1, and N4 to T2. The [analysis methods](https://github.com/DanFranksYork/wood-ant-analysis/blob/353a2f617303c01acc51cf2deb066baf8d5b680f/Statistical_methods.md) distinguish nests from colonies. This is a concrete example of **polydomy**, one colony occupying multiple nests. It cannot tell us how these particular nests were founded or prove a specific *Formica rufa* host association.
- The [Small Republics presentation](https://github.com/Gchism94/talks/blob/97329c3235c4b92cec05190e576a45c2046dc15c/docs/small-republics/index.html) identifies the captive takeover example as *Lasius orientalis* with *L. flavus*, citing [Shimada and colleagues](https://doi.org/10.1016/j.cub.2025.09.037). I checked the captions and credits. A chemical takeover in that example cannot justify giving the same tactic to a *Formica* queen.
- The [Formica phylogeny](https://doi.org/10.1073/pnas.2026029118) and [dependent founding review](https://doi.org/10.1146/annurev-ento-120811-153643) remain reading leads. I could not verify the full texts here. Confirm species-specific host identity, queen behavior and founding pathways before implementing a host mission. The tested bud decision already works without those assumptions.

## Follow-up playtest with the live nursery

The Atlas now previews the two starts. Ordinary flights begin with **three of four places** occupied. In the red wood ant model, this skips the process of obtaining worker help. A bud starts **full at four of four**. The queen travels with two actual adults who leave the parent workforce. Both starts include a larva and a pupa in the compressed founding period. The game does not deduct that immature brood from Oak Hollow.

Select **Brood** in the header. The nursery tracks how many workers emerged from brood present at arrival, how many eggs were laid afterward and how many of those eggs produced adults. These counts are cumulative. Deaths and migrations change today's workforce separately. Earlier saves without an observed landing retain the usual nursery view. Inspect a worker who emerged at the new nest to see which group she belonged to.

In the same seed 42 start, the difference persisted through 680 seconds after launch. Times for the first worker from a new egg use local nest age and are rounded to seconds.

| Rose Garden decision | Adults remaining at Oak on departure | First worker from a new egg | Total adults at Rose | Adults from new eggs |
| --- | ---: | ---: | ---: | ---: |
| Valley flight, dig after success | 10 | 615 s | 5 | 2 |
| Bud, leave nursery full | 8 | None | 4 | 0 |
| Bud, dig immediately | 8 | 507 s | 7 | 3 |
| Bud, dig after success | 8 | 506 s | 7 | 3 |
| Bud, plan chamber on arrival | 8 | 507 s | 7 | 3 |

With a bud, **Plan next chamber** on arrival achieved the same worker count as the manual dig. It put a generalist to work early, delaying garden success to 75 seconds. Waiting for the first honeydew delivery before taking over a worker to dig let Rose secure the stem at 46 seconds. Both plans allowed the first egg at 100 seconds. Food mattered for the next step. The new larvae still needed protein and nursing.

To replay the five branches and try the three desktop checkpoints, run these commands from the repository root after installing dependencies. The last command uses Python Playwright and Chromium.

```sh
npm run build
saves=$(mktemp -d)
node tests/founding-run.js 42 "$saves"
python3 tests/founding.py "$saves"
```

The desktop check uses a real launch click, inspects the stalled nursery after both founding workers have emerged, then replays the moment the garden succeeds. **Dig with Worker 1** opens a chamber. The next egg brings occupancy to five of seven. In continued play, return the digger to **Auto** and watch for protein shortages.

## What the guided queen teaches

15 December 2026 · AI review of guided founding, Red flights and worker allocation. No human sign-off. The earlier seed timings describe an earlier build.

**Watch what travels.** The regular wood ant flight condenses the help a founding queen needs. In a bud, inspect the two accompanying workers’ careers. They were adults before the new nest existed. The connected mounds in the York study above illustrate why finding a second nest does not establish that a queen raised its workforce alone. In the leafcutter model, the founder brings a living fungal starter. The counter tracks edible servings. Even after the last serving is fed to a larva, workers can restore production. See the [fungal feeding check](biology-review.md).

**Mark a patch from above.** This is the player’s map pin. The newly emerged worker can go there because the player selected it, with no scout return or trail required. Compare her outbound journey with the scent laid after a delivery. The [Tetramorium choice trials](biology-memory.md) provide evidence for a directional cue. They cannot establish that a queen passes precise coordinates to a worker emerging weeks later.

**Count the meals and eggs separately.** In the condensed nursery, the pupa can emerge without another meal while the larva still needs feeding. Try bringing only sugar, then repeat with an early protein trip, feeding and excavation. The 140-second window and the bonus of up to two eggs reward making room and provisioning the colony. They do not establish a biological conversion between a larval meal and the queen’s next clutch. The [food notes](biology-cargo.md) explain why the same resource symbols can represent different diets.

**Watch which route goes quiet.** The Auto target at six adults budgets for 270 worker-seconds per adult. The temporary 15-second escort and the option to send free carriers through alarms expose a tradeoff between guarding, exploring and carrying. Workers with assigned duties keep them. These calculations belong to the game’s management system. No evidence reviewed here shows any individual ant tallying the pantry or planning on a timer.

**Contest Red’s stores.** An empty worker can take one portion from the exposed marker and disrupt preparations. Ten sugar and two protein represent what the colony invests in a nearby flight. The game does not model a queen flying with those loads. Neither an exposed cache nor the six-worker launch threshold should be taught as a natural requirement for a mating flight.
