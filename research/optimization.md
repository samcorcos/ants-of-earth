# Seven-site simulation CPU

## Replay a saved campaign

Generate a representative campaign once or pass a client save containing `s` and `realm`. Keep the same file for both revisions. Regeneration across revisions can change the starting population.

```sh
node tests/campaign-run.js guard --seed 42 --save /tmp/guard.json
node tests/perf.js /tmp/guard.json 900 both 240
node tests/perf.js /tmp/guard.json 7200 8 240
node --cpu-prof --cpu-prof-dir=/tmp --cpu-prof-name=ants.cpuprofile tests/perf.js /tmp/guard.json 1800 1
node tests/perf-top.js /tmp/ants.cpuprofile
```

Arguments after the save are timed simulation seconds, frame batching (1, 8, both) and untimed simulation seconds to warm up. Each trial parses a fresh copy. The active site steps, records history, then advances the entire world, including every remote update. At a nominal 60 Hz, 1× alternates zero and one tick per frame and 8× executes four. The client uses 30 fixed ticks per simulated second in both cases. There is no pacing, rendering, input, animation sampling, audio, networking or autosave in this harness. CPU per frame is an average projection. Use `tests/render.py` for actual browser timings.

Compare `cpuMs` (process user plus system CPU including JIT and GC) in ordinary runs, with identical `fixture`, `warm`, `seconds` and `rate`. Compare `digest` for identical serialized world state including the active site, event history, worker ordering and trips. The two rates must agree. The second pass can reuse optimized code, so compare like passes across builds. Avoid inferring relative costs from wall time on a shared host. Profile separately to keep profiler overhead out of timings.

## Hotspots and changes

In a 1,800 s seed 73 drought replay with classic scouting, V8 sampled 9,036 stacks. Self samples grouped across callers attributed 22.3% to step, 13.7% to advanceTick, 5.9% to travel, 4.1% to GC, 4.0% to grow, 3.9% to recordTrace, 3.2% to dist and 1.4% to route. Inlined helpers can be charged to the caller.

* Count each side's present workers without allocating filtered arrays. Exclude visitors, preserve the last starvation victim and use the pre-loss count for egg laying. The existing frame cost already skips rivals and visitors.
* Count brood stages together after growth. Filter the brood list only when a worker emerged.
* Skip healing checks for healthy workers. Skip already discovered food for discovery only. Rivals still inspect local patches and report changing stocks. Reject distant patches by axis before the original Euclidean test, preserving strict range boundaries.
* Keep all tick rates, worker and site order, reports, path searches, numerical integration, inventory and save fields. Comparing final state catches persistent divergence. It cannot exclude an intermediate difference that resolves without a trace.

## Measurements

Linux, Node v24.22.3, four CPU quota shared with other workloads. Paired frozen source copies from development with search and succession enabled. The queen replay also had caretaking enabled. In each pair only sim.js and rival.js differed. Every run started and ended with seven owned sites. Ant counts include rivals on those sites after warm-up.

| Save (SHA-256 prefix) | Ants | Warm + timed seconds | Rate | Baseline CPU ms | Revised CPU ms | World SHA-256 prefix, both builds |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Trail drought 73, 5eae823b | 87 | 120 + 600 | 1× | 6730 | 5201 | b6e041ceb1d7 |
| Same | 87 | 120 + 600 | 8× | 4547 | 3773 | b6e041ceb1d7 |
| Guard 42, f1e71698 | 93 | 240 + 900 | 1× | 5877 | 6609 | 1e0e95e289bd |
| Same | 93 | 240 + 900 | 8× | 5887 | 4587 | 1e0e95e289bd |
| Trail queen 73, a4d1d27a | 81 | 180 + 600 | 1× | 4331 | 3695 | bfa81bf1f981 |
| Trail drought 73, 5eae823b | 82 | 240 + 7200 | 8× | 40869 | 37689 | 70269b58cae4 |

The two-hour pair used 7.8% less CPU at unchanged state and projected 0.76 → 0.70 CPU ms per nominal accelerated frame. The same run took **longer** in elapsed time (94 → 121 s) while other processes competed for cores. Guard 1× also used more CPU in this sample. Treat these as individual runs, with neither a guaranteed speedup nor a claim about rendered frame rates.

All three saves also loaded in isolated Chromium sessions. Space to resume, X through 8×, then Space to pause after at least 400 ticks worked with seven live sites and no page errors. The simulation, roles, search, rival, cohorts, descent and transfer suites passed 66 tests in the candidate checkout.
