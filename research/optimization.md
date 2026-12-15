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

## Worker census and travel

On 21a92de, a second V8 profile attributed 21.8% of samples to `step`, 11.2% to `advanceTick`, 7.2% to `travel`, 4.5% to `recordTrace` and 4.1% to `grow` in a seven-site world. The one-owned-site profile attributed 21.1% to `step`, 7.0% to `travel`, 4.6% to `advanceTick` and 4.1% to `grow`. These samples include inlined work. Both profiles used 180 warm-up seconds followed by 800 timed seconds. The single player colony still shared the simulation with three Red settlements.

The movement pass now counts workers, tracks each side’s last starvation candidate and sums frame sizes in array order. That removes three separate roster passes per site per tick. It relies on movement preserving membership through the end of the pass. If a future pickup transfers a worker mid-pass, revisit this invariant. Visitors still travel but do not consume that colony’s sugar. Growth remains sequential, using pre-loss counts and the same size adjustment. Automatic walking writes x and y directly. Manual steering still resolves collisions via `passable`.

### Compare compatible source trees

The [paired harness](../tests/perf-compare.js) compares two trusted trees from the same client save. Put the same gameplay rules in both trees. For a local engine edit, snapshot the clean source before editing.

```sh
base=$(mktemp -d)
git archive HEAD src package.json | tar -x -C "$base"
# Apply the candidate optimization in the working tree, then compare.
node tests/perf-compare.js "$base" /tmp/guard.json 36000 600 600
```

The last arguments are simulated duration, window size and warm-up in seconds. It alternates which tree runs first each window. It hashes the whole serialized campaign and separately hashes surveyed cells, rival intelligence, individual worker reports and search observations. It stops on any mismatch. A checkpoint comparison can miss transient divergence between samples. Unrelated rule changes can legitimately change hashes, including the late-game prey changes developed alongside this experiment.

### Long replay evidence

These trials used two frozen copies of 21a92de differing only in the census and movement edits. Linux, Node v24.22.3. The measurement script rounded each window to whole milliseconds before summing. The checked-in harness retains fractional milliseconds. Each replay excluded 600 seconds of warm-up. Results use process CPU including compilation and garbage collection. Counts include rival settlements and local opponents.

| Fixture (SHA-256 prefix) | Timed hours | Ants | CPU seconds before → after | CPU saved | Faster windows | Final world hash prefix |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Oak 7961, 06f99004 | 2 | 28–35 | 7.718 → 7.445 | 3.5% | 9/12 | 1dfd56c6c264 |
| Seven sites 73, df355d41 | 10 | 81–98 | 162.843 → 151.245 | 7.1% | 45/60 | 968c9e6a300f |

At the measured seven-site load, 10 simulated hours correspond to 163 → 151 CPU seconds and 50 hours project to 13.6 → 12.6 CPU minutes on a single core. This extrapolation holds the workload constant. Actual campaigns can lose nests, acquire new ones or change their mix of work. A separate 30-minute one-site trial regressed from 2.517 to 2.863 CPU seconds even though its hash matched. Expect noisy short trials, especially around JIT warm-up.

All timed windows and the initial warm-up matched the full campaign and knowledge digests. Another 600-second test cycled the active site every ten seconds and included steering, returning, digging, delegating and JSON reloads every minute. The two versions matched at 241 full-world checkpoints 75 ticks apart, ending with digest prefix 2f6ecc6bf859.

## Desktop dialogs

```sh
python3 tests/perf-dialog.py /tmp/guard.json
python3 tests/perf-dialog.py /tmp/guard.json --before /tmp/previous-build.html
```

Opening Orders or the Colony atlas pauses the local simulation. The 2D landscape was still repainting each frame under the translucent dialog. The renderer now refreshes that backdrop at most four times per second while the same panel stays open. Opening a panel or resizing the viewport requests a fresh paint. The foreground game, camera, panel controls, Atlas animations and autosave retain their update rates.

Headless Chromium on the shared Linux host, 1440 × 900 desktop, seven-site save df355d41. Two three-second samples per dialog in before, after, after, before order. CPU sums Chromium processes present at both endpoints. It includes the renderer, browser and software graphics work and excludes the Playwright driver. The paint counter observes canvas transform resets. It does not measure display latency.

| Dialog | Previous backdrop paints/s | Revised paints/s | Previous CPU ms/s | Revised CPU ms/s |
| --- | --- | --- | --- | --- |
| Foraging orders | 34.8, 16.9 | 3.9, 3.9 | 523, 392 | 109, 108 |
| Colony atlas | 32.8, 18.6 | 4.0, 3.9 | 679, 492 | 129, 137 |

The integrated build also passed the [desktop check](../tests/perf-dialog.py) at 3.9 paints per second in each dialog. It verifies that the colony clock stays still, the first animation frame following Escape repaints the exposed game, and resuming advances the clock.
