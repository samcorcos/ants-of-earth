# The starter that reaches Mojave too late

At Willow Creek you can send a queen today, or put a second worker in the garden and wait for Dry fungus to take hold. Dry saves work in Mojave. Waiting for it at the wet parent can cost more time than it saves the daughter.

## Replay

```sh
node --test tests/cultivar.test.js tests/garden-care.test.js
node tests/cultivar-run.js /tmp/cuttings
node build.js
python3 tests/cultivar.py /tmp/cuttings --screenshots /tmp/cuttings/pictures
python3 tests/cultivar.py /tmp/cuttings --case early --case helper --case dry-report
```

The headless run plays the Oak opening with seed 42, starts a Leafcutter campaign, founds Pantry Lane and Willow Creek and pays for the creek defenses. It uses the ordinary worker, ecology and Atlas orders. Pass `--prepare` after the output directory to stop after writing the three checkpoints. Use `--prepared` to branch from them. The script records local saves at the end of the observation window. The Chromium replay loads these saves and uses the visible controls at 1280 × 844. The default cases are Dry, Wet and an immediate ordinary flight to Mojave.

| Save | Seconds after the Oak opening | Decision |
| --- | ---: | --- |
| `helper-42.json` | 630 | At Pantry Lane, Worker 2 covers the garden with one fungal serving left. All three workers are Generals. |
| `early-42.json` | 1,345 | At Willow Creek, four workers have 11 leaves after two harvests. Worker 3 is the Nurse. The flight still needs two more workers. |
| `creek-42.json` | 1,550 | Six workers have 27 sugar, 12 protein and 12 leaves after five harvests. Either distant site is open. |

For a manual comparison, open the Atlas and select Mojave Wash. Compare garden varieties before choosing a mate. Try the following from the same checkpoint each time.

- **Mixed now** sends a starter from the established garden for three leaves.
- **Dry starter** spends two leaves to replant at Willow Creek. Shift Worker 4 to Nurse and wait for the first crop. Pay three leaves to send a starter. While the queen flies, replant Wet for two more leaves at the parent and return Worker 4 to General. The daughter keeps Dry.
- **Wet starter** replants Wet and leaves the original Nurse at work until the first crop. Pay three leaves for the starter.
- **Ordinary Dry** replants Dry and selects the third regular flight immediately. The queen carries Dry. All three leaves remain available for other uses. The new colony needs to collect its own leaves.

## Two clocks

On this route every flight costs 16 sugar and 3 protein and uses the Valley foragers mating pool. The terrain seed and daughter's ant genes agree across all four choices within each destination. These comparisons vary the garden and when the queen leaves. They cannot isolate calendar effects on other workers.

The headless player visits one second after arrival. It assigns the first worker as Nurse for each starter and leaves her on General for the ordinary flight. The observation lasts 45 seconds after that visit. The first number below counts from assignment. The second counts from the shared decision, including travel and the parent's wait.

| Choice | Wait at Willow Creek | Mojave Wash first crop | Sierra Grove first crop |
| --- | ---: | --- | --- |
| Mixed starter | 0s | 23s / 99s | 10s / 86s |
| Dry starter | 69s | 12s / 157s | Stalled at 75% |
| Wet starter | 30s | Stalled at 75% | 5s / 111s |
| Ordinary Dry | 0s | No crop in window | No crop in window |

With one Nurse the opposite variety stayed at 75% growth. In the matched chamber the first crop earned two protein and two additional fungal servings. Mixed delivered a crop sooner from the player's decision at either destination. Ordinary Dry kept the worker free to forage and still sent the specialized cutting at once. Waiting for a matched starter would need a longer payoff or a different constraint. The table measures the first food from the crop. The window is too short to compare lifetime food production or survival.

## Can planning or faster growth reverse the result?

An established garden is fastest if the decision starts at six workers. Look earlier and the answer changes. At four workers, send Worker 4 to help Worker 3 with Dry fungus. The first crop takes 68 seconds, including her walk back inside. Put her back on General and let the brood mature. After 205 seconds the flight opens. The parent has 25 sugar and 8 protein before departure, compared with 27 and 12 on the Mixed route. Both queens depart at the same time. The Dry daughter harvests 11 seconds sooner. The parent can still switch to Wet while the flyer is away. After the common observation window the two parents have each harvested seven crops, with Dry's parent at 19 sugar and 15 protein against Mixed's 17 and 13. A bigger reserve at takeoff did not predict which pantry held more at the end.

