# Solo saves

The original four snapshots predate the version field and must load as version 1. They are synthetic gameplay, with no profile cookies or user data. Keep the original bytes when adding later fixtures.

- `fresh.json` contains a seed 42 worker in the initial campaign, before the first tick.
- `established.json` is the result of `node tests/campaign-run.js trail --at 0 --save established.json`.
- `two-nests.json` uses the same run with `--at 42`, seven seconds after the daughter at Pantry Lane appears.
- `incubating.json` follows the established save through a guided flight to Rose Garden. Choose scout 3 and advance 1,100 ticks at 30 Hz. The first worker is still in her pupa.

Run `node --test tests/save.test.js tests/archive.test.js` and, after a browser build, `python3 tests/save.py` and `python3 tests/archive.py`.

For a late-game timing sample, run `node tests/campaign-run.js trail --save /tmp/late.json` followed by `node tests/save-cost.js /tmp/late.json`. The benchmark times serialization only. Browser storage, rendering and the operating system can add latency.

The v2 beetle fixture is the 4:30 Oak opening earned with tests/portion-choice.js before introducing a shared load. Both workers are free. No grip is in progress.

The v2 reserved fixture is earned on Oak 42 before the first flight, with two protein already spent on a strong sire. The reservation must survive upgrades.

The v3 Rose Garden shortage is the seven-nest turn from `src/turns/rose.json.gz`, passed through load and dump in v3. No donor agreement existed at the time. Migration must leave every pantry under the same orders.

The v4 pulling snapshot starts from beetle.json with a joint pull on source 2, saved after 391 ticks. The new recorder may only show motion observed after that point.

The v4 trace snapshot starts from the earned crossing at seed 77. Start the suggested trail investigation with openingOrder and advance one second. The automatic scout should resume Auto after returning.

The v5 scent snapshot starts at two-nests.json, visits Pantry Lane, emerges with E and pauses at local tick 362. At 1440 × 900 click the NW savory scent (368, 210) and save before another tick. The client used to hold the intended pickup outside the simulation. Transfer it to this worker only. SHA-256 of the uncompressed save is 9a2c2eabfd876bce87d1e807a014a45df2226e781901de8f0db56cb457b06f90.

`summer-v6.json.gz` was earned playing Oak Hollow in Chromium at 4× through the heat. At 1,800.33 seconds Red holds both approaches, with ten workers and seventeen sugar at home. See `tests/first-route-save.js` for the two-load branch. Uncompressed SHA-256 `c7097c4dc2aa60fd0228c10d93a4d2cf51070f7da2c0e969e577a9810963b337`.
