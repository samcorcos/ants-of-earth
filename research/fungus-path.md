# How two leafcutter gardens teach a colony

A foundress carries some of her maternal cultivar. Her workers collect plant fragments to feed that fungus. A second crop does not spring from uncolonized fruit. In the game, a fruit delivery stands in for returning with some plant substrate. Two sites, worker staffing thresholds, accelerated mold growth and the 12-protein provisioning limit are design choices. See [Mueller et al. on ant agriculture](https://doi.org/10.1126/science.281.5385.2034) for the relationship between ant and fungal lineages.

## White terraces

Staff Oak Hollow with two Nurses. Bring three leaves from fruit and start a deep bed in Lineage. One Nurse can grow it, but without a weeder the third crop at Oak is at risk. Trimming keeps the first crops while forfeiting this batch as proof. Try again on a fresh bed. Have two Nurses underground when a deep crop matures in a second nest.

Once learned, a weeding partner halves the normal staffed rate of mold accumulation. At the regional White bloom ending, two Nurses underground can replant a garden for one leaf instead of two. The same cost applies to the local Lineage controls. During a nonregional trial the pair can save one leaf from a spore shower. Weeding keeps labor off the trails.

## Living cuttings

At each nest, guide a worker home from two distinct fruit patches. Keep her under direct control until both deposits finish. A Nurse must tend a fresh crop after the second delivery and set aside two spare leaves with a piece of the cultivar. This works with an ordinary or a deep harvest. Stored protein alone cannot produce a starter.

After both nests succeed, automatic workers can prepare one starter per garden. In the Garden in exile trial a living starter pays for two of the four leaves needed to rescue a cutting. The starter is consumed and the three-sugar cost remains. Keeping that reserve ties up leaves that could grow food immediately.

## How excess food leaves the garden

Across two policies in the [hunting study](hunting.md), a staffed Oak garden ended ten hours with 1,146 protein. Choosing either garden path now limits new protein from fungal crops to filling the first 12 spaces. Excess growth goes to a separate compost heap as spent substrate. No previous stock is discarded. Players can switch to Adult crop to turn future growth into sugar.

## Reproduce

Run `node --test tests/fungus-path.test.js` for local mechanics and `node tests/fungus-path-run.js` for both branches from a seed 42 post-heat colony. Both start a flight to Pantry Lane. The initial isolated integration earned White terraces after 334 seconds and Living cuttings after 667 seconds. The first used Nurses 2 and 3 in both gardens. The latter used Worker 1 to deliver clippings with Nurse 2 maintaining each cultivar. More of the time on the latter route went into finding another fruit than into growing the fungus.

## Losing a site or changing plans

An intact Oak garden and another living nest can teach White terraces. If Oak is lost, any two surviving gardens can do the work. One must finish the full, untrimmed bed and a different one must harvest with two Nurses. Living cuttings can likewise use two surviving daughters. When a player changes the training choice before completing it, previous trial harvests and guided deliveries no longer count. A committed starter cannot return its leaves to the loose pile.

## A serving from the cultivar in every meal

The queen supplies the living cultivar and the starting garden gives four food portions. Each larval meal needs one fungal serving and one unit of the generic protein resource, representing other provisions in the game. A second meal for a larger sister consumes both a second time. Stored prey cannot substitute for growth of the garden. In nature the colony uses plant substrate to grow a fungus, and the game resources simplify its diet.

Ordinary and deep beds both replenish servings, up to eight. Each brood crop yields two servings. Each adult crop yields one. If stores fall to one serving, an automated General can tend a crop without changing jobs permanently. If there are no leaves, workers prioritize a fruit run even if the sugar goal has already been met. Specialized jobs remain a choice. To recover from a paused nursery, leave a General on Auto or assign a Nurse with someone available to collect fruit.

Run `node tests/fungus-first.js` to try three fresh starts. The only orders are Auto and planning the next chamber as the workforce grows. Across the first 1,400 seconds the first tests yielded the following.

| Seed | First crop (s) | Six workers (s) | Crops | Larvae fed | Seconds with larvae but no servings | Workers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 42 | 465 | 752 | 5 | 12 | 0 | 12 |
| 17 | 359 | 637 | 6 | 14 | 0 | 13 |
| 73 | 527 | 708 | 6 | 14 | 54 | 13 |

The 54-second pause ended when a General grew a crop. In a matched earlier build seed 42 reached the same worker count and feedings without growing a single crop. The extra duty now takes about 301 worker-seconds at this start. In a separate test assigning one Nurse when the workforce reached three, the garden yielded 17 crops and temporary shifts were unnecessary.

## From training to the final harvest

Run `node tests/fungus-mastery.js` for two entire seed 42 campaigns, or add `terrace` or `cuttings` as an argument for one. The controller trains in the first two gardens and continues in the same world. It selects for dry conditions at Pantry Lane, leaves room for a new worker and waits for a productive wet branch. It verifies that the selection and training chapters are both earned, holds seven nests and meets all six habitat challenges. The main trial fails deliberately, then retries without a reload. A copy of the earned pre-trial save takes the other ending.

The first integrated runs produced these elapsed seconds since the post-heat start.

| Practice | Learned | Pantry selection | All sites ready | Failed attempt | Successful retry | Other ending |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| White terraces | 334 | 1,049 | 2,245 | 2,250 | 2,295 | 2,365 |
| Living cuttings | 667 | 1,107 | 2,263 | 2,303 | 2,423 | 2,326 |

Both dry selections reduced modeled upkeep by 7%. Pantry Lane raised Worker 8 in the first run and Worker 7 in the second. Rose Garden supplied the other branch with 6% lower upkeep. The terrace run paid the reduced planting price at least once, then lost White bloom by replanting Mojave Wash during the trial. It recovered by growing the same culture in Mojave and Sierra. The cuttings run missed the first spore deadline. Its retry used a real starter in each of three donor nests. Each donor paid two loose leaves in addition to the two previously banked. The matched campaigns also verified that learning a practice leaves the other ending available.
