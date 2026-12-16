# Staffing the Wild Stem

## Replay on 16 December 2026

The player can reach the wood ant finale before Mojave has a Guard. On seed 42, **Send one** was disabled. From Missions I chose **Visit Mojave Wash**, returned to Missions and opened Workers with **Assign Guards**. I selected the first unladen Generalist, made her a Guard on Auto, returned to Missions and sent her to the stem. Turning on **Collect at 4 drops** let one posted Guard win on both tested seeds.

These are simulated campaigns and automated Chromium replays. The procedure tests whether the controls work. How easily a new player finds them and whether they enjoy the decision remain open questions.

| At qualification | Seed 42 | Seed 73 |
| --- | --- | --- |
| Campaign time | 3,529 s | 3,777 s |
| Seconds since the mature start | 1,891 | 2,139 |
| Mojave workers | 3 Generalists | 6 workers including Guard 04 |
| Local sugar / protein | 29 / 3 | 26 / 7 |
| First posted Guard | Worker 01 | Worker 04 |

The old replayer counted an attempted order as a post. On 42 the one-Guard and two-Guard branches each spent zero seconds defended. Even the harvesting run only held for five seconds. The corrected replayer checks that a refused order leaves the posts unchanged, assigns one eligible worker, retries and checks the accepted count. On 42 it takes **two** such assignments to post a pair.

## One decision at a time

I restored each qualification for every row and recorded outcomes after 120 seconds. The two numbers in each cell are honeydew loads home and ladybirds driven off. A win needs 60 defended seconds, a hunter driven away and five live aphids under protection.

| Orders | Seed 42 | Seed 73 |
| --- | --- | --- |
| Leave alone | Failed, 0 / 0 | Failed, 0 / 0 |
| Collect at four drops alone | Failed, 4 / 1 | Failed, 3 / 1 |
| Post one | Failed, 0 / 0 | Failed, 0 / 0 |
| Post two | Won, 0 / 2 | Won, 0 / 2 |
| Post one and collect at four drops | Won, 4 / 1 | Won, 5 / 1 |

In both one-Guard runs without extra collection, hunters ate three aphids. Regrowth brought each colony back to six by the end. The surviving count alone misses that neither Guard repelled a hunter. In both harvesting runs with a Guard, no aphids were eaten. On seed 42 the desktop and emulated phone replays followed Worker 01, read her report, saved and reloaded during the watch, saw an approaching hunter and won with 60 seconds defended and one hunter repelled.

## The patrol after victory

I continued the last row without intervention until campaign second 4,500, the start of drought. Mojave then had 30 sugar on 42 and 25 on 73. Each branch kept the same harvesting order and ran another 1,020 seconds through peak drought to second 5,520. I released the post, kept it, or added a second Guard from the existing workforce. The second workers were 03 on seed 42 and 01 on seed 73.

| Seed | Posts | Aphids left | Sugar left | Workers lost | Seconds seeing Red by the stem |
| --- | --- | ---: | ---: | ---: | ---: |
| 42 | Release | 0 | 0 | 8 | 18 |
| 42 | One | 6 | 4 | 1 | 178 |
| 42 | Two | 6 | 22 | 0 | 120 |
| 73 | Release | 0 | 0 | 7 | 8 |
| 73 | One | 0 | 0 | 3 | 209 |
| 73 | Two | 6 | 19 | 0 | 98 |

The last column counts one-second samples with a fresh report of a visible rival. A quiet stretch can mean nobody was there to report. The recorded win persists even when the food source later fails. The earlier single-Guard survival on seed 73 in [the mission review](mission-review.md#which-worker-should-stay-on-the-tree) did not recur. Posting two avoided worker deaths in these two comparisons. Releasing one still needs a counterexample under different food or labor pressure.

## Through the Gap

Fresh saves with the adaptation chapter need at least four sheltered returns from wet branches and four from dry branches. Oak Hollow contributes to neither side. Older trials already underway can retain the earlier eight-load rule. I replayed the same qualification with Shelter at Oak Hollow, Pantry Lane and Rose Garden. The table counts wet / dry returns credited to the trial. Only seed 73 met both thresholds under these orders.

| Orders | Seed 42 | Seed 73 |
| --- | --- | --- |
| Leave Patrol unchanged | 0 / 0 | 0 / 0 |
| Shelter | 5 / 1 | 5 / 7 |
| Shelter and order six convoys | 5 / 3 | 7 / 5 |
| Shelter and focus Jam in Pantry Lane | 5 / 0 | 5 / 24 |

On seed 42 a convoy from Rose Garden through Willow Creek to the forest already occupied the outbound leg. The last order from Rose Garden to Willow Creek failed. Five convoys departed on 42 and six on 73. The Jam comparison starts from the same save with no new convoy orders. It tests one immediate Focus choice, with no further orders for 120 seconds. A campaign that continues managing branches can turn out differently.

## Reproduction

The measurements used game code at `d54b0ef` and the corrected replayers. Run from the repository root. The two raw qualifications are inputs to the experiments. The desktop and phone check uses the seed 42 file.

```sh
node tests/campaign-run.js guard --seed 42 --qualified --save /tmp/mojave-42.json
node tests/campaign-run.js guard --seed 73 --qualified --save /tmp/mojave-73.json
node tests/mesquite.js /tmp/mojave-42.json --drought
node tests/mesquite.js /tmp/mojave-73.json --drought
npm run build
python3 tests/mesquite.py /tmp/mojave-42.json --screenshots /tmp/mojave-watch
```
