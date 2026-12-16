# The weather changed while the queen was flying

Willow Creek normally has a wet garden chamber. A drought can turn it dry. The same 50-second flight can carry a useful Wet starter or leave one worker spending her entire shift tending moisture. The queen keeps the cutting packed by her mother.

## Play both weather histories

```sh
node --test tests/cultivar-weather.test.js tests/cultivar.test.js tests/budding.test.js
node tests/cultivar-weather-run.js /tmp/creek-weather
```

The second command starts at Oak Hollow with seed 42 and uses the same opening as [the Mojave and Sierra comparison](cultivar.md). These are simulated seconds after the Oak opening.

- **255s.** Pantry Lane has dug its first chamber. Open the Atlas. In one branch choose *Change the season timing* and start the early weather cycle. In the other leave weather on the normal clock.
- **630s.** At Pantry Lane all three workers are Generals. Worker 2 is already helping the Mixed garden. Compare varieties for Willow Creek. On the early clock the Atlas warns of drought in about four minutes, even though the queen still needs six workers. Replant Dry or Wet, then assign Workers 2 and 3 as Nurses.
- **810s.** Launch a starter from Pantry Lane. Check the predicted chamber and Nurse requirement before paying 10 sugar, 2 protein and 3 leaves. The early drought starts 45 seconds into this flight.
- **861s.** Visit Willow Creek and assign Worker 1 as Nurse. Follow her for 25 seconds. If the bed cannot grow, she can still tend moisture. A second helper or a changed chamber can free labor for growth.

The runner saves the shared weather choice, both planting decisions, all four departures and the four daughter reports. Pass `--choice`, `--decisions` or `--flights` after the output directory to replay from one of those stages.

## Opposite results from the same source

| Planting | Protein and loose leaves at Pantry Lane before departure | Usual Creek chamber | Creek in drought |
| --- | --- | --- | --- |
| Wet | 12 protein, 10 leaves | First crop in 8s | Stayed at 75% |
| Dry | 18 protein, 7 leaves | Stayed at 75% | First crop in 8s |

The four queens left at campaign time 2,448 seconds. Every parent had six workers, two Nurses and 22 sugar. The terrain seed at Willow Creek was 31,756. The ant genes matched across all four flights. The measured parent state for each variety matched across the weather branches. Changing weather also changes upkeep and food conditions. The staffing comparison isolates the first harvest by providing the same amount of starter material and the same single worker. The staffed, matched daughter held two protein at the end. The stalled one had none.

In calm weather the player gives up six protein at the dry parent to get an early crop at wet Willow Creek. The parent also keeps three extra leaves for later work. During drought the Dry variety wins both first food at the daughter and more protein before departure at the parent. That advantage lasts only while the chamber stays dry.

## An incorrect prediction

Replaying the two drought flights against the earlier client exposed an inverted instruction. The Atlas and arrival report both recommended one Nurse for Wet and two for Dry. The beetle and fruit supplies were irrelevant to the stalled 75% starter. The preview had used ordinary chamber conditions and the arrival message ran before the next regional update.

The corrected forecast uses only the announced event and destination. While the flight is locked, the Atlas reports the current chamber and the time to its change. On an open flight it forecasts the landing after travel. If the weather shifts during the first crop, it shows the change in staffing or speed instead of promising a single harvest time. The player can wait, send a helper, change the crop or accept delayed growth. No decision reads hidden supplies or workers at the destination.

The humidity categories, varieties, timing and staff requirements are game abstractions. This field comparison exercises one seed on a public in-game clock. It measures a short nutritional advantage. Survival across a full season, human comprehension and replay interest remain open.

## If the daughter flies on her own

```sh
node tests/kin-garden-run.js /tmp/creek-weather
```

Instead of sending a starter, leave the Wet parent at Pantry Lane and grant it independence from Oak Hollow. In both histories the first 45-second intention at campaign time 2,454 lapsed. The new notice at 2,483 was followed by an ordinary Canopy flight at 2,528. Both independent daughters reached Willow Creek just after 2,578. Their Wet cutting required one worker to grow a crop on the calm branch and two on the drought branch. An ordinary queen needs new local leaves.

The old Atlas and alert advised one Nurse in both histories. Both now account for the remaining notice period and travel before giving the chamber forecast. The mating forecast stays at 5% lower expected climate upkeep in both. That describes ant inheritance. It cannot certify a good match for the fungus.
