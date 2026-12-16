# Two empty pantries and one injured scout

An early drought can put the parent nest and its new daughter in danger together. This example starts with the historical wood-ant save in `src/turns/crop.json.gz`, seed 42, 2,424 campaign seconds into play. It resumes an existing colony. It does not reconstruct a fresh opening on today's build.

## How the shortage arose

The Pantry Lane queen was already flying to Willow Creek. Balance the workers at Pantry, start the first drought early in Atlas and send workers to Willow as rooms open up. Launch to Mojave Wash as soon as Willow is ready. Queue a first chamber at each new site and set the stock target to 32 as each workforce reaches two.

- At 2,910s, a raiding party from Rose Garden set out for Willow as the new queen left for Mojave. Willow's workers scattered the party. Rose lost three workers.
- At 2,990s, Willow pledged Plum #4 to Mojave. Workers 4 and 1 finished the first three shipments. The trail failed at 3,112s. A rival alarm on a second plum delayed the automatic switch to Plum #9 until 3,170s. Worker 6 finished packing the fourth shipment. Willow sent 24 sugar in total.
- At 3,243s, the second trail failed. At 3,384s the drought cleared exposed fruit at Mojave. Willow had four sugar and Mojave had 28. Willow ran dry first.
- At 3,614s the Last trail warning showed zero sugar at Willow and ten at Mojave. Willow could lose a worker in about 47 seconds. No fresh fruit had been reported at Willow. Mojave's Worker 2 was scouting at 42% strength.

The earlier warning directed players to search Willow for fruit. A check after the run found that every sweet patch there was already empty. The warning now uses only observed food, current worker condition, pantry levels and known routes. It offers a visit and a review of sugar aid at each endpoint. The player can follow an injured scout directly.

## What happened after the warning

Each row covers the next 330 simulated seconds from the same checkpoint. The raw checkpoint SHA-256 was `635a522afe84d3bdd5f88f16ed8fe71f84f45ee22aa67936680db1a6b2dffefa`. Deaths include combat. The last column is the sugar stolen at Willow by the party that left Rose at 3,835s.

| Order | Willow deaths | Mojave deaths | Stolen |
| --- | ---: | ---: | ---: |
| Leave the original pledge alone | 5 | 4 | 0 |
| Dedicate Pantry to Mojave | 5 | 1 | 0 |
| Also order Oak Hollow to pack Plum #9 for Willow | 5 | 1 | 0 |
| Also run Oak Worker 1 on Repeat at Plum #9 | 5 | 1 | 0 |
| Dedicate Oak to Willow and Pantry to Mojave | 1 | 4 | 4 |
| Choose Urgent first at Pantry | 0 | 1 | 0 |
| Choose Urgent first and recall Mojave Worker 2 | 0 | 0 | 0 |

Dedicating both donors let the longer route from Oak claim the Pantry–Willow lane first. Its first convoy arrived at 3,666s, five seconds after Willow lost a worker. The repeated trips kept Pantry from serving Mojave. Six shipments arrived at Willow and none reached Mojave. Red stole four sugar at 3,881s. Its returning party recorded a break-even expedition. With nothing to steal, that same trip cost Rose four sugar.

Changing Oak to a harvest pledge did not fix the bridge. Worker 1 delivered from the plum at 3,656s, five seconds after Pantry claimed the lane. The trail was taught, yet Oak sent zero sugar from this order.

Urgent first sent Pantry's first convoy to Willow at 3,615s. It arrived at 3,641s. Five shipments reached Willow and three reached Mojave. A ninth was still on the road. The only death was a local fight at Mojave, where Worker 2 was overwhelmed at about 3,849s. In the recall branch, following her and pressing R brought her to the entrance. She recovered by 3,631s and returned to Auto. All seven workers at each nest were alive at 3,944s. **Both pantries were empty again.** Survival through this window says little about long-term resilience.

A 1280 × 800 Chromium replay visited both nests from the warning, dedicated Pantry to Mojave, reloaded, and switched to Urgent first. It followed Worker 2 at 42.4% condition, sent her home with R, and released her to Auto at 3,631.57s. At 3,647.57s Willow had four sugar and had lost no workers. That replay preceded the wording and alignment adjustments to the warning. The longer outcome above comes from the headless branch.

The two pantry clocks estimate base upkeep with current staffing. At the fork, five Mojave workers and ten sugar gave about 138 seconds of base upkeep. East-side travel at noon and another worker's emergence shortened the observed time to about 79 seconds without resupply. The warning calls out this extra noon cost.

A committed reserve donor can still pack a separate harvest pledge. Already packed loads have left pantry stock. The relief controls show shared routes, expected scent losses and travel times for a clear lane. A dispatch can wait for traffic, an inbound shipment or enough stock. A separate regression forces a shortage on the legacy seven-site network while Pantry still packs for Monterey Dunes. That test checks accounting and does not contribute a row to the campaign comparison.

## Reproduce

Use an unused filename for the checkpoint. These commands use the game's commands and 30 Hz simulation. The Chromium walkthrough uses that save at a local test origin. It checks both visits, a saved reserve order, a switch to Urgent first, the injured scout’s return and the first delivery.

```sh
node tests/paired-relief-run.js --save /tmp/willow-shortage.json
node tests/paired-relief-run.js --from /tmp/willow-shortage.json idle dedicate split pack repeat urgent urgent-rest
node --test tests/paired-relief.test.js
npm run build
python3 tests/paired-relief.py /tmp/willow-shortage.json --evidence /tmp/willow-client
```

The campaign comparisons and client walkthrough are automated. They do not measure player enjoyment, understanding or retention.