The same early choice favors Wet if the target is Sierra Grove. Worker 3 grows the first Wet crop in 30 seconds alone. After 205 seconds the queen launches with the same timing as Mixed. Her daughter harvests in 5 seconds of work instead of 10. The parent also ends with 23 protein against 13 for Mixed. An early wrong guess would strand a lone Nurse at the other destination or require a fresh planting.

At six workers, try a deep bed instead. Worker 4 takes 9 seconds to reach the chamber. The bed commits three more leaves and yields its first crop after another 24 seconds, with mold already at 54%. The starter can leave then. The parent must keep the deep bed until it finishes. That bed gives two crops and loses one leaf to mold. The first Mojave harvest arrives 121 seconds after the decision, beating the ordinary bed's Dry starter by 36 seconds and trailing immediate Mixed by 22 seconds. These measurements use the same seed and the same two Nurses through the first harvest.

## A failed design and its correction

An earlier trial could replant Dry, send a 75% grown starter and restore Wet while paused. Willow Creek earned all four Wet crops over the next 121 seconds. Mojave earned its early Dry crop. The second Nurse was never needed. The time and labor tradeoff at the wet parent had vanished.

Now each new planting records the completed harvest count. A starter must wait until the new garden produces a crop, including a harvest in the deep bed. The first real harvest spends material. A regular queen can still carry the new variety immediately. Older saves keep the starter eligibility they already had. The family tree shows the queen's cutting separately from the garden maintained today, even when the parent replants midflight.

## Who gets the last leaf or worker?

Two controlled cases exercise conflicts that the flight comparison alone misses.

- In **Living cuttings**, clippings from two different fruit trips can trigger automatic banking. With six loose leaves, replanting spends two. Harvesting spends one. The Nurse then banks two leaves for a future cutting in *A garden in exile*. That leaves one, two short of the three needed for a queen's starter. The comparison budgets both uses. A regular queen can still depart.
- An **emergency General** looks stationary while tending the ordinary garden. Early care orders once sent her to dig, leaving a worker standing at a stalled crop. With no fungal servings the keeper could even announce a feeding order that the worker rejected. The selected worker's status, roster and Inspector now name this duty. First-chamber Auto waits for an idle General. Delegated and independent care look for a free sibling before pulling a grower away for urgent sugar.

In the two-worker control, Wet fungus grows in a dry chamber. Both Generals must stay for the first crop. Worker 1 then feeds a larva and returns to garden duty as the reserve drops to one serving. Worker 2 starts the chamber. Growth pauses again until the moisture work and the growing work are both covered. Whether the extra chamber is worth the delay depends on what the player needs next.

## At the controls

The desktop replay used a local Chromium client at 1280 × 844. In the Dry trial an earlier build took 65.3 seconds at the parent. The player replanted Wet there during flight. At daughter age 40s, the family tree recorded a Dry cutting and one harvest. The climate forecast for the ants had been +5% upkeep and the realized family was +9%. An ordinary Dry flight still left without advancing the clock.

After the worker status correction, the fresh Wet trial waited 30.8 seconds at the parent and paid for the starter. At daughter age 40s the first worker was visibly tending moisture with the bed at 75%. The family tree showed Wet. Reloading the Dry report showed that its Nurse needed leaves. The four-worker Atlas let the player plant Dry but kept all founding buttons unavailable.

At Pantry Lane the roster identified Worker 2 as a General tending an emergency crop. Replanting Wet left the bed stalled. Worker 1 joined as a Nurse and growth resumed. The deep bed still required two assigned Nurses. Assigning Worker 2 opened the bed, and its first crop cleared the starter wait. This was a separate branch of the earlier save. A screenshot timed out under contention on a previous Wet attempt. The complete retry passed.

## Biology and limits

Leafcutter queens ordinarily carry living fungal material to found a garden. See the founding discussion and reading leads in [Budding](budding.md), including Hölldobler and Wilson's *The Leafcutter Ants* and Currie's review of microbial partners. This game abstracts the cultivar separately from ant inheritance. Wet, Dry and Mixed are fictional choices. Chamber categories, sites, doubling rates, staffing, emergency labor, waiting for a harvest, leaves per trip, starting progress and the compressed clocks are game rules. The replay establishes a reachable interaction on one seed. Human judgments about comprehension, fun and repeat play remain open.
