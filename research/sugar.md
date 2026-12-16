# When a one-sugar chamber looks like it cost two

In the [integrated review](integrated-review.md), Worker 01 fed the larva, began digging with four sugar and finished with two. Her own meal and the excavation landed less than a second apart. The protein meal and the heat charged no sugar.

**Replay the opening.** Start Oak Hollow on seed 42. Try the southern beetle, backtrack with C, take the northwest moth and press N on the way home. Start digging around 43 seconds. The scripted replay charged one worker meal at tick 2251 and one chamber at 2274. Delay K until 60 seconds to separate the charges. The pantry still ends at two.

The Sugar button briefly separates food from digging. Click it to see worker meals, chambers and shafts charged in the past simulated minute of this session. A harvest and a meal in the same tick can raise stored sugar by one while still reporting one meal. Reloading starts a fresh observation window. Shipments, theft and other spending are outside this receipt. Estimates assume the current workforce and exclude future arrivals. Ripe sprouts can replace meals before spoiling.

## Keep digging or stop?

I tested a deliberately narrow case with eight workers, two chambers and a third 99% complete at second 655. The heat watch requires three sugar throughout. The workers have accumulated 70 of 75 worker-seconds toward their next meal. A chamber opens in 0.3 seconds and the next meal follows within a second. This synthetic setup isolates the threshold without claiming an earned heat run.

| Sugar before | Decision | Sugar after cooling | Chambers | Heat watch |
| --- | --- | --- | --- | --- |
| 4 | Finish | 2 | 3 | Failed |
| 4 | Stop with Z | 3 | 2 | Won |
| 5 | Finish | 3 | 3 | Won |

The first attempt at guidance disagreed with the Field Journal. The pantry counted the impending dig and the journal predicted safety. Both now account for excavation already underway that can finish before cooling. Queued work and travel to the dig site have uncertain start times. A worker who cannot finish until after cooling gets no emergency stop advice.

Run `node --test tests/sugar.test.js tests/economy.test.js tests/egg-window.test.js tests/history.test.js` and, after `npm run build`, `python3 tests/sugar.py`. The browser check resumes an earned opening at 73 seconds. It tests focus after a charge, tab navigation inside the panel, keyboard reopening and cost labels at 1366×768 and 1024×720. A separate 1280×720 heat trial uses the four-sugar setup and follows the warning through Esc and Z. These are automated observations. Ask a fresh player to explain both charges and what they would change with one more sugar.
